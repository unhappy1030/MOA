// 이 파일이 하는 일: 회원가입 화면과 가입 결과에 맞는 다음 단계를 보여준다.
import { signUp } from '../api/auth.js';
import { el, showError } from '../ui.js';

export async function render(container, params) {
  const name = el('input', { id: 'signup-name', type: 'text', required: true, maxlength: 20, autocomplete: 'nickname', 'aria-describedby': 'signup-name-hint' });
  const email = el('input', { id: 'signup-email', type: 'email', required: true, autocomplete: 'email' });
  const password = el('input', { id: 'signup-password', type: 'password', required: true, minlength: 6, autocomplete: 'new-password', 'aria-describedby': 'signup-password-hint' });
  const button = el('button', { type: 'submit' }, '가입하기');
  const status = el('p', { class: 'auth-success', role: 'status', hidden: true });
  const panel = el('section', { class: 'auth-panel', 'aria-labelledby': 'signup-title' });

  const form = el('form', {
    onsubmit: async (event) => {
      event.preventDefault();
      showError(panel, null);
      const displayName = name.value.trim();
      if (!displayName || displayName.length > 20) {
        showError(panel, '표시 이름은 1~20자로 입력해 주세요.');
        name.focus();
        return;
      }
      if (password.value.length < 6) {
        showError(panel, '비밀번호는 6자 이상이어야 해요.');
        password.focus();
        return;
      }
      button.disabled = true;
      button.textContent = '가입 중…';
      try {
        const result = await signUp({ email: email.value.trim(), password: password.value, displayName });
        if (result.session) {
          location.hash = '#/';
          return;
        }
        form.hidden = true;
        status.textContent = '확인 메일을 보냈어요. 이메일을 확인한 뒤 로그인해 주세요.';
        status.hidden = false;
      } catch (error) {
        showError(panel, error);
        button.disabled = false;
        button.textContent = '가입하기';
      }
    },
  },
    el('div', { class: 'auth-field' }, el('label', { for: 'signup-name' }, '표시 이름'), name, el('p', { id: 'signup-name-hint', class: 'auth-hint' }, '1~20자로 적어 주세요.')),
    el('div', { class: 'auth-field' }, el('label', { for: 'signup-email' }, '이메일'), email),
    el('div', { class: 'auth-field' }, el('label', { for: 'signup-password' }, '비밀번호'), password, el('p', { id: 'signup-password-hint', class: 'auth-hint' }, '6자 이상으로 적어 주세요.')),
    button);

  panel.append(
    el('p', { class: 'auth-eyebrow' }, '처음 만나요'),
    el('h1', { id: 'signup-title' }, '회원가입'),
    el('p', { class: 'auth-lead' }, '함께할 기록의 첫 장을 열어요.'),
    form,
    status,
    el('p', { class: 'auth-switch' }, '이미 계정이 있나요? ', el('a', { href: '#/login' }, '로그인')),
  );

  container.className = 'auth-page signup-page';
  container.append(
    el('section', { class: 'auth-poster', 'aria-label': 'MOA 소개' },
      el('img', { class: 'auth-poster__image', src: 'assets/photos/letter-close.jpg', alt: '', width: '1600', height: '1067', decoding: 'async' }),
      el('div', { class: 'auth-poster-top' },
        el('a', { class: 'auth-wordmark', href: '#/about', 'aria-label': 'MOA 소개' }, 'MOA', el('span', {}, '.'))),
      el('div', { class: 'auth-poster-bottom' },
        el('p', { class: 'auth-tagline' }, '함께 쓰고,', el('br'), '함께 모으는 일기.'),
        el('p', { class: 'auth-poster-meta' }, '오늘의 기록을 함께 모아요.'))),
    panel,
  );
}
