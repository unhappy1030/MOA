// 이 파일이 하는 일: 글의 댓글과 '읽었어요' 도장을 읽고 쓴다. (003 마이그레이션 필요)
import { supabase } from '../supabase.js';
import { NotReadyError, isMissing } from './notReady.js';

function check(error, feature) {
  if (!error) return;
  if (isMissing(error)) throw new NotReadyError(feature);
  throw error;
}

// 오래된 순. [{ id, body, created_at, author_id, author: { display_name } }]
export async function listComments(entryId) {
  const { data, error } = await supabase
    .from('comments')
    .select('id, body, created_at, author_id, author:profiles(display_name)')
    .eq('entry_id', entryId)
    .order('created_at', { ascending: true });
  check(error, '댓글');
  return data;
}

// 새 댓글(1~300자). 저장된 댓글 행을 돌려준다(author 는 없음 → 화면에서 내 이름으로 채운다).
export async function addComment(entryId, body) {
  const { data, error } = await supabase.rpc('add_comment', { p_entry_id: entryId, p_body: body });
  check(error, '댓글');
  return data;
}

export async function deleteComment(id) {
  const { error } = await supabase.rpc('delete_comment', { p_id: id });
  check(error, '댓글');
}

// [{ user_id, created_at, user: { display_name } }]
export async function listStamps(entryId) {
  const { data, error } = await supabase
    .from('stamps')
    .select('user_id, created_at, user:profiles(display_name)')
    .eq('entry_id', entryId)
    .order('created_at', { ascending: true });
  check(error, '도장');
  return data;
}

// 찍혀 있으면 떼고 아니면 찍는다. 결과 true = 지금 찍혀 있음.
export async function toggleStamp(entryId) {
  const { data, error } = await supabase.rpc('toggle_stamp', { p_entry_id: entryId });
  check(error, '도장');
  return data;
}
