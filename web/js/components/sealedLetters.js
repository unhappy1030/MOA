// 이 파일이 하는 일: 열리지 않은 편지를 봉투 카드로 모아 보여 준다.
import { el, groupColor } from '../ui.js';

const SEOUL_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
});

function seoulDay(date) {
  const parts = Object.fromEntries(SEOUL_DATE.formatToParts(date).map(({ type, value }) => [type, value]));
  return Math.floor(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86_400_000);
}

function openDate(value) {
  return new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' }).format(new Date(value));
}

function card(letter, mine) {
  const groupId = mine ? letter.groups?.[0]?.id : letter.group_ids?.[0];
  const author = mine ? '내' : (letter.author_name || '누군가');
  const openAt = new Date(letter.open_at);
  const days = Math.max(0, seoulDay(openAt) - seoulDay(new Date()));
  const state = el('span', { class: 'sealed-letter__state', role: 'status', 'aria-live': 'polite' });
  const content = [
    el('span', { class: 'sealed-letter__seal', 'aria-hidden': 'true' }, '✦'),
    el('span', { class: 'sealed-letter__copy' },
      el('span', { class: 'sealed-letter__author' }, `${author}의 편지`),
      el('span', { class: 'sealed-letter__date' }, `${openDate(letter.open_at)}에 열려요`),
      el('span', { class: 'sealed-letter__countdown' }, `D-${days}`)),
    state,
  ];
  const link = mine
    ? el('a', { class: 'sealed-letter', href: `#/entry/${encodeURIComponent(letter.id)}` }, content)
    : el('button', {
      class: 'sealed-letter sealed-letter--locked',
      type: 'button',
      onclick: (event) => {
        const button = event.currentTarget;
        button.classList.remove('is-shaking');
        void button.offsetWidth;
        button.classList.add('is-shaking');
        state.textContent = '아직 열 수 없어요.';
        setTimeout(() => button.classList.remove('is-shaking'), 520);
      },
    }, content);
  link.style.setProperty('--group-color', groupId == null ? 'var(--wood)' : groupColor(groupId));
  return link;
}

export function sealedLetters(others = [], mine = []) {
  const letters = [
    ...others.filter((entry) => entry.open_at && new Date(entry.open_at).getTime() > Date.now()).map((entry) => ({ entry, mine: false })),
    ...mine.filter((entry) => entry.open_at && new Date(entry.open_at).getTime() > Date.now()).map((entry) => ({ entry, mine: true })),
  ].sort((a, b) => new Date(a.entry.open_at) - new Date(b.entry.open_at));
  if (!letters.length) return null;
  return el('section', { class: 'feed-sealed-letters', 'aria-label': '봉인된 편지' },
    el('header', { class: 'feed-sealed-letters__heading' },
      el('p', { class: 'feed-sealed-letters__eyebrow' }, '아직 도착 전인 마음'),
      el('h2', { class: 'feed-sealed-letters__title' }, '봉인된 편지')),
    el('div', { class: 'feed-sealed-letters__track' }, letters.map(({ entry, mine: isMine }) => card(entry, isMine))));
}
