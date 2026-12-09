// 이 파일이 하는 일: 해시 경로, 로그인 상태, 공통 내비게이션과 화면 전환을 관리한다.
import { getSession, signOut } from './api/auth.js';
import { emptyState } from './components/emptyState.js';
import { el, showError } from './ui.js';
import { buildWriteButton, shouldShowWriteButton } from './tasks/juah.js';
import { applyTheme, loadTheme, saveTheme } from './tasks/yeeun.js';

const app = document.getElementById('app');
const topbar = document.getElementById('topbar');
const progress = document.getElementById('route-progress');
const menuToggle = document.getElementById('menu-toggle');
const menuSheet = document.getElementById('menu-sheet');
const menuClose = document.getElementById('menu-close');
const menuLogout = document.getElementById('menu-logout');

const routes = [
  { path: '/', page: 'feed', title: '오늘의 기록', requiresSession: true, nav: 'feed' },
  { path: '/groups', page: 'groups', title: '그룹', requiresSession: true, nav: 'groups' },
  { path: '/group/:id', page: 'group', title: '그룹', requiresSession: true, nav: 'groups' },
  { path: '/entry/:id', page: 'entry', title: '글 상세', requiresSession: true, nav: 'feed' },
  { path: '/write', page: 'write', title: '글쓰기', requiresSession: true, nav: 'write' },
  { path: '/my', page: 'my', title: '내 일기', requiresSession: true, nav: 'my' },
  { path: '/archive', page: 'archive', title: '기록 달력', requiresSession: true, nav: 'archive' },
  { path: '/about', page: 'about', title: '소개', requiresSession: false, nav: 'about' },
  { path: '/login', page: 'login', title: '로그인', requiresSession: false, authScreen: true },
  { path: '/signup', page: 'signup', title: '회원가입', requiresSession: false, authScreen: true },
];

let renderVersion = 0;

// ── 과제 01 연결: 오른쪽 아래 '+ 글쓰기' 버튼 (함수: 강주아, js/tasks/juah.js) ──
const writeButton = buildWriteButton(() => { location.hash = '#/write'; });
writeButton.hidden = true;
document.body.append(writeButton);

// ── 과제 06 연결: 상단 바 색 점 두 개로 기본/파스텔 테마 (함수: 김예은, js/tasks/yeeun.js) ──
const themeButtons = document.querySelectorAll('.theme-btn');
function markTheme(name) {
  for (const button of themeButtons) button.setAttribute('aria-pressed', String(button.dataset.name === name));
}
for (const button of themeButtons) {
  button.addEventListener('click', () => {
    applyTheme(button.dataset.name);
    try { saveTheme(button.dataset.name); } catch { /* 저장소를 못 쓰면 이번 방문에만 적용 */ }
    markTheme(button.dataset.name);
  });
}
let startTheme = 'basic';
try { startTheme = loadTheme(); } catch { /* 저장소를 못 쓰면 기본 */ }
applyTheme(startTheme);
markTheme(startTheme);

function normalizePath(path) {
  if (!path) return '/';
  const withoutTrailingSlash = path.replace(/\/+$/, '');
  return withoutTrailingSlash || '/';
}

function matchRoute(path) {
  for (const route of routes) {
    const names = [];
    const pattern = route.path.replace(/:([\w]+)/g, (_, name) => {
      names.push(name);
      return '([^/]+)';
    });
    const match = path.match(new RegExp(`^${pattern}$`));
    if (!match) continue;

    let params;
    try {
      params = Object.fromEntries(names.map((name, index) => [name, decodeURIComponent(match[index + 1])]));
    } catch {
      return { path, page: 'notfound', title: '페이지를 찾을 수 없어요', requiresSession: false, params: {} };
    }

    return { ...route, params };
  }

  return { path, page: 'notfound', title: '페이지를 찾을 수 없어요', requiresSession: false, params: {} };
}

function setCurrentNavigation(activeRoute) {
  const active = activeRoute.nav;
  for (const link of document.querySelectorAll('[data-route]')) {
    if (link.dataset.route === active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function showLoading() {
  progress.hidden = false;
  document.body.classList.add('is-loading');
  app.replaceChildren(
    el('div', { class: 'route-loading', role: 'status', 'aria-live': 'polite' },
      el('p', { class: 'route-loading__label' }, '불러오는 중…'),
      el('div', { class: 'route-loading__line', 'aria-hidden': 'true' }))
  );
}

function hideLoading() {
  progress.hidden = true;
  document.body.classList.remove('is-loading');
}

function disposePage(root) {
  for (const component of root.querySelectorAll('.clothesline, .gallery-wall')) component.destroy?.();
}

function closeMenu(restoreFocus = false) {
  if (menuSheet.open) menuSheet.close();
  document.body.classList.remove('menu-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  if (restoreFocus) menuToggle.focus({ preventScroll: true });
}

function openMenu() {
  if (!menuSheet.open) menuSheet.showModal();
  document.body.classList.add('menu-open');
  menuToggle.setAttribute('aria-expanded', 'true');
  menuSheet.querySelector('.menu-sheet__links a')?.focus({ preventScroll: true });
}

function updateScrollState() {
  document.body.classList.toggle('is-scrolled', window.scrollY > 24);
}

async function route() {
  const mine = ++renderVersion;
  // '#/write?q=3' 처럼 ? 뒤 값은 params.query(URLSearchParams)로 넘긴다.
  const [rawPath, rawQuery = ''] = location.hash.slice(1).split('?');
  const path = normalizePath(rawPath);
  const found = matchRoute(path);
  found.params = { ...found.params, query: new URLSearchParams(rawQuery) };
  document.title = `${found.title} — MOA`;
  document.body.classList.toggle('is-auth', Boolean(found.authScreen));
  disposePage(app);
  showLoading();

  let session = null;
  try {
    session = await getSession();
  } catch {
    session = null;
  }
  if (mine !== renderVersion) return;

  if (found.requiresSession && !session) {
    location.hash = '#/login';
    hideLoading();
    return;
  }
  if (found.authScreen && session) {
    location.hash = '#/';
    hideLoading();
    return;
  }

  topbar.hidden = !session || found.authScreen;
  writeButton.hidden = !session || !shouldShowWriteButton(path);
  document.body.classList.toggle('nav-hidden', topbar.hidden);
  setCurrentNavigation(found);
  closeMenu();

  const container = el('div', { class: 'page-view' });
  try {
    const page = await import(`./pages/${found.page}.js`);
    await page.render(container, found.params);
  } catch (error) {
    container.replaceChildren(emptyState({
      title: '화면을 불러오지 못했어요.',
      body: error?.message || '잠시 후 다시 시도해 주세요.',
      action: [
        el('button', { class: 'button-link button-link--ghost', type: 'button', onclick: route }, '다시 시도'),
        el('a', { class: 'button-link', href: '#/' }, '피드로'),
      ],
    }));
  }
  if (mine !== renderVersion) {
    disposePage(container);
    return;
  }

  window.scrollTo(0, 0);
  app.replaceChildren(container);
  app.classList.remove('page-enter');
  void app.offsetWidth;
  app.classList.add('page-enter');
  app.focus({ preventScroll: true });
  hideLoading();
}

document.body.classList.add('js-ready');
window.addEventListener('scroll', updateScrollState, { passive: true });
updateScrollState();

menuToggle.addEventListener('click', openMenu);
menuClose.addEventListener('click', () => closeMenu(true));
menuSheet.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeMenu(true);
});
menuSheet.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => closeMenu());
});

async function logout() {
  closeMenu();
  try {
    await signOut();
    location.hash = '#/login';
  } catch (error) {
    showError(app, error);
  }
}

document.getElementById('logout-btn').addEventListener('click', logout);
menuLogout.addEventListener('click', logout);

window.addEventListener('hashchange', route);
route();
