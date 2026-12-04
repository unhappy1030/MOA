// 이 파일은 고치지 않아요. 화면과 task.js 의 함수를 이어 주는 코드입니다.
import { getGroup, listGroupEntries } from './fake-api.js';
import { el, entryCard } from './ui.js';
import { buildInviteBadge, copyInviteCode } from './task.js';

const app = document.getElementById('app');
app.className = 'group-page';

const [group, entries] = await Promise.all([getGroup('g1'), listGroupEntries('g1')]);
const copyInviteCodeWithWarning = async code => {
  const result = await copyInviteCode(code);
  if (result === undefined) console.warn('copyInviteCode 가 아직 true 또는 false 를 돌려주지 않아요.');
  return result;
};
const inviteBadge = buildInviteBadge(group.invite_code, copyInviteCodeWithWarning);
if (inviteBadge === undefined) {
  console.warn('buildInviteBadge 가 아직 초대 코드 요소를 돌려주지 않아요.');
}

const sidebar = el('aside', { class: 'group-sidebar' },
  inviteBadge,
  el('p', { class: 'members' }, '멤버: ', group.members.map(member => member.display_name).join(', ')));
const feed = entries.length
  ? entries.map(entryCard)
  : el('p', { class: 'empty' }, '아직 공유된 글이 없어요.');

app.append(
  el('h1', {}, group.name),
  sidebar,
  el('h2', {}, '공유된 글'),
  el('div', { class: 'feed' }, feed));
