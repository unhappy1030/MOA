// 이 파일이 하는 일: 글 배열을 갤러리 타일 또는 날짜가 구분된 목록 행으로 보여준다.
import { el, formatShortDate } from '../ui.js';
import { emptyState } from './emptyState.js';
import { entryRow } from './entryRow.js';
import { entryTile } from './entryTile.js';

function dateHeading(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const weekday = date.toLocaleDateString('ko-KR', { weekday: 'long' });
  return `${formatShortDate(iso)} — ${weekday}`;
}

export function entryList(entries, { view = 'gallery', showGroup = false, query = '', empty } = {}) {
  if (!entries.length) return emptyState(empty || { title: '아직 기록이 없어요.', body: '첫 일기를 남겨 보세요.' });

  if (view !== 'list') {
    return el('div', { class: 'entry-list entry-list--gallery entry-list--wall' }, entries.map((entry) => entryTile(entry, { showGroup, query })));
  }

  const rows = [];
  let lastDate = null;
  for (const entry of entries) {
    const date = formatShortDate(entry.created_at);
    if (date && date !== lastDate) {
      rows.push(el('p', { class: 'entry-list__date', 'data-reveal': '' }, dateHeading(entry.created_at)));
      lastDate = date;
    }
    rows.push(entryRow(entry, { showGroup, query }));
  }
  return el('div', { class: 'entry-list entry-list--list' }, rows);
}
