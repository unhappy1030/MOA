// 이 파일이 하는 일: 내 프로필 머리(이름과 한 줄 요약)와 내가 쓴 일기 목록을 보여 주는 화면. 글 목록이 먼저 보이도록 머리는 작게 둔다.
import { listMyEntries } from '../api/entries.js';
import { listMyGroups } from '../api/groups.js';
import { getMyProfile } from '../api/auth.js';
import { el, loadView, formatShortDate } from '../ui.js';
import { viewToggle } from '../components/viewToggle.js';
import { entryList } from '../components/entryList.js';

export async function render(container, params) {
  container.className = 'my-page';
  const [entries, groups, profile] = await Promise.all([
    listMyEntries(),
    listMyGroups(),
    getMyProfile().catch(() => null), // 프로필을 못 읽어도 화면은 보여 준다
  ]);

  let view = loadView();
  const listWrap = el('div', { class: 'my-entries' });
  const draw = () => listWrap.replaceChildren(entryList(entries, {
    view,
    showGroup: true,
    empty: { title: '아직 쓴 일기가 없어요.', body: '오늘의 이야기를 첫 일기로 남겨 보세요.', action: el('a', { class: 'button-link', href: '#/write' }, '첫 글 쓰기') },
  }));
  draw();

  const name = profile?.display_name || '나';
  // entries 는 최신순이라 맨 끝이 가장 오래된 글
  const since = entries.length ? formatShortDate(entries[entries.length - 1].created_at) : '';

  container.append(
    el('header', { class: 'my-head', 'data-reveal': '' },
      el('span', { class: 'my-avatar', 'aria-hidden': 'true' }, [...name][0]),
      el('div', { class: 'my-head__copy' },
        el('h1', { class: 'my-name' }, name),
        // 숫자·날짜만 모노로 한 줄 요약
        el('p', { class: 'my-summary' },
          '글 ', el('b', {}, entries.length), '편 · 그룹 ', el('b', {}, groups.length), '개',
          since ? [' · ', el('b', {}, since), '부터'] : null)),
      el('a', { class: 'button-link', href: '#/write' }, '새 일기 쓰기')),
    el('div', { class: 'my-bar' },
      el('h2', { class: 'my-label' }, '내가 쓴 일기'),
      viewToggle(view, (next) => { view = next; draw(); })),
    listWrap);
}
