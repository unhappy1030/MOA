// 이 파일은 고치지 않아요. 화면과 task.js 의 함수를 이어 주는 코드입니다.
import { listMyEntries } from './fake-api.js';
import { el, entryCard } from './ui.js';
import { applyTheme, saveTheme, loadTheme } from './task.js';

const THEMES = [['basic', '기본'], ['pastel', '파스텔']];
const picker = document.querySelector('.theme-picker');

// 눌린 테마 버튼 표시만 바꾼다
function markPressed(name) {
  for (const btn of picker.children) btn.setAttribute('aria-pressed', String(btn.dataset.name === name));
}

// 테마를 고르는 버튼 두 개
for (const [name, label] of THEMES) {
  picker.append(el('button', {
    type: 'button', class: 'theme-btn', 'data-name': name,
    onclick: () => { applyTheme(name); saveTheme(name); markPressed(name); },
  }, label));
}

// 처음 열 때: 저장된 테마를 불러와 적용한다
const saved = loadTheme();
if (!saved) console.warn('loadTheme 이 아직 값을 돌려주지 않아요.');
applyTheme(saved);
markPressed(saved || 'basic');

const app = document.getElementById('app');
app.className = 'my-page';
const feed = el('div', { class: 'feed' });
app.append(el('h1', {}, '내 일기'), feed);
feed.append(...(await listMyEntries()).map(entryCard));
