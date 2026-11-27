-- 0001_core: private schema, profiles (auto-created on signup), characters.
-- Idempotent: IF NOT EXISTS, OR REPLACE, private.ensure_policy (no destructive statements).

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;


-- ---------- helpers ----------
-- Idempotent policy creation without DROP: creates the policy only when it does not exist yet.
create or replace function private.ensure_policy(p_schema text, p_table text, p_name text, p_body text) returns void
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_policies where schemaname = p_schema and tablename = p_table and policyname = p_name) then
    execute format('create policy %I on %I.%I ', p_name, p_schema, p_table) || p_body;
  end if;
end $$;
revoke all on function private.ensure_policy(text, text, text, text) from public, anon, authenticated;

create or replace function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- Valid display/character name: 3-16 chars of letters, digits, space, _ . -; trimmed, no double spaces.
create or replace function private.valid_name(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p is not null
     and char_length(p) between 3 and 16
     and p = btrim(p)
     and p !~ '  '
     and p ~ '^[[:alnum:] _.\-]+$'
$$;

-- Raise a client-facing error. message = stable machine code, hint = human detail.
create or replace function private.fail(p_code text, p_detail text default null) returns void
language plpgsql set search_path = '' as $$
begin raise exception using errcode = 'P0001', message = p_code, hint = coalesce(p_detail, p_code); end $$;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  created_at   timestamptz not null default now(),
  constraint profiles_display_name_valid check (private.valid_name(display_name))
);
create unique index if not exists profiles_display_name_lower_key on public.profiles (lower(display_name));
alter table public.profiles enable row level security;

select private.ensure_policy('public', 'profiles', 'profiles: read own',
  'for select to authenticated using (id = (select auth.uid()))');

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

-- Auto-create a profile for every new auth user. Uses raw_user_meta_data.display_name when it is
-- valid and free (pass it via signInWithOtp({ options: { data: { display_name } } })), else "Speler" + 6 hex.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  i int := 0;
begin
  if not private.valid_name(v_name)
     or exists (select 1 from public.profiles p where lower(p.display_name) = lower(v_name)) then
    loop
      v_name := 'Speler' || substr(md5(random()::text || clock_timestamp()::text), 1, 6);
      exit when not exists (select 1 from public.profiles p where lower(p.display_name) = lower(v_name));
      i := i + 1; exit when i > 20;
    end loop;
  end if;
  insert into public.profiles (id, display_name) values (new.id, v_name) on conflict (id) do nothing;
  return new;
end $$;
revoke all on function private.handle_new_user() from public, anon, authenticated;

create or replace trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------- characters ----------
create table if not exists public.characters (
  id            uuid primary key default gen_random_uuid(),
  owner         uuid not null references public.profiles (id) on delete cascade,
  slot          smallint not null check (slot between 1 and 3),
  name          text not null check (private.valid_name(name)),
  class         text not null check (class in ('krijger', 'boog', 'magier')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  save          jsonb not null default '{}'::jsonb,
  save_version  int not null default 2,          -- save schema version (S.v)
  rev           bigint not null default 0,       -- server revision, bumped by every write (optimistic concurrency)
  playtime_s    bigint not null default 0 check (playtime_s >= 0),
  total_level   int not null default 0,
  last_save_at  timestamptz,
  hiscore_banned boolean not null default false,
  is_deleted    boolean not null default false,
  deleted_at    timestamptz
);
-- unique (owner, slot) among live characters (a soft-deleted character frees its slot)
create unique index if not exists characters_owner_slot_key on public.characters (owner, slot) where not is_deleted;
create unique index if not exists characters_name_lower_key on public.characters (lower(name)) where not is_deleted;
create index if not exists characters_owner_idx on public.characters (owner);

create or replace trigger characters_updated_at before update on public.characters
  for each row execute function private.set_updated_at();

alter table public.characters enable row level security;
select private.ensure_policy('public', 'characters', 'characters: read own',
  'for select to authenticated using (owner = (select auth.uid()) and not is_deleted)');
-- No insert/update/delete policies: all writes go through SECURITY DEFINER RPCs (create_character, save_character, ...).
revoke all on public.characters from anon, authenticated;
grant select on public.characters to authenticated;
