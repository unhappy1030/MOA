// 이 파일만 고쳐요. 아래 "// [과제 05] 시작" ~ "// [과제 05] 끝" 사이에만 작성하세요.
import { el } from './ui.js';
import { updateEntry } from './fake-api.js';

// [과제 05] 시작

// 제목·본문이 저장해도 되는지 검사한다 (문제 없으면 '')
export function checkEntry(title, body) {
  // TODO: 여기에 작성하세요
}

// 원래 글 내용이 채워진 수정 폼(<form>)을 만든다
export function buildEditForm(entry, onSave, onCancel) {
  // TODO: 여기에 작성하세요
}

// 검사 후 저장하고, 고쳐진 글 객체를 돌려준다
export async function saveEntry(entry, title, body) {
  // TODO: 여기에 작성하세요
}

// [과제 05] 끝
