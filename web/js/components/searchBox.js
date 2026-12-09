// 이 파일이 하는 일: 이미 불러온 일기에서 검색하고, 일치하는 글자를 표시한다.
import { el } from '../ui.js';

export function searchBox(onSearch) {
  const input = el('input', {
    class: 'search-box__input',
    type: 'search',
    placeholder: '불러온 글에서 찾기',
    'aria-label': '불러온 글에서 찾기',
    autocomplete: 'off',
  });
  const count = el('span', { class: 'search-box__count', role: 'status', 'aria-live': 'polite', hidden: true });
  input.addEventListener('input', () => onSearch(input.value));
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !input.value) return;
    event.preventDefault();
    input.value = '';
    onSearch('');
  });

  return {
    element: el('label', { class: 'search-box' },
      el('span', { class: 'search-box__icon', 'aria-hidden': 'true' }, '⌕'),
      input,
      count),
    setCount(resultCount, active) {
      count.textContent = active ? `${resultCount}편` : '';
      count.hidden = !active;
    },
  };
}
