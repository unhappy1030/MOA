// 이 파일은 고치지 않아요. 연습 화면에 보여 줄 가짜 문구를 제공합니다.
// 새로고침하면 가짜 데이터가 처음 상태로 돌아갑니다.
const wait = () => new Promise(resolve => setTimeout(resolve, 300));

const pages = {
  '/groups': { title: '내 그룹', body: '가족 그룹에서 오늘의 일기를 함께 나눠 보세요.' },
  '/my': { title: '내 일기', body: '내가 쓴 일기가 여기에 보여요.' },
  '/write': { title: '글쓰기', body: '새 일기를 쓰는 화면이에요. 이 연습 페이지에서는 저장하지 않아요.' },
};

export async function getPageContent(path) {
  await wait();
  return { ...(pages[path] || pages['/groups']) };
}
