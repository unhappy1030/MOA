// 이 파일이 하는 일: 로그인 화면. 성공하면 피드로 이동한다.
import { signIn } from '../api/auth.js';
import { el, showError } from '../ui.js';

export async function render(container, params) {
  const email = el('input', { id: 'login-email', type: 'email', required: true, autocomplete: 'email' });
  const password = el('input', { id: 'login-password', type: 'password', required: true, autocomplete: 'current-password' });
  const button = el('button', { type: 'submit' }, '로그인');
  const panel = el('section', { class: 'auth-panel', 'aria-labelledby': 'login-title' });

  const form = el('form', {
    onsubmit: async (event) => {
      event.preventDefault();
      showError(panel, null);
      button.disabled = true;
      button.textContent = '로그인 중…';
      try {
        await signIn({ email: email.value.trim(), password: password.value });
        location.hash = '#/';
      } catch (error) {
        showError(panel, error);
        button.disabled = false;
        button.textContent = '로그인';
      }
    },
  },
    el('div', { class: 'auth-field' }, el('label', { for: 'login-email' }, '이메일'), email),
    el('div', { class: 'auth-field' }, el('label', { for: 'login-password' }, '비밀번호'), password),
    button);

  panel.append(
    el('p', { class: 'auth-eyebrow' }, '다시 만나요'),
    el('h1', { id: 'login-title' }, '로그인'),
    el('p', { class: 'auth-lead' }, '오늘의 기록을 이어 가요.'),
    form,
    el('p', { class: 'auth-switch' }, '아직 계정이 없나요? ', el('a', { href: '#/signup' }, '회원가입')),
  );

  container.className = 'auth-page login-page';
  container.append(
    el('section', { class: 'auth-poster', 'aria-label': 'MOA 소개' },
      el('img', { class: 'auth-poster__image', src: 'assets/photos/papers-stack.jpg', alt: '', width: '1400', height: '2100', decoding: 'async' }),
      el('div', { class: 'auth-poster-top' },
        el('a', { class: 'auth-wordmark', href: '#/about', 'aria-label': 'MOA 소개' }, 'MOA', el('span', {}, '.'))),
      el('div', { class: 'auth-poster-bottom' },
        el('p', { class: 'auth-tagline' }, '함께 쓰고,', el('br'), '함께 모으는 일기.'),
        el('p', { class: 'auth-poster-meta' }, '오늘의 기록을 함께 모아요.'))),
    panel,
  );
}
