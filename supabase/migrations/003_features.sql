-- 이 파일이 하는 일: 추가 기능(docs/feature-ideas.md) 중 DB가 필요한 것들을 만든다.
--   ⑦ 댓글·'읽었어요' 도장  ⑧ 사진 한 장 첨부  ⑨ 타임캡슐(예약 공개)  + ③ 오늘의 질문 번호 저장
-- 기존 데이터는 바꾸지 않는다(새 컬럼은 모두 비어 있음). 다시 실행해도 되게 if not exists / or replace 를 쓴다.
-- 실행: Supabase 대시보드 → SQL Editor → 이 파일 전체 붙여넣기 → Run.
begin;

-- ── 글에 붙는 새 값 ─────────────────────────────────────
alter table public.entries
  add column if not exists photo_path  text check (photo_path is null or char_length(photo_path) <= 200),
  add column if not exists open_at     timestamptz,
  add column if not exists question_id int check (question_id is null or question_id between 0 and 9999);

-- ⑨ 타임캡슐: 공개일 전에는 작성자만 글을 읽는다. 다른 사람에게는 '봉인된 편지'(제목·본문 없이)만 보인다.
drop policy if exists entries_read on public.entries;
create policy entries_read on public.entries for select to authenticated
  using (
    author_id = (select auth.uid())
    or (private.can_read_entry(id) and (open_at is null or open_at <= now()))
  );

-- 봉인된 글 목록(내가 볼 수 있는 그룹에 공유된 것만). 제목·본문은 돌려주지 않는다.
create or replace function public.list_sealed_entries()
returns table (id uuid, author_name text, created_at timestamptz, open_at timestamptz, group_ids uuid[])
language sql stable security definer set search_path = '' as $$
  select e.id, p.display_name, e.created_at, e.open_at,
         array_agg(s.group_id) filter (where private.is_group_member(s.group_id))
  from public.entries e
  join public.profiles p on p.id = e.author_id
  join public.entry_shares s on s.entry_id = e.id
  where e.open_at > now()
    and e.author_id <> auth.uid()
    and private.can_read_entry(e.id)
  group by e.id, p.display_name, e.created_at, e.open_at
  order by e.open_at;
$$;

-- 새 글 저장(사진·공개일·질문 번호 포함). 기존 create_entry 는 그대로 둔다.
create or replace function public.create_entry_v2(
  p_title text, p_body text, p_group_ids uuid[],
  p_photo_path text default null, p_open_at timestamptz default null, p_question_id int default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
  gid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  foreach gid in array coalesce(p_group_ids, '{}') loop
    if not private.is_group_member(gid) then
      raise exception 'not a member of group %', gid using errcode = '42501';
    end if;
  end loop;
  -- 사진은 내 폴더(<내 id>/...)에 올린 것만 붙일 수 있다.
  if p_photo_path is not null and split_part(p_photo_path, '/', 1) <> auth.uid()::text then
    raise exception 'photo must be in your folder' using errcode = '42501';
  end if;
  if p_open_at is not null and p_open_at <= now() then
    p_open_at := null; -- 이미 지난 날짜면 바로 공개
  end if;
  insert into public.entries (author_id, title, body, photo_path, open_at, question_id)
  values (auth.uid(), trim(p_title), trim(p_body), p_photo_path, p_open_at, p_question_id)
  returning id into new_id;
  insert into public.entry_shares (entry_id, group_id)
  select new_id, x from unnest(coalesce(p_group_ids, '{}')) as x
  on conflict do nothing;
  return new_id;
end;
$$;

-- ── ⑦ 댓글 ───────────────────────────────────────────────
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now()
);
create index if not exists comments_entry_idx on public.comments (entry_id, created_at);
alter table public.comments enable row level security;
revoke all privileges on table public.comments from public, anon, authenticated;
grant select on table public.comments to authenticated;

-- 글을 읽을 수 있으면 그 글의 댓글도 읽는다(entries 의 RLS 가 하위 질의에도 적용된다).
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select to authenticated
  using (exists (select 1 from public.entries e where e.id = entry_id));

-- ── ⑦ '읽었어요' 도장 ───────────────────────────────────
create table if not exists public.stamps (
  entry_id uuid not null references public.entries (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (entry_id, user_id)
);
alter table public.stamps enable row level security;
revoke all privileges on table public.stamps from public, anon, authenticated;
grant select on table public.stamps to authenticated;

drop policy if exists stamps_read on public.stamps;
create policy stamps_read on public.stamps for select to authenticated
  using (exists (select 1 from public.entries e where e.id = entry_id));

-- 내가 읽을 수 있는(공개된) 글인지
create or replace function private.can_open_entry(eid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.entries e
    where e.id = eid
      and (e.author_id = (select auth.uid())
           or (private.can_read_entry(e.id) and (e.open_at is null or e.open_at <= now())))
  );
$$;

create or replace function public.add_comment(p_entry_id uuid, p_body text)
returns public.comments language plpgsql security definer set search_path = '' as $$
declare
  c public.comments;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not private.can_open_entry(p_entry_id) then
    raise exception 'entry not found' using errcode = '42501';
  end if;
  insert into public.comments (entry_id, author_id, body)
  values (p_entry_id, auth.uid(), trim(p_body))
  returning * into c;
  return c;
end;
$$;

create or replace function public.delete_comment(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from public.comments where id = p_id and author_id = auth.uid();
  if not found then raise exception 'comment not found or not yours' using errcode = '42501'; end if;
end;
$$;

-- 도장을 찍었으면 떼고, 안 찍었으면 찍는다. 결과(true = 지금 찍혀 있음)를 돌려준다.
create or replace function public.toggle_stamp(p_entry_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not private.can_open_entry(p_entry_id) then
    raise exception 'entry not found' using errcode = '42501';
  end if;
  delete from public.stamps where entry_id = p_entry_id and user_id = auth.uid();
  if found then return false; end if;
  insert into public.stamps (entry_id, user_id) values (p_entry_id, auth.uid());
  return true;
end;
$$;

revoke all on function
  public.list_sealed_entries(),
  public.create_entry_v2(text, text, uuid[], text, timestamptz, int),
  public.add_comment(uuid, text), public.delete_comment(uuid), public.toggle_stamp(uuid),
  private.can_open_entry(uuid)
  from public, anon;
grant execute on function
  public.list_sealed_entries(),
  public.create_entry_v2(text, text, uuid[], text, timestamptz, int),
  public.add_comment(uuid, text), public.delete_comment(uuid), public.toggle_stamp(uuid),
  private.can_open_entry(uuid)
  to authenticated;

-- ── ⑧ 사진 저장소 ────────────────────────────────────────
-- 비공개 버킷, 2MB 이하 이미지. 경로는 '<내 user id>/<무작위>.jpg'.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('entry-photos', 'entry-photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists entry_photos_insert on storage.objects;
create policy entry_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'entry-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 내가 올린 사진, 또는 내가 읽을 수 있는 글에 붙은 사진만 볼 수 있다.
drop policy if exists entry_photos_read on storage.objects;
create policy entry_photos_read on storage.objects for select to authenticated
  using (
    bucket_id = 'entry-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text
         or exists (select 1 from public.entries e where e.photo_path = name))
  );

drop policy if exists entry_photos_delete on storage.objects;
create policy entry_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'entry-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
