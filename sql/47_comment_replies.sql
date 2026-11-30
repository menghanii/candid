-- candid. 댓글 답글 + 친구 언급(@) + 댓글 좋아요: SQL Editor 에 붙여넣고 Run (여러 번 실행해도 안전). 46 이후 실행
--
-- 1) 답글: comments.parent_id = 원래 댓글(항상 1단계. 답글에 단 답글도 원래 댓글에 붙음), reply_to = 누구에게 단 답글인지
-- 2) 언급: comments.mentions = [{ "id": 사용자 id, "n": 쓸 때의 이름 }]
--    저장할 때 서버가 다시 거름: 그 게시물을 볼 수 없는 사람·서로 차단한 사람·나 자신·중복은 빠짐(최대 10명)
-- 3) 언급 후보: mention_candidates(게시물) = 나와 친구(서로 중 한쪽이라도 추가) + 이 게시물에 댓글 단 사람 + 주인·올린 사람 중
--    그 게시물을 볼 수 있는 사람
-- 4) 알림 목록(my_notifications)에 '답글'·'언급' 추가. 한 댓글로 같은 사람에게 겹치면 하나만(내 게시물 댓글 > 답글 > 언급)
-- 5) 댓글 좋아요(comment_likes): 맨 끝
-- 푸시: notify-owner 함수를 다시 배포하고 Database → Webhooks 에 comments Insert 를 추가(README 참고)

alter table public.comments add column if not exists parent_id uuid references public.comments (id) on delete cascade;
alter table public.comments add column if not exists reply_to uuid; -- 프로필과 외래키로 잇지 않음: 잇으면 댓글→프로필 연결이 둘이 되어 profiles(...) 불러오기가 PGRST201 로 깨짐(예전 앱 포함)
alter table public.comments drop constraint if exists comments_reply_to_fkey;
alter table public.comments add column if not exists mentions jsonb not null default '[]'::jsonb;
create index if not exists comments_parent_idx on public.comments (parent_id) where parent_id is not null;
create index if not exists comments_mentions_idx on public.comments using gin (mentions jsonb_path_ops);

-- 특정 사람(v)이 이 게시물을 볼 수 있는지(게시물 읽기 규칙과 같은 기준, auth.uid() 대신 v)
create or replace function public.can_view_post_as(p_post uuid, v uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select v is not null and exists (
    select 1 from public.posts p
     where p.id = p_post and p.status = 'approved'
       and (
         (p.group_id is null and (
            p.owner_id = v
            or not coalesce((select pr.is_private from public.profiles pr where pr.id = p.owner_id), false)
            or exists (select 1 from public.follows f where f.follower_id = p.owner_id and f.followee_id = v)))
         or (p.group_id is not null and not coalesce(p.flagged, false) and (
            exists (select 1 from public.groups g where g.id = p.group_id and (g.visibility = 'public' or g.owner_id = v))
            or exists (select 1 from public.group_members m where m.group_id = p.group_id and m.user_id = v and m.status = 'active')))
       ))
$$;
revoke all on function public.can_view_post_as(uuid, uuid) from public, anon, authenticated;
grant execute on function public.can_view_post_as(uuid, uuid) to service_role;

-- 저장 전 검사: 답글 연결·언급 거르기
create or replace function public.comments_reply_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r public.comments; arr jsonb := '[]'::jsonb; e jsonb; uid uuid; k int := 0;
begin
  if tg_op = 'UPDATE' then -- 고치기: 답글 연결은 바꿀 수 없음, 언급은 본문에 남은 이름만 유지(새로 추가는 안 됨)
    new.parent_id := old.parent_id; new.reply_to := old.reply_to;
    select coalesce(jsonb_agg(x), '[]'::jsonb) into new.mentions
      from jsonb_array_elements(coalesce(old.mentions, '[]'::jsonb)) x
     where position('@' || (x->>'n') in new.body) > 0;
    return new;
  end if;
  if new.parent_id is not null then
    select * into r from public.comments where id = new.parent_id;
    if r.id is null or r.post_id <> new.post_id then raise exception 'bad_parent' using errcode = 'P0001'; end if;
    if r.parent_id is not null then new.parent_id := r.parent_id; end if; -- 답글의 답글 → 원래 댓글에
  end if;
  if new.reply_to is not null and (new.parent_id is null or new.reply_to = new.user_id or not exists (
       select 1 from public.comments c where c.post_id = new.post_id and c.user_id = new.reply_to
          and (c.id = new.parent_id or c.parent_id = new.parent_id))) then
    new.reply_to := null;
  end if;
  if new.mentions is null or jsonb_typeof(new.mentions) <> 'array' then new.mentions := '[]'::jsonb; end if;
  for e in select x from jsonb_array_elements(new.mentions) x loop
    exit when k >= 10;
    begin uid := (e->>'id')::uuid; exception when others then continue; end;
    continue when uid = new.user_id;
    continue when exists (select 1 from jsonb_array_elements(arr) y where y->>'id' = uid::text);
    continue when not public.can_view_post_as(new.post_id, uid);
    continue when public.is_blocked_pair(uid, new.user_id);
    arr := arr || jsonb_build_array(jsonb_build_object('id', uid, 'n', left(coalesce(e->>'n', ''), 30)));
    k := k + 1;
  end loop;
  new.mentions := arr;
  return new;
end $$;
drop trigger if exists comments_reply_guard on public.comments;
create trigger comments_reply_guard before insert or update on public.comments
  for each row execute function public.comments_reply_guard();
grant insert (post_id, user_id, body, parent_id, reply_to, mentions) on public.comments to authenticated;

-- 언급 후보(@ 친구 고르기): 이 게시물을 볼 수 있는 친구·댓글 단 사람
create or replace function public.mention_candidates(p_post uuid) returns table (id uuid, name text, handle text, avatar_url text)
language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() as id),
  pool as (
    select f.followee_id as u from public.follows f where f.follower_id = (select id from me)
    union select f.follower_id from public.follows f where f.followee_id = (select id from me)
    union select c.user_id from public.comments c where c.post_id = p_post
    union select p.owner_id from public.posts p where p.id = p_post and p.owner_id is not null
    union select p.author_id from public.posts p where p.id = p_post and p.author_id is not null
  )
  select pr.id, pr.name, pr.handle, pr.avatar_url
    from pool join public.profiles pr on pr.id = pool.u
   where (select id from me) is not null
     and public.can_view_post_as(p_post, (select id from me))
     and pr.id <> (select id from me)
     and public.can_view_post_as(p_post, pr.id)
     and not public.is_blocked_pair(pr.id, (select id from me))
   order by pr.name
   limit 300
$$;
revoke all on function public.mention_candidates(uuid) from public, anon;
grant execute on function public.mention_candidates(uuid) to authenticated;

-- 알림 목록: 26 과 같고 '답글'·'언급'만 추가
create or replace function public.my_notifications(p_limit int default 60) returns json
language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() as id),
  since as (select now() - interval '30 days' as t),
  mine as (
    select p.id from public.posts p
     where p.status = 'approved'
       and ((p.owner_id = (select id from me)) or (p.group_id is not null and p.author_id = (select id from me)))
  ),
  ev as (
    select 'post'::text as k, p.created_at as at, p.author_id as uid, p.id as post_id, null::text as body, null::uuid as group_id, p.author_name as nm
      from public.posts p
     where p.owner_id = (select id from me) and p.status = 'pending' and p.created_at >= (select t from since)
    union all
    select 'like', l.created_at, l.user_id, l.post_id, null, null, null
      from public.likes l join mine m on m.id = l.post_id
     where l.user_id <> (select id from me) and l.created_at >= (select t from since)
    union all
    select 'comment', c.created_at, c.user_id, c.post_id, c.body, null, null
      from public.comments c join mine m on m.id = c.post_id
     where c.user_id <> (select id from me) and c.created_at >= (select t from since)
    union all
    -- 내 댓글에 달린 답글(또는 나에게 단 답글). 내 게시물이면 위 'comment' 로 이미 나옴
    select 'reply', c.created_at, c.user_id, c.post_id, c.body, null, null
      from public.comments c join public.comments pc on pc.id = c.parent_id
     where (pc.user_id = (select id from me) or c.reply_to = (select id from me))
       and c.user_id <> (select id from me) and c.created_at >= (select t from since)
       and c.post_id not in (select id from mine)
       and public.can_view_post_as(c.post_id, (select id from me))
    union all
    -- 나를 언급한 댓글. 내 게시물이거나 답글로 이미 나오면 빼기
    select 'mention', c.created_at, c.user_id, c.post_id, c.body, null, null
      from public.comments c
     where c.mentions @> jsonb_build_array(jsonb_build_object('id', (select id from me)::text))
       and c.user_id <> (select id from me) and c.created_at >= (select t from since)
       and c.post_id not in (select id from mine)
       and not (c.reply_to = (select id from me) or exists (select 1 from public.comments pc where pc.id = c.parent_id and pc.user_id = (select id from me)))
       and public.can_view_post_as(c.post_id, (select id from me))
    union all
    select 'sticker', s.created_at, s.user_id, s.post_id, null, null, null
      from public.post_stickers s join mine m on m.id = s.post_id
     where s.user_id <> (select id from me) and s.created_at >= (select t from since)
    union all
    select 'follow', f.created_at, f.follower_id, null, null, null, null
      from public.follows f
     where f.followee_id = (select id from me) and f.created_at >= (select t from since)
    union all
    select 'gjoin', gm.created_at, gm.user_id, null, null, gm.group_id, null
      from public.group_members gm join public.groups g on g.id = gm.group_id
     where g.owner_id = (select id from me) and gm.status = 'pending'
  ),
  top as (select * from ev where (select id from me) is not null order by at desc limit greatest(1, least(coalesce(p_limit, 60), 200)))
  select coalesce(json_agg(json_build_object(
      'k', t.k, 'at', t.at, 'uid', t.uid, 'body', t.body, 'nm', t.nm,
      'prof', case when pr.id is null then null else json_build_object('id', pr.id, 'name', pr.name, 'handle', pr.handle, 'avatar_url', pr.avatar_url) end,
      'post', case when p.id is null then null else json_build_object(
          'id', p.id, 'status', p.status, 'author_name', p.author_name, 'author_id', p.author_id, 'mission', p.mission,
          'media_type', p.media_type, 'image_path', p.image_path, 'thumb_path', p.thumb_path, 'media', p.media, 'text', p.text,
          'created_at', p.created_at, 'group_id', p.group_id, 'ghandle', pg.handle, 'owner_id', p.owner_id) end,
      'group', case when g.id is null then null else json_build_object('id', g.id, 'handle', g.handle, 'name', g.name, 'owner_id', g.owner_id) end
    ) order by t.at desc), '[]'::json)
    from top t
    left join public.profiles pr on pr.id = t.uid
    left join public.posts p on p.id = t.post_id
    left join public.groups pg on pg.id = p.group_id
    left join public.groups g on g.id = t.group_id
$$;
revoke all on function public.my_notifications(int) from public, anon;
grant execute on function public.my_notifications(int) to authenticated;

-- 5) 댓글 좋아요: 한 사람이 한 댓글에 하나. 볼 수 있는 댓글에만 누를 수 있고, 내 것만 취소
create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade, -- profiles 와 이으면 댓글↔프로필 연결이 하나 더 생겨 profiles(...) 불러오기가 PGRST201 로 깨짐
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.comment_likes drop constraint if exists comment_likes_user_id_fkey;
alter table public.comment_likes add constraint comment_likes_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;
create index if not exists comment_likes_user_idx on public.comment_likes (user_id);
alter table public.comment_likes enable row level security;
drop policy if exists "comment likes read" on public.comment_likes;
create policy "comment likes read" on public.comment_likes for select using (exists (select 1 from public.comments c where c.id = comment_id));
drop policy if exists "comment likes add" on public.comment_likes;
create policy "comment likes add" on public.comment_likes for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.comments c where c.id = comment_id));
drop policy if exists "comment likes remove" on public.comment_likes;
create policy "comment likes remove" on public.comment_likes for delete to authenticated using (user_id = auth.uid());
grant select on public.comment_likes to anon, authenticated;
grant insert, delete on public.comment_likes to authenticated;
