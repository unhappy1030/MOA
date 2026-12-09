// 이 파일이 하는 일: 피드와 목록에서 쓰는 세리프 글 타일 링크를 만든다.
import { el, formatShortDate, groupColor } from '../ui.js';
import { highlightedText } from './highlightText.js';
import { attachEntryPhoto } from './entryPhoto.js';
import { buildMeta } from '../tasks/juah.js';

export function entryTile(entry, { showGroup = false, query = '' } = {}) {
  const groups = Array.isArray(entry.groups) ? entry.groups.map((group) => group.name).filter(Boolean) : [];
  const groupLine = showGroup ? (groups.length ? groups.join(' / ') : '나만 보기') : '';

  const isSealed = entry.open_at && new Date(entry.open_at).getTime() > Date.now();
  const tile = el('a', {
    class: `entry-tile${isSealed ? ' entry-tile--sealed' : ''}`,
    href: `#/entry/${encodeURIComponent(entry.id)}`,
    'data-reveal': '',
  },
  el('span', { class: 'entry-tile__stripe', 'aria-hidden': 'true' }),
  isSealed ? el('span', { class: 'entry-tile__seal-label' }, '봉인된 편지') : null,
  el('p', { class: 'entry-tile__meta' }, formatShortDate(entry.created_at)),
  el('h2', { class: 'entry-tile__title' },
    // ── 과제 04 연결 (함수: entryTile) ──
    !isSealed && entry.emoji ? el('span', { class: 'entry-emoji', 'aria-hidden': 'true' }, entry.emoji) : null,
    ...highlightedText(isSealed ? '봉인된 편지' : entry.title, query)),
  isSealed
    ? el('p', { class: 'entry-tile__sealed-date' }, `${new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' }).format(new Date(entry.open_at))}에 열려요`)
  : el('p', { class: 'entry-tile__excerpt' }, ...highlightedText(entry.body, query)),
  el('div', { class: 'entry-tile__footer' },
    // ── 과제 03 연결 (함수: buildMeta) ──
    buildMeta(entry),
    groupLine ? el('span', {}, groupLine) : null));
  const groupId = entry.groups?.[0]?.id;
  tile.style.setProperty('--group-color', groupId == null ? 'var(--line)' : groupColor(groupId));
  attachEntryPhoto(entry, tile, 'entry-tile__photo');
  return tile;
}
