// 이 파일이 하는 일: 그룹 상세 화면 (그룹 이름, 초대 코드, 멤버, 공유된 글 목록). 없는 그룹·멤버가 아닌 그룹은 안내 화면을 보여 준다.
import { getGroup } from '../api/groups.js';
import { listGroupEntries } from '../api/entries.js';
import { photoUrl } from '../api/photos.js';
import { el, groupColor, loadView, showError } from '../ui.js';
import { viewToggle } from '../components/viewToggle.js';
import { entryList } from '../components/entryList.js';
import { emptyState } from '../components/emptyState.js';
import { galleryWall } from '../components/galleryWall.js';
import { exhibition } from '../components/exhibition.js';
import { searchBox } from '../components/searchBox.js';
import { matchesEntryQuery, normalizeSearchText } from '../components/highlightText.js';
import { buildInviteBadge, copyInviteCode } from '../tasks/juah.js';
import { attachPreview, buildPreview } from '../tasks/yeeun.js';

// 버튼처럼 보이는 링크
const actionLink = (text, href) => el('a', { class: 'button-link', href }, text);

function printDate(value) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date(value)).replaceAll('-', '.');
}

function waitForPrintImage(image) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve();
    };
    const decode = async () => {
      if (settled || !image.complete) return;
      if (image.naturalWidth === 0) {
        image.remove();
        finish();
        return;
      }
      try {
        if (typeof image.decode === 'function') await image.decode();
      } catch {
        image.remove();
      }
      finish();
    };
    const timeout = setTimeout(() => {
      image.remove();
      finish();
    }, 5000);
    image.addEventListener('load', decode, { once: true });
    image.addEventListener('error', () => {
      image.remove();
      finish();
    }, { once: true });
    if (image.complete) void decode();
  });
}

async function printGroupBook(group, entries) {
  const ordered = [...entries].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const firstDate = ordered[0]?.created_at;
  const lastDate = ordered.at(-1)?.created_at;
  const pages = await Promise.all(ordered.map(async (entry) => {
    const imageUrl = entry.photo_path ? await photoUrl(entry.photo_path).catch(() => null) : null;
    return el('article', { class: 'print-entry print-page' },
      el('time', { class: 'print-entry__date', datetime: entry.created_at }, printDate(entry.created_at)),
      el('h2', { class: 'print-entry__title' }, entry.title || '제목 없는 일기'),
      el('p', { class: 'print-entry__author' }, entry.author?.display_name || '알 수 없음'),
      imageUrl ? el('img', { class: 'print-entry__photo', src: imageUrl, alt: `${entry.title || '일기'} 사진` }) : null,
      el('p', { class: 'print-entry__body' }, entry.body || ''));
  }));
  const book = el('main', { class: 'print-book' },
    el('section', { class: 'print-cover print-page' },
      el('p', { class: 'print-cover__logo' }, 'MOA.'),
      el('p', { class: 'print-cover__eyebrow' }, '함께 모은 일기'),
      el('h1', { class: 'print-cover__title' }, group.name),
      el('p', { class: 'print-cover__members' }, group.members.map((member) => member.display_name).filter(Boolean).join(' · ')),
      el('p', { class: 'print-cover__period' }, firstDate ? `${printDate(firstDate)} — ${printDate(lastDate)}` : '아직 기록이 없어요')),
    pages);
  const removeBook = () => {
    window.removeEventListener('afterprint', removeBook);
    book.remove();
  };
  document.body.append(book);
  window.addEventListener('afterprint', removeBook, { once: true });
  await Promise.all([...book.querySelectorAll('.print-entry__photo')].map(waitForPrintImage));
  window.print();
}

// 없는 그룹(PGRST116)·올바르지 않은 id(22P02)는 영어 오류 대신 친절한 안내로
function isNotFound(err) {
  return err && (err.code === 'PGRST116' || err.code === '22P02');
}

export async function render(container, params) {
  container.className = 'group-page';
  let group, entries;
  try {
    [group, entries] = await Promise.all([getGroup(params.id), listGroupEntries(params.id)]);
  } catch (err) {
    if (!isNotFound(err)) throw err;
    container.append(emptyState({
      title: '그룹을 찾을 수 없어요.',
      body: '초대 코드로 참여했는지 확인해 주세요.',
      action: actionLink('그룹 목록으로', '#/groups'),
    }));
    return;
  }

  let view = loadView();
  let searchQuery = '';
  const listWrap = el('div', { class: 'group-entries' });
  let activePreview = null;
  let activePreviewRow = null;
  let previewRouteDismiss = null;
  let previewScrollPosition = null;
  let previewResizeDismiss = null;
  const hidePreview = () => {
    if (previewRouteDismiss) window.removeEventListener('hashchange', previewRouteDismiss);
    if (previewScrollPosition) window.removeEventListener('scroll', previewScrollPosition);
    if (previewResizeDismiss) window.removeEventListener('resize', previewResizeDismiss);
    previewRouteDismiss = null;
    previewScrollPosition = null;
    previewResizeDismiss = null;
    activePreview?.remove();
    activePreview = null;
    activePreviewRow?.style.removeProperty('width');
    activePreviewRow = null;
  };
  const positionPreview = () => {
    if (!activePreview || !activePreviewRow) return;
    const rect = activePreviewRow.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      hidePreview();
      return;
    }
    const width = activePreview.offsetWidth;
    const gap = 16;
    const canPlaceRight = window.innerWidth - rect.right >= width + gap;
    const canPlaceLeft = rect.left >= width + gap;
    const left = canPlaceRight
      ? rect.right + gap
      : canPlaceLeft
        ? rect.left - width - gap
        : Math.max(16, Math.min(window.innerWidth - width - 16, rect.right - width));
    let top = Math.max(16, Math.min(rect.top, window.innerHeight - activePreview.offsetHeight - 16));
    if (!canPlaceRight && !canPlaceLeft) {
      const below = rect.bottom + gap;
      const above = rect.top - activePreview.offsetHeight - gap;
      if (below + activePreview.offsetHeight <= window.innerHeight - 16) top = below;
      else if (above >= 16) top = above;
    }
    activePreview.style.left = `${left}px`;
    activePreview.style.top = `${top}px`;
  };
  const showPreview = (row, entry) => {
    hidePreview();
    const preview = buildPreview(entry);
    preview.classList.add('group-entry-preview');
    preview.style.setProperty('--group-color', groupColor(group.id));
    const width = Math.min(320, window.innerWidth - 32);
    const gap = 16;
    preview.style.width = `${width}px`;
    preview.style.visibility = 'hidden';
    if (window.innerWidth > 1024) {
      row.style.width = `calc(100% - ${width + gap}px)`;
    }
    activePreviewRow = row;
    document.body.append(preview);
    activePreview = preview;
    positionPreview();
    preview.style.visibility = '';
    previewRouteDismiss = hidePreview;
    previewScrollPosition = positionPreview;
    previewResizeDismiss = hidePreview;
    window.addEventListener('hashchange', previewRouteDismiss, { once: true });
    window.addEventListener('scroll', previewScrollPosition, { passive: true });
    window.addEventListener('resize', previewResizeDismiss, { once: true });
  };
  const search = searchBox((value) => {
    searchQuery = value;
    draw();
  });
  const draw = () => {
    hidePreview();
    const filteredEntries = entries.filter((entry) => matchesEntryQuery(entry, searchQuery));
    search.setCount(filteredEntries.length, Boolean(normalizeSearchText(searchQuery)));
    const listing = entryList(filteredEntries, {
      view,
      showGroup: false,
      query: searchQuery,
      empty: normalizeSearchText(searchQuery)
        ? { title: '검색 결과가 없어요.', body: '다른 단어로 찾아보세요.' }
        : { title: '이 그룹의 첫 일기를 남겨 보세요.', action: actionLink('글쓰기', '#/write') },
    });
    listWrap.replaceChildren(listing);
    if (view !== 'list') return;

    // ── 과제 07 연결 (함수: buildPreview, attachPreview) ──
    [...listing.querySelectorAll('.entry-row')].forEach((row, index) => {
      const entry = filteredEntries[index];
      if (entry.open_at && new Date(entry.open_at).getTime() > Date.now()) return;
      attachPreview(row, () => showPreview(row, entry), hidePreview);
    });
  };
  draw();

  const hero = el('header', { class: 'group-hero', 'data-reveal': '' },
    el('div', { class: 'group-hero__name' },
      el('span', { class: 'group-color-dot', 'aria-hidden': 'true' }),
      el('div', {},
        el('p', { class: 'group-eyebrow' }, '함께 쓰는 일기장'),
        el('h1', { class: 'group-title' }, group.name))),
    el('div', { class: 'group-hero__details' },
      el('p', { class: 'group-summary__counts' }, `${group.members.length}명 함께 · ${group.entry_count ?? entries.length}편`),
      el('p', { class: 'group-member-names' }, group.members.map((member) => member.display_name).filter(Boolean).join(' · ')),
      // ── 과제 02 연결 (함수: buildInviteBadge, copyInviteCode) ──
      buildInviteBadge(group.invite_code, copyInviteCode),
      el('div', { class: 'group-hero__actions' },
        exhibition(entries, { title: group.name, groupId: group.id }),
        el('button', {
          class: 'button-secondary',
          type: 'button',
          onclick: () => printGroupBook(group, entries).catch((error) => showError(container, error)),
        }, '일기장 인쇄'))));
  hero.style.setProperty('--group-color', groupColor(group.id));

  container.append(
    hero,
    galleryWall(entries, { title: group.name, groupId: group.id }),
    el('details', { class: 'group-list-disclosure' },
      el('summary', {}, '목록으로 보기'),
      el('div', { class: 'group-bar' },
        el('p', { class: 'group-label' }, '공유한 일기'),
        el('div', { class: 'group-bar__tools' },
          search.element,
          viewToggle(view, (next) => { view = next; draw(); }))),
      listWrap));
}
