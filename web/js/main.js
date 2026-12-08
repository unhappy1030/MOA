// 이 파일이 하는 일: 주소(#/...)에 맞는 화면을 그리는 라우터. 로그인 확인과 상단바(로그아웃)도 여기서 처리한다.
import { getSession, signOut } from './api/auth.js';
import { el, showError } from './ui.js';

const app = document.getElementById('app');
const topbar = document.getElementById('topbar');

// 경로 → 화면 파일. :id 같은 부분은 params 로 넘어간다.
const routes = {
  '/login': 'login',
  '/signup': 'signup',
  '/groups': 'groups',
  '/group/:id': 'group',
  '/write': 'write',
  '/my': 'my',
};
const publicPaths = ['/login', '/signup'];

// ── 과제 01: 글쓰기 + 버튼 (작성: 강주아) ──
function shouldShowWriteButton(path) {
  const hiddenPaths = ['/write', '/login', '/signup'];
  return !hiddenPaths.includes(path);
}

function buildWriteButton(onClick) {
  return el(
    'button',
    {
      type: 'button',
      class: 'write-fab',
      'aria-label': '글쓰기',
      onclick: onClick,
    },
    // [반영 수정] 명세서 표기에 맞춤
    '+ 글쓰기'
  );
}
// ── 과제 01 끝 ──

// ── 과제 06: 색감 테마 (작성: 김예은) ──
// 함수 1. 테마 이름('basic' 또는 'pastel')에 맞게 <html> 요소의 data-theme 속성을 바꿈.
function applyTheme(name) {
  if (name === 'pastel') {
    // 'pastel'이면 <html data-theme="pastel"> 속성을 붙여서 파스텔 색상을 적용.
    document.documentElement.dataset.theme = 'pastel';
  } else {
    // 'basic' 등 그 밖의 값이면 data-theme 속성을 지워서 기본(흑백) 색상으로 되돌림.
    document.documentElement.removeAttribute('data-theme');
  }
}

// 함수 2. 선택한 테마 이름을 브라우저의 localStorage에 저장.
function saveTheme(name) {
  // 명세서에 정해진 키 이름('moa-theme')으로 테마 이름을 저장.
  localStorage.setItem('moa-theme', name);
}

// 함수 3. localStorage에 저장된 테마 이름을 꺼내어 반환.
function loadTheme() {
  // 'moa-theme' 키로 저장된 값을 가져옴. (저장된 게 없으면 null이 나옴.)
  const saved = localStorage.getItem('moa-theme');

  // 꺼낸 값이 유효한 테마 이름('basic' 또는 'pastel')이면 그대로 반환.
  if (['basic', 'pastel'].includes(saved)) {
    return saved;
  }

  // 저장된 값이 없거나(null) 이상한 값('blue' 등)이면 기본값 'basic'을 반환.
  return 'basic';
}
// ── 과제 06 끝 ──

const writeButton = buildWriteButton(() => {
  location.hash = '#/write';
});
writeButton.hidden = true;
document.body.append(writeButton);

const themeButtons = document.querySelectorAll('#topbar .theme-btn');
function markThemePressed(name) {
  for (const button of themeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.name === name));
  }
}
for (const button of themeButtons) {
  button.addEventListener('click', () => {
    const name = button.dataset.name;
    applyTheme(name);
    try { saveTheme(name); } catch (e) { /* 저장소를 못 쓰는 브라우저(사생활 보호 모드 등)는 이번 방문에만 적용 */ }
    markThemePressed(name);
  });
}
let savedTheme = 'basic';
try { savedTheme = loadTheme(); } catch (e) { /* 저장소를 못 쓰면 기본 테마 */ }
applyTheme(savedTheme);
markThemePressed(savedTheme);

function matchRoute(path) {
  for (const pattern of Object.keys(routes)) {
    const names = [];
    const regex = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, n) => (names.push(n), '([^/]+)')) + '$');
    const m = path.match(regex);
    if (m) return { pattern, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

let seq = 0; // 화면 이동이 빠르게 겹칠 때 늦게 끝난 이전 화면이 덮어쓰지 않게 한다

async function route() {
  const mine = ++seq;
  const path = location.hash.slice(1) || '/groups';
  let session = null;
  try { session = await getSession(); } catch (e) { /* 세션을 못 읽으면 비로그인으로 본다 */ }
  if (mine !== seq) return;

  topbar.hidden = !session;
  writeButton.hidden = !session || !shouldShowWriteButton(path);
  const isPublic = publicPaths.includes(path);
  if (!session && !isPublic) { location.hash = '#/login'; return; }
  if (session && isPublic) { location.hash = '#/groups'; return; }

  const found = matchRoute(path);
  if (!found) { location.hash = session ? '#/groups' : '#/login'; return; }

  const container = el('div', {});
  try {
    const page = await import(`./pages/${routes[found.pattern]}.js`);
    await page.render(container, found.params);
  } catch (e) {
    showError(container, e);
  }
  if (mine !== seq) return;
  app.replaceChildren(container);
}

document.getElementById('logout-btn').addEventListener('click', async () => {
  try {
    await signOut();
    location.hash = '#/login';
    route();
  } catch (e) {
    showError(app, e);
  }
});

window.addEventListener('hashchange', route);
route();
