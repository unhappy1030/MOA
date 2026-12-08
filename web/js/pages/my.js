// 이 파일이 하는 일: 내가 쓴 일기 전체를 최신순 카드로 보여주는 화면. 카드마다 이모티콘 고르기·수정 버튼이 있다.
import { listMyEntries, updateEntry, updateEntryEmoji } from '../api/entries.js';
import { el, entryCard, showError } from '../ui.js';

// ── 과제 04: 일기 이모티콘 (작성: 강주아) ──
function nextEmoji(current, picked) {
  // [반영 수정] 제출본은 값 대신 함수를 돌려주는 버그가 있어 안쪽 함수를 풀고 값을 바로 돌려준다
  return current === picked ? null : picked;
}

function buildEmojiPicker(emojis, onPick) {
  const buttons = emojis.map((emoji) =>
    el(
      'button',
      {
        type: 'button',
        class: 'emoji-option',
        'aria-label': emoji,
        onclick: () => onPick(emoji),
      },
      emoji
    )
  );

  return el('div', { class: 'emoji-picker' }, ...buttons);
}

async function saveEmoji(entry, emoji) {
  await updateEntryEmoji({ id: entry.id, emoji });
  return { ...entry, emoji };
}
// ── 과제 04 끝 ──

// ── 과제 05: 내 일기 수정하기 (작성: 김예은) ──

// 함수 1. 제목과 본문이 저장해도 되는 값인지 검사하는 함수
function checkEntry(title, body) {
  // 앞뒤 공백을 제거한 문자열을 준비. (공백만 입력된 경우를 걸러내기 위함)
  const cleanTitle = title.trim();
  const cleanBody = body.trim();

  // 위에서부터 순서대로 검사하며, 걸리는 첫 번째 문구를 바로 반환.
  if (cleanTitle === '') return '제목을 입력해 주세요.';
  if (cleanTitle.length > 100) return '제목은 100자까지 쓸 수 있어요.';
  if (cleanBody === '') return '본문을 입력해 주세요.';
  if (cleanBody.length > 2000) return '본문은 2000자까지 쓸 수 있어요.';

  // 모든 검사를 통과하면 문제가 없다는 뜻으로 빈 문자열을 반환.
  return '';
}

// 함수 2. 기존 글(entry) 내용이 채워진 수정 폼(<form>)을 만들어 반환하는 함수
function buildEditForm(entry, onSave, onCancel) {
  // 나중에 제출할 때 입력값(.value)을 꺼내 쓰기 위해 입력칸들을 변수에 먼저 담아둠.
  const titleInput = el('input', {
    type: 'text',
    maxlength: 100,
    value: entry.title, // 기존 글 제목을 초기값으로 넣음.
  });

  const bodyInput = el('textarea', {
    maxlength: 2000,
    value: entry.body, // 기존 글 본문을 초기값으로 넣음.
  });

  const cancelBtn = el('button', { type: 'button', onclick: onCancel }, '취소');
  const saveBtn = el('button', { type: 'submit' }, '저장');
  const actions = el('div', { class: 'actions' }, cancelBtn, saveBtn);

  // 폼이 제출될 때 실행될 함수
  function handleSubmit(event) {
    event.preventDefault(); // 폼 제출 시 브라우저가 새로고침되는 기본 동작을 막음.
    onSave(titleInput.value, bodyInput.value); // 현재 입력칸에 적힌 제목과 본문을 넘겨 저장을 요청.
  }

  // 명세서 순서대로 요소들을 조립한 <form> 요소를 반환.
  return el(
    'form',
    { class: 'edit-form', onsubmit: handleSubmit },
    // [반영 수정] '제목'/'본문' 글자를 label 로 감싸 입력칸과 연결 (접근성, 글쓰기 화면과 같은 모양)
    el('label', {}, '제목', titleInput),
    el('label', {}, '본문', bodyInput),
    actions
  );
}

// 함수 3. 입력값을 검사하고 서버에 저장한 뒤, 수정된 새 글 객체를 반환하는 함수
async function saveEntry(entry, title, body) {
  // 1. 먼저 제목과 본문이 유효한지 검사.
  const problem = checkEntry(title, body);
  if (problem !== '') {
    // 안내 문구가 반환되었다면 오류를 던져 저장을 중단. (화면에 빨간 글씨로 표시)
    throw new Error(problem);
  }

  // 2. 저장할 때는 앞뒤 공백을 깨끗하게 지운 값을 사용.
  const cleanTitle = title.trim();
  const cleanBody = body.trim();

  // 3. updateEntry 함수를 호출해 수정 내용을 저장.
  await updateEntry({
    id: entry.id,
    title: cleanTitle,
    body: cleanBody,
  });

  // 4. 기존 글(entry)의 id, created_at, author는 그대로 유지하면서 title과 body만 바꾼 새 객체를 반환.
  return {
    ...entry,
    title: cleanTitle,
    body: cleanBody,
  };
}
// ── 과제 05 끝 ──

const emojis = ['😀', '🥰', '😢', '😡', '😴', '🎉', '📚', '☕'];

// 글 카드 + 이모티콘 버튼(제목 앞) + 수정 버튼(카드 아래)
function myCard(entry) {
  const card = entryCard(entry);
  const originalTitle = card.querySelector('h3');
  const emojiButton = el('button', {
    type: 'button',
    class: 'entry-emoji-button',
    'aria-label': entry.emoji ? '이모티콘 바꾸기' : '이모티콘 고르기',
    onclick: () => togglePicker(card, entry),
  }, entry.emoji || '＋');
  originalTitle.replaceWith(el('h3', { class: 'entry-title' }, emojiButton, entry.title));
  card.append(el('div', { class: 'actions' },
    el('button', { type: 'button', class: 'edit-btn', onclick: () => openEditor(card, entry) }, '수정')));
  return card;
}

// 이모티콘 선택창을 열고 닫는다
function togglePicker(card, entry) {
  const currentPicker = card.querySelector('.emoji-picker');
  if (currentPicker) {
    currentPicker.remove();
    return;
  }

  let picker;
  const onPick = async picked => {
    const next = nextEmoji(entry.emoji, picked);
    picker.remove();
    try {
      const updated = await saveEmoji(entry, next);
      card.replaceWith(myCard(updated));
    } catch (err) {
      showError(card, err); // 실제 앱에서는 실패를 화면에 보여준다
    }
  };

  picker = buildEmojiPicker(emojis, onPick);
  card.append(picker);
}

// 카드를 수정 폼으로 바꾼다
function openEditor(card, entry) {
  const onSave = async (title, body) => {
    showError(form, null);
    try {
      const updated = await saveEntry(entry, title, body);
      form.replaceWith(myCard(updated));
    } catch (err) {
      showError(form, err);
    }
  };
  const onCancel = () => form.replaceWith(myCard(entry));
  const form = buildEditForm(entry, onSave, onCancel);
  card.replaceWith(form);
}

export async function render(container, params) {
  container.className = 'my-page';
  const entries = await listMyEntries();
  container.append(
    el('h1', {}, '내 일기'),
    // container.append 는 배열을 못 받으므로 el 로 감싼다
    el('div', { class: 'feed' }, entries.length ? entries.map(myCard) : el('p', { class: 'empty' }, '아직 쓴 글이 없어요.')));
}
