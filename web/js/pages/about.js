// 이 파일이 하는 일: MOA 소개와 함께 기록하는 방법을 보여준다.
import { dragScroller } from '../components/dragScroller.js';
import { el } from '../ui.js';

export async function render(container, params) {
  const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  const sections = [
    ['01', '함께 쓰기', '각자의 하루를 쓰고, 서로의 이야기를 읽어요. 같은 시간을 다르게 기억하는 마음들이 한곳에 남아요.'],
    ['02', '그룹에 모으기', '가족이나 친구와 작은 방을 만들어요. 함께 나누고 싶은 일기만 골라 한곳에 모을 수 있어요.'],
    ['03', '나만 보기도 돼요', '모든 기록을 나눌 필요는 없어요. 혼자 간직하고 싶은 하루는 나만 볼 수 있게 남겨요.'],
  ];

  let scroller;
  let currentIndex = 0;
  let stride = 0;
  let measuredAtWidth = 0;
  const count = el('span', { class: 'about-reel__count', 'aria-live': 'polite' }, '01 / 03');
  const previous = el('button', { type: 'button', class: 'about-reel__arrow', 'aria-label': '이전 소개', disabled: true, onclick: () => scroller?.scrollByItem(-1) }, '←');
  const next = el('button', { type: 'button', class: 'about-reel__arrow', 'aria-label': '다음 소개', onclick: () => scroller?.scrollByItem(1) }, '→');
  const cards = sections.map(([number, title, body]) =>
    el('section', { class: 'about-reel__card', 'aria-label': `${number} ${title}` },
      el('span', { class: 'about-reel__pin', 'aria-hidden': 'true' }),
      el('p', { class: 'about-number' }, `${number} / 03`),
      el('h3', {}, title),
      el('p', { class: 'about-reel__body' }, body)));
  const track = el('div', { class: 'about-reel__track' }, cards);
  const viewport = el('div', { class: 'about-reel__viewport', role: 'region', 'aria-roledescription': '릴', 'aria-label': 'MOA 소개 세 장', tabindex: '0' }, track);
  const itemStep = () => cards[0].offsetWidth + parseFloat(getComputedStyle(track).gap);

  function updatePosition(x) {
    if (!Number.isFinite(x)) return;
    if (!stride || measuredAtWidth !== window.innerWidth) {
      stride = itemStep();
      measuredAtWidth = window.innerWidth;
    }
    if (!Number.isFinite(stride) || stride <= 0) return;
    const index = Math.max(0, Math.min(cards.length - 1, Math.round(Math.abs(x) / stride)));
    if (index === currentIndex) return;
    currentIndex = index;
    count.textContent = `${String(index + 1).padStart(2, '0')} / 03`;
    previous.disabled = index === 0;
    next.disabled = index === cards.length - 1;
  }

  container.className = 'about-page';
  container.append(
    el('header', { class: 'about-hero', 'data-reveal': '' },
      el('div', { class: 'about-hero__masthead' },
        el('p', { class: 'about-kicker' }, 'MOA 일보'),
        el('p', { class: 'about-hero__date' }, today)),
      el('div', { class: 'about-hero__story' },
        el('div', { class: 'about-hero__copy' },
          el('h1', {}, '우리의 하루가', el('br'), '함께 남는 곳.'),
          el('p', { class: 'about-intro' }, 'MOA는 함께 쓰고, 함께 모으는 일기예요. 작은 순간도 오래 기억할 수 있도록, 기록할 자리를 만들었어요.')),
        el('figure', { class: 'about-hero__photo' },
          el('img', { src: 'assets/photos/envelopes-flowers.jpg', alt: '', width: '1800', height: '1200', decoding: 'async' }),
          el('figcaption', {}, '함께 모은 날들의 기록 · 사진 Olha Vilkha / Unsplash')))),
    el('section', { class: 'about-reel', 'data-reveal': '' },
      el('div', { class: 'about-reel__header' },
        el('div', {}, el('p', { class: 'about-kicker' }, '세 가지 기록 방법'), el('h2', {}, '모아 쓰는 방법')),
        el('div', { class: 'about-reel__controls' }, previous, count, next)),
      viewport,
      el('p', { class: 'about-reel__hint' }, '← 끌어서 이야기를 넘겨 보세요 →')),
    el('section', { class: 'about-makers', 'data-reveal': '', style: '--i:4' },
      el('p', { class: 'about-kicker' }, 'MOA를 만든 사람들'),
      el('h2', {}, '만든 사람들'),
      el('ul', { class: 'about-makers__list' },
        el('li', {}, '이향우'),
        el('li', {}, '강주아'),
        el('li', {}, '김예은')),
      el('p', { class: 'about-makers__note' }, '그리고 MOA를 함께 쓰는 모든 사람들')),
    el('a', { class: 'button-link', href: '#/groups' }, '함께 시작하기 ', el('span', { 'aria-hidden': 'true' }, '↗')),
    el('p', { class: 'about-photo-credit' }, '사진: Unsplash · Fiona Murray-deGraaff, Megs Harrison, Olha Vilkha, Angèle Kamp, Milad Fakurian'),
  );

  requestAnimationFrame(() => {
    if (!container.isConnected) return;
    scroller = dragScroller(viewport, track, { onMove: updatePosition, itemWidth: itemStep, ariaLabel: 'MOA 소개 세 장' });
    window.addEventListener('hashchange', () => scroller.destroy(), { once: true });
  });
}
