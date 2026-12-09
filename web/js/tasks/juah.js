// 이 파일이 하는 일: 강주아가 작성한 과제 01~04 함수를 모아 둔다. (원본 제출: docs/task/task1.zip, 기록: docs/reports/강주아.md)
// 함수 본문은 제출 그대로이고, 반영 때 고친 곳에는 [반영 수정] 주석을 달았다. 화면 연결은 각 페이지에서 import 해서 쓴다.
import { el } from '../ui.js';
import { updateEntryEmoji } from '../api/entries.js';

// ── 과제 01: 글쓰기 + 버튼 (작성: 강주아) ──
export function shouldShowWriteButton(path) {
  const hiddenPaths = ['/write', '/login', '/signup'];
  return !hiddenPaths.includes(path);
}

export function buildWriteButton(onClick) {
  return el(
    'button',
    {
      type: 'button',
      class: 'write-fab',
      'aria-label': '글쓰기',
      onclick: onClick,
    },
    // [반영 수정] 명세서 표기에 맞춤
    '+ 글쓰기'
  );
}
// ── 과제 01 끝 ──

// ── 과제 02: 초대 코드 (작성: 강주아) ──
export async function copyInviteCode(code) {
  try {
    await navigator.clipboard.writeText(code);
    return true;
  } catch (error) {
    return false;
  }
}

export function buildInviteBadge(code, onCopy) {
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

// ── 과제 03: 작성자·시각 줄바꿈 (작성: 강주아) ──
export function splitDateTime(iso) {
  const d = new Date(iso);
  const date = d.toLocaleDateString('ko-KR');
  const time = d.toLocaleTimeString('ko-KR', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return { date, time };
}

export function buildMeta(entry) {
  const authorName = entry.author?.display_name || '알 수 없음';
  const { date, time } = splitDateTime(entry.created_at);

  return el(
    'div',
    { class: 'meta' },
    el('span', { class: 'meta-author' }, authorName),
    el('span', { class: 'meta-date' }, date),
    el('span', { class: 'meta-time' }, time)
  )
}
// ── 과제 03 끝 ──

// ── 과제 04: 일기 이모티콘 (작성: 강주아) ──
export function nextEmoji(current, picked) {
  // [반영 수정] 제출본은 값 대신 함수를 돌려주는 버그가 있어 안쪽 함수를 풀고 값을 바로 돌려준다
  return current === picked ? null : picked;
}

export function buildEmojiPicker(emojis, onPick) {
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

export async function saveEmoji(entry, emoji) {
  await updateEntryEmoji({ id: entry.id, emoji });
  return { ...entry, emoji };
}
// ── 과제 04 끝 ──
