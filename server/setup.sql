-- Letter garden: players, progress and leaderboard. Run once in the Supabase SQL editor.
-- Tables are closed to the public; the game can only use the functions below.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.lg_players(
  id bigint generated always as identity primary key,
  name text not null, pass text not null, token text,
  teacher boolean not null default false,
  fails int not null default 0, locked_until timestamptz,
  points int not null default 0, state jsonb not null default '{}',
  created timestamptz not null default now(), seen timestamptz not null default now());
create unique index if not exists lg_players_name on public.lg_players(lower(name));
create table if not exists public.lg_settings(id int primary key default 1 check(id=1), class_code text not null);
insert into public.lg_settings values(1, upper(substr(md5(gen_random_uuid()::text),1,6))) on conflict do nothing;
alter table public.lg_players enable row level security;
alter table public.lg_settings enable row level security;
revoke all on public.lg_players, public.lg_settings from public;

create or replace function public.lg_who(p_token text) returns public.lg_players
language sql security definer set search_path='' as $$
  select * from public.lg_players where token=encode(extensions.digest(p_token,'sha256'),'hex') $$;

create or replace function public.lg_enter(p_id bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t text:=encode(extensions.gen_random_bytes(24),'hex'); r public.lg_players;
begin
  update public.lg_players set token=encode(extensions.digest(t,'sha256'),'hex'),fails=0,locked_until=null,seen=now() where id=p_id returning * into r;
  return jsonb_build_object('ok',true,'token',t,'name',r.name,'teacher',r.teacher,'state',r.state);
end $$;

create or replace function public.lg_register(p_code text,p_name text,p_pass text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare n text:=regexp_replace(btrim(p_name),'\s+',' ','g'); i bigint;
begin
  if not exists(select 1 from public.lg_settings where class_code=upper(btrim(p_code))) then
    perform pg_sleep(1); return '{"error":"code"}'; end if;
  if n is null or n !~ '^[A-Za-z0-9א-ת _-]{2,16}$' then return '{"error":"name"}'; end if;
  if p_pass is null or length(p_pass) not between 6 and 72 then return '{"error":"pass"}'; end if;
  begin
    insert into public.lg_players(name,pass) values(n,extensions.crypt(p_pass,extensions.gen_salt('bf'))) returning id into i;
  exception when unique_violation then return '{"error":"taken"}'; end;
  return public.lg_enter(i);
end $$;

create or replace function public.lg_login(p_name text,p_pass text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.lg_players;
begin
  select * into r from public.lg_players where lower(name)=lower(regexp_replace(btrim(p_name),'\s+',' ','g')) for update;
  if r.locked_until>now() then return '{"error":"locked"}'; end if;
  if r.id is null or r.pass<>extensions.crypt(p_pass,r.pass) then
    update public.lg_players set fails=case when fails>=7 then 0 else fails+1 end,
      locked_until=case when fails>=7 then now()+interval '10 minutes' end where id=r.id;
    return '{"error":"login"}'; end if;
  return public.lg_enter(r.id);
end $$;

create or replace function public.lg_save(p_token text,p_state jsonb,p_points int) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.lg_players:=public.lg_who(p_token);
begin
  if r.id is null then return '{"error":"session"}'; end if;
  if jsonb_typeof(p_state) is distinct from 'object' or length(p_state::text)>20000 then return '{"error":"state"}'; end if;
  update public.lg_players set state=p_state,points=least(greatest(coalesce(p_points,0),0),162),seen=now() where id=r.id;
  return '{"ok":true}';
end $$;

create or replace function public.lg_board(p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.lg_players:=public.lg_who(p_token);
begin
  if r.id is null then return '{"error":"session"}'; end if;
  return jsonb_build_object('ok',true,'rows',coalesce((select jsonb_agg(jsonb_build_object('name',b.name,'points',b.points,'me',b.id=r.id)
    || case when r.teacher then jsonb_build_object('state',b.state,'seen',b.seen) else '{}' end order by b.points desc,b.name)
    from public.lg_players b where not b.teacher),'[]'));
end $$;

create or replace function public.lg_delete(p_token text,p_pass text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.lg_players:=public.lg_who(p_token);
begin
  if r.id is null then return '{"error":"session"}'; end if;
  if r.pass<>extensions.crypt(p_pass,r.pass) then return '{"error":"login"}'; end if;
  delete from public.lg_players where id=r.id; return '{"ok":true}';
end $$;

revoke execute on all functions in schema public from public;
do $$ begin
  if exists(select 1 from pg_roles where rolname='anon') then
    revoke all on public.lg_players, public.lg_settings from anon, authenticated;
    revoke execute on function public.lg_who(text), public.lg_enter(bigint) from anon, authenticated;
    grant execute on function public.lg_register(text,text,text), public.lg_login(text,text), public.lg_save(text,jsonb,int), public.lg_board(text), public.lg_delete(text,text) to anon;
  end if; end $$;

-- The class code that pupils need when they register:
select class_code from public.lg_settings;
-- After you register your own user, make it the teacher (put your user name here):
-- update public.lg_players set teacher=true where name='...';
