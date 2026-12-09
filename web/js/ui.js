// 이 파일이 하는 일: 안전한 DOM 생성, 날짜·오류 도우미, 공통 글 타일 호환 export를 제공한다.
// 사용자가 입력한 글은 항상 textContent 로만 넣는다 (innerHTML 금지).
import { entryTile } from './components/entryTile.js';

// el('div', { class: 'card' }, '글자', 다른요소) → 요소를 만들어 돌려준다.
// attrs 에서 on으로 시작하는 키(onclick 등)는 이벤트, value/checked/disabled 는 속성값, 나머지는 HTML 속성.
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs || {})) {
    if (val == null || val === false) continue;
    if (key.startsWith('on') && typeof val === 'function') node.addEventListener(key.slice(2), val);
    else if (['value', 'checked', 'disabled'].includes(key)) node[key] = val;
    else node.setAttribute(key, val === true ? '' : val);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

// ISO 시각 문자열 → 기기 현지 시간 "2025. 1. 5. 오후 3:07"
export function formatDate(iso) {
  return new Date(iso).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatShortDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

export function groupColor(id) {
  let hash = 0;
  for (const ch of String(id)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `var(--g-${(hash % 4) + 1})`;
}

export function loadView() {
  try {
    const saved = localStorage.getItem('moa-view');
    return saved === 'list' || saved === 'gallery' ? saved : 'gallery';
  } catch (error) {
    return 'gallery';
  }
}

// container 안에 오류 문구를 보여준다. err 가 비어 있으면(null) 기존 오류를 지운다.
export function showError(container, err) {
  container.querySelector(':scope > .error')?.remove();
  if (!err) return;
  const message = typeof err === 'string' ? err : (err.message || '알 수 없는 오류가 났어요.');
  container.prepend(el('p', { class: 'error', role: 'alert' }, message));
}

// 기존 페이지와 과제 미니 페이지를 위한 호환 이름.
export const entryCard = entryTile;
