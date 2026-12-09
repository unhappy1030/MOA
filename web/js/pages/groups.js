// 이 파일이 하는 일: 내 그룹을 그룹색 표지의 일기장 한 권씩 선반에 진열한다. 마지막 '새 일기장' 카드를 누르면 그룹 만들기·초대 코드 참여 폼이 열린다.
import { listMyGroups, createGroup, joinGroup } from '../api/groups.js';
import { el, showError, groupColor } from '../ui.js';
import { pageHead } from '../components/pageHead.js';
import { emptyState } from '../components/emptyState.js';
import { field } from '../components/field.js';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 일기장 한 권: 그룹색 표지 + 책등 + 이름표(그룹 이름·글 수·멤버 수). 누르면 표지가 열린 뒤 그룹으로 이동한다.
function notebook(g, i) {
  const href = `#/group/${encodeURIComponent(g.id)}`;
  const book = el('a', {
    class: 'notebook', href, style: `--cover:${groupColor(g.id)}`,
    onclick: (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (reduceMotion()) return; // 움직임을 줄인 설정이면 그냥 이동
      e.preventDefault();
      if (book.classList.contains('is-opening')) return;
      book.classList.add('is-opening');
      setTimeout(() => { location.hash = href; }, 460);
    },
  },
    el('span', { class: 'notebook__pages', 'aria-hidden': 'true' }),
    el('span', { class: 'notebook__cover' },
      el('span', { class: 'notebook__mark', 'aria-hidden': 'true' }, [...g.name][0]), // 표지 윗부분 장식: 그룹 첫 글자 모노그램
      el('span', { class: 'notebook__label' },
        el('strong', { class: 'notebook__title' }, g.name),
        el('span', { class: 'notebook__meta' }, '글 ', el('b', {}, g.entry_count), '편 · 멤버 ', el('b', {}, g.member_count), '명'))));
  return el('li', { class: 'shelf-item', 'data-reveal': '', style: `--i:${i}` }, book);
}

// 입력 하나 + 버튼 하나짜리 폼. 성공하면 action 이 돌려준 그룹 화면으로 이동하고, 오류는 이 폼 안에 보여 준다.
function actionForm({ title, label, placeholder, hint, button, busy, action, emptyMessage }) {
  const input = el('input', { type: 'text', placeholder, required: true, autocomplete: 'off' });
  const submit = el('button', { type: 'submit' }, button);
  const form = el('form', {
    class: 'group-form',
    novalidate: true,
    onsubmit: async (e) => {
      e.preventDefault();
      showError(form, null);
      const value = input.value.trim();
      if (!value) return showError(form, emptyMessage);
      submit.disabled = true;
      submit.textContent = busy;
      form.setAttribute('aria-busy', 'true');
      try {
        const group = await action(value);
        location.hash = `#/group/${encodeURIComponent(group.id)}`;
      } catch (err) {
        showError(form, err);
        submit.disabled = false;
        submit.textContent = button;
        form.removeAttribute('aria-busy');
      }
    },
  },
    el('h2', { class: 'group-form-title' }, title),
    field({ label, input, hint }),
    submit);
  return form;
}

export async function render(container, params) {
  container.className = 'groups-page';
  const groups = await listMyGroups();

  const forms = el('section', { class: 'group-actions', id: 'group-actions', hidden: !!groups.length },
    actionForm({
      title: '새 일기장 만들기', label: '그룹 이름', placeholder: '예: 우리 가족',
      button: '만들기', busy: '만드는 중…', action: createGroup, emptyMessage: '그룹 이름을 입력해 주세요.',
    }),
    actionForm({
      title: '초대 코드로 참여', label: '초대 코드', placeholder: '받은 코드를 붙여 넣어요',
      hint: '그룹 멤버에게 코드를 받을 수 있어요.', button: '참여하기', busy: '참여하는 중…', action: joinGroup, emptyMessage: '초대 코드를 입력해 주세요.',
    }));

  // 마지막 '빈 일기장': 누르면 만들기·참여 폼이 열린다
  const addBook = el('button', {
    type: 'button', class: 'notebook-new', 'aria-expanded': String(!groups.length), 'aria-controls': 'group-actions',
    onclick: () => {
      const open = forms.hidden;
      forms.hidden = !open;
      addBook.setAttribute('aria-expanded', String(open));
      if (open) forms.querySelector('input')?.focus({ preventScroll: false });
    },
  }, el('span', { class: 'notebook-new__plus', 'aria-hidden': 'true' }, '+'), el('span', { class: 'notebook-new__title' }, '새 일기장'), el('span', { class: 'notebook-new__hint' }, '만들기 · 코드로 참여'));

  container.append(
    pageHead({ title: '그룹', lead: '함께 일기를 모으는 작은 방들이에요.' }),
    // container.append 는 null 을 글자 'null' 로 넣으므로, 빈 상태 안내는 조건에 따라 따로 붙인다
    ...(groups.length ? [] : [emptyState({ title: '아직 속한 그룹이 없어요.', body: '첫 일기장을 만들거나, 받은 초대 코드로 참여해 보세요.' })]),
    el('ul', { class: 'shelf' }, groups.map(notebook), el('li', { class: 'shelf-item', 'data-reveal': '', style: `--i:${groups.length}` }, addBook)),
    forms);
}
