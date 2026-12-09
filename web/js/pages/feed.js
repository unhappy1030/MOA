// 이 파일이 하는 일: 내가 읽을 수 있는 글을 모아 그룹별로 거르는 첫 화면을 보여준다.
import { listFeed, listMyEntries, listSealed } from '../api/entries.js';
import { listMyGroups } from '../api/groups.js';
import { entryList } from '../components/entryList.js';
import { clothesline } from '../components/clothesline.js';
import { viewToggle } from '../components/viewToggle.js';
import { searchBox } from '../components/searchBox.js';
import { matchesEntryQuery, normalizeSearchText } from '../components/highlightText.js';
import { todayQuestion } from '../data/questions.js';
import { sealedLetters } from '../components/sealedLetters.js';
import { el, formatShortDate, groupColor, loadView } from '../ui.js';

function recentPaper(entry, index) {
  const groupId = entry.groups?.[0]?.id;
  const paper = el('article', { class: `feed-hero__paper feed-hero__paper--${index + 1}` },
    el('a', { class: 'feed-hero__paper-link', href: `#/entry/${encodeURIComponent(entry.id)}` },
      el('span', { class: 'feed-hero__paper-stripe', 'aria-hidden': 'true' }),
      el('p', { class: 'feed-hero__paper-date' }, formatShortDate(entry.created_at)),
      el('h2', { class: 'feed-hero__paper-title' }, entry.title || '제목 없는 일기'),
      el('p', { class: 'feed-hero__paper-excerpt' }, entry.body || ''),
      el('p', { class: 'feed-hero__paper-author' }, entry.author?.display_name || '알 수 없음')));
  paper.style.setProperty('--group-color', groupId == null ? 'var(--line)' : groupColor(groupId));
  return paper;
}

function entriesForGroup(entries, groupId) {
  if (groupId === 'all') return entries;
  return entries.filter((entry) => entry.groups?.some((group) => String(group.id) === String(groupId)));
}

export async function render(container) {
  container.className = 'feed-page';
  const [entries, myEntries, groups, sealed] = await Promise.all([listFeed(), listMyEntries(), listMyGroups(), listSealed()]);
  const ownSealed = myEntries.filter((entry) => entry.open_at && new Date(entry.open_at).getTime() > Date.now());

  let view = loadView();
  let activeGroup = 'all';
  let searchQuery = '';
  let currentLine = null;
  const lineMount = el('div', { class: 'feed-clothesline' });
  const results = el('div', { class: 'feed-results', 'aria-live': 'polite' });

  function emptyForActiveGroup() {
    return activeGroup === 'all'
      ? {
          title: '아직 함께 쓴 일기가 없어요.',
          body: '마음에 남은 하루를 그룹에 모아 보세요.',
          action: [
            el('a', { class: 'button-link', href: '#/groups' }, '그룹 만들기·참여'),
            el('a', { class: 'button-link button-link--ghost', href: '#/write' }, '첫 글 쓰기'),
          ],
        }
      : {
          title: '이 그룹에는 아직 기록이 없어요.',
          body: '다른 그룹을 고르거나 첫 일기를 남겨 보세요.',
          action: el('button', { type: 'button', class: 'button-secondary', onclick: () => selectGroup('all') }, '전체 보기'),
        };
  }

  function renderList() {
    const groupEntries = entriesForGroup(entries, activeGroup);
    const filteredEntries = groupEntries.filter((entry) => matchesEntryQuery(entry, searchQuery));
    search.setCount(filteredEntries.length, Boolean(normalizeSearchText(searchQuery)));
    results.replaceChildren(entryList(filteredEntries, {
      view,
      showGroup: true,
      query: searchQuery,
      empty: normalizeSearchText(searchQuery)
        ? { title: '검색 결과가 없어요.', body: '다른 단어로 찾아보세요.' }
        : emptyForActiveGroup(),
    }));
  }

  function renderResults() {
    const filteredEntries = entriesForGroup(entries, activeGroup);
    currentLine?.destroy?.();
    currentLine = clothesline(filteredEntries.slice(0, 12));
    lineMount.replaceChildren(currentLine);
    renderList();
  }

  function selectGroup(groupId) {
    activeGroup = groupId;
    for (const filter of filters.querySelectorAll('button')) {
      filter.setAttribute('aria-pressed', String(filter.dataset.groupId === groupId));
    }
    renderResults();
  }

  const filters = el('nav', { class: 'feed-filters', role: 'group', 'aria-label': '그룹별 일기 필터', 'data-reveal': '' });
  const filterChoices = [{ id: 'all', name: '전체' }, ...groups.map(({ id, name }) => ({ id: String(id), name }))];
  for (const group of filterChoices) {
    const filter = el('button', {
      type: 'button',
      class: 'feed-filter',
      'aria-pressed': String(group.id === activeGroup),
      'data-group-id': group.id,
      onclick: () => selectGroup(group.id),
    }, group.name);
    filter.style.setProperty('--filter-color', group.id === 'all' ? 'var(--accent)' : groupColor(group.id));
    filters.append(filter);
  }

  const toggle = viewToggle(view, (nextView) => {
    view = nextView;
    renderList();
  });
  const search = searchBox((value) => {
    searchQuery = value;
    renderList();
  });
  const question = todayQuestion();
  const letterSection = sealedLetters(sealed, ownSealed);
  const allRecords = el('section', { class: 'feed-all-records' },
    el('header', { class: 'feed-all-records__heading' },
      el('div', {},
        el('p', { class: 'feed-all-records__eyebrow' }, '모아 둔 일기'),
        el('h2', { class: 'feed-all-records__title' }, '모든 기록')),
      el('div', { class: 'feed-all-records__actions' }, search.element, toggle)),
    results);

  container.append(
    el('header', { class: 'feed-hero' },
      el('div', { class: 'feed-hero__copy' },
        el('p', { class: 'feed-hero__date' }, formatShortDate(new Date().toISOString())),
        el('h1', { class: 'feed-hero__title' },
          el('span', { class: 'feed-hero__title-phrase' }, '오늘도 ', el('em', {}, '함께')),
          ' 적어요'),
        el('p', { class: 'feed-hero__lead' }, '서로의 하루를 나누고, 마음에 남겨요.')),
      el('div', { class: 'feed-hero__papers', role: 'group', 'aria-label': '최근 일기' }, entries.slice(0, 3).map(recentPaper))),
    el('aside', { class: 'feed-question', 'aria-labelledby': 'feed-question-title' },
      el('div', { class: 'feed-question__paper' },
        el('p', { class: 'feed-question__eyebrow', id: 'feed-question-title' }, '오늘의 질문'),
        el('p', { class: 'feed-question__text' }, question.text),
        el('a', { class: 'feed-question__action', href: `#/write?q=${question.id}` }, '이 질문으로 쓰기 ', el('span', { 'aria-hidden': 'true' }, '→')))),
    filters,
    ...(letterSection ? [letterSection] : []),
    lineMount,
    allRecords);
  renderResults();
}
