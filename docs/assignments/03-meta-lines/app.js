// 이 파일은 고치지 않아요. 화면과 task.js 의 함수를 이어 주는 코드입니다.
import { getGroup, listGroupEntries } from './fake-api.js';
import { el, entryCard } from './ui.js';
import { buildMeta } from './task.js';

const app = document.getElementById('app');
app.className = 'group-page';

const [group, entries] = await Promise.all([getGroup('g1'), listGroupEntries('g1')]);
const feed = el('div', { class: 'feed' });

for (const entry of entries) {
  const card = entryCard(entry);
  const currentMeta = card.querySelector('.meta');
  const newMeta = buildMeta(entry);
  if (!newMeta) {
    console.warn('buildMeta 가 아직 메타 요소를 돌려주지 않아요.');
  } else if (currentMeta) {
    currentMeta.replaceWith(newMeta);
  } else {
    console.warn('글 카드에서 기존 .meta 요소를 찾지 못했어요.');
  }
  feed.append(card);
}

app.append(
  el('h1', {}, group.name),
  el('p', {}, '초대 코드: ', el('span', { class: 'code' }, group.invite_code)),
  el('p', { class: 'members' }, '멤버: ', group.members.map(member => member.display_name).join(', ')),
  el('h2', {}, '공유된 글'),
  feed);
