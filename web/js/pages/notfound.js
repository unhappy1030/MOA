// 이 파일이 하는 일: 없는 주소에서 피드로 돌아갈 길을 보여준다.
import { el } from '../ui.js';

export async function render(container, params) {
  container.className = 'notfound-page';
  container.append(
    el('p', { class: 'notfound-kicker' }, '찾을 수 없는 기록'),
    el('h1', {}, '404'),
    el('h2', {}, '이 기록은 아직 걸려 있지 않아요.'),
    el('div', { class: 'notfound-media' },
      el('div', { class: 'notfound-clothesline', 'aria-hidden': 'true' },
        el('span', { class: 'notfound-clothesline__pin' })),
      el('img', { class: 'notfound-photo', src: 'assets/photos/flower-paper.jpg', alt: '', width: '1200', height: '1800', decoding: 'async' })),
    el('a', { class: 'button-link', href: '#/' }, '처음으로 ', el('span', { 'aria-hidden': 'true' }, '↗')),
  );
}
