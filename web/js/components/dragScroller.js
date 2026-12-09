// 이 파일이 하는 일: Pointer Events와 키보드·휠로 가로 트랙을 끌고 넘기는 공통 엔진을 제공한다.
/**
 * viewport는 overflow를 숨기는 바깥 요소, track은 translate3d로 이동하는 안쪽 요소다.
 * itemWidth는 한 장의 너비와 간격(px) 또는 이를 반환하는 함수다. 너비가 다른 항목에는
 * itemOffsets로 첫 항목 기준 각 항목의 시작 위치(px)를 주면 된다.
 * onMove(x, velocity)는 트랙의 x 위치(px, 0 또는 음수)와 이동 속도(px/ms)를 받는다.
 * ariaLabel은 키보드로 초점을 받는 viewport의 접근 가능한 이름이다.
 * Pointer Events는 6px부터 드래그하며, 가로 휠·Shift+휠만 트랙을 움직이고 Arrow/Home/End와
 * 숨겨진 항목의 포커스도 처리한다. reduced-motion에서는 관성·탄성·부드러운 이동을 끈다.
 * 반환된 scrollTo(x)는 목표 translateX, scrollByItem(-1 | 1)은 이전·다음 항목,
 * destroy()는 이벤트·관찰자를 해제한다.
 */
export function dragScroller(viewport, track, { onMove, itemWidth, itemOffsets, ariaLabel } = {}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let x = 0;
  let maxX = 0;
  let velocity = 0;
  let activePointer = null;
  let smoothMotion = null;
  let springMotion = null;
  let frameId = 0;
  let lastFrameTime = 0;
  let suppressClickUntil = 0;

  viewport.tabIndex = viewport.hasAttribute('tabindex') ? viewport.tabIndex : 0;
  if (!viewport.hasAttribute('role')) viewport.setAttribute('role', 'region');
  if (ariaLabel) viewport.setAttribute('aria-label', ariaLabel);

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function bounds() {
    maxX = Math.min(0, viewport.clientWidth - track.scrollWidth);
    x = clamp(x, maxX, 0);
  }

  function resisted(value) {
    if (value > 0) return Math.min(64, value * 0.28);
    if (value < maxX) return Math.max(maxX - 64, maxX + (value - maxX) * 0.28);
    return value;
  }

  function schedule() {
    if (!frameId) frameId = requestAnimationFrame(renderFrame);
  }

  function setPosition(position, speed = 0) {
    track.style.transform = `translate3d(${position}px, 0, 0)`;
    if (typeof onMove === 'function') onMove(position, speed);
  }

  function renderFrame(time) {
    frameId = 0;
    const delta = lastFrameTime ? Math.min(48, time - lastFrameTime) : 16.667;
    lastFrameTime = time;
    let displayX = x;
    let moving = false;
    let frameVelocity = 0;

    if (activePointer?.moved) {
      displayX = reducedMotion.matches ? clamp(x, maxX, 0) : resisted(x);
      moving = true;
      frameVelocity = velocity;
    } else if (smoothMotion) {
      const progress = Math.min(1, (time - smoothMotion.started) / smoothMotion.duration);
      const eased = 1 - (1 - progress) ** 3;
      x = smoothMotion.from + (smoothMotion.to - smoothMotion.from) * eased;
      displayX = x;
      moving = progress < 1;
      frameVelocity = (smoothMotion.to - smoothMotion.from) * 3 * (1 - progress) ** 2 / smoothMotion.duration;
      if (!moving) smoothMotion = null;
    } else if (springMotion) {
      const steps = Math.max(1, Math.round(delta / 16.667));
      for (let index = 0; index < steps; index++) {
        const displacement = x - springMotion.target;
        springMotion.velocity += -displacement * 0.14 - springMotion.velocity * 0.32;
        x += springMotion.velocity;
      }
      displayX = x;
      frameVelocity = springMotion.velocity / 16.667;
      moving = Math.abs(x - springMotion.target) > 0.2 || Math.abs(springMotion.velocity) > 0.15;
      if (!moving) {
        x = springMotion.target;
        displayX = x;
        springMotion = null;
      }
    } else if (Math.abs(velocity) > 0.015) {
      frameVelocity = velocity;
      x += velocity * delta;
      velocity *= 0.94 ** (delta / 16.667);
      if (x < maxX || x > 0) {
        const target = clamp(x, maxX, 0);
        x = resisted(x);
        springMotion = { target, velocity: clamp(velocity * 16.667, -14, 14) };
        velocity = 0;
        moving = true;
        displayX = x;
      } else {
        displayX = x;
        moving = Math.abs(velocity) > 0.015;
      }
    }

    setPosition(displayX, frameVelocity);
    if (moving) {
      track.style.willChange = 'transform';
      schedule();
    } else {
      track.style.removeProperty('will-change');
      lastFrameTime = 0;
    }
  }

  function scrollTo(target) {
    bounds();
    const next = clamp(Number(target) || 0, maxX, 0);
    activePointer = null;
    velocity = 0;
    springMotion = null;
    track.classList.remove('is-dragging');
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    if (reducedMotion.matches || Math.abs(next - x) < 1) {
      x = next;
      smoothMotion = null;
      setPosition(x);
      track.style.removeProperty('will-change');
      return;
    }
    smoothMotion = { from: x, to: next, started: performance.now(), duration: 320 };
    track.style.willChange = 'transform';
    lastFrameTime = 0;
    schedule();
  }

  function getItemStep() {
    const step = typeof itemWidth === 'function' ? itemWidth() : itemWidth;
    return Math.max(1, Number(step) || viewport.clientWidth || 1);
  }

  function scrollByItem(direction) {
    if (itemOffsets) {
      const positions = typeof itemOffsets === 'function' ? itemOffsets() : itemOffsets;
      if (!positions?.length) return;
      const offset = -x;
      let index = 0;
      let distance = Infinity;
      for (let current = 0; current < positions.length; current++) {
        const nextDistance = Math.abs(positions[current] - offset);
        if (nextDistance >= distance) break;
        index = current;
        distance = nextDistance;
      }
      const targetIndex = Math.max(0, Math.min(positions.length - 1, index + direction));
      scrollTo(-positions[targetIndex]);
      return;
    }
    const step = getItemStep();
    const offset = -x;
    const index = direction > 0 ? Math.floor((offset + 1) / step) + 1 : Math.ceil((offset - 1) / step) - 1;
    scrollTo(-index * step);
  }

  function onPointerDown(event) {
    if (!event.isPrimary || event.button !== 0 || activePointer) return;
    if (smoothMotion || springMotion || Math.abs(velocity) > 0.015) {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      x = clamp(x, maxX, 0);
      smoothMotion = null;
      springMotion = null;
      velocity = 0;
      setPosition(x);
      track.style.removeProperty('will-change');
    }
    suppressClickUntil = 0;
    const captureTarget = event.target instanceof Element ? event.target : viewport;
    activePointer = {
      id: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      startOffset: x,
      lastTime: event.timeStamp || performance.now(),
      moved: false,
      captureTarget,
    };
    try {
      captureTarget.setPointerCapture(event.pointerId);
    } catch (error) {
      // Pointer capture is optional in older or detached browser contexts.
    }
  }

  function onPointerMove(event) {
    if (!activePointer || event.pointerId !== activePointer.id) return;
    const pointer = activePointer;
    const distance = event.clientX - pointer.startX;
    if (!pointer.moved && Math.abs(distance) < 6) return;
    if (!pointer.moved) {
      pointer.moved = true;
      smoothMotion = null;
      springMotion = null;
      velocity = 0;
      track.classList.add('is-dragging');
      viewport.classList.add('is-dragging');
    }
    if (event.cancelable) event.preventDefault();
    const now = event.timeStamp || performance.now();
    const elapsed = Math.max(1, now - pointer.lastTime);
    const instantVelocity = (event.clientX - pointer.lastX) / elapsed;
    velocity = velocity * 0.65 + instantVelocity * 0.35;
    pointer.lastX = event.clientX;
    pointer.lastTime = now;
    x = pointer.startOffset + distance;
    schedule();
  }

  function onPointerUp(event) {
    if (!activePointer || event.pointerId !== activePointer.id) return;
    const pointer = activePointer;
    activePointer = null;
    viewport.classList.remove('is-dragging');
    track.classList.remove('is-dragging');
    try {
      if (pointer.captureTarget.hasPointerCapture(event.pointerId)) pointer.captureTarget.releasePointerCapture(event.pointerId);
    } catch (error) {
      // Capture may already be released by the browser.
    }
    if (!pointer.moved) return;

    suppressClickUntil = performance.now() + 350;
    if (reducedMotion.matches) {
      x = clamp(x, maxX, 0);
      velocity = 0;
      springMotion = null;
    } else if (x < maxX || x > 0) {
      const target = clamp(x, maxX, 0);
      x = resisted(x);
      springMotion = { target, velocity: clamp(velocity * 16.667, -14, 14) };
      velocity = 0;
    }
    lastFrameTime = 0;
    schedule();
  }

  function onClick(event) {
    if (event.detail > 0 && performance.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  function onWheel(event) {
    // 세로 휠은 항상 페이지 스크롤로 둔다. 가로 휠(트랙패드 좌우, Shift+휠)만 트랙을 움직인다.
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (!horizontal && !event.shiftKey) return;
    let delta = horizontal ? event.deltaX : event.deltaY;
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) delta *= 16;
    if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) delta *= viewport.clientWidth;
    if (!delta) return;
    const canMove = delta > 0 ? x > maxX : x < 0;
    if (!canMove) return;
    if (event.cancelable) event.preventDefault();
    velocity = 0;
    smoothMotion = null;
    springMotion = null;
    x = clamp(x - delta, maxX, 0);
    schedule();
  }

  function onKeyDown(event) {
    if (event.target !== viewport) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollByItem(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollByItem(1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      scrollTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      scrollTo(maxX);
    }
  }

  function onFocusIn(event) {
    if (event.target === viewport || !(event.target instanceof Element)) return;
    const targetRect = event.target.getBoundingClientRect();
    const viewportRect = viewport.getBoundingClientRect();
    if (targetRect.left < viewportRect.left) scrollTo(x + viewportRect.left - targetRect.left);
    else if (targetRect.right > viewportRect.right) scrollTo(x - (targetRect.right - viewportRect.right));
  }

  const onPointerCancel = (event) => onPointerUp(event);
  const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(() => {
    bounds();
    setPosition(x);
  }) : null;
  resizeObserver?.observe(viewport);
  resizeObserver?.observe(track);
  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', onPointerUp);
  viewport.addEventListener('pointercancel', onPointerCancel);
  viewport.addEventListener('click', onClick, true);
  viewport.addEventListener('wheel', onWheel, { passive: false });
  viewport.addEventListener('keydown', onKeyDown);
  viewport.addEventListener('focusin', onFocusIn);
  bounds();
  setPosition(x);

  return {
    // scrollTo(x)는 트랙의 목표 translateX(px)이며, 0은 처음·음수는 오른쪽으로 이동한 위치다.
    scrollTo,
    scrollByItem,
    destroy() {
      if (frameId) cancelAnimationFrame(frameId);
      try {
        if (activePointer?.captureTarget.hasPointerCapture(activePointer.id)) activePointer.captureTarget.releasePointerCapture(activePointer.id);
      } catch (error) {
        // Capture may already be released by the browser.
      }
      activePointer = null;
      resizeObserver?.disconnect();
      viewport.removeEventListener('pointerdown', onPointerDown);
      viewport.removeEventListener('pointermove', onPointerMove);
      viewport.removeEventListener('pointerup', onPointerUp);
      viewport.removeEventListener('pointercancel', onPointerCancel);
      viewport.removeEventListener('click', onClick, true);
      viewport.removeEventListener('wheel', onWheel);
      viewport.removeEventListener('keydown', onKeyDown);
      viewport.removeEventListener('focusin', onFocusIn);
      viewport.classList.remove('is-dragging');
      track.classList.remove('is-dragging');
      track.style.removeProperty('transform');
      track.style.removeProperty('will-change');
    },
  };
}
