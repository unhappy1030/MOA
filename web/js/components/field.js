// 이 파일이 하는 일: 라벨, 입력 컨트롤과 도움말을 접근 가능한 한 묶음으로 만든다.
import { el } from '../ui.js';

let fieldSequence = 0;

export function field({ label, input, hint } = {}) {
  const hintId = hint ? `field-hint-${++fieldSequence}` : null;
  if (hintId) {
    const describedBy = input.getAttribute('aria-describedby');
    input.setAttribute('aria-describedby', [describedBy, hintId].filter(Boolean).join(' '));
  }

  return el('div', { class: 'field' },
    el('label', { class: 'field__label' }, label, input),
    hint ? el('p', { class: 'field__hint', id: hintId }, hint) : null);
}
