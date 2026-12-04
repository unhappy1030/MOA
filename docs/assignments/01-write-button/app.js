// 이 파일은 고치지 않아요. 화면과 task.js 의 함수를 이어 주는 코드입니다.
import { getPageContent } from './fake-api.js';
import { el } from './ui.js';
import { buildWriteButton, shouldShowWriteButton } from './task.js';

const app = document.getElementById('app');
const pageClasses = { '/groups': 'groups-page', '/my': 'my-page', '/write': 'write-page' };
let renderVersion = 0;

const writeButton = buildWriteButton(() => {
  location.hash = '#/write';
});
if (writeButton === undefined) {
  console.warn('buildWriteButton 이 아직 버튼을 돌려주지 않아요.');
} else {
  document.body.append(writeButton);
}

async function renderPage() {
  const requestedPath = location.hash.slice(1) || '/groups';
  const path = pageClasses[requestedPath] ? requestedPath : '/groups';
  const version = ++renderVersion;
  const shouldShow = shouldShowWriteButton(path);

  if (shouldShow === undefined) {
    console.warn('shouldShowWriteButton 이 아직 true 또는 false 를 돌려주지 않아요.');
  }
  if (writeButton !== undefined) {
    if (shouldShow === undefined) {
      writeButton.hidden = true;
    } else {
      writeButton.hidden = !shouldShow;
    }
  }

  app.className = `demo-page ${pageClasses[path]}`;
  app.replaceChildren(el('p', { class: 'loading' }, '화면을 불러오는 중이에요.'));
  const page = await getPageContent(path);
  if (version !== renderVersion) return;
  app.replaceChildren(el('h1', {}, page.title), el('p', { class: 'description' }, page.body));
}

window.addEventListener('hashchange', renderPage);
renderPage();
