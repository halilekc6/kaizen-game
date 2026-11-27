-- 0003_hiscores_coop: public hiscores (written only by save_character) and co-op rooms with
-- Realtime Authorization (private channels) restricted to room members.

-- ---------- hiscores ----------
create table if not exists public.hiscores (
  character_id   uuid not null references public.characters (id) on delete cascade,
  skill          text not null check (skill ~ '^[a-z]{1,24}$'),   -- a skills.id or 'total'
  character_name text not null,
  class          text not null,
  level          int not null check (level between 1 and 2000),
  xp             bigint not null check (xp >= 0),
  hidden         boolean not null default false,   -- deleted or banned characters
  updated_at     timestamptz not null default now(),
  primary key (character_id, skill)
);
create index if not exists hiscores_rank_idx on public.hiscores (skill, xp desc) where not hidden;
alter table public.hiscores enable row level security;
select private.ensure_policy('public', 'hiscores', 'hiscores: read visible',
  'for select to anon, authenticated using (not hidden)');
revoke all on public.hiscores from anon, authenticated;
grant select on public.hiscores to anon, authenticated;

-- ---------- co-op rooms ----------
create table if not exists public.coop_rooms (
  id         uuid primary key default gen_random_uuid(),
  code       text not null check (code ~ '^[A-HJ-NP-Z]{4}$'),
  owner      uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists coop_rooms_code_idx on public.coop_rooms (code, expires_at desc);
create index if not exists coop_rooms_owner_idx on public.coop_rooms (owner);

create table if not exists public.coop_members (
  room_id   uuid not null references public.coop_rooms (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index if not exists coop_members_user_idx on public.coop_members (user_id);

alter table public.coop_rooms   enable row level security;
alter table public.coop_members enable row level security;
select private.ensure_policy('public', 'coop_members', 'coop_members: read own',
  'for select to authenticated using (user_id = (select auth.uid()))');
select private.ensure_policy('public', 'coop_rooms', 'coop_rooms: read joined',
  'for select to authenticated using (exists (select 1 from public.coop_members m where m.room_id = id and m.user_id = (select auth.uid())))');
revoke all on public.coop_rooms, public.coop_members from anon, authenticated;
grant select on public.coop_rooms, public.coop_members to authenticated;

-- Realtime topic check: 'coop:<room uuid>' or 'coop:<room uuid>:<region>'; caller must be a member of a live room.
create or replace function private.coop_topic_allowed(p_topic text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_topic is null or p_topic !~ '^coop:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(:[a-z0-9_]{1,24})?$' then
    return false;
  end if;
  return exists (
    select 1 from public.coop_members m join public.coop_rooms r on r.id = m.room_id
    where r.id = substr(p_topic, 6, 36)::uuid and m.user_id = (select auth.uid()) and r.expires_at > now());
end $$;
revoke all on function private.coop_topic_allowed(text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.coop_topic_allowed(text) to authenticated;

select private.ensure_policy('realtime', 'messages', 'coop members can receive',
  'for select to authenticated using (realtime.messages.extension in (''broadcast'', ''presence'') and private.coop_topic_allowed((select realtime.topic())))');
select private.ensure_policy('realtime', 'messages', 'coop members can send',
  'for insert to authenticated with check (realtime.messages.extension in (''broadcast'', ''presence'') and private.coop_topic_allowed((select realtime.topic())))');
