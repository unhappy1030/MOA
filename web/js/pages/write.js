// 이 파일이 하는 일: 글쓰기 화면. 왼쪽 원고 종이(제목·본문)와 오른쪽 작은 옵션 패널(공유 그룹·사진 한 장·타임캡슐), 임시 저장, 오늘의 질문 받기. 저장하면 원고가 접혀 날아간 뒤(편지 부치기) 새 글(#/entry/<id>)로 이동한다.
import { listMyGroups } from '../api/groups.js';
import { createEntry } from '../api/entries.js';
import { uploadPhoto } from '../api/photos.js';
import { NotReadyError } from '../api/notReady.js';
import { el, showError, groupColor } from '../ui.js';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SENT_PHOTO = 'assets/photos/envelopes-flowers.jpg';
const DRAFT_KEY = 'moa-draft';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const pad = (n) => String(n).padStart(2, '0');
// 'YYYY-MM-DD' (기기 현지 날짜)
const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// 오늘 날짜 '2026.12.08'
const today = () => dateKey(new Date()).replaceAll('-', '.');

// ── 임시 저장 (localStorage 는 막혀 있을 수 있어 항상 try/catch) ──
function readDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    return draft && (draft.title?.trim() || draft.body?.trim()) ? draft : null;
  } catch (e) { return null; }
}
function writeDraft(draft) {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); return true; } catch (e) { return false; }
}
function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* 저장소를 못 써도 괜찮다 */ }
}

// '?q=<번호>' 로 받은 오늘의 질문 문구. 질문 모듈이 없거나 번호가 맞지 않으면 null.
async function findQuestion(id) {
  if (id == null || id === '') return null;
  try {
    const mod = await import('../data/questions.js');
    const list = mod.questions || mod.QUESTIONS || mod.default || [];
    const found = list.find((q) => q && typeof q === 'object' && String(q.id) === String(id));
    if (found) return { id: Number(found.id), text: found.text };
    const byIndex = list[Number(id)];
    return typeof byIndex === 'string' ? { id: Number(id), text: byIndex } : null;
  } catch (e) { return null; }
}

export async function render(container, params) {
  container.className = 'write-page';
  new Image().src = SENT_PHOTO; // '보냈어요' 배경 사진을 미리 받아 둔다
  const [groups, question] = await Promise.all([listMyGroups(), findQuestion(params?.query?.get('q'))]);

  // 제목은 긴 질문 문구도 잘리지 않게 줄바꿈되는 한 줄짜리 입력칸(textarea)이다. Enter 는 줄바꿈 대신 본문으로 넘어간다.
  const title = el('textarea', { class: 'write-title', rows: 1, maxlength: 100, required: true, placeholder: '제목', 'aria-label': '제목', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); body.focus(); } } });
  const body = el('textarea', { class: 'write-body', maxlength: 2000, required: true, placeholder: '오늘은 어떤 하루였나요?', 'aria-label': '본문', rows: 8 });
  const button = el('button', { type: 'submit' }, '저장');
  const status = el('div', { class: 'write-status', 'aria-live': 'polite' }); // 오류 문구 자리
  const autosave = el('p', { class: 'write-autosave', 'aria-live': 'polite' });
  if (question && !title.value) title.value = question.text; // 오늘의 질문으로 제목을 채운다

  // 본문 높이를 내용에 맞춘다
  const grow = () => {
    for (const field of [title, body]) {
      field.style.height = 'auto';
      if (field.scrollHeight) field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`; // 테두리 두께까지 더한다
    }
  };

  // ── 공유 그룹 칩 ──
  const checks = groups.map((g) => ({
    group: g,
    box: el('input', { class: 'chip-input', type: 'checkbox', onchange: () => { syncCapsule(); updateNote(); scheduleSave(); } }),
  }));
  const selectedIds = () => checks.filter((c) => c.box.checked).map((c) => c.group.id);

  // ── 타임캡슐: 공유 그룹이 하나라도 골라져 있어야 켤 수 있다 ──
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const nextYear = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
  const capsuleBox = el('input', { class: 'switch-input', type: 'checkbox', disabled: true, onchange: () => { syncCapsule(); updateNote(); scheduleSave(); } });
  const openDate = el('input', { class: 'write-date', type: 'date', min: dateKey(tomorrow), max: dateKey(nextYear), 'aria-label': '공개할 날짜', oninput: () => { updateNote(); scheduleSave(); } });
  const capsuleHint = el('p', { class: 'write-card__hint' }, '공유할 그룹을 먼저 골라 주세요.');
  const capsuleField = el('div', { class: 'write-capsule__date', hidden: true }, openDate, el('p', { class: 'write-card__hint' }, '고른 날 오전 9시에 그룹에 공개돼요. 그날까지는 나만 읽을 수 있어요.'));
  function syncCapsule() {
    const any = selectedIds().length > 0;
    if (!any) capsuleBox.checked = false;
    capsuleBox.disabled = !any;
    capsuleHint.hidden = any;
    capsuleField.hidden = !capsuleBox.checked;
  }
  const capsuleOn = () => capsuleBox.checked && !!openDate.value;

  // ── 사진 한 장: 클릭·끌어 놓기로 고르고, 바로 미리보기 ──
  let photoFile = null;
  let photoUrl = null;
  const fileInput = el('input', { class: 'write-drop__input', type: 'file', accept: 'image/*', onchange: () => pick(fileInput.files[0]) });
  const preview = el('div', { class: 'write-photo', hidden: true });
  const drop = el('label', { class: 'write-drop' },
    fileInput,
    el('span', { class: 'write-drop__plus', 'aria-hidden': 'true' }, '+'),
    el('span', { class: 'write-drop__text' }, '사진 고르기'),
    el('span', { class: 'write-drop__hint' }, '또는 여기로 끌어 놓기'));
  for (const type of ['dragenter', 'dragover']) drop.addEventListener(type, (e) => { e.preventDefault(); drop.classList.add('is-over'); });
  for (const type of ['dragleave', 'drop']) drop.addEventListener(type, () => drop.classList.remove('is-over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); pick(e.dataTransfer?.files?.[0]); });
  function pick(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { showError(status, '이미지 파일만 고를 수 있어요.'); return; }
    showError(status, null);
    clearPhoto();
    photoFile = file;
    photoUrl = URL.createObjectURL(file);
    preview.replaceChildren(
      el('img', { src: photoUrl, alt: '고른 사진 미리보기' }),
      el('button', { type: 'button', class: 'button-secondary write-photo__remove', onclick: clearPhoto }, '빼기'));
    preview.hidden = false;
    drop.hidden = true;
  }
  function clearPhoto() {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoFile = null; photoUrl = null; fileInput.value = '';
    preview.replaceChildren(); preview.hidden = true; drop.hidden = false;
  }
  window.addEventListener('hashchange', clearPhoto, { once: true }); // 화면을 떠나면 미리보기 주소를 놓는다

  // ── 하단 바 왼쪽 상태 ──
  const note = el('p', { class: 'write-note', 'aria-live': 'polite' });
  function updateNote() {
    const n = selectedIds().length;
    let text = n ? `${n}개 그룹에 공유해요` : '나만 보기';
    if (capsuleOn()) {
      const open = new Date(`${openDate.value}T09:00:00+09:00`);
      text += ` · ${open.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })} 오전 9시에 공개`;
    }
    note.textContent = text;
  }

  // ── 임시 저장: 입력할 때마다 600ms 쉬었다가 저장 ──
  let saveTimer = 0;
  let saved = false;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (saved === 'done') return;
      if (slip?.isConnected) return; // 임시 저장 쪽지가 열려 있는 동안은 옵션만 건드려도 기존 원고를 지우지 않는다
      if (!title.value.trim() && !body.value.trim()) { clearDraft(); autosave.textContent = ''; return; }
      const ok = writeDraft({ title: title.value, body: body.value, groupIds: selectedIds(), openDate: capsuleBox.checked ? openDate.value : '', savedAt: new Date().toISOString() });
      autosave.textContent = ok ? '자동 저장됨 · 이 브라우저에만' : '';
    }, 600);
  }
  title.addEventListener('input', () => { slip?.remove(); grow(); scheduleSave(); });
  body.addEventListener('input', () => { slip?.remove(); grow(); scheduleSave(); });

  // 작성 중이던 글이 있으면 쪽지로 알린다
  let slip = null;
  const draft = readDraft();
  if (draft && !question) {
    const when = new Date(draft.savedAt);
    const label = Number.isNaN(when.getTime()) ? '' : ` · ${when.toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
    slip = el('div', { class: 'write-slip', role: 'region', 'aria-label': '임시 저장된 글' },
      el('p', { class: 'write-slip__text' }, `작성 중인 글이 있어요${label}`),
      el('div', { class: 'write-slip__actions' },
        el('button', { type: 'button', onclick: () => {
          title.value = draft.title || '';
          body.value = draft.body || '';
          for (const c of checks) c.box.checked = (draft.groupIds || []).includes(c.group.id);
          syncCapsule();
          if (draft.openDate && !capsuleBox.disabled) { capsuleBox.checked = true; openDate.value = draft.openDate; syncCapsule(); }
          updateNote(); grow(); slip.remove(); title.focus();
        } }, '이어 쓰기'),
        el('button', { type: 'button', class: 'button-secondary', onclick: () => { clearDraft(); slip.remove(); } }, '지우기')));
  }

  // ── 오른쪽 옵션 패널 ──
  const options = el('aside', { class: 'write-options', 'aria-label': '글 옵션' },
    groups.length
      ? el('fieldset', { class: 'write-card' },
          el('legend', { class: 'write-card__title' }, '공유할 그룹'),
          el('div', { class: 'write-chips' }, checks.map((c) => el('label', { class: 'chip', style: `--dot:${groupColor(c.group.id)}` }, c.box, el('span', {}, c.group.name)))))
      : el('section', { class: 'write-card' },
          el('h2', { class: 'write-card__title' }, '공유할 그룹'),
          el('p', { class: 'write-card__hint' }, '속한 그룹이 없어서 나만 보는 글로 저장돼요.'),
          el('a', { class: 'write-link', href: '#/groups' }, '그룹 만들기·참여')),
    el('section', { class: 'write-card' },
      el('h2', { class: 'write-card__title' }, '사진 한 장'),
      drop, preview),
    el('section', { class: 'write-card' },
      el('h2', { class: 'write-card__title' }, '타임캡슐'),
      el('label', { class: 'switch' }, capsuleBox, el('span', { class: 'switch__track', 'aria-hidden': 'true' }), el('span', { class: 'switch__label' }, '타임캡슐로 보내기')),
      capsuleHint, capsuleField));

  let posting = false; // 저장·부치는 동안 중복 제출을 막는다
  const reset = () => { posting = false; button.disabled = false; button.textContent = '저장'; };
  const form = el('form', {
    class: 'write-form',
    novalidate: true,
    onsubmit: async (e) => {
      e.preventDefault();
      if (posting) return;
      showError(status, null);
      const t = title.value.trim();
      const b = body.value.trim();
      if (!t || !b) return showError(status, '제목과 본문을 입력해 주세요.'); // 공백만 있는 글 막기
      let openAt = null;
      if (capsuleBox.checked) {
        if (!openDate.value) return showError(status, '공개할 날짜를 골라 주세요.');
        if (openDate.value < openDate.min || openDate.value > openDate.max) return showError(status, '공개일은 내일부터 1년 안에서 골라 주세요.');
        openAt = new Date(`${openDate.value}T09:00:00+09:00`).toISOString();
      }
      posting = true;
      button.disabled = true;
      button.textContent = '저장 중…';

      // 사진은 저장 버튼을 누를 때 올린다
      let photoPath = null;
      if (photoFile) {
        button.textContent = '사진 올리는 중…';
        try {
          photoPath = await uploadPhoto(photoFile);
        } catch (err) {
          if (err instanceof NotReadyError) {
            if (!window.confirm('사진은 곧 열려요. 사진 없이 저장할까요?')) return reset();
          } else {
            showError(status, err);
            return reset();
          }
        }
        button.textContent = '저장 중…';
      }

      let id;
      try {
        id = await createEntry({ title: t, body: b, groupIds: selectedIds(), photoPath, openAt, questionId: question?.id ?? null });
      } catch (err) {
        showError(status, err); // 실패하면 접지 않고 입력 내용을 그대로 둔다
        return reset();
      }
      clearTimeout(saveTimer); saved = 'done'; clearDraft(); // 저장했으니 임시 저장은 지운다
      // 성공: 접고(380ms) → 날아가고(500ms) → 이동. 타임캡슐이면 접힌 봉투에 밀랍 도장이 찍힌다. 움직임을 줄인 설정이면 바로 이동.
      if (!reduceMotion()) {
        form.classList.add('is-posting');
        const sealing = !!openAt;
        if (sealing) {
          const first = selectedIds()[0];
          container.append(el('span', { class: 'write-seal', style: `--seal:${groupColor(first)}`, 'aria-hidden': 'true' }, 'M'));
        }
        container.append(el('img', { class: 'write-sent-photo', src: SENT_PHOTO, alt: '' }), el('p', { class: 'write-sent', role: 'status' }, sealing ? '봉인했어요' : '보냈어요'));
        await wait(880);
      }
      if (container.isConnected) location.hash = `#/entry/${encodeURIComponent(id)}`;
    },
  },
    el('h1', { class: 'visually-hidden' }, '새 일기 쓰기'),
    el('div', { class: 'write-layout' },
      el('div', { class: 'write-main' },
        slip,
        question ? el('div', { class: 'write-question' }, el('p', { class: 'write-question__label' }, '오늘의 질문'), el('p', { class: 'write-question__text' }, question.text)) : null,
        el('div', { class: 'write-sheet' },
          el('p', { class: 'write-eyebrow' }, '새 일기 ', el('time', {}, today())),
          title,
          body,
          autosave)),
      options),
    el('div', { class: 'write-bar' }, note, status, button));

  syncCapsule();
  updateNote();
  container.append(form);
  // 화면에 붙은 뒤(그리고 글꼴이 준비된 뒤)에야 높이를 잴 수 있다
  requestAnimationFrame(grow);
  document.fonts?.ready.then(grow);
}
