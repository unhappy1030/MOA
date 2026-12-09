// 이 파일이 하는 일: 글 사진의 서명 URL을 불러와 카드 맨 위에 안전하게 추가한다.
import { photoUrl } from '../api/photos.js';

export function attachEntryPhoto(entry, container, className, { afterFirst = true } = {}) {
  if (!entry.photo_path) return;
  photoUrl(entry.photo_path).then((url) => {
    if (!url) return;
    const image = document.createElement('img');
    image.className = className;
    image.src = url;
    image.alt = `${entry.title || '일기'} 사진`;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.draggable = false;
    image.addEventListener('error', () => image.remove(), { once: true });
    container.insertBefore(image, afterFirst ? (container.children[1] || null) : container.firstChild);
    container.classList.add('has-photo');
  }).catch(() => {});
}
