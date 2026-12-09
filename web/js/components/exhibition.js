// 이 파일이 하는 일: 그룹의 최근 일기 30편을 한 점씩 보여 주는 전시 모드를 만든다.
import { attachEntryPhoto } from './entryPhoto.js';
import { el, formatShortDate, groupColor } from '../ui.js';

const SLIDE_MS = 6000;

function exhibitionEntries(entries) {
  return [...entries]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 30)
    .reverse();
}

export function exhibition(entries, { title = '그룹', groupId } = {}) {
  const selected = exhibitionEntries(entries);
  const trigger = el('button', {
    class: 'button-secondary exhibition-trigger',
    type: 'button',
    disabled: selected.length === 0,
    onclick: open,
  }, '전시 보기');
  trigger.style.setProperty('--group-color', groupId == null ? 'var(--accent)' : groupColor(groupId));

  let dialog;
  let timer = null;
  let hideTimer = null;
  let index = 0;
  let paused = true;
  let slideTransition = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = el('div', { class: 'exhibition__stage', 'aria-live': 'polite' });
  const caption = el('p', { class: 'exhibition__caption' });
  const credit = el('p', { class: 'exhibition__credit' });
  const counter = el('span', { class: 'exhibition__counter', 'aria-live': 'polite' });
  const progress = el('div', { class: 'exhibition__progress', role: 'progressbar', 'aria-label': '전시 진행', 'aria-valuemin': '1', 'aria-valuemax': String(selected.length), 'aria-valuenow': '1' },
    el('span', { class: 'exhibition__progress-fill' }));
  const playButton = el('button', { class: 'exhibition__control', type: 'button', onclick: togglePlayback });

  function renderSlide() {
    const entry = selected[index];
    const image = el('div', { class: 'exhibition__image-frame', 'aria-hidden': entry.photo_path ? null : 'true' });
    attachEntryPhoto(entry, image, 'exhibition__photo');
    const artwork = el('article', { class: 'exhibition__artwork' },
      image,
      el('div', { class: 'exhibition__mat' },
        el('p', { class: 'exhibition__date' }, formatShortDate(entry.created_at)),
        el('h2', { class: 'exhibition__title' }, entry.title || '제목 없는 일기'),
        el('p', { class: 'exhibition__excerpt' }, entry.body || '')));
    const version = ++slideTransition;
    const previous = stage.lastElementChild;
    for (const child of [...stage.children]) if (child !== previous) child.remove();
    if (!previous || reducedMotion || typeof artwork.animate !== 'function') {
      stage.replaceChildren(artwork);
    } else {
      previous.setAttribute('aria-hidden', 'true');
      stage.append(artwork);
      const outgoing = previous.animate([
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(.99)' },
      ], { duration: 420, easing: 'ease', fill: 'forwards' });
      const incoming = artwork.animate([
        { opacity: 0, transform: 'scale(1.015)' },
        { opacity: 1, transform: 'scale(1)' },
      ], { duration: 560, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' });
      Promise.allSettled([outgoing.finished, incoming.finished]).then(() => {
        if (version === slideTransition) previous.remove();
      });
    }
    caption.textContent = entry.title || '제목 없는 일기';
    credit.textContent = `${entry.author?.display_name || '알 수 없음'} · ${formatShortDate(entry.created_at)}`;
    counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(selected.length).padStart(2, '0')}`;
    progress.setAttribute('aria-valuenow', String(index + 1));
    progress.firstElementChild.style.animation = 'none';
    void progress.firstElementChild.offsetWidth;
    progress.firstElementChild.style.animation = '';
  }

  function schedule() {
    clearInterval(timer);
    timer = paused ? null : setInterval(() => move(1), SLIDE_MS);
    dialog?.classList.toggle('is-paused', paused);
    playButton.textContent = paused ? '재생' : '멈춤';
    playButton.setAttribute('aria-label', paused ? '전시 재생' : '전시 멈춤');
  }

  function move(amount) {
    index = (index + amount + selected.length) % selected.length;
    renderSlide();
  }

  function togglePlayback() {
    if (reducedMotion) return;
    paused = !paused;
    schedule();
  }

  function close() {
    if (dialog?.open) dialog.close();
  }

  function open() {
    if (!selected.length || dialog) return;
    index = 0;
    paused = reducedMotion;
    const closeButton = el('button', { class: 'exhibition__close exhibition__control', type: 'button', 'aria-label': '전시 나가기', onclick: close }, '나가기 ×');
    const previous = el('button', { class: 'exhibition__control', type: 'button', 'aria-label': '이전 작품', onclick: () => move(-1) }, '←');
    const next = el('button', { class: 'exhibition__control', type: 'button', 'aria-label': '다음 작품', onclick: () => move(1) }, '→');
    dialog = el('dialog', { class: 'exhibition', 'aria-label': `${title} 전시 보기` },
      el('header', { class: 'exhibition__header' },
        el('p', { class: 'exhibition__room' }, `${title} · 작은 전시실`), closeButton),
      stage,
      el('footer', { class: 'exhibition__footer' },
        el('div', { class: 'exhibition__caption-wrap' }, caption, credit),
        el('div', { class: 'exhibition__controls' }, previous, playButton, next, counter)),
      progress);
    dialog.style.setProperty('--group-color', groupId == null ? 'var(--accent)' : groupColor(groupId));
    playButton.hidden = reducedMotion;
    dialog.addEventListener('keydown', onKeydown);
    dialog.addEventListener('pointermove', revealControls);
    dialog.addEventListener('close', onClose);
    window.addEventListener('hashchange', close);
    document.body.append(dialog);
    renderSlide();
    dialog.showModal();
    schedule();
    if (typeof dialog.requestFullscreen === 'function') dialog.requestFullscreen().catch(() => {});
    revealControls();
    closeButton.focus({ preventScroll: true });
  }

  function onKeydown(event) {
    if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
    else if (event.code === 'Space' && !event.repeat) { event.preventDefault(); togglePlayback(); }
  }

  function revealControls() {
    dialog?.classList.remove('controls-hidden');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => dialog?.classList.add('controls-hidden'), 1800);
  }

  function onClose() {
    clearInterval(timer);
    clearTimeout(hideTimer);
    if (document.fullscreenElement === dialog) document.exitFullscreen().catch(() => {});
    dialog.removeEventListener('keydown', onKeydown);
    dialog.removeEventListener('pointermove', revealControls);
    dialog.removeEventListener('close', onClose);
    window.removeEventListener('hashchange', close);
    dialog.remove();
    dialog = null;
    trigger.focus({ preventScroll: true });
  }

  return trigger;
}
