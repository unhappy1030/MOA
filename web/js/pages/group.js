// 이 파일이 하는 일: 그룹 피드 화면 (그룹 이름, 초대 코드, 멤버, 공유된 글 목록). 글은 제목 줄만 보이고, 올려 두거나 길게 누르면 미리보기, 누르면 전체 글이 펼쳐진다.
import { getGroup } from '../api/groups.js';
import { listGroupEntries } from '../api/entries.js';
import { el, entryCard, formatDate } from '../ui.js';

// ── 과제 02: 초대 코드 (작성: 강주아) ──
async function copyInviteCode(code) {
  try {
    await navigator.clipboard.writeText(code);
    return true;
  } catch (error) {
    return false;
  }
}

function buildInviteBadge(code, onCopy) {
  const copyBtn = el(
    'button',
    {
      type: 'button',
      class: 'copy-btn',
      onclick: async () => {
        const ok = await onCopy(code);
        copyBtn.textContent = ok ? '복사됨' : '복사 실패';

        setTimeout(() => {
          copyBtn.textContent = '복사'; 
        }, 2000);
      },
    },
    '복사'
  );

  return el(
    'div',
    { class: 'invite-badge' },
    // [반영 수정] 라벨 '초대 코드:' → '초대 코드' (명세서 표기, 박스형이라 콜론 불필요)
    el('span', { class: 'invite-label' }, '초대 코드'),
    el('span', { class: 'invite-code' }, code),
    copyBtn
  );
}
// ── 과제 02 끝 ──

// ── 과제 07: 일기 미리보기 (작성: 김예은) ──

// 함수 1. 본문(body)을 미리보기에 넣기 좋게 한 줄로 정리하고 max 글자 수로 줄이는 함수
function makePreviewText(body, max) {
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
function buildPreview(entry) {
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
function attachPreview(row, onShow, onHide) {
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

// 글 목록의 한 항목: 제목 + 작성자·시각 줄. 누르면(Enter/Space 도) 전체 글로 펼치고 다시 누르면 접는다.
function entryItem(entry) {
  let preview = null; // 지금 떠 있는 미리보기
  let longPressed = false; // 길게 누른 손을 뗄 때 따라오는 click 은 무시한다
  let touchAt = 0;

  const row = el('div', { class: 'entry-row', tabindex: '0', role: 'button', 'aria-expanded': 'false' },
    el('span', { class: 'entry-title' }, entry.emoji ? `${entry.emoji} ${entry.title}` : entry.title),
    el('span', { class: 'entry-meta' }, `${entry.author?.display_name || '알 수 없음'} · ${formatDate(entry.created_at)}`));
  const item = el('li', { class: 'entry-item' }, row);

  const hidePreview = () => { preview?.remove(); preview = null; };
  const showPreview = () => {
    if (row.getAttribute('aria-expanded') === 'true') return; // 펼쳐져 있으면 미리보기는 필요 없다
    hidePreview();
    preview = buildPreview(entry);
    row.append(preview);
  };
  attachPreview(row, showPreview, hidePreview);

  const toggle = () => {
    hidePreview();
    const open = row.getAttribute('aria-expanded') !== 'true';
    row.setAttribute('aria-expanded', String(open));
    if (open) item.append(entryCard(entry));
    else item.querySelector(':scope > .card')?.remove();
  };
  row.addEventListener('touchstart', () => { touchAt = Date.now(); });
  row.addEventListener('touchend', () => {
    longPressed = Date.now() - touchAt >= 500;
    setTimeout(() => { longPressed = false; }, 400);
  });
  row.addEventListener('click', () => { if (!longPressed) toggle(); });
  row.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
  });
  return item;
}

export async function render(container, params) {
  container.className = 'group-page';
  const [group, entries] = await Promise.all([getGroup(params.id), listGroupEntries(params.id)]);

  const feed = entries.length
    ? el('ul', { class: 'entry-list' }, entries.map(entryItem))
    : el('p', { class: 'empty' }, '아직 공유된 글이 없어요.');

  container.append(
    el('h1', {}, group.name),
    buildInviteBadge(group.invite_code, copyInviteCode),
    el('p', { class: 'members' }, '멤버: ', group.members.map((m) => m.display_name).join(', ')),
    el('h2', {}, '공유된 글'),
    el('div', { class: 'feed' }, feed)); // container.append 는 배열을 못 받으므로 el 로 감싼다
}
