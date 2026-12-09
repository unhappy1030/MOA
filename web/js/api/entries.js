// 이 파일이 하는 일: 피드·그룹·내 글을 조회하고 글 한 개를 읽거나 새 일기를 저장한다.
import { getSession } from './auth.js';
import { supabase } from '../supabase.js';

import { NotReadyError, isMissing } from './notReady.js';

// 글마다 어느 그룹에 공유됐는지 함께 읽는다 (RLS 가 볼 수 있는 것만 돌려준다).
// 003 마이그레이션(사진·공개일·질문 번호)을 실행하기 전에는 그 컬럼이 없으므로 BASE 로 한 번 물러선다.
const BASE = 'id, title, body, emoji, created_at, author_id, author:profiles!author_id(display_name)';
const V3 = ', photo_path, open_at, question_id';
let v3Ready = null; // null = 아직 모름, true/false = 확인됨

// fields 문자열을 받아 질의를 돌려주는 run 을 V3 → BASE 순서로 시도한다.
async function select(run, rest = '') {
  if (v3Ready !== false) {
    const res = await run(BASE + V3 + rest);
    if (!res.error) { v3Ready = true; return res; }
    if (res.error.code !== '42703' && res.error.code !== 'PGRST204') return res; // 컬럼 없음 이외의 오류
    v3Ready = false;
  }
  return run(BASE + rest);
}

// 003 마이그레이션이 적용됐는지 (한 번이라도 글을 읽은 뒤에 정확하다).
export function hasV3() { return v3Ready === true; }
const SHARES = ', shares:entry_shares(group:groups(id, name))';

// shares: [{ group }] → groups: [{ id, name }] 로 평탄화한다.
function flatten({ shares, ...entry }) {
  return { ...entry, groups: (shares || []).map((s) => s.group).filter(Boolean) };
}

// 내가 읽을 수 있는 모든 글 최신순 (내 그룹에 공유된 글 + 내 글)
export async function listFeed() {
  const { data, error } = await select((f) => supabase
    .from('entries')
    .select(f)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false }), SHARES);
  if (error) throw error;
  return data.map(flatten);
}

// 글 한 개. 없거나 볼 수 없으면 null.
export async function getEntry(id) {
  const { data, error } = await select((f) => supabase.from('entries').select(f).eq('id', id).maybeSingle(), SHARES);
  if (error) {
    if (error.code === '22P02') return null; // 올바르지 않은 id 모양
    throw error;
  }
  return data ? flatten(data) : null;
}

export async function listGroupEntries(groupId) {
  // 이 그룹으로 거른 공유 정보(entry_shares!inner)에서 그룹 이름도 같이 읽는다 → groups 는 이 그룹 하나.
  const { data, error } = await select((f) => supabase
    .from('entries')
    .select(f)
    .eq('entry_shares.group_id', groupId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false }), ', entry_shares!inner(group:groups(id, name), group_id)');
  if (error) throw error;
  return data.map(({ entry_shares, ...entry }) => flatten({ ...entry, shares: entry_shares }));
}

export async function listMyEntries() {
  const session = await getSession();
  if (!session) throw new Error('로그인이 필요해요.');

  const { data, error } = await select((f) => supabase
    .from('entries')
    .select(f)
    .eq('author_id', session.user.id)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false }), SHARES);
  if (error) throw error;
  return data.map(flatten);
}

// 새 일기 저장. photoPath(사진)·openAt(타임캡슐 공개일 ISO)·questionId(오늘의 질문 번호)는 선택.
// 003 이 아직 없으면: 추가 값이 없을 때만 예전 create_entry 로 저장하고, 있으면 NotReadyError.
export async function createEntry({ title, body, groupIds, photoPath = null, openAt = null, questionId = null }) {
  const v2 = await supabase.rpc('create_entry_v2', {
    p_title: title,
    p_body: body,
    p_group_ids: groupIds,
    p_photo_path: photoPath,
    p_open_at: openAt,
    p_question_id: questionId,
  });
  if (!v2.error) return v2.data; // 새 글의 id
  if (!isMissing(v2.error)) throw v2.error;
  if (photoPath || openAt) throw new NotReadyError('사진·타임캡슐');

  const { data, error } = await supabase.rpc('create_entry', {
    p_title: title,
    p_body: body,
    p_group_ids: groupIds,
  });
  if (error) throw error;
  return data;
}

// 타임캡슐: 다른 사람이 쓴, 아직 봉인된 글. 제목·본문 없이 { id, author_name, created_at, open_at, group_ids }.
// 003 이 없으면 빈 배열.
export async function listSealed() {
  const { data, error } = await supabase.rpc('list_sealed_entries');
  if (error) {
    if (isMissing(error)) return [];
    throw error;
  }
  return data || [];
}

// ── 팀원 과제 04·05 용 (002 마이그레이션: 작성자 본인 글만) ──
// 내 글의 제목·본문을 고친다.
export async function updateEntry({ id, title, body }) {
  const { error } = await supabase.rpc('update_entry', { p_id: id, p_title: title, p_body: body });
  if (error) throw error;
}

// 내 글의 이모티콘을 바꾼다. emoji 가 null 이면 뗀다.
export async function updateEntryEmoji({ id, emoji }) {
  const { error } = await supabase.rpc('update_entry_emoji', { p_id: id, p_emoji: emoji });
  if (error) throw error;
}
