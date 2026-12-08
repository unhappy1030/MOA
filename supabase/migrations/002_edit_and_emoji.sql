-- 이 파일이 하는 일: 일기 수정(과제 05)과 일기 이모티콘(과제 04)을 위한 컬럼·RPC 를 추가한다.
-- 둘 다 작성자 본인 글만 고칠 수 있다. 기존 데이터는 바꾸지 않는다 (emoji 는 비어 있음).
-- 예전에 update_entry 만 만든 적이 있어도 다시 실행할 수 있게 or replace / if not exists 를 쓴다.
begin;

alter table public.entries
  add column if not exists emoji text check (emoji is null or char_length(emoji) between 1 and 8);

create or replace function public.update_entry(p_id uuid, p_title text, p_body text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  update public.entries
  set title = trim(p_title), body = trim(p_body)
  where id = p_id and author_id = auth.uid();
  if not found then
    raise exception 'entry not found or not yours' using errcode = '42501';
  end if;
end;
$$;

-- p_emoji 가 null 이면 이모티콘을 뗀다.
create or replace function public.update_entry_emoji(p_id uuid, p_emoji text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  update public.entries
  set emoji = p_emoji
  where id = p_id and author_id = auth.uid();
  if not found then
    raise exception 'entry not found or not yours' using errcode = '42501';
  end if;
end;
$$;

revoke all on function
  public.update_entry(uuid, text, text), public.update_entry_emoji(uuid, text)
  from public, anon;
grant execute on function
  public.update_entry(uuid, text, text), public.update_entry_emoji(uuid, text)
  to authenticated;

commit;
