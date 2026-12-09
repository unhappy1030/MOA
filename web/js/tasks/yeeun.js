// 이 파일이 하는 일: 김예은이 작성한 과제 05~07 함수를 모아 둔다. (원본 제출: docs/task/task.zip, 기록: docs/reports/김예은.md)
// 함수 본문은 제출 그대로이고, 반영 때 고친 곳에는 [반영 수정] 주석을 달았다. 화면 연결은 각 페이지에서 import 해서 쓴다.
import { el, formatDate } from '../ui.js';
import { updateEntry } from '../api/entries.js';

// ── 과제 05: 내 일기 수정하기 (작성: 김예은) ──

// 함수 1. 제목과 본문이 저장해도 되는 값인지 검사하는 함수
export function checkEntry(title, body) {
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
export function buildEditForm(entry, onSave, onCancel) {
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
export async function saveEntry(entry, title, body) {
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

// ── 과제 06: 색감 테마 (작성: 김예은) ──
// 함수 1. 테마 이름('basic' 또는 'pastel')에 맞게 <html> 요소의 data-theme 속성을 바꿈.
export function applyTheme(name) {
  if (name === 'pastel') {
    // 'pastel'이면 <html data-theme="pastel"> 속성을 붙여서 파스텔 색상을 적용.
    document.documentElement.dataset.theme = 'pastel';
  } else {
    // 'basic' 등 그 밖의 값이면 data-theme 속성을 지워서 기본(흑백) 색상으로 되돌림.
    document.documentElement.removeAttribute('data-theme');
  }
}

// 함수 2. 선택한 테마 이름을 브라우저의 localStorage에 저장.
export function saveTheme(name) {
  // 명세서에 정해진 키 이름('moa-theme')으로 테마 이름을 저장.
  localStorage.setItem('moa-theme', name);
}

// 함수 3. localStorage에 저장된 테마 이름을 꺼내어 반환.
export function loadTheme() {
  // 'moa-theme' 키로 저장된 값을 가져옴. (저장된 게 없으면 null이 나옴.)
  const saved = localStorage.getItem('moa-theme');

  // 꺼낸 값이 유효한 테마 이름('basic' 또는 'pastel')이면 그대로 반환.
  if (['basic', 'pastel'].includes(saved)) {
    return saved;
  }

  // 저장된 값이 없거나(null) 이상한 값('blue' 등)이면 기본값 'basic'을 반환.
  return 'basic';
}
// ── 과제 06 끝 ──

// ── 과제 07: 일기 미리보기 (작성: 김예은) ──

// 함수 1. 본문(body)을 미리보기에 넣기 좋게 한 줄로 정리하고 max 글자 수로 줄이는 함수
export function makePreviewText(body, max) {
  // 1. 줄바꿈과 연속된 공백(\s+)을 공백 하나로 바꾸고, 앞뒤 공백(.trim())을 지움.
  const cleanText = body.replace(/\s+/g, ' ').trim();

  // 2. 정리된 글자 수가 max 이하면 그대로 반환.
  if (cleanText.length <= max) {
    return cleanText;
  }

  // 3. max보다 길면 앞에서부터 max 글자만 자르고 끝에 '…'을 붙여 반환.
  // [반영 수정] '...' → '…' (명세서 표기)
  return cleanText.slice(0, max) + '…';
}

// 함수 2. 글 객체(entry) 하나를 받아 미리보기 카드(<div class="preview">)를 만드는 함수
export function buildPreview(entry) {
  // 1. 글 제목 요소: <h4>제목</h4>
  const titleEl = el('h4', {}, entry.title);

  // 2. 작성자 · 시각 요소: <p class="preview-meta">작성자 · 포맷된 시각</p>
  // [반영 수정] 작성자가 없는 글(탈퇴 등)에서 오류가 나지 않게 한다
  const metaText = `${entry.author?.display_name || '알 수 없음'} · ${formatDate(entry.created_at)}`;
  const metaEl = el('p', { class: 'preview-meta' }, metaText);

  // 3. 줄여진 본문 요소: <p class="preview-body">100자로 줄인 본문</p>
  const bodyEl = el('p', { class: 'preview-body' }, makePreviewText(entry.body, 100));

  // 바깥쪽 <div class="preview"> 안에 위 세 요소를 순서대로 담아 반환.
  return el('div', { class: 'preview' }, titleEl, metaEl, bodyEl);
}

// 함수 3. 글 목록 한 줄(row)에 마우스 및 터치(길게 누르기) 미리보기 동작을 연결하는 함수
export function attachPreview(row, onShow, onHide) {
  // 터치 후 0.5초(500ms) 예약을 기억해 두기 위한 타이머 변수
  let timer;

  // 1. 마우스를 올리면 미리보기를 바로 띄움.
  row.addEventListener('mouseenter', () => onShow());

  // 2. 마우스가 나가면 미리보기를 닫음.
  row.addEventListener('mouseleave', () => onHide());

  // 3. 손가락을 대면 0.5초(500ms) 뒤에 미리보기를 띄우도록 예약함
  row.addEventListener('touchstart', () => {
    timer = setTimeout(() => onShow(), 500);
  });

  // 손가락을 떼거나, 움직이거나, 취소될 때 실행할 공통 함수
  function handleTouchEnd() {
    clearTimeout(timer); // 0.5초가 되기 전에 손을 떼면 예약을 취소해 미리보기가 뜨지 않게 함.
    onHide(); // 이미 미리보기가 떠 있었다면 닫아 줌.
  }

  // 4. 터치가 끝나거나(touchend), 움직이거나(touchmove), 취소되면(touchcancel) 위 함수를 실행함.
  row.addEventListener('touchend', handleTouchEnd);
  row.addEventListener('touchmove', handleTouchEnd);
  row.addEventListener('touchcancel', handleTouchEnd);
}
// ── 과제 07 끝 ──
