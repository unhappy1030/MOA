// 이 파일은 고치지 않아요. 화면과 task.js 의 함수를 이어 주는 코드입니다.
import { listMyEntries } from './fake-api.js';
import { el, entryCard, showError } from './ui.js';
import { buildEditForm, saveEntry } from './task.js';

// 글 카드 + 수정 버튼
function myCard(entry) {
  const card = entryCard(entry);
  card.append(el('div', { class: 'actions' },
    el('button', { type: 'button', class: 'edit-btn', onclick: () => openEditor(card, entry) }, '수정')));
  return card;
}

// 카드를 수정 폼으로 바꾼다
function openEditor(card, entry) {
  const onSave = async (title, body) => {
    showError(form, null);
    try {
      const updated = await saveEntry(entry, title, body);
      if (!updated) { showError(form, 'saveEntry 가 고쳐진 글을 돌려주지 않았어요.'); return; }
      form.replaceWith(myCard(updated));
    } catch (err) {
      showError(form, err);
    }
  };
  const onCancel = () => form.replaceWith(myCard(entry));
  const form = buildEditForm(entry, onSave, onCancel);
  if (!form) { console.warn('buildEditForm 이 아직 <form> 을 돌려주지 않아요.'); return; }
  card.replaceWith(form);
}

const app = document.getElementById('app');
app.className = 'my-page';
const feed = el('div', { class: 'feed' });
app.append(el('h1', {}, '내 일기'), feed);
const entries = await listMyEntries();
feed.append(...entries.map(myCard));
