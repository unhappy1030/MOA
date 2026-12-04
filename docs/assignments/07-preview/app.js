// 이 파일은 고치지 않아요. 화면과 task.js 의 함수를 이어 주는 코드입니다.
import { getGroup, listGroupEntries } from './fake-api.js';
import { el, formatDate } from './ui.js';
import { buildPreview, attachPreview } from './task.js';

let openPreview = null; // 지금 떠 있는 미리보기

function hidePreview() {
  openPreview?.remove();
  openPreview = null;
}

// 그 행 아래에 미리보기를 띄운다
function showPreview(row, entry) {
  hidePreview();
  const preview = buildPreview(entry);
  if (!preview) { console.warn('buildPreview 가 아직 요소를 돌려주지 않아요.'); return; }
  row.append(preview);
  openPreview = preview;
}

// 제목 + 작성자·시각만 있는 간단한 행
function entryRow(entry) {
  const row = el('li', { class: 'entry-row' },
    el('span', { class: 'entry-title' }, entry.title),
    el('span', { class: 'entry-meta' }, `${entry.author?.display_name || '알 수 없음'} · ${formatDate(entry.created_at)}`));
  attachPreview(row, () => showPreview(row, entry), hidePreview);
  return row;
}

const app = document.getElementById('app');
app.className = 'group-page';
const [group, entries] = await Promise.all([getGroup('g1'), listGroupEntries('g1')]);
app.append(
  el('h1', {}, group.name),
  el('p', {}, '초대 코드: ', el('span', { class: 'code' }, group.invite_code)),
  el('p', { class: 'members' }, '멤버: ', group.members.map((m) => m.display_name).join(', ')),
  el('h2', {}, '공유된 글'),
  el('div', { class: 'feed' }, el('ul', { class: 'entry-list' }, entries.map(entryRow))));
