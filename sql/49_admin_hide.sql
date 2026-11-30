-- candid. 관리자 신고 처리 보완: SQL Editor 에 붙여넣고 Run (여러 번 실행해도 안전). 48 이후 실행
--
-- 1) 신고 목록에 '지금 모두에게 가려졌는지'(hidden) 표시
-- 2) 처리 방법 추가: dismiss = 가림 해제(문제 없음, 다시 모두에게 보임) · hide = 가림 유지(삭제 없이 모두에게 가림)
--    (remove = 삭제 · ban = 삭제 + 올린 사람 정지 · unban = 정지 해제 는 48 과 같음)

drop function if exists public.admin_reports();
create function public.admin_reports() returns table (
  kind text, target_id uuid, reports bigint, reasons text, last_at timestamptz,
  author_id uuid, author_name text, author_banned boolean, body text, image_path text, thumb_path text, post_id uuid, owner_id uuid, group_id uuid,
  hidden boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = 'P0001'; end if;
  return query
  with r as (
    select cr.kind, cr.target_id, count(*) as n, string_agg(distinct coalesce(cr.reason, '-'), ', ') as why, max(cr.created_at) as at
      from public.content_reports cr where cr.resolved_at is null group by cr.kind, cr.target_id
  )
  select r.kind, r.target_id, r.n, r.why, r.at,
    coalesce(p.author_id, c.user_id, case when r.kind = 'user' then r.target_id end),
    coalesce(ap.name, p.author_name, cp.name, up.name),
    coalesce(ap.banned_at, cp.banned_at, up.banned_at) is not null,
    coalesce(p.text, c.body, up.bio), p.image_path, p.thumb_path, coalesce(p.id, c.post_id), p.owner_id, p.group_id,
    coalesce(p.flagged, c.flagged, false)
  from r
  left join public.posts p on r.kind = 'post' and p.id = r.target_id
  left join public.profiles ap on ap.id = p.author_id
  left join public.comments c on r.kind = 'comment' and c.id = r.target_id
  left join public.profiles cp on cp.id = c.user_id
  left join public.profiles up on r.kind = 'user' and up.id = r.target_id
  order by r.at desc;
end $$;
revoke all on function public.admin_reports() from public, anon;
grant execute on function public.admin_reports() to authenticated;

create or replace function public.admin_moderate(p_kind text, p_target uuid, p_action text) returns text
language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = 'P0001'; end if;
  if p_action not in ('remove', 'ban', 'unban', 'dismiss', 'hide') then raise exception 'bad_action' using errcode = 'P0001'; end if;
  if p_kind = 'post' then select coalesce(author_id, owner_id) into who from public.posts where id = p_target;
  elsif p_kind = 'comment' then select user_id into who from public.comments where id = p_target;
  elsif p_kind = 'user' then who := p_target;
  else raise exception 'bad_kind' using errcode = 'P0001'; end if;
  if p_action in ('remove', 'ban') then
    if p_kind = 'post' then delete from public.posts where id = p_target; end if;
    if p_kind = 'comment' then delete from public.comments where id = p_target; end if;
  end if;
  if p_action in ('dismiss', 'hide') then -- 가림 해제 / 가림 유지
    if p_kind = 'post' then update public.posts set flagged = (p_action = 'hide') where id = p_target; end if;
    if p_kind = 'comment' then update public.comments set flagged = (p_action = 'hide') where id = p_target; end if;
  end if;
  if p_action = 'dismiss' and p_kind = 'post' then delete from public.post_reports where post_id = p_target; end if; -- 해제하면 다시 3명 기준부터
  if p_action = 'ban' and who is not null then update public.profiles set banned_at = now() where id = who; end if;
  if p_action = 'unban' and who is not null then update public.profiles set banned_at = null where id = who; end if;
  update public.content_reports set resolved_at = now(), resolution = p_action where kind = p_kind and target_id = p_target and resolved_at is null;
  return p_action;
end $$;
revoke all on function public.admin_moderate(text, uuid, text) from public, anon;
grant execute on function public.admin_moderate(text, uuid, text) to authenticated;

-- 3) 신고 함수: 48 과 같고, 댓글 가림 기준을 '처리 안 한 신고 3건'으로
create or replace function public.report_content(p_kind text, p_target uuid, p_reason text default null) returns int
language plpgsql security definer set search_path = '' as $$
declare n int; p public.posts; c public.comments;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = 'P0001'; end if;
  if p_kind = 'post' then
    select * into p from public.posts where id = p_target;
    if p.id is null or p.status <> 'approved' then raise exception 'not_allowed' using errcode = 'P0001'; end if;
    if p.author_id = auth.uid() or p.owner_id = auth.uid() then raise exception 'own_post' using errcode = 'P0001'; end if;
    if p.group_id is not null and not public.can_view_group(p.group_id) then raise exception 'not_allowed' using errcode = 'P0001'; end if;
    if p.group_id is null and not public.can_view_feed(p.owner_id) then raise exception 'not_allowed' using errcode = 'P0001'; end if;
    insert into public.post_reports (post_id, user_id, reason) values (p_target, auth.uid(), left(p_reason, 40)) on conflict do nothing;
    select count(*) into n from public.post_reports where post_id = p_target;
    if n >= 3 then update public.posts set flagged = true where id = p_target; end if;
    insert into public.post_hides (user_id, post_id) values (auth.uid(), p_target) on conflict do nothing;
  elsif p_kind = 'comment' then
    select * into c from public.comments where id = p_target;
    if c.id is null then raise exception 'not_allowed' using errcode = 'P0001'; end if;
    if c.user_id = auth.uid() then raise exception 'own_post' using errcode = 'P0001'; end if;
    insert into public.comment_hides (user_id, comment_id) values (auth.uid(), p_target) on conflict do nothing;
  elsif p_kind = 'user' then
    if p_target = auth.uid() then raise exception 'self' using errcode = 'P0001'; end if;
  else
    raise exception 'bad_kind' using errcode = 'P0001';
  end if;
  insert into public.content_reports (reporter_id, kind, target_id, reason) values (auth.uid(), p_kind, p_target, left(p_reason, 60))
  on conflict do nothing;
  select count(*) into n from public.content_reports where kind = p_kind and target_id = p_target and resolved_at is null; -- 관리자가 처리(가림 해제 등)한 신고는 세지 않음
  if p_kind = 'comment' and n >= 3 then update public.comments set flagged = true where id = p_target; end if;
  return n;
end $$;
revoke all on function public.report_content(text, uuid, text) from public, anon;
grant execute on function public.report_content(text, uuid, text) to authenticated;
