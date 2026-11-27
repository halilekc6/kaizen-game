-- 0002_economy: catalog (items, skills, xp table, shops), server-truth economy (wallets, bank, econ_log),
-- reward rules, and private bookkeeping (rate limits, reward claims, anti-cheat log).

-- ---------- catalog (public, read-only for everyone) ----------
create table if not exists public.items (
  id         text primary key check (id ~ '^[a-z0-9_]{1,32}$'),
  name       text not null,
  base_value int  not null default 0 check (base_value >= 0),   -- DESIGN 5.1 "v"
  stackable  boolean not null default true,
  quest      boolean not null default false,                    -- Sleutelring items: cannot be sold or banked
  category   text not null default 'misc',                      -- log ore bar fish_raw fish food herb potion rune drop tool map quest misc
  heal       int
);

create table if not exists public.skills (
  id   text primary key check (id ~ '^[a-z]{1,24}$'),
  name text not null,
  sort int  not null default 0
);

-- XP needed for each level (same curve as the client: XPT[l] = XPT[l-1] + round(80 * 1.13^(l-2))).
create table if not exists public.xp_levels (
  level int primary key check (level between 1 and 99),
  xp    bigint not null
);

create table if not exists public.shops (
  id        text primary key check (id ~ '^[a-z0-9_]{1,32}$'),
  name      text not null,
  npc       text,
  region    text,
  buys      boolean not null default true,       -- does the shop buy from players?
  sell_rate numeric(4,3) not null default 0.4,   -- fraction of base_value paid to players (DESIGN: 0.4)
  req       text,                                -- 'quest:<id>' | 'flag:<k>=<v>' | null
  hours     text                                 -- informational; the client enforces the in-game clock
);

-- What a shop sells. buy_price = price the player pays (before flag modifiers). sell_price = explicit
-- override of what the shop pays the player for this item (else category rate / shop sell_rate).
create table if not exists public.shop_items (
  shop_id          text not null references public.shops (id) on update cascade,
  item_id          text not null references public.items (id) on update cascade,
  buy_price        int check (buy_price is null or buy_price > 0),
  sell_price       int check (sell_price is null or sell_price >= 0),
  qty_per_buy      int not null default 1 check (qty_per_buy between 1 and 100),
  stock_max        int check (stock_max is null or stock_max >= 0),  -- null = infinite
  stock            int check (stock is null or stock >= 0),
  restock_per_hour int not null default 0 check (restock_per_hour >= 0),
  stock_updated_at timestamptz not null default now(),
  req              text,
  sort             int not null default 0,
  primary key (shop_id, item_id)
);
create index if not exists shop_items_item_idx on public.shop_items (item_id);

-- Category-specific rate a shop pays (Greta: ores/bars at 0.5).
create table if not exists public.shop_sell_rates (
  shop_id  text not null references public.shops (id) on update cascade,
  category text not null,
  rate     numeric(4,3) not null check (rate between 0 and 1),
  primary key (shop_id, category)
);

-- Price multipliers on buy prices from the character's own save flags (e.g. mira_boos=1 -> 1.25).
create table if not exists public.shop_flag_mods (
  shop_id text not null references public.shops (id) on update cascade,
  flag    text not null,
  value   text not null,
  mult    numeric(4,3) not null check (mult > 0 and mult <= 5),
  primary key (shop_id, flag, value)
);

-- Gold sources. reason in (quest, chest, loot, misc). key '*' = default for the reason.
-- once: at most one claim per (character, reason, key). gold_max: per claim cap. hourly_cap: per reason per hour.
create table if not exists public.reward_rules (
  reason     text not null check (reason in ('quest', 'chest', 'loot', 'misc')),
  key        text not null,
  gold_max   int  not null check (gold_max >= 0),
  once       boolean not null default false,
  cooldown_s int  not null default 0 check (cooldown_s >= 0),
  hourly_cap int  not null default 0 check (hourly_cap >= 0),   -- 0 = no hourly cap (use with once)
  primary key (reason, key)
);

-- Gold sinks with fixed amounts and optional effect (bank expansion). Generic spending uses reason 'spend'.
create table if not exists public.econ_sinks (
  id     text primary key,
  gold   int not null check (gold > 0),
  once   boolean not null default true,
  effect text,              -- 'bank_slots:+20'
  req    text
);

alter table public.items           enable row level security;
alter table public.skills          enable row level security;
alter table public.xp_levels       enable row level security;
alter table public.shops           enable row level security;
alter table public.shop_items      enable row level security;
alter table public.shop_sell_rates enable row level security;
alter table public.shop_flag_mods  enable row level security;
alter table public.reward_rules    enable row level security;
alter table public.econ_sinks      enable row level security;

do $$
declare t text;
begin
  foreach t in array array['items','skills','xp_levels','shops','shop_items','shop_sell_rates','shop_flag_mods','reward_rules','econ_sinks'] loop
    perform private.ensure_policy('public', t, t || ': read all', 'for select to anon, authenticated using (true)');
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
  end loop;
end $$;

-- ---------- server-truth economy ----------
create table if not exists public.wallets (
  character_id uuid primary key references public.characters (id) on delete cascade,
  gold         bigint not null default 0 check (gold >= 0),       -- carried gold (death costs 5% of this)
  bank_gold    bigint not null default 0 check (bank_gold >= 0),  -- gold in De Kluis (never lost)
  bank_slots   int    not null default 40 check (bank_slots between 40 and 100),
  updated_at   timestamptz not null default now()
);

create table if not exists public.bank (
  character_id uuid not null references public.characters (id) on delete cascade,
  item_id      text not null references public.items (id) on update cascade,
  qty          int  not null check (qty >= 0),
  primary key (character_id, item_id)
);
create index if not exists bank_item_idx on public.bank (item_id);

-- Append-only ledger of every gold / bank / shop change.
create table if not exists public.econ_log (
  id              bigint generated always as identity primary key,
  character_id    uuid not null references public.characters (id) on delete cascade,
  kind            text not null,   -- shop_buy shop_sell bank_deposit bank_withdraw gold_deposit gold_withdraw reward spend death
  reason          text,
  gold_delta      bigint not null default 0,
  bank_gold_delta bigint not null default 0,
  item_id         text,
  qty_delta       int not null default 0,
  gold_after      bigint not null,
  ref             jsonb,
  created_at      timestamptz not null default now()
);
create index if not exists econ_log_character_idx on public.econ_log (character_id, created_at desc);

create or replace function private.econ_log_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin raise exception using errcode = 'P0001', message = 'econ_log_is_append_only'; end $$;
create or replace trigger econ_log_append_only before update or delete on public.econ_log
  for each row execute function private.econ_log_append_only();

alter table public.wallets  enable row level security;
alter table public.bank     enable row level security;
alter table public.econ_log enable row level security;

-- Owner may READ; nobody may write directly (no insert/update/delete policies, no write grants).
select private.ensure_policy('public', 'wallets', 'wallets: read own',
  'for select to authenticated using (exists (select 1 from public.characters c where c.id = character_id and c.owner = (select auth.uid())))');
select private.ensure_policy('public', 'bank', 'bank: read own',
  'for select to authenticated using (exists (select 1 from public.characters c where c.id = character_id and c.owner = (select auth.uid())))');
select private.ensure_policy('public', 'econ_log', 'econ_log: read own',
  'for select to authenticated using (exists (select 1 from public.characters c where c.id = character_id and c.owner = (select auth.uid())))');
revoke all on public.wallets, public.bank, public.econ_log from anon, authenticated;
grant select on public.wallets, public.bank, public.econ_log to authenticated;

-- ---------- private bookkeeping (not exposed through the API) ----------
create table if not exists private.rate_limits (
  subject      uuid not null,
  bucket       text not null,
  window_start timestamptz not null,
  hits         int not null,
  primary key (subject, bucket)
);
create table if not exists private.reward_claims (
  character_id uuid not null references public.characters (id) on delete cascade,
  reason       text not null,
  key          text not null,
  claims       int not null default 0,
  gold_total   bigint not null default 0,
  last_at      timestamptz not null default now(),
  primary key (character_id, reason, key)
);
create table if not exists private.sink_claims (
  character_id uuid not null references public.characters (id) on delete cascade,
  sink_id      text not null,
  claimed_at   timestamptz not null default now(),
  primary key (character_id, sink_id)
);
create table if not exists private.anticheat_log (
  id           bigint generated always as identity primary key,
  character_id uuid references public.characters (id) on delete cascade,
  owner        uuid,
  kind         text not null,
  detail       jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists anticheat_log_character_idx on private.anticheat_log (character_id, created_at desc);
