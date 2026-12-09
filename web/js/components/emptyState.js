// 이 파일이 하는 일: 비어 있는 화면을 들꽃 사진 한 장과 안내 문장, 선택 동작으로 보여준다.
import { el } from '../ui.js';

export function emptyState({ title, body, action } = {}) {
  const actions = Array.isArray(action) ? action : action ? [action] : [];
  // 장식 사진: 불러오지 못하면 사진 없이 글만 보인다
  const photo = el('img', {
    class: 'empty-state__photo', src: 'assets/photos/flower-paper.jpg', alt: '', width: 160, height: 160, loading: 'lazy', decoding: 'async',
    onerror: (e) => e.currentTarget.remove(),
  });
  return el('section', { class: 'empty-state empty-state--photo', 'data-reveal': '' },
    photo,
    el('div', { class: 'empty-state__copy' },
      title ? el('h2', { class: 'empty-state__title' }, title) : null,
      body ? el('p', { class: 'empty-state__body' }, body) : null,
      actions.length ? el('div', { class: 'empty-state__action' }, actions) : null));
}
