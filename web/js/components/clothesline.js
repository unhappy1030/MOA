// 이 파일이 하는 일: 최근 일기를 집게로 건 빨랫줄과 드래그 안내·진행 조작을 만든다.
import { dragScroller } from './dragScroller.js';
import { attachEntryPhoto } from './entryPhoto.js';
import { el, formatShortDate, groupColor } from '../ui.js';

function wire() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'clothesline__wire');
  svg.setAttribute('viewBox', '0 0 1200 44');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M 0 4 Q 600 18 1200 4');
  svg.append(path);
  return svg;
}

function clip() {
  return el('span', { class: 'clothesline__clip', 'aria-hidden': 'true' },
    el('span', { class: 'clothesline__clip-part' }),
    el('span', { class: 'clothesline__clip-part' }));
}

function makeCard(entry, index) {
  const groups = (entry.groups || []).map((group) => group.name).filter(Boolean).join(' / ') || '나만 보기';
  const groupId = entry.groups?.[0]?.id;
  const hanger = el('div', { class: 'clothesline__hanger' },
    clip(),
    el('div', { class: 'clothesline__swing' },
      el('div', { class: 'clothesline__sway' },
        el('a', {
          class: 'clothesline__card',
          href: `#/entry/${encodeURIComponent(entry.id)}`,
        },
        el('span', { class: 'clothesline__stripe', 'aria-hidden': 'true' }),
        el('p', { class: 'clothesline__date' }, formatShortDate(entry.created_at)),
        el('h2', { class: 'clothesline__title' },
          // ── 과제 04 연결 (함수: makeCard) ──
          entry.emoji ? el('span', { class: 'entry-emoji', 'aria-hidden': 'true' }, entry.emoji) : null,
          entry.title || '제목 없는 일기'),
        el('p', { class: 'clothesline__excerpt' }, entry.body || ''),
        el('div', { class: 'clothesline__footer' },
          el('span', {}, entry.author?.display_name || '알 수 없음'),
          el('span', {}, groups))))));
  hanger.querySelector('.clothesline__card').style.setProperty('--group-color', groupId == null ? 'var(--line)' : groupColor(groupId));
  attachEntryPhoto(entry, hanger.querySelector('.clothesline__card'), 'clothesline__photo');

  const rest = ((index % 5) - 2) * 0.7;
  const duration = 3.2 + (index % 5) * 0.35;
  hanger.style.setProperty('--rest-angle', `${rest}deg`);
  hanger.style.setProperty('--arrival-delay', `${index * 60}ms`);
  hanger.querySelector('.clothesline__sway').style.setProperty('--sway-duration', `${duration}s`);
  hanger.querySelector('.clothesline__sway').style.setProperty('--sway-delay', `${(index % 5) * 120}ms`);
  return hanger;
}

function emptyLine() {
  const pegs = el('div', { class: 'clothesline__empty-pegs', 'aria-hidden': 'true' },
    ...[0, 1, 2].map(() => el('span', { class: 'clothesline__empty-peg' }, clip())));
  return el('div', { class: 'clothesline__empty-track' }, wire(), pegs,
    el('p', { class: 'clothesline__empty-label' }, '아직 줄에 걸린 일기가 없어요.'));
}

export function clothesline(entries, { hint = true } = {}) {
  const section = el('section', { class: `clothesline${entries.length ? '' : ' clothesline--empty'}` });
  if (!entries.length) {
    section.append(emptyLine());
    return section;
  }

  const viewport = el('div', { class: 'clothesline__viewport' });
  const track = el('div', { class: 'clothesline__track' }, wire(), entries.map(makeCard));
  const wirePath = track.querySelector('.clothesline__wire path');
  const hangers = [...track.querySelectorAll('.clothesline__hanger')];
  viewport.append(track);

  const hintText = el('p', { class: 'clothesline__hint' }, '← 끌어서 줄을 당겨 보세요 →');
  const previous = el('button', {
    type: 'button', class: 'button-secondary clothesline__arrow', 'aria-label': '이전 일기',
    onclick: () => scroller.scrollByItem(-1),
  }, '←');
  const next = el('button', {
    type: 'button', class: 'button-secondary clothesline__arrow', 'aria-label': '다음 일기',
    onclick: () => scroller.scrollByItem(1),
  }, '→');
  const counter = el('p', { class: 'clothesline__counter', 'aria-hidden': 'true' }, `01 / ${String(entries.length).padStart(2, '0')}`);
  const progress = el('div', {
    class: 'clothesline__progress', role: 'progressbar',
    'aria-label': '빨랫줄 탐색 진행', 'aria-valuemin': '1', 'aria-valuemax': String(entries.length), 'aria-valuenow': '1',
  }, el('span', { class: 'clothesline__progress-fill' }));

  let step = 1;
  let maxScroll = 0;
  let didDrag = false;
  let lastPointerX = null;
  let lastPointerTime = 0;
  let dragVelocity = 0;
  let currentSag = 18;
  function applySag(sag = currentSag) {
    currentSag = sag;
    wirePath.setAttribute('d', `M 0 4 Q 600 ${sag} 1200 4`);
    const trackWidth = track.clientWidth || track.scrollWidth;
    hangers.forEach((hanger, index) => {
      const hasLayout = trackWidth > 0 && hanger.offsetWidth > 0;
      const t = hasLayout
        ? (hanger.offsetLeft + hanger.offsetWidth / 2) / trackWidth
        : (index + 0.5) / hangers.length;
      const position = Math.min(1, Math.max(0, t));
      const inverse = 1 - position;
      const svgY = inverse * inverse * 4 + 2 * inverse * position * sag + position * position * 4;
      hanger.style.setProperty('--line-drop', `${(svgY * 36 / 44).toFixed(2)}px`);
    });
  }
  const startDrag = (event) => {
    cancelSwingRebound();
    lastPointerX = event.clientX;
    lastPointerTime = event.timeStamp || performance.now();
    dragVelocity = 0;
  };
  const onDragMove = (event) => {
    if (!viewport.classList.contains('is-dragging')) return;
    if (!didDrag) {
      didDrag = true;
      section.classList.add('has-dragged');
    }
    const now = event.timeStamp || performance.now();
    const elapsed = Math.max(1, now - lastPointerTime);
    const instantVelocity = (event.clientX - lastPointerX) / elapsed;
    dragVelocity = dragVelocity * 0.65 + instantVelocity * 0.35;
    lastPointerX = event.clientX;
    lastPointerTime = now;
    const angle = Math.max(-8, Math.min(8, -dragVelocity * 3));
    for (const hanger of track.querySelectorAll('.clothesline__hanger')) {
      hanger.querySelector('.clothesline__swing').style.setProperty('--pull-angle', `${angle}deg`);
    }
  };
  const resetPullAngle = () => {
    for (const hanger of track.querySelectorAll('.clothesline__hanger')) {
      const swing = hanger.querySelector('.clothesline__swing');
      const angle = Number.parseFloat(swing.style.getPropertyValue('--pull-angle')) || 0;
      const lift = hanger.style.getPropertyValue('--card-lift') || '0px';
      swing.style.setProperty('--pull-angle', '0deg');
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(angle) < 0.1) continue;
      swing.animate(
        [angle, -angle * 0.55, angle * 0.3, -angle * 0.15, 0]
          .map((rotation) => ({ transform: `translateY(${lift}) rotate(${rotation}deg)` })),
        { duration: 640, easing: 'cubic-bezier(.2,.7,.2,1)' },
      );
    }
    lastPointerX = null;
    lastPointerTime = 0;
    dragVelocity = 0;
  };
  const cancelSwingRebound = () => {
    for (const hanger of track.querySelectorAll('.clothesline__hanger')) {
      hanger.querySelector('.clothesline__swing').getAnimations().forEach((animation) => animation.cancel());
    }
  };
  const measure = () => {
    const card = track.querySelector('.clothesline__hanger');
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    step = Math.max(1, (card?.offsetWidth || 1) + gap);
    maxScroll = Math.max(0, track.scrollWidth - viewport.clientWidth);
    previous.disabled = maxScroll === 0;
    next.disabled = maxScroll === 0;
  };

  const scroller = dragScroller(viewport, track, {
    itemWidth: () => step,
    ariaLabel: '최근 일기 빨랫줄. 좌우 화살표 키로 한 장씩 이동할 수 있어요.',
    onMove: (x, velocity) => {
      applySag(18 + Math.min(12, Math.abs(velocity) * 8));
      // 지금까지 화면에 들어온 비율. 끝에 닿으면 막대가 꽉 차고 숫자도 마지막 장이 된다.
      const seen = track.scrollWidth ? Math.min(1, (viewport.clientWidth - x) / track.scrollWidth) : 1;
      const current = Math.max(1, Math.round(seen * entries.length));
      counter.textContent = `${String(current).padStart(2, '0')} / ${String(entries.length).padStart(2, '0')}`;
      progress.setAttribute('aria-valuenow', String(current));
      progress.firstElementChild.style.transform = `scaleX(${seen})`;
      previous.disabled = maxScroll === 0 || x >= -1;
      next.disabled = maxScroll === 0 || x <= -maxScroll + 1;
      if (viewport.classList.contains('is-dragging')) {
        if (!didDrag) {
          didDrag = true;
          section.classList.add('has-dragged');
        }
        const angle = Math.max(-8, Math.min(8, -velocity * 3));
        for (const hanger of track.querySelectorAll('.clothesline__hanger')) {
          hanger.querySelector('.clothesline__swing').style.setProperty('--pull-angle', `${angle}deg`);
        }
      }
    },
  });
  const refreshLayout = () => {
    measure();
    applySag(currentSag);
  };
  const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(refreshLayout) : null;
  resizeObserver?.observe(viewport);
  resizeObserver?.observe(track);
  const initialFrame = requestAnimationFrame(refreshLayout);
  viewport.addEventListener('pointermove', onDragMove);
  viewport.addEventListener('pointerdown', startDrag);
  viewport.addEventListener('pointerup', resetPullAngle);
  viewport.addEventListener('pointercancel', resetPullAngle);
  section.destroy = () => {
    cancelAnimationFrame(initialFrame);
    cancelSwingRebound();
    viewport.removeEventListener('pointermove', onDragMove);
    viewport.removeEventListener('pointerdown', startDrag);
    viewport.removeEventListener('pointerup', resetPullAngle);
    viewport.removeEventListener('pointercancel', resetPullAngle);
    scroller.destroy();
    resizeObserver?.disconnect();
  };

  const controls = el('div', { class: 'clothesline__controls' },
    hint ? hintText : el('span', { class: 'clothesline__hint', 'aria-hidden': 'true' }),
    el('div', { class: 'clothesline__navigation' }, previous, next, counter));
  section.append(viewport, controls, progress);
  return section;
}
