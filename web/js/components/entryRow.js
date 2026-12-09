// 이 파일이 하는 일: 날짜·제목·그룹·작성자를 한 줄에 놓은 글 링크를 만든다.
import { el, formatShortDate, groupColor } from '../ui.js';
import { highlightedText } from './highlightText.js';

export function entryRow(entry, { showGroup = false, query = '' } = {}) {
  const author = entry.author?.display_name || '알 수 없음';
  const groups = Array.isArray(entry.groups) ? entry.groups.map((group) => group.name).filter(Boolean) : [];
  const groupLine = showGroup ? (groups.length ? groups.join(' / ') : '나만 보기') : '';

  const isSealed = entry.open_at && new Date(entry.open_at).getTime() > Date.now();
  const row = el('a', {
    class: `entry-row${showGroup ? '' : ' entry-row--without-group'}${isSealed ? ' entry-row--sealed' : ''}`,
    href: `#/entry/${encodeURIComponent(entry.id)}`,
    'data-reveal': '',
  },
  el('span', { class: 'entry-row__stripe', 'aria-hidden': 'true' }),
  el('time', { class: 'entry-row__date', datetime: entry.created_at }, formatShortDate(entry.created_at)),
  isSealed
    ? el('span', { class: 'entry-row__title' },
      '봉인된 편지',
      el('span', { class: 'entry-row__sealed-date' }, `${new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' }).format(new Date(entry.open_at))}에 열려요`))
    : el('span', { class: 'entry-row__title' },
      // ── 과제 04 연결 (함수: entryRow) ──
      entry.emoji ? el('span', { class: 'entry-emoji', 'aria-hidden': 'true' }, entry.emoji) : null,
      ...highlightedText(entry.title, query)),
  showGroup ? el('span', { class: 'entry-row__group' }, groupLine) : null,
  el('span', { class: 'entry-row__author' }, author),
  el('span', { class: 'entry-row__arrow', 'aria-hidden': 'true' }, '→'));
  const groupId = entry.groups?.[0]?.id;
  row.style.setProperty('--group-color', groupId == null ? 'var(--line)' : groupColor(groupId));
  return row;
}
