// 이 파일이 하는 일: 갤러리와 리스트 보기를 바꾸고 선택한 보기를 기억한다.
import { el } from '../ui.js';

export function viewToggle(current, onChange) {
  let selected = current === 'list' ? 'list' : 'gallery';
  const choices = [['gallery', '갤러리'], ['list', '리스트']];
  const buttons = choices.map(([view, label]) => el('button', {
    type: 'button',
    class: 'view-toggle__button',
    'aria-pressed': String(view === selected),
    onclick: () => {
      selected = view;
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.view === selected));
      try {
        localStorage.setItem('moa-view', selected);
      } catch (error) {
        // 저장소를 쓸 수 없어도 보기 전환은 동작한다.
      }
      onChange(selected);
    },
    'data-view': view,
  }, label));

  return el('div', { class: 'view-toggle', role: 'group', 'aria-label': '글 보기 방식' }, buttons);
}
