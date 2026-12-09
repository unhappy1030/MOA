// 이 파일이 하는 일: 화면 머리 — 한국어 작은 라벨(eyebrow), 제목·소개, 보조 동작을 묶어 보여준다. (index 는 받아도 그리지 않는다)
import { el } from '../ui.js';

export function pageHead({ index, eyebrow, title, lead, aside }) {
  return el('header', { class: 'page-head', 'data-reveal': '' },
    el('div', { class: 'page-head__copy' },
      eyebrow ? el('p', { class: 'page-head__eyebrow' }, eyebrow) : null,
      el('h1', { class: 'page-head__title' }, title),
      lead ? el('p', { class: 'page-head__lead' }, lead) : null),
    aside ? el('div', { class: 'page-head__aside' }, aside) : null);
}
