// 이 파일은 고치지 않아요. 실제 내 일기 api 와 같은 모양의 가짜 데이터를 제공합니다.
// 새로고침하면 처음 데이터로 돌아갑니다.
const wait = () => new Promise(resolve => setTimeout(resolve, 300));
const author = { display_name: '주아' };

const entries = [
  { id: 'e1', title: '오늘의 산책', body: '공원을 천천히 걸으며 나뭇잎 색이 바뀐 걸 봤어요.', emoji: '😀', created_at: '2026-11-26T06:07:00Z', author },
  { id: 'e2', title: '친구와 만난 날', body: '오랜만에 만나서 맛있는 저녁을 먹고 이야기를 나눴어요.', emoji: '🥰', created_at: '2026-11-24T10:30:00Z', author },
  { id: 'e3', title: '조금 지친 하루', body: '할 일이 많았지만 하나씩 끝내서 마음이 놓였어요.', emoji: null, created_at: '2026-11-20T13:15:00Z', author },
  { id: 'e4', title: '새로 읽은 책', body: '마음에 남는 문장이 많아 천천히 읽고 있어요.', emoji: '📚', created_at: '2026-11-15T21:40:00Z', author },
];

export async function listMyEntries() {
  await wait();
  return entries.map(entry => ({ ...entry, author: { ...entry.author } }));
}

export async function updateEntryEmoji({ id, emoji }) {
  await wait();
  const entry = entries.find(item => item.id === id);
  if (!entry) throw new Error('글을 찾을 수 없어요.');
  entry.emoji = emoji;
}
