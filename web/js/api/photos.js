// 이 파일이 하는 일: 일기 사진 한 장을 줄여서 올리고, 볼 수 있는 임시 주소를 만든다. (003 마이그레이션 필요)
import { getSession } from './auth.js';
import { supabase } from '../supabase.js';
import { NotReadyError, isMissing } from './notReady.js';

const BUCKET = 'entry-photos';
const MAX_SIDE = 1600;
const urlCache = new Map(); // path → { url, expires }

// 긴 변을 1600px 이하로 줄여 JPEG Blob 으로 만든다(버킷 한도 2MB).
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => (blob ? resolve(blob) : reject(new Error('사진을 줄이지 못했어요.'))), 'image/jpeg', 0.85));
}

// 이미지 파일 하나를 올리고 저장 경로('<내 id>/<무작위>.jpg')를 돌려준다. 글 저장 때 photoPath 로 넘긴다.
export async function uploadPhoto(file) {
  if (!file?.type?.startsWith('image/')) throw new Error('이미지 파일만 올릴 수 있어요.');
  const session = await getSession();
  if (!session) throw new Error('로그인이 필요해요.');
  const blob = await shrink(file);
  const path = `${session.user.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
  if (error) {
    if (isMissing(error)) throw new NotReadyError('사진');
    throw error;
  }
  return path;
}

// 저장 경로 → 1시간짜리 서명 주소. 실패하면 null(사진 없이 보여 준다).
export async function photoUrl(path) {
  if (!path) return null;
  const hit = urlCache.get(path);
  if (hit && hit.expires > Date.now()) return hit.url;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) return null;
  urlCache.set(path, { url: data.signedUrl, expires: Date.now() + 50 * 60 * 1000 });
  return data.signedUrl;
}
