// 이 파일은 고치지 않아요. 실제 앱의 같은 이름 함수(getGroup, listGroupEntries)를 흉내 낸 가짜 데이터입니다.
// 새로고침하면 처음 데이터로 돌아갑니다.
const wait = () => new Promise(r => setTimeout(r, 300));
const hong = { display_name: '홍길동' };
const kim = { display_name: '김영희' };
const group = { id: 'g1', name: '우리 가족', invite_code: 'K7M2QX', members: [hong, kim] };
const entries = [
  { id: 'e1', title: '오늘의 일기', body: '날씨가 좋았다.', created_at: '2026-11-26T06:07:00Z', author: hong },
  { id: 'e2', title: '주말 산책', body: '한강을 따라 한 시간 걸었다.\n바람이 시원했다.', created_at: '2026-11-24T10:30:00Z', author: kim },
  { id: 'e3', title: '새로 배운 것', body: '오늘은 자바스크립트로 이벤트를 연결하는 방법을 배웠다. 마우스를 올렸을 때, 눌렀을 때, 손가락으로 길게 눌렀을 때 서로 다른 일이 일어나게 만들 수 있다는 게 신기했다. 아직 어렵지만 하나씩 해 보니 조금씩 보인다.', created_at: '2026-11-20T13:15:00Z', author: hong },
  { id: 'e4', title: '비 오는 날', body: '커피를 마시며 책을 읽었다.', created_at: '2026-11-15T21:40:00Z', author: kim },
  { id: 'e5', title: '가족 여행 계획', body: '다음 달에 어디로 갈지 이야기했다.\n\n  바다가 보이는 곳이면 좋겠다는 의견이 많았다. 숙소는 조용한 곳으로 하고, 둘째 날에는 근처 시장에 가서 신선한 해산물을 먹기로 했다. 운전은 번갈아 하기로 했고, 간식은 각자 한 가지씩 챙겨 오기로 했다.', created_at: '2026-11-10T09:00:00Z', author: hong },
];

export async function getGroup(id) {
  await wait();
  return { ...group };
}

export async function listGroupEntries(groupId) {
  await wait();
  return entries.map(e => ({ ...e }));
}
