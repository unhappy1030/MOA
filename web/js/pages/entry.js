// 이 파일이 하는 일: 일기 한 편을 '종이 한 장'으로 보여준다. 들어올 때 접힌 윗부분이 3D로 펼쳐지고, 뒤로 갈 때는 다시 접힌다.
import { getEntry } from '../api/entries.js';
import { getSession, getMyProfile } from '../api/auth.js';
import { photoUrl } from '../api/photos.js';
import { emptyState } from '../components/emptyState.js';
import { el, formatShortDate, groupColor, showError } from '../ui.js';
import { nextEmoji, buildEmojiPicker, saveEmoji, buildMeta } from '../tasks/juah.js';
import { buildEditForm, saveEntry } from '../tasks/yeeun.js';

function formatEntryTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
}

function formatWeekday(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('ko-KR', { weekday: 'long' });
}

// 댓글·도장 영역(main-gpt 의 components/entrySocial.js). 파일이 없거나 실패해도 글은 그대로 보인다.
async function buildSocial(entry) {
  try {
    const [mod, session] = await Promise.all([import('../components/entrySocial.js'), getSession()]);
    if (!session) return null;
    const profile = await getMyProfile().catch(() => null);
    const me = { id: session.user.id, name: profile?.display_name || session.user.user_metadata?.display_name || '나' };
    const node = await mod.entrySocial(entry, { me });
    return node instanceof Node ? node : null;
  } catch (e) { return null; }
}

// 타임캡슐 띠 문구: '12월 25일 오전 9시에 그룹에 공개돼요 · D-16'
function sealText(openAt) {
  const when = openAt.toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric' });
  const days = Math.max(1, Math.ceil((openAt - new Date()) / 86400000));
  return `${when}에 그룹에 공개돼요 · D-${days}`;
}

const EMOJIS = ['😀', '🥰', '😢', '😡', '😴', '🎉', '📚', '☕'];
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function render(container, params) {
  container.className = 'entry-page';
  let entry = await getEntry(params.id);
  if (!entry) {
    container.append(emptyState({
      title: '글을 찾을 수 없어요.',
      body: '주소가 바뀌었거나 더 이상 볼 수 없는 글일 수 있어요.',
      action: el('a', { class: 'button-link', href: '#/' }, '피드로 돌아가기'),
    }));
    return;
  }

  // 아직 봉인 중인 글은 (읽을 수 있는) 작성자 본인뿐이다
  const openAt = entry.open_at ? new Date(entry.open_at) : null;
  const sealed = !!openAt && openAt > new Date();
  const social = sealed ? null : await buildSocial(entry);
  const session = await getSession().catch(() => null);
  const mine = !!session && !!entry.author_id && entry.author_id === session.user.id; // 내 글만 이모티콘·수정 가능

  const groups = Array.isArray(entry.groups) ? entry.groups.filter((group) => group?.id && group?.name) : [];
  const sharing = el('footer', { class: 'entry-article__sharing' },
    groups.length
      ? el('p', { class: 'entry-article__sharing-label' }, '공유된 그룹')
      : el('p', { class: 'entry-private' }, '나만 보기'),
    groups.length
      ? el('div', { class: 'entry-share-list' }, groups.map((group) => el('a', { class: 'entry-share-chip', style: `--dot:${groupColor(group.id)}`, href: `#/group/${encodeURIComponent(group.id)}` }, group.name)))
      : null);
  // 뒤로 갈 때: 종이를 접은 뒤(300ms) 이동한다. 움직임을 줄인 설정이면 바로 이동.
  let leaving = false;
  const leave = (go) => {
    if (leaving) return;
    leaving = true;
    if (reduceMotion()) return go();
    sheet.classList.add('is-folding');
    setTimeout(() => { if (container.isConnected) go(); }, 300);
  };
  const backLink = el('a', {
    class: 'entry-back',
    href: '#/',
    onclick: (event) => {
      event.preventDefault();
      leave(() => { if (history.length > 1) history.back(); else location.hash = '#/'; });
    },
  }, '← 피드로');
  const date = formatShortDate(entry.created_at);
  const weekday = formatWeekday(entry.created_at);
  const time = formatEntryTime(entry.created_at);

  // 본문은 문단(빈 줄로 나뉜 덩어리)마다 한 요소로 나눠서, 스크롤하며 차례로 나타나게 한다
  const lines = entry.body.split(/\n\s*\n/).filter((para) => para.trim()).map((para, i) => el('p', { class: 'entry-line', style: `--i:${Math.min(i, 10)}` }, para.replace(/^\n+|\n+$/g, '')));

  const status = el('div', { class: 'entry-status', 'aria-live': 'polite' }); // 이모티콘·수정 오류 자리

  // ── 과제 04 연결 (함수: nextEmoji, buildEmojiPicker, saveEmoji) ──
  // 내 글이면 제목 앞 이모티콘 자리를 눌러 고른다(같은 것을 다시 고르면 뗌). 남의 글은 이모티콘만 보여 준다.
  const emojiHolder = el('span', { class: 'entry-emoji-holder' });
  let picker = null;
  const closePicker = () => { picker?.remove(); picker = null; document.removeEventListener('click', onOutside, true); };
  function onOutside(e) { if (picker && !picker.contains(e.target) && !emojiHolder.contains(e.target)) closePicker(); }
  function drawEmoji() {
    closePicker();
    if (!mine) { emojiHolder.replaceChildren(...(entry.emoji ? [el('span', { class: 'entry-emoji', 'aria-label': '이모티콘' }, entry.emoji)] : [])); return; }
    emojiHolder.replaceChildren(el('button', {
      type: 'button', class: `entry-emoji entry-emoji--button${entry.emoji ? '' : ' is-empty'}`, 'aria-haspopup': 'true',
      'aria-label': entry.emoji ? '이모티콘 바꾸기' : '이모티콘 고르기',
      onclick: () => {
        if (picker) return closePicker();
        picker = el('div', { class: 'entry-emoji-pop' }, buildEmojiPicker(EMOJIS, async (picked) => {
          const next = nextEmoji(entry.emoji ?? null, picked);
          closePicker();
          showError(status, null);
          try {
            entry = await saveEmoji(entry, next);
            drawEmoji();
          } catch (err) { showError(status, err); }
        }));
        emojiHolder.append(picker);
        document.addEventListener('click', onOutside, true);
      },
    }, entry.emoji || '＋'));
  }
  drawEmoji();
  const titleEl = el('h1', { class: 'entry-article__title' }, emojiHolder, el('span', { class: 'entry-article__title-text' }, entry.title));
  window.addEventListener('hashchange', closePicker, { once: true });
  container.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePicker(); });

  // ── 과제 05 연결 (함수: buildEditForm, saveEntry) ──
  // [수정] 을 누르면 종이 안이 수정 폼으로 바뀐다. 저장하면 새로 불러와 다시 그리고, 취소하면 원래 종이로 돌아간다.
  const tools = el('div', { class: 'entry-tools' },
    el('button', { type: 'button', class: 'button-secondary', onclick: () => openEditor() }, '수정'));
  function openEditor() {
    closePicker();
    showError(status, null);
    const onSave = async (title, body) => {
      showError(form, null);
      try {
        await saveEntry(entry, title, body);
        container.replaceChildren();
        await render(container, params);
      } catch (err) { showError(form, err); }
    };
    const onCancel = () => paper.replaceChildren(flap, lower);
    const form = buildEditForm(entry, onSave, onCancel);
    paper.replaceChildren(el('div', { class: 'entry-edit' }, form));
    form.querySelector('input')?.focus();
  }

  const flap = el('div', { class: 'entry-flap', onanimationend: (e) => { e.currentTarget.style.willChange = 'auto'; } },
    el('div', { class: 'entry-flap__front' },
      // 신문 1면 날짜줄: 가는 선 위아래 + 모노 날짜·요일
      el('div', { class: 'entry-dateline' }, el('span', {}, `${date}${weekday ? ` ${weekday}` : ''}`), time ? el('span', {}, time) : null),
      el('div', { class: 'entry-head' },
        titleEl,
        // ── 과제 03 연결 (함수: buildMeta) ── 작성자 / 날짜 / 시각 세 줄 스택
        buildMeta(entry)),
      mine ? tools : null),
    el('div', { class: 'entry-flap__back', 'aria-hidden': 'true' }));
  // 사진: 폴라로이드처럼. 주소를 받아 오면 나타난다(실패하면 사진 없이).
  const photo = el('figure', { class: 'entry-photo', hidden: true });
  if (entry.photo_path) {
    photoUrl(entry.photo_path).then((url) => {
      // 캐시된 주소는 화면이 붙기 전에 바로 돌아올 수 있으므로 연결 여부는 보지 않는다. 사진은 이 화면의 figure 에만 붙고, 화면이 바뀌면 figure 째 버려진다.
      if (!url) return;
      photo.append(el('img', { src: url, alt: '일기에 붙인 사진', loading: 'lazy', decoding: 'async', onerror: () => photo.remove() }));
      photo.hidden = false;
    });
  }
  const lower = el('div', { class: 'entry-lower' },
    photo,
    el('div', { class: 'entry-article__body' }, lines),
    sharing);
  const paper = el('div', { class: 'entry-paper' }, flap, lower);
  const sheet = el('article', { class: 'entry-sheet' }, paper);

  // container.append 는 null 을 글자 'null' 로 넣으므로 비어 있는 것은 걸러서 붙인다
  container.append(...[
    backLink,
    status,
    sealed ? el('p', { class: 'entry-seal-band', role: 'status' }, el('span', { class: 'entry-seal-band__seal', 'aria-hidden': 'true' }, 'M'), sealText(openAt)) : null,
    sheet,
    social,
    el('a', { class: 'entry-return', href: '#/' }, '피드로 돌아가기'),
  ].filter(Boolean));
}
