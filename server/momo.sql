-- 모모의 하루 횟수와 문(비밀번호). 아이가 한 말이나 이름은 적지 않습니다.
-- 처음에는 문이 열려 있어서 비밀번호 없이 씁니다(하루 횟수는 그대로 셉니다). 비밀번호를 쓰려면: update public.momo_gate set locked = true;
-- 여러 번 실행해도 괜찮습니다. 이미 정한 비밀번호와 세어 둔 횟수는 그대로 남습니다.

create table if not exists public.momo_usage (
  day date primary key,
  understand integer not null default 0,
  report integer not null default 0,
  tokens_in bigint not null default 0,
  tokens_out bigint not null default 0
);

-- 한 줄만 있는 표. 비밀번호는 저장하지 않고, 맞는지 확인할 수 있는 흔적(pass)만 둡니다.
create table if not exists public.momo_gate (
  only_one boolean primary key default true check (only_one),
  locked boolean not null default false, -- true면 비밀번호를 넣은 기기만 씁니다
  setup text,        -- 비밀번호를 정할 때 한 번만 쓰는 번호. 쓰고 나면 비웁니다
  salt text,
  pass text,
  wrong integer not null default 0,
  wrong_at timestamptz not null default now(),
  missed integer not null default 0, -- 그날 틀린 횟수
  missed_on date
);

alter table public.momo_usage enable row level security;
alter table public.momo_gate enable row level security;
revoke all on table public.momo_usage, public.momo_gate from public, anon, authenticated;
grant select, insert, update on table public.momo_usage to service_role;
grant select, update on table public.momo_gate to service_role;

-- 다른 사람이 볼 수 없게 잠근 다음에 설정 번호를 만듭니다
insert into public.momo_gate (setup)
values (substr(md5(gen_random_uuid()::text || gen_random_uuid()::text), 1, 8))
on conflict do nothing;

create or replace function public.momo_door() returns json
language sql stable security invoker set search_path = '' as $$
  select json_build_object('locked', g.locked, 'ready', g.pass is not null, 'salt', g.salt, 'shut',
    (g.wrong >= 10 and g.wrong_at > now() - interval '15 minutes')
    or (g.missed >= 30 and g.missed_on is not distinct from (now() at time zone 'Asia/Seoul')::date))
  from public.momo_gate g;
$$;

-- 비밀번호 확인(code가 없을 때)과 비밀번호 정하기(code가 있을 때). 열 번 틀리면 15분, 하루에 서른 번 틀리면 다음 날까지 쉽니다 → ok | wrong | wait
-- 이미 들어온 기기는 쉬는 동안에도 그대로 쓸 수 있습니다
create or replace function public.momo_enter(given text, code text default null, new_salt text default null) returns text
language plpgsql security invoker set search_path = '' as $$
declare
  g public.momo_gate;
  fresh boolean;
  today date := (now() at time zone 'Asia/Seoul')::date;
  misses integer;
begin
  select * into g from public.momo_gate for update;
  fresh := g.wrong_at < now() - interval '15 minutes';
  misses := case when g.missed_on is not distinct from today then g.missed else 0 end;
  if misses >= 30 or (g.wrong >= 10 and not fresh) then return 'wait'; end if;
  if code is null and g.pass = given then
    update public.momo_gate set wrong = 0 where only_one;
    return 'ok';
  end if;
  if code is not null and new_salt is not null and g.setup = lower(trim(code)) then
    update public.momo_gate set setup = null, salt = new_salt, pass = given, wrong = 0 where only_one;
    return 'ok';
  end if;
  update public.momo_gate set wrong = case when fresh then 1 else g.wrong + 1 end, wrong_at = now(), missed = misses + 1, missed_on = today where only_one;
  return 'wrong';
end $$;

-- 문이 열려 있거나 비밀번호가 맞고, 오늘 한 번 더 불러도 되면 세고 true, 아니면 false
create or replace function public.momo_take(given text, kind text, most integer) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if kind not in ('understand', 'report') then return false; end if;
  if not exists (select 1 from public.momo_gate g where not g.locked or g.pass = given) then return false; end if;
  insert into public.momo_usage (day) values (today) on conflict (day) do nothing;
  if kind = 'report' then
    update public.momo_usage u set report = u.report + 1 where u.day = today and u.report < most;
  else
    update public.momo_usage u set understand = u.understand + 1 where u.day = today and u.understand < most;
  end if;
  return found;
end $$;

create or replace function public.momo_spent(tokens_in bigint, tokens_out bigint) returns void
language sql security invoker set search_path = '' as $$
  insert into public.momo_usage as u (day, tokens_in, tokens_out)
  values ((now() at time zone 'Asia/Seoul')::date, greatest($1, 0), greatest($2, 0))
  on conflict (day) do update set tokens_in = u.tokens_in + excluded.tokens_in, tokens_out = u.tokens_out + excluded.tokens_out;
$$;

-- 이번 달에 쓴 만큼. 문이 잠겨 있고 비밀번호가 다르면 null
create or replace function public.momo_month(given text) returns json
language sql stable security invoker set search_path = '' as $$
  select case when exists (select 1 from public.momo_gate g where not g.locked or g.pass = given) then (
    select json_build_object('calls', coalesce(sum(u.understand + u.report), 0), 'in', coalesce(sum(u.tokens_in), 0), 'out', coalesce(sum(u.tokens_out), 0))
    from public.momo_usage u
    where u.day >= date_trunc('month', now() at time zone 'Asia/Seoul')::date
  ) end;
$$;

revoke all on function public.momo_door(), public.momo_enter(text, text, text), public.momo_take(text, text, integer), public.momo_spent(bigint, bigint), public.momo_month(text) from public, anon, authenticated;
grant execute on function public.momo_door(), public.momo_enter(text, text, text), public.momo_take(text, text, integer), public.momo_spent(bigint, bigint), public.momo_month(text) to service_role;

notify pgrst, 'reload schema';

-- 비밀번호를 잊었을 때: 아래 한 줄로 새 설정 번호를 만들면 다시 정할 수 있습니다. (새로 정하기 전까지는 예전 비밀번호가 됩니다)
-- update public.momo_gate set setup = substr(md5(gen_random_uuid()::text || gen_random_uuid()::text), 1, 8), wrong = 0, missed = 0 where only_one returning setup;

-- 아직 비밀번호를 정하지 않았으면 설정 번호가 나옵니다
select setup as "설정 번호" from public.momo_gate;
