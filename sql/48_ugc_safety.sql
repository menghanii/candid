-- candid. 사용자 콘텐츠 안전장치(App Store 1.2 대응): SQL Editor 에 붙여넣고 Run (여러 번 실행해도 안전). 47 이후 실행
--
-- 1) 익명·비로그인 게시 없음: 게시물은 로그인한 사람만, 올린 사람 = 나(author_id = auth.uid())
-- 2) 숨기기: 내가 숨기거나 신고한 게시물·댓글은 나에게 즉시 안 보임(서버가 아예 안 줌)
-- 3) 걸러내기: 욕설·혐오·성적 표현이 들어간 글은 저장하지 않음(댓글·게시물 글·답·이름·소개·그룹 이름·소개)
-- 4) 계정 정지(퇴출): 정지된 사람은 아무것도 올릴 수 없고, 그 사람의 게시물·댓글·피드·프로필은 남에게 안 보임
-- 5) 관리자: 신고 목록(admin_reports), 처리(admin_moderate: 콘텐츠 삭제·계정 정지·해제·문제 없음)
-- 6) 약관 동의 시각(profiles.terms_at)

-- ============ 1) 로그인한 사람만 게시 ============
drop policy if exists "posts insert login" on public.posts;
create policy "posts insert login" on public.posts as restrictive for insert to anon, authenticated
  with check (auth.uid() is not null and author_id = auth.uid());

-- ============ 4) 계정 정지 ============
alter table public.profiles add column if not exists banned_at timestamptz;
create or replace function public.is_banned(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select u is not null and exists (select 1 from public.profiles p where p.id = u and p.banned_at is not null)
$$;
revoke all on function public.is_banned(uuid) from public;
grant execute on function public.is_banned(uuid) to anon, authenticated;

-- 정지된 사람은 올리기·반응 불가
do $$ declare t text; begin
  foreach t in array array['posts', 'comments', 'likes', 'post_stickers', 'comment_likes', 'follows', 'group_members', 'groups'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists "not banned insert" on public.%I', t);
      execute format('create policy "not banned insert" on public.%I as restrictive for insert with check (not public.is_banned(auth.uid()))', t);
    end if;
  end loop;
end $$;
-- 정지된 사람의 콘텐츠는 남에게 안 보임(본인은 보임)
drop policy if exists "posts banned read" on public.posts;
create policy "posts banned read" on public.posts as restrictive for select using (
  author_id = auth.uid() or owner_id = auth.uid() or (not public.is_banned(author_id) and not public.is_banned(owner_id)));
drop policy if exists "comments banned read" on public.comments;
create policy "comments banned read" on public.comments as restrictive for select using (user_id = auth.uid() or not public.is_banned(user_id));
drop policy if exists "profiles banned read" on public.profiles;
create policy "profiles banned read" on public.profiles as restrictive for select using (id = auth.uid() or banned_at is null);

-- ============ 2) 숨기기 ============
create table if not exists public.post_hides (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create table if not exists public.comment_hides (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  comment_id uuid not null references public.comments (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, comment_id)
);
alter table public.post_hides enable row level security;
alter table public.comment_hides enable row level security;
drop policy if exists "post hides own" on public.post_hides;
create policy "post hides own" on public.post_hides for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "comment hides own" on public.comment_hides;
create policy "comment hides own" on public.comment_hides for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, delete on public.post_hides, public.comment_hides to authenticated;
grant select on public.post_hides, public.comment_hides to anon; -- 아래 '숨긴 것 안 보이기' 규칙이 이 표를 읽으므로 로그인 안 한 사람도 읽기 권한이 필요(규칙상 아무것도 안 보임). 없으면 게시물·댓글 보기가 전부 거절됨
-- 숨긴 것은 나에게 안 보임(모든 화면에 바로)
drop policy if exists "posts hidden read" on public.posts;
create policy "posts hidden read" on public.posts as restrictive for select using (
  auth.uid() is null or not exists (select 1 from public.post_hides h where h.post_id = id and h.user_id = auth.uid()));
drop policy if exists "comments hidden read" on public.comments;
create policy "comments hidden read" on public.comments as restrictive for select using (
  auth.uid() is null or not exists (select 1 from public.comment_hides h where h.comment_id = id and h.user_id = auth.uid()));

-- 신고하면 신고한 사람에게서 바로 사라짐(30 의 report_content 에 숨기기만 더함)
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
  select count(*) into n from public.content_reports where kind = p_kind and target_id = p_target;
  if p_kind = 'comment' and n >= 3 then update public.comments set flagged = true where id = p_target; end if;
  return n;
end $$;
revoke all on function public.report_content(text, uuid, text) from public, anon;
grant execute on function public.report_content(text, uuid, text) to authenticated;

-- ============ 3) 걸러내기 ============
-- 띄어쓰기·기호를 빼고 소문자로 본 뒤 금지어가 있으면 true (앱 index.html 의 BAD_WORDS 와 같은 목록)
create or replace function public.bad_text(t text) returns boolean
language sql immutable as $$
  select t is not null and regexp_replace(lower(t), '[[:space:][:punct:]0-9ㆍ·_]+', '', 'g') ~ (
    '(씨발|씨빨|씨바|시발놈|시발년|ㅆㅂ|ㅅㅂ|ㅆㅃ|병신|븅신|ㅂㅅ|좆|좃같|존나|개새끼|개새기|개색기|개색끼|니애미|니어미|느금마|느금|애미뒤|에미뒤|썅|쌍년|쌍놈|미친년|미친놈|걸레년|창녀|창년|보짓|보지털|자지털|딸딸이|섹스|야동|한남충|김치녀|틀딱|짱깨|쪽바리|흑형|장애인새끼|자살해|죽어라|뒤져라|뒈져|'
    || 'fuck|fck|shit|bitch|cunt|nigger|nigga|faggot|retard|whore|slut|pussy|porn|rapist|killyourself|'
    || '死ね|しね|氏ね|殺す|ころす|クソ|くそ|ちんこ|まんこ|ガイジ|ブス|キモい|セックス)')
$$;
create or replace function public.text_guard() returns trigger
language plpgsql set search_path = '' as $$
declare col text; v text;
begin
  foreach col in array tg_argv loop
    execute format('select ($1).%I::text', col) into v using new;
    if public.bad_text(v) then raise exception 'objectionable' using errcode = 'P0001'; end if;
  end loop;
  return new;
end $$;
drop trigger if exists text_guard on public.comments;
create trigger text_guard before insert or update of body on public.comments for each row execute function public.text_guard('body');
drop trigger if exists text_guard on public.posts;
create trigger text_guard before insert or update of text, answer, author_name on public.posts for each row execute function public.text_guard('text', 'answer', 'author_name');
drop trigger if exists text_guard on public.profiles;
create trigger text_guard before insert or update of name, bio on public.profiles for each row execute function public.text_guard('name', 'bio');
drop trigger if exists text_guard on public.groups;
create trigger text_guard before insert or update of name, bio on public.groups for each row execute function public.text_guard('name', 'bio');

-- ============ 5) 관리자 ============
alter table public.content_reports add column if not exists resolved_at timestamptz;
alter table public.content_reports add column if not exists resolution text;
-- 아직 처리 안 한 신고: 대상별로 묶어서(최근 순)
create or replace function public.admin_reports() returns table (
  kind text, target_id uuid, reports bigint, reasons text, last_at timestamptz,
  author_id uuid, author_name text, author_banned boolean, body text, image_path text, thumb_path text, post_id uuid, owner_id uuid, group_id uuid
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
    coalesce(p.text, c.body, up.bio), p.image_path, p.thumb_path, coalesce(p.id, c.post_id), p.owner_id, p.group_id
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

-- 처리: remove(콘텐츠 삭제) · ban(올린 사람 정지 + 콘텐츠 삭제) · unban(정지 풀기) · dismiss(문제 없음)
create or replace function public.admin_moderate(p_kind text, p_target uuid, p_action text) returns text
language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = 'P0001'; end if;
  if p_kind = 'post' then select coalesce(author_id, owner_id) into who from public.posts where id = p_target;
  elsif p_kind = 'comment' then select user_id into who from public.comments where id = p_target;
  elsif p_kind = 'user' then who := p_target;
  else raise exception 'bad_kind' using errcode = 'P0001'; end if;
  if p_action in ('remove', 'ban') then
    if p_kind = 'post' then delete from public.posts where id = p_target; end if;
    if p_kind = 'comment' then delete from public.comments where id = p_target; end if;
  end if;
  if p_action = 'ban' and who is not null then update public.profiles set banned_at = now() where id = who; end if;
  if p_action = 'unban' and who is not null then update public.profiles set banned_at = null where id = who; end if;
  if p_action not in ('remove', 'ban', 'unban', 'dismiss') then raise exception 'bad_action' using errcode = 'P0001'; end if;
  update public.content_reports set resolved_at = now(), resolution = p_action where kind = p_kind and target_id = p_target and resolved_at is null;
  return p_action;
end $$;
revoke all on function public.admin_moderate(text, uuid, text) from public, anon;
grant execute on function public.admin_moderate(text, uuid, text) to authenticated;

-- ============ 6) 약관 동의 ============
alter table public.profiles add column if not exists terms_at timestamptz;
grant update (terms_at) on public.profiles to authenticated;
