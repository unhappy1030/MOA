// 이 파일은 고치지 않아요. 실제 앱의 같은 이름 함수(listMyEntries)를 흉내 낸 가짜 데이터입니다.
// 새로고침하면 처음 데이터로 돌아갑니다.
const wait = () => new Promise(r => setTimeout(r, 300));
const author = { display_name: '홍길동' };
const entries = [
  { id: 'e1', title: '오늘의 일기', body: '날씨가 좋았다.', created_at: '2026-11-26T06:07:00Z', author },
  { id: 'e2', title: '주말 산책', body: '한강을 따라 한 시간 걸었다.\n바람이 시원했다.', created_at: '2026-11-24T10:30:00Z', author },
  { id: 'e3', title: '비 오는 날', body: '커피를 마시며 책을 읽었다.', created_at: '2026-11-15T21:40:00Z', author },
];

export async function listMyEntries() {
  await wait();
  return entries.map(e => ({ ...e }));
}
