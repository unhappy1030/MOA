// 이 파일이 하는 일: 그룹의 일기를 액자로 걸고 클릭 시 글 상세로 이어지는 전시실 벽을 만든다.
import { dragScroller } from './dragScroller.js';
import { attachEntryPhoto } from './entryPhoto.js';
import { el, formatShortDate, groupColor } from '../ui.js';

function frameSize(body = '') {
  if (body.length < 180) return 'gallery-wall__item--small';
  if (body.length < 420) return 'gallery-wall__item--medium';
  return 'gallery-wall__item--large';
}

function frame(entry, index) {
  const author = entry.author?.display_name || '알 수 없음';
  const mat = el('div', { class: 'gallery-wall__mat' },
    el('p', { class: 'gallery-wall__date' }, formatShortDate(entry.created_at)),
    el('h3', { class: 'gallery-wall__title' },
      // ── 과제 04 연결 (함수: frame) ──
      entry.emoji ? el('span', { class: 'entry-emoji', 'aria-hidden': 'true' }, entry.emoji) : null,
      entry.title || '제목 없는 일기'),
    el('p', { class: 'gallery-wall__excerpt' }, entry.body || ''));
  const item = el('div', { class: `gallery-wall__item ${frameSize(entry.body || '')}` },
    el('a', {
      class: 'gallery-wall__frame',
      href: `#/entry/${encodeURIComponent(entry.id)}`,
    },
    mat),
    el('p', { class: 'gallery-wall__caption' }, entry.title || '제목 없는 일기'),
    el('p', { class: 'gallery-wall__credit' }, `${author} · ${formatShortDate(entry.created_at)}`));
  item.style.setProperty('--frame-offset', `${((index * 7) % 5 - 2) * 12}px`);
  item.style.setProperty('--arrival-delay', `${index * 60}ms`);
  attachEntryPhoto(entry, mat, 'gallery-wall__photo', { afterFirst: false });
  return item;
}

function flipToEntry(link) {
  const href = link.getAttribute('href');
  if (!href) return null;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof link.animate !== 'function') {
    location.hash = href.slice(1);
    return null;
  }

  const rect = link.getBoundingClientRect();
  const clone = link.cloneNode(true);
  const targetWidth = Math.min(window.innerWidth - 48, 680);
  const targetHeight = Math.min(window.innerHeight - 64, 680);
  const dx = window.innerWidth / 2 - (rect.left + rect.width / 2);
  const dy = window.innerHeight / 2 - (rect.top + rect.height / 2);
  clone.setAttribute('aria-hidden', 'true');
  clone.setAttribute('tabindex', '-1');
  clone.style.position = 'fixed';
  clone.style.zIndex = '100';
  clone.style.top = `${rect.top}px`;
  clone.style.left = `${rect.left}px`;
  clone.style.width = `${rect.width}px`;
  clone.style.height = `${rect.height}px`;
  clone.style.margin = '0';
  clone.style.pointerEvents = 'none';
  clone.style.visibility = 'visible';
  clone.style.transform = 'none';
  document.body.append(clone);
  link.style.visibility = 'hidden';
  const animation = clone.animate([
    { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
    { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${targetWidth / rect.width}, ${targetHeight / rect.height})` },
  ], { duration: 400, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' });
  let cancelled = false;
  const cleanUp = () => {
    clone.remove();
    link.style.removeProperty('visibility');
  };
  animation.finished.catch(() => {}).then(() => {
    if (cancelled) return;
    cleanUp();
    location.hash = href.slice(1);
  });
  return () => {
    cancelled = true;
    animation.cancel();
    cleanUp();
  };
}

export function galleryWall(entries, { title, groupId } = {}) {
  const section = el('section', { class: `gallery-wall${entries.length ? '' : ' gallery-wall--empty'}` });
  section.style.setProperty('--gallery-color', groupColor(groupId ?? entries[0]?.groups?.[0]?.id ?? ''));
  section.append(el('header', { class: 'gallery-wall__heading' },
    el('p', { class: 'gallery-wall__eyebrow' }, '그룹의 일기'),
    title ? el('h2', { class: 'gallery-wall__room' }, `${title}의 기록`) : null));

  if (!entries.length) {
    section.append(el('div', { class: 'gallery-wall__empty-wall' },
      el('span', { class: 'gallery-wall__empty-light', 'aria-hidden': 'true' }),
      el('p', { class: 'gallery-wall__empty-label' }, '아직 걸린 작품이 없어요.')));
    return section;
  }

  const viewport = el('div', { class: 'gallery-wall__viewport' });
  const track = el('div', { class: 'gallery-wall__track' }, entries.map(frame));
  viewport.append(track);
  function nearestItemIndex(x) {
    const items = [...track.children];
    const firstLeft = items[0]?.offsetLeft || 0;
    const offset = -x;
    let current = 0;
    let distance = Infinity;
    for (let index = 0; index < items.length; index++) {
      const itemDistance = Math.abs(items[index].offsetLeft - firstLeft - offset);
      if (itemDistance >= distance) break;
      current = index;
      distance = itemDistance;
    }
    return current;
  }
  const counter = el('p', { class: 'gallery-wall__counter', 'aria-hidden': 'true' }, `01 / ${String(entries.length).padStart(2, '0')}`);
  const progress = el('div', {
    class: 'gallery-wall__progress', role: 'progressbar',
    'aria-label': '전시실 탐색 진행', 'aria-valuemin': '1', 'aria-valuemax': String(entries.length), 'aria-valuenow': '1',
  }, el('span', { class: 'gallery-wall__progress-fill' }));

  let maxScroll = 0;
  let currentX = 0;
  let pointerStart = null;
  let snapAfterRelease = false;
  let cancelFlip = null;
  const previous = el('button', {
    type: 'button', class: 'button-secondary gallery-wall__arrow', 'aria-label': '이전 액자',
    onclick: () => scroller.scrollByItem(-1),
  }, '←');
  const next = el('button', {
    type: 'button', class: 'button-secondary gallery-wall__arrow', 'aria-label': '다음 액자',
    onclick: () => scroller.scrollByItem(1),
  }, '→');
  const measure = () => {
    maxScroll = Math.max(0, track.scrollWidth - viewport.clientWidth);
    previous.disabled = maxScroll === 0;
    next.disabled = maxScroll === 0;
  };
  const scroller = dragScroller(viewport, track, {
    itemOffsets: () => {
      const items = [...track.children];
      const firstLeft = items[0]?.offsetLeft || 0;
      return items.map((item) => item.offsetLeft - firstLeft);
    },
    ariaLabel: `${title || '그룹'} 전시실 벽. 좌우 화살표 키로 한 액자씩 이동할 수 있어요.`,
    onMove: (x) => {
      currentX = x;
      // 지금까지 화면에 들어온 비율. 끝에 닿으면 막대가 꽉 차고 숫자도 마지막 액자가 된다.
      const seen = track.scrollWidth ? Math.min(1, (viewport.clientWidth - x) / track.scrollWidth) : 1;
      const current = Math.max(1, Math.round(seen * entries.length));
      counter.textContent = `${String(current).padStart(2, '0')} / ${String(entries.length).padStart(2, '0')}`;
      progress.setAttribute('aria-valuenow', String(current));
      progress.firstElementChild.style.transform = `scaleX(${seen})`;
      previous.disabled = maxScroll === 0 || x >= -1;
      next.disabled = maxScroll === 0 || x <= -maxScroll + 1;
    },
  });
  measure();
  const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(measure) : null;
  resizeObserver?.observe(viewport);
  const onPointerDown = (event) => {
    pointerStart = { x: event.clientX, offset: currentX };
  };
  const onPointerUpCapture = (event) => {
    snapAfterRelease = viewport.classList.contains('is-dragging');
    if (snapAfterRelease && pointerStart) {
      currentX = Math.max(-maxScroll, Math.min(0, pointerStart.offset + event.clientX - pointerStart.x));
    }
  };
  const onPointerUp = () => {
    if (snapAfterRelease && window.matchMedia('(max-width: 768px)').matches) {
      const items = [...track.children];
      const firstLeft = items[0]?.offsetLeft || 0;
      const target = items[nearestItemIndex(currentX)];
      scroller.scrollTo(-(target?.offsetLeft - firstLeft || 0));
    }
    snapAfterRelease = false;
    pointerStart = null;
  };
  const onFrameClick = (event) => {
    const link = event.target instanceof Element ? event.target.closest('.gallery-wall__frame') : null;
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    cancelFlip?.();
    cancelFlip = flipToEntry(link);
  };
  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointerup', onPointerUpCapture, true);
  viewport.addEventListener('pointerup', onPointerUp);
  viewport.addEventListener('click', onFrameClick);
  section.destroy = () => {
    cancelFlip?.();
    cancelFlip = null;
    scroller.destroy();
    resizeObserver?.disconnect();
    viewport.removeEventListener('pointerdown', onPointerDown);
    viewport.removeEventListener('pointerup', onPointerUpCapture, true);
    viewport.removeEventListener('pointerup', onPointerUp);
    viewport.removeEventListener('click', onFrameClick);
  };

  section.append(viewport,
    el('div', { class: 'gallery-wall__controls' },
      el('p', { class: 'gallery-wall__hint' }, '← 끌어서 전시실을 둘러보세요 →'),
      el('div', { class: 'gallery-wall__navigation' }, previous, next, counter)),
    progress);
  return section;
}
