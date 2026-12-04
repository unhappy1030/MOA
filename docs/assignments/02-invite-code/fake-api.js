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
  { id: 'e1', title: '주말 산책', body: '공원에 함께 다녀왔어요. 나무가 노랗게 물들었어요.', created_at: '2026-11-26T06:07:00Z', author: { display_name: '주아' } },
  { id: 'e2', title: '따뜻한 저녁', body: '같이 밥을 먹고 오래 이야기했어요.', created_at: '2026-11-25T10:30:00Z', author: { display_name: '엄마' } },
  { id: 'e3', title: '오늘의 사진', body: '집에 오는 길에 본 하늘이 예뻤어요.', created_at: '2026-11-24T13:15:00Z', author: { display_name: '아빠' } },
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
