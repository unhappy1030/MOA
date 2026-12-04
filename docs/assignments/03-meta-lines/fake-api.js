// 이 파일은 고치지 않아요. 실제 그룹 api 와 같은 모양의 가짜 데이터를 제공합니다.
// 새로고침하면 처음 데이터로 돌아갑니다.
const wait = () => new Promise(resolve => setTimeout(resolve, 300));

const group = {
  id: 'g1',
  name: '가족',
  invite_code: 'K7Q2M9',
  members: [
    { display_name: '주아' },
    { display_name: '엄마' },
    { display_name: '아빠' },
  ],
};

const entries = [
  { id: 'e1', title: '아침 산책', body: '공원에 아침 햇살이 따뜻하게 비쳤어요.', created_at: '2026-11-26T00:23:00Z', author: { display_name: 'jooah' } },
  { id: 'e2', title: '점심 메뉴', body: '오랜만에 가족과 국수를 먹었어요.', created_at: '2026-11-25T07:40:00Z', author: { display_name: '엄마' } },
  { id: 'e3', title: '퇴근길 하늘', body: '노을이 예뻐서 사진을 찍었어요.', created_at: '2026-11-24T14:05:00Z', author: { display_name: '아빠' } },
  { id: 'e4', title: '새로 읽은 책', body: '마음에 남는 문장이 많았어요.', created_at: '2026-11-23T22:00:00Z', author: { display_name: '주아' } },
];

export async function getGroup(id) {
  await wait();
  if (id !== group.id) throw new Error('그룹을 찾을 수 없어요.');
  return { ...group, members: group.members.map(member => ({ ...member })) };
}

export async function listGroupEntries(groupId) {
  await wait();
  if (groupId !== group.id) return [];
  return entries.map(entry => ({ ...entry, author: { ...entry.author } }));
}
