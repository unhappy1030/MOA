// 이 파일이 하는 일: 비어 있지 않은 메타 항목을 가운데점으로 연결해 보여준다.
import { el } from '../ui.js';

export function metaLine(parts = []) {
  const content = parts.filter((part) => part != null && String(part).trim()).map(String).join(' · ');
  return el('p', { class: 'meta-line' }, content);
}
