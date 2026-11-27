-- 0004_rpcs: validation helpers (private) and the public RPC surface (SECURITY DEFINER, search_path '').
-- Error convention: RAISE with SQLSTATE P0001, message = stable code (e.g. 'not_enough_gold'), hint = detail.
-- Anti-cheat rejections of saves are RETURNED ({ok:false,error}) instead of raised, so the log entry persists.

-- ======================= private helpers =======================

create or replace function private.uid() returns uuid
language plpgsql stable set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null then perform private.fail('not_authenticated'); end if;
  return v;
end $$;

-- Fixed-window rate limit. Adds p_cost to the window; raises p_code when the total exceeds p_max.
create or replace function private.rate_limit(p_subject uuid, p_bucket text, p_max int, p_window_s int,
                                              p_cost int default 1, p_code text default 'rate_limited') returns void
language plpgsql set search_path = '' as $$
declare v_hits int;
begin
  insert into private.rate_limits as r (subject, bucket, window_start, hits)
  values (p_subject, p_bucket, now(), p_cost)
  on conflict (subject, bucket) do update set
    window_start = case when r.window_start < now() - make_interval(secs => p_window_s) then now() else r.window_start end,
    hits         = case when r.window_start < now() - make_interval(secs => p_window_s) then excluded.hits else r.hits + excluded.hits end
  returning hits into v_hits;
  if v_hits > p_max then perform private.fail(p_code, p_bucket || ' limit ' || p_max || ' per ' || p_window_s || ' s'); end if;
end $$;

-- Lock and return the caller's live character.
create or replace function private.lock_character(p_id uuid) returns public.characters
language plpgsql set search_path = '' as $$
declare c public.characters;
begin
  select * into c from public.characters where id = p_id and owner = private.uid() and not is_deleted for update;
  if not found then perform private.fail('character_not_found'); end if;
  return c;
end $$;

create or replace function private.xp_level(p_xp bigint) returns int
language sql stable set search_path = '' as $$
  select coalesce(max(level), 1) from public.xp_levels where xp <= greatest(p_xp, 0)
$$;

-- 'quest:<id>' (quest done in the save) | 'flag:<k>=<v>' (save flag equals v; 1/true are equivalent) | null.
create or replace function private.req_ok(p_save jsonb, p_req text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare k text; v text; f text;
begin
  if p_req is null or p_req = '' then return true; end if;
  if p_req like 'quest:%' then
    return coalesce(p_save -> 'q' -> substr(p_req, 7) ->> 's', '') = 'done';
  elsif p_req like 'flag:%' then
    k := split_part(substr(p_req, 6), '=', 1); v := split_part(substr(p_req, 6), '=', 2);
    f := p_save -> 'flags' ->> k;
    return f = v or (v in ('1', 'true') and f in ('1', 'true'));
  end if;
  return false;
end $$;

create or replace function private.xp_of(p_save jsonb, p_skill text) returns bigint
language sql immutable set search_path = '' as $$
  select coalesce(floor((p_save -> 'xp' ->> p_skill)::numeric)::bigint, 0)
$$;

create or replace function private.inv_count(p_save jsonb, p_item text) returns int
language sql immutable set search_path = '' as $$
  select coalesce(floor((p_save -> 'inv' ->> p_item)::numeric)::int, 0)
$$;

create or replace function private.inv_set(p_save jsonb, p_item text, p_n int) returns jsonb
language sql immutable set search_path = '' as $$
  select case when p_n <= 0 then p_save #- array['inv', p_item]
              else jsonb_set(case when jsonb_typeof(p_save -> 'inv') = 'object' then p_save else p_save || '{"inv":{}}'::jsonb end,
                             array['inv', p_item], to_jsonb(p_n)) end
$$;

-- Bag slots used: different items with count > 0, quest items excluded (they live on the Sleutelring).
create or replace function private.bag_used(p_save jsonb) returns int
language sql stable set search_path = '' as $$
  select count(*)::int from jsonb_each_text(coalesce(p_save -> 'inv', '{}'::jsonb)) e
  left join public.items i on i.id = e.key
  where e.value ~ '^[0-9.]+$' and e.value::numeric > 0 and not coalesce(i.quest, false)
$$;

create or replace function private.bank_obj(p_char uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(item_id, qty), '{}'::jsonb) from public.bank where character_id = p_char and qty > 0
$$;

create or replace function private.log_econ(p_char uuid, p_kind text, p_reason text, p_gold bigint, p_bank_gold bigint,
                                            p_item text, p_qty int, p_ref jsonb default null) returns void
language sql set search_path = '' as $$
  insert into public.econ_log (character_id, kind, reason, gold_delta, bank_gold_delta, item_id, qty_delta, gold_after, ref)
  select p_char, p_kind, p_reason, p_gold, p_bank_gold, p_item, p_qty, w.gold, p_ref from public.wallets w where w.character_id = p_char
$$;

create or replace function private.cheat(p_char uuid, p_kind text, p_detail jsonb) returns void
language sql set search_path = '' as $$
  insert into private.anticheat_log (character_id, owner, kind, detail) values (p_char, auth.uid(), p_kind, p_detail)
$$;

-- Lock the wallet row (creating it if missing).
create or replace function private.lock_wallet(p_char uuid) returns public.wallets
language plpgsql set search_path = '' as $$
declare w public.wallets;
begin
  insert into public.wallets (character_id) values (p_char) on conflict (character_id) do nothing;
  select * into w from public.wallets where character_id = p_char for update;
  return w;
end $$;

create or replace function private.set_inv(p_char uuid, p_item text, p_n int) returns void
language sql set search_path = '' as $$
  update public.characters set save = private.inv_set(save, p_item, p_n), rev = rev + 1 where id = p_char
$$;

-- ======================= save validation =======================
-- Limits (pragmatic anti-cheat; the browser simulates combat/gathering, the server bounds the outcome):
--   size <= 64 KB; playtime monotonic and <= wall-clock since the last save * 1.05 + 30 s;
--   per skill xp gain <= 1000/s of playtime + 20000; total xp gain <= 1500/s + 30000;
--   net item value gain <= 100 gold-value/s + 5000. XP never decreases.
create or replace function private.check_save(c public.characters, p_save jsonb, p_client_version int) returns text
language plpgsql stable set search_path = '' as $$
declare
  v_pt bigint; v_dt numeric; v_wall numeric; v_bad int; v_total numeric := 0; v_value numeric;
  v_max_skill numeric;
begin
  if p_save is null or jsonb_typeof(p_save) <> 'object' then perform private.fail('invalid_save', 'save must be an object'); end if;
  if octet_length(p_save::text) > 65536 then perform private.fail('save_too_large', 'max 64 KB'); end if;
  if p_client_version is null or p_client_version < 2 or p_client_version > 50
     or jsonb_typeof(p_save -> 'v') <> 'number' or (p_save ->> 'v')::numeric <> p_client_version then
    perform private.fail('unsupported_version', 'save.v must equal client_version (>= 2)');
  end if;
  if p_client_version < c.save_version then perform private.fail('version_downgrade'); end if;
  if coalesce(p_save ->> 'cls', '') <> c.class then perform private.fail('class_mismatch'); end if;
  if jsonb_typeof(p_save -> 'xp') is distinct from 'object' or jsonb_typeof(p_save -> 'inv') is distinct from 'object'
     or jsonb_typeof(p_save -> 'q') is distinct from 'object' or jsonb_typeof(p_save -> 'cnt') is distinct from 'object'
     or jsonb_typeof(p_save -> 'gear') is distinct from 'object'
     or (p_save ? 'flags' and jsonb_typeof(p_save -> 'flags') <> 'object')
     or jsonb_typeof(p_save -> 'time') is distinct from 'number' then
    perform private.fail('invalid_save', 'missing or mistyped xp/inv/q/cnt/gear/flags/time');
  end if;
  if (p_save ->> 'time')::numeric < 0 or (p_save ->> 'time')::numeric > 100000000 then perform private.fail('invalid_save', 'time out of range'); end if;

  select count(*) into v_bad from jsonb_each(p_save -> 'xp') e
  where not exists (select 1 from public.skills s where s.id = e.key)
     or jsonb_typeof(e.value) <> 'number' or (e.value #>> '{}')::numeric < 0 or (e.value #>> '{}')::numeric > 200000000;
  if v_bad > 0 then perform private.fail('invalid_xp', 'unknown skill or xp out of range'); end if;

  select count(*) into v_bad from jsonb_each(p_save -> 'inv') e
  where e.key !~ '^[a-z0-9_]{1,32}$' or jsonb_typeof(e.value) <> 'number'
     or (e.value #>> '{}')::numeric < 0 or (e.value #>> '{}')::numeric > 1000000 or (e.value #>> '{}')::numeric <> floor((e.value #>> '{}')::numeric);
  if v_bad > 0 or (select count(*) from jsonb_object_keys(p_save -> 'inv')) > 200 then
    perform private.fail('invalid_inventory', 'bad item id/count or too many items');
  end if;

  -- ---- deltas against the stored save ----
  v_pt := floor((p_save ->> 'time')::numeric);
  if v_pt < c.playtime_s then return 'playtime_regression'; end if;
  v_dt := v_pt - c.playtime_s;
  v_wall := extract(epoch from now() - coalesce(c.last_save_at, c.created_at));
  if v_dt > v_wall * 1.05 + 30 then return 'playtime_too_fast'; end if;

  select count(*) into v_bad from jsonb_each(coalesce(c.save -> 'xp', '{}'::jsonb)) o
  where coalesce((p_save -> 'xp' ->> o.key)::numeric, 0) < (o.value #>> '{}')::numeric;
  if v_bad > 0 then return 'xp_regression'; end if;

  select coalesce(max(d), 0), coalesce(sum(d), 0) into v_max_skill, v_total from (
    select (n.value #>> '{}')::numeric - coalesce((c.save -> 'xp' ->> n.key)::numeric, 0) as d
    from jsonb_each(p_save -> 'xp') n) x;
  if v_max_skill > 1000 * v_dt + 20000 or v_total > 1500 * v_dt + 30000 then return 'xp_too_fast'; end if;

  select coalesce(sum((coalesce((p_save -> 'inv' ->> k)::numeric, 0) - coalesce((c.save -> 'inv' ->> k)::numeric, 0)) * coalesce(i.base_value, 0)), 0)
    into v_value
  from (select jsonb_object_keys(p_save -> 'inv') k union select jsonb_object_keys(coalesce(c.save -> 'inv', '{}'::jsonb))) ks
  left join public.items i on i.id = ks.k and not i.quest;
  if v_value > 100 * v_dt + 5000 then return 'items_too_fast'; end if;

  return null;
end $$;

-- Validate + store a save. Server-owned fields (gold, bank) are overwritten from the economy tables.
create or replace function private.apply_save(c public.characters, p_save jsonb, p_client_version int) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_err text; w public.wallets; v_save jsonb; v_total int; v_total_xp bigint;
begin
  v_err := private.check_save(c, p_save, p_client_version);
  if v_err is not null then
    perform private.cheat(c.id, v_err, jsonb_build_object('rev', c.rev, 'old_playtime', c.playtime_s,
      'new_time', p_save -> 'time', 'since_last_save_s', extract(epoch from now() - coalesce(c.last_save_at, c.created_at))));
    return jsonb_build_object('ok', false, 'error', v_err);
  end if;

  w := private.lock_wallet(c.id);
  v_save := (p_save - 'bank') || jsonb_build_object('gold', w.gold, 'bank', private.bank_obj(c.id));

  select coalesce(sum(private.xp_level(private.xp_of(v_save, s.id))), 0)::int,
         coalesce(sum(private.xp_of(v_save, s.id)), 0)
    into v_total, v_total_xp from public.skills s;

  update public.characters set save = v_save, save_version = p_client_version, rev = rev + 1,
    playtime_s = floor((p_save ->> 'time')::numeric), total_level = v_total, last_save_at = now()
  where id = c.id;

  insert into public.hiscores as h (character_id, skill, character_name, class, level, xp, hidden, updated_at)
  select c.id, s.id, c.name, c.class, private.xp_level(private.xp_of(v_save, s.id)),
         private.xp_of(v_save, s.id), c.hiscore_banned, now()
  from public.skills s
  union all
  select c.id, 'total', c.name, c.class, v_total, v_total_xp, c.hiscore_banned, now()
  on conflict (character_id, skill) do update set level = excluded.level, xp = excluded.xp, hidden = excluded.hidden,
    character_name = excluded.character_name, updated_at = now()
  where h.xp is distinct from excluded.xp or h.hidden is distinct from excluded.hidden;

  return jsonb_build_object('ok', true, 'total_level', v_total);
end $$;

-- ======================= economy operations (character row must be locked by the caller) =======================

create or replace function private.op_shop_buy(p_char uuid, p_shop text, p_item text, p_qty int) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_save jsonb; sh public.shops; si public.shop_items; it public.items; w public.wallets;
  v_mult numeric := 1; v_each bigint; v_total bigint; v_add int; v_stock int; v_have int;
begin
  if p_qty is null or p_qty < 1 or p_qty > 100 then perform private.fail('invalid_qty'); end if;
  select save into v_save from public.characters where id = p_char;
  select * into sh from public.shops where id = p_shop;
  if not found then perform private.fail('unknown_shop'); end if;
  if not private.req_ok(v_save, sh.req) then perform private.fail('shop_locked'); end if;
  select * into si from public.shop_items where shop_id = p_shop and item_id = p_item and buy_price is not null for update;
  if not found then perform private.fail('not_sold_here'); end if;
  if not private.req_ok(v_save, si.req) then perform private.fail('item_locked'); end if;
  select * into it from public.items where id = p_item;

  if si.stock_max is not null then
    v_stock := least(si.stock_max, coalesce(si.stock, si.stock_max)
               + floor(extract(epoch from now() - si.stock_updated_at) / 3600 * si.restock_per_hour)::int);
    if v_stock < p_qty then perform private.fail('out_of_stock'); end if;
  end if;

  select coalesce(exp(sum(ln(m.mult))), 1) into v_mult from public.shop_flag_mods m
  where m.shop_id = p_shop and private.req_ok(v_save, 'flag:' || m.flag || '=' || m.value);
  v_each := greatest(1, round(si.buy_price * v_mult));
  v_total := v_each * p_qty;
  v_add := p_qty * si.qty_per_buy;

  w := private.lock_wallet(p_char);
  if w.gold < v_total then perform private.fail('not_enough_gold', 'need ' || v_total || ', have ' || w.gold); end if;
  v_have := private.inv_count(v_save, p_item);
  if v_have = 0 and not it.quest and private.bag_used(v_save) >= 28 then perform private.fail('bag_full'); end if;

  update public.wallets set gold = gold - v_total, updated_at = now() where character_id = p_char;
  perform private.set_inv(p_char, p_item, v_have + v_add);
  if si.stock_max is not null then
    update public.shop_items set stock = v_stock - p_qty, stock_updated_at = now() where shop_id = p_shop and item_id = p_item;
  end if;
  perform private.log_econ(p_char, 'shop_buy', p_shop, -v_total, 0, p_item, v_add, jsonb_build_object('each', v_each, 'mult', v_mult));
  return jsonb_build_object('ok', true, 'op', 'buy', 'item', p_item, 'qty', v_add, 'inv', v_have + v_add, 'each', v_each, 'gold_delta', -v_total);
end $$;

create or replace function private.sell_price(p_shop public.shops, p_item public.items) returns int
language sql stable set search_path = '' as $$
  select coalesce(
    (select si.sell_price from public.shop_items si where si.shop_id = p_shop.id and si.item_id = p_item.id and si.sell_price is not null),
    floor(p_item.base_value * coalesce(
      (select r.rate from public.shop_sell_rates r where r.shop_id = p_shop.id and r.category = p_item.category), p_shop.sell_rate))::int)
$$;

create or replace function private.op_shop_sell(p_char uuid, p_shop text, p_item text, p_qty int) returns jsonb
language plpgsql set search_path = '' as $$
declare v_save jsonb; sh public.shops; it public.items; v_each int; v_have int; v_total bigint;
begin
  if p_qty is null or p_qty < 1 or p_qty > 1000 then perform private.fail('invalid_qty'); end if;
  select save into v_save from public.characters where id = p_char;
  select * into sh from public.shops where id = p_shop;
  if not found then perform private.fail('unknown_shop'); end if;
  if not sh.buys then perform private.fail('shop_does_not_buy'); end if;
  if not private.req_ok(v_save, sh.req) then perform private.fail('shop_locked'); end if;
  select * into it from public.items where id = p_item;
  if not found then perform private.fail('unknown_item'); end if;
  if it.quest then perform private.fail('quest_item'); end if;
  v_have := private.inv_count(v_save, p_item);
  if v_have < p_qty then perform private.fail('not_enough_items', 'have ' || v_have); end if;
  v_each := private.sell_price(sh, it);
  if v_each <= 0 then perform private.fail('worthless'); end if;
  v_total := v_each::bigint * p_qty;
  perform private.lock_wallet(p_char);
  update public.wallets set gold = gold + v_total, updated_at = now() where character_id = p_char;
  perform private.set_inv(p_char, p_item, v_have - p_qty);
  perform private.log_econ(p_char, 'shop_sell', p_shop, v_total, 0, p_item, -p_qty, jsonb_build_object('each', v_each));
  return jsonb_build_object('ok', true, 'op', 'sell', 'item', p_item, 'qty', -p_qty, 'inv', v_have - p_qty, 'each', v_each, 'gold_delta', v_total);
end $$;

create or replace function private.op_bank_deposit(p_char uuid, p_item text, p_qty int) returns jsonb
language plpgsql set search_path = '' as $$
declare v_save jsonb; it public.items; w public.wallets; v_have int; v_bank int; v_used int;
begin
  if p_qty is null or p_qty < 1 or p_qty > 1000000 then perform private.fail('invalid_qty'); end if;
  select save into v_save from public.characters where id = p_char;
  select * into it from public.items where id = p_item;
  if not found then perform private.fail('unknown_item'); end if;
  if it.quest then perform private.fail('quest_item'); end if;
  v_have := private.inv_count(v_save, p_item);
  if v_have < p_qty then perform private.fail('not_enough_items', 'have ' || v_have); end if;
  w := private.lock_wallet(p_char);
  select coalesce(max(qty), 0) into v_bank from public.bank where character_id = p_char and item_id = p_item;
  select count(*) into v_used from public.bank where character_id = p_char and qty > 0;
  if v_bank = 0 and v_used >= w.bank_slots then perform private.fail('bank_full'); end if;
  insert into public.bank as b (character_id, item_id, qty) values (p_char, p_item, p_qty)
  on conflict (character_id, item_id) do update set qty = b.qty + excluded.qty;
  perform private.set_inv(p_char, p_item, v_have - p_qty);
  perform private.log_econ(p_char, 'bank_deposit', null, 0, 0, p_item, -p_qty);
  return jsonb_build_object('ok', true, 'op', 'deposit', 'item', p_item, 'qty', -p_qty, 'inv', v_have - p_qty, 'bank_qty', v_bank + p_qty);
end $$;

create or replace function private.op_bank_withdraw(p_char uuid, p_item text, p_qty int) returns jsonb
language plpgsql set search_path = '' as $$
declare v_save jsonb; v_have int; v_bank int;
begin
  if p_qty is null or p_qty < 1 or p_qty > 1000000 then perform private.fail('invalid_qty'); end if;
  select save into v_save from public.characters where id = p_char;
  perform private.lock_wallet(p_char);
  select qty into v_bank from public.bank where character_id = p_char and item_id = p_item for update;
  if coalesce(v_bank, 0) < p_qty then perform private.fail('not_enough_items', 'bank has ' || coalesce(v_bank, 0)); end if;
  v_have := private.inv_count(v_save, p_item);
  if v_have = 0 and private.bag_used(v_save) >= 28 then perform private.fail('bag_full'); end if;
  update public.bank set qty = qty - p_qty where character_id = p_char and item_id = p_item;
  perform private.set_inv(p_char, p_item, v_have + p_qty);
  perform private.log_econ(p_char, 'bank_withdraw', null, 0, 0, p_item, p_qty);
  return jsonb_build_object('ok', true, 'op', 'withdraw', 'item', p_item, 'qty', p_qty, 'inv', v_have + p_qty, 'bank_qty', v_bank - p_qty);
end $$;

-- amount > 0: carried gold -> bank; amount < 0: bank -> carried.
create or replace function private.op_gold_transfer(p_char uuid, p_amount bigint) returns jsonb
language plpgsql set search_path = '' as $$
declare w public.wallets;
begin
  if p_amount is null or p_amount = 0 or abs(p_amount) > 1000000000 then perform private.fail('invalid_amount'); end if;
  w := private.lock_wallet(p_char);
  if p_amount > 0 and w.gold < p_amount then perform private.fail('not_enough_gold'); end if;
  if p_amount < 0 and w.bank_gold < -p_amount then perform private.fail('not_enough_bank_gold'); end if;
  update public.wallets set gold = gold - p_amount, bank_gold = bank_gold + p_amount, updated_at = now() where character_id = p_char;
  perform private.log_econ(p_char, case when p_amount > 0 then 'gold_deposit' else 'gold_withdraw' end, null, -p_amount, p_amount, null, 0);
  return jsonb_build_object('ok', true, 'op', 'gold_transfer', 'gold_delta', -p_amount, 'bank_gold_delta', p_amount);
end $$;

-- Gold from quests, chests, loot, misc. Bounded by reward_rules (per-claim max, once, cooldown, hourly cap).
create or replace function private.op_grant(p_char uuid, p_reason text, p_key text, p_gold bigint) returns jsonb
language plpgsql set search_path = '' as $$
declare r public.reward_rules; v_key text := coalesce(nullif(p_key, ''), '*'); v_amount bigint; v_claim private.reward_claims; v_save jsonb;
begin
  if p_reason is null or p_reason not in ('quest', 'chest', 'loot', 'misc') then perform private.fail('invalid_reason'); end if;
  if v_key !~ '^[a-z0-9_*:.-]{1,40}$' then perform private.fail('invalid_key'); end if;
  if p_gold is null or p_gold < 1 or p_gold > 100000 then perform private.fail('invalid_amount'); end if;
  select * into r from public.reward_rules where reason = p_reason and key = v_key;
  if not found then
    select * into r from public.reward_rules where reason = p_reason and key = '*';
    if not found then perform private.fail('unknown_reward'); end if;
  end if;
  if p_reason = 'quest' and v_key <> '*' then
    select save into v_save from public.characters where id = p_char;
    if coalesce(v_save -> 'q' -> v_key ->> 's', '') <> 'done' then perform private.fail('quest_not_done'); end if;
  end if;
  select * into v_claim from private.reward_claims where character_id = p_char and reason = p_reason and key = v_key for update;
  if found and r.once and v_claim.claims > 0 then perform private.fail('already_claimed'); end if;
  if found and r.cooldown_s > 0 and v_claim.last_at > now() - make_interval(secs => r.cooldown_s) then perform private.fail('reward_cooldown'); end if;
  v_amount := least(p_gold, r.gold_max);
  if v_amount < p_gold then
    perform private.cheat(p_char, 'reward_clamped', jsonb_build_object('reason', p_reason, 'key', v_key, 'asked', p_gold, 'max', r.gold_max));
  end if;
  if v_amount <= 0 then perform private.fail('reward_zero'); end if;
  if r.hourly_cap > 0 then
    perform private.rate_limit(p_char, 'gold:' || p_reason, r.hourly_cap, 3600, v_amount::int, 'reward_cap');
  end if;
  insert into private.reward_claims as rc (character_id, reason, key, claims, gold_total, last_at)
  values (p_char, p_reason, v_key, 1, v_amount, now())
  on conflict (character_id, reason, key) do update set claims = rc.claims + 1, gold_total = rc.gold_total + excluded.gold_total, last_at = now();
  perform private.lock_wallet(p_char);
  update public.wallets set gold = gold + v_amount, updated_at = now() where character_id = p_char;
  perform private.log_econ(p_char, 'reward', p_reason || ':' || v_key, v_amount, 0, null, 0);
  return jsonb_build_object('ok', true, 'op', 'grant', 'gold_delta', v_amount, 'clamped', v_amount < p_gold);
end $$;

-- Spend carried gold. If p_reason names an econ_sinks row the amount must match and its effect applies.
create or replace function private.op_spend(p_char uuid, p_reason text, p_amount bigint) returns jsonb
language plpgsql set search_path = '' as $$
declare w public.wallets; s public.econ_sinks; v_save jsonb;
begin
  if p_reason is null or p_reason !~ '^[a-z0-9_:.-]{1,40}$' then perform private.fail('invalid_reason'); end if;
  if p_amount is null or p_amount < 1 or p_amount > 1000000000 then perform private.fail('invalid_amount'); end if;
  w := private.lock_wallet(p_char);
  select * into s from public.econ_sinks where id = p_reason;
  if found then
    if p_amount <> s.gold then perform private.fail('wrong_amount', 'costs ' || s.gold); end if;
    select save into v_save from public.characters where id = p_char;
    if not private.req_ok(v_save, s.req) then perform private.fail('sink_locked'); end if;
    if s.once and exists (select 1 from private.sink_claims where character_id = p_char and sink_id = s.id) then perform private.fail('already_claimed'); end if;
  end if;
  if w.gold < p_amount then perform private.fail('not_enough_gold'); end if;
  update public.wallets set gold = gold - p_amount, updated_at = now() where character_id = p_char;
  if s.id is not null then
    insert into private.sink_claims (character_id, sink_id) values (p_char, s.id) on conflict do nothing;
    if s.effect like 'bank_slots:+%' then
      update public.wallets set bank_slots = least(100, bank_slots + substr(s.effect, 13)::int) where character_id = p_char;
    end if;
  end if;
  perform private.log_econ(p_char, 'spend', p_reason, -p_amount, 0, null, 0);
  return jsonb_build_object('ok', true, 'op', 'spend', 'gold_delta', -p_amount);
end $$;

-- Death penalty: lose floor(5%) of carried gold (never banked gold).
create or replace function private.op_death(p_char uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare w public.wallets; v_lost bigint;
begin
  perform private.rate_limit(p_char, 'death', 6, 60);
  w := private.lock_wallet(p_char);
  v_lost := floor(w.gold * 0.05);
  if v_lost > 0 then
    update public.wallets set gold = gold - v_lost, updated_at = now() where character_id = p_char;
    perform private.log_econ(p_char, 'death', null, -v_lost, 0, null, 0);
  end if;
  return jsonb_build_object('ok', true, 'op', 'death', 'gold_delta', -v_lost);
end $$;

-- Dispatch one batch op: {t:'buy'|'sell'|'deposit'|'withdraw'|'gold'|'grant'|'spend'|'death', ...}.
create or replace function private.run_op(p_char uuid, op jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare t text := op ->> 't';
begin
  return case t
    when 'buy'      then private.op_shop_buy(p_char, op ->> 'shop', op ->> 'item', coalesce((op ->> 'n')::int, 1))
    when 'sell'     then private.op_shop_sell(p_char, op ->> 'shop', op ->> 'item', coalesce((op ->> 'n')::int, 1))
    when 'deposit'  then private.op_bank_deposit(p_char, op ->> 'item', coalesce((op ->> 'n')::int, 1))
    when 'withdraw' then private.op_bank_withdraw(p_char, op ->> 'item', coalesce((op ->> 'n')::int, 1))
    when 'gold'     then private.op_gold_transfer(p_char, (op ->> 'n')::bigint)
    when 'grant'    then private.op_grant(p_char, op ->> 'reason', op ->> 'key', (op ->> 'n')::bigint)
    when 'spend'    then private.op_spend(p_char, op ->> 'reason', (op ->> 'n')::bigint)
    when 'death'    then private.op_death(p_char)
    else jsonb_build_object('ok', false, 'error', 'unknown_op') end;
end $$;

-- Server state returned after every write so the client can reconcile.
create or replace function private.state(p_char uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('rev', c.rev, 'gold', w.gold, 'bank_gold', w.bank_gold, 'bank_slots', w.bank_slots,
                            'bank', private.bank_obj(c.id), 'playtime_s', c.playtime_s, 'total_level', c.total_level)
  from public.characters c join public.wallets w on w.character_id = c.id where c.id = p_char
$$;

-- Run a single op as a standalone RPC (rate-limited), returning op result + state.
create or replace function private.single_op(p_character_id uuid, op jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare c public.characters; r jsonb;
begin
  c := private.lock_character(p_character_id);
  perform private.rate_limit(c.id, 'econ', 120, 60);
  r := private.run_op(c.id, op);
  return r || jsonb_build_object('state', private.state(c.id));
end $$;

-- ======================= public RPCs =======================

create or replace function public.set_display_name(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v text := btrim(p_name);
begin
  perform private.rate_limit(v_uid, 'display_name', 10, 3600);
  if not private.valid_name(v) then perform private.fail('invalid_name', '3-16 letters, digits, space, _ . -'); end if;
  if exists (select 1 from public.profiles where lower(display_name) = lower(v) and id <> v_uid) then perform private.fail('name_taken'); end if;
  update public.profiles set display_name = v where id = v_uid;
  return jsonb_build_object('ok', true, 'display_name', v);
end $$;

create or replace function public.create_character(p_slot int, p_name text, p_class text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v text := btrim(p_name); v_id uuid;
begin
  perform private.rate_limit(v_uid, 'create_character', 10, 3600);
  if p_slot is null or p_slot < 1 or p_slot > 3 then perform private.fail('invalid_slot'); end if;
  if not private.valid_name(v) then perform private.fail('invalid_name', '3-16 letters, digits, space, _ . -'); end if;
  if p_class is null or p_class not in ('krijger', 'boog', 'magier') then perform private.fail('invalid_class'); end if;
  if not exists (select 1 from public.profiles where id = v_uid) then
    insert into public.profiles (id, display_name) values (v_uid, 'Speler' || substr(md5(v_uid::text), 1, 6)) on conflict do nothing;
  end if;
  if exists (select 1 from public.characters where owner = v_uid and slot = p_slot and not is_deleted) then perform private.fail('slot_taken'); end if;
  if exists (select 1 from public.characters where lower(name) = lower(v) and not is_deleted) then perform private.fail('name_taken'); end if;
  insert into public.characters (owner, slot, name, class) values (v_uid, p_slot, v, p_class) returning id into v_id;
  insert into public.wallets (character_id) values (v_id);
  return jsonb_build_object('ok', true, 'id', v_id, 'slot', p_slot, 'name', v, 'class', p_class, 'rev', 0);
exception when unique_violation then
  perform private.fail('name_taken');
  return null;
end $$;

create or replace function public.delete_character(p_character_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.characters;
begin
  c := private.lock_character(p_character_id);
  update public.characters set is_deleted = true, deleted_at = now() where id = c.id;
  update public.hiscores set hidden = true where character_id = c.id;
  return jsonb_build_object('ok', true);
end $$;

-- Validated cloud save. Returns {ok, error?, state}. p_base_rev (optional) = rev the client last saw.
create or replace function public.save_character(p_character_id uuid, p_save jsonb, p_client_version int, p_base_rev bigint default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.characters; r jsonb;
begin
  c := private.lock_character(p_character_id);
  perform private.rate_limit(c.id, 'save', 1, 4);
  if p_base_rev is not null and p_base_rev <> c.rev then perform private.fail('rev_conflict', 'server rev ' || c.rev); end if;
  r := private.apply_save(c, p_save, p_client_version);
  return r || jsonb_build_object('state', private.state(c.id));
end $$;

-- Up to 25 economy ops + save (optional, applied after the ops) in ONE round trip. Each op runs in its own subtransaction:
-- a failing op is reported ({ok:false,error}) and the others still apply.
create or replace function public.econ_batch(p_character_id uuid, p_save jsonb default null, p_client_version int default null,
                                             p_ops jsonb default '[]'::jsonb, p_base_rev bigint default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.characters; v_save jsonb := null; v_results jsonb := '[]'::jsonb; op jsonb; r jsonb; v_n int;
begin
  c := private.lock_character(p_character_id);
  if p_ops is null or jsonb_typeof(p_ops) <> 'array' then perform private.fail('invalid_ops'); end if;
  v_n := jsonb_array_length(p_ops);
  if v_n > 25 then perform private.fail('too_many_ops', 'max 25 per batch'); end if;
  perform private.rate_limit(c.id, 'batch', 40, 60);
  if v_n > 0 then perform private.rate_limit(c.id, 'econ', 120, 60, v_n); end if;
  if p_base_rev is not null and p_base_rev <> c.rev then perform private.fail('rev_conflict', 'server rev ' || c.rev); end if;
  -- ops first: the client save already reflects them, so it is validated against the post-op server save.
  for op in select value from jsonb_array_elements(p_ops) loop
    begin
      r := private.run_op(c.id, op);
    exception when others then
      r := jsonb_build_object('ok', false, 'error', case when sqlstate = 'P0001' then sqlerrm else 'invalid_op' end);
    end;
    v_results := v_results || jsonb_build_array(r || jsonb_build_object('id', op -> 'id'));
  end loop;
  if p_save is not null then
    select * into c from public.characters where id = c.id;
    begin
      v_save := private.apply_save(c, p_save, p_client_version);
    exception when sqlstate 'P0001' then
      v_save := jsonb_build_object('ok', false, 'error', sqlerrm);
    end;
  end if;
  return jsonb_build_object('ok', true, 'save', v_save, 'results', v_results, 'state', private.state(c.id));
end $$;

create or replace function public.shop_buy(p_character_id uuid, p_shop_id text, p_item_id text, p_qty int default 1) returns jsonb
language sql security definer set search_path = '' as $$
  select private.single_op(p_character_id, jsonb_build_object('t', 'buy', 'shop', p_shop_id, 'item', p_item_id, 'n', p_qty))
$$;
create or replace function public.shop_sell(p_character_id uuid, p_shop_id text, p_item_id text, p_qty int default 1) returns jsonb
language sql security definer set search_path = '' as $$
  select private.single_op(p_character_id, jsonb_build_object('t', 'sell', 'shop', p_shop_id, 'item', p_item_id, 'n', p_qty))
$$;
create or replace function public.bank_deposit(p_character_id uuid, p_item_id text, p_qty int default 1) returns jsonb
language sql security definer set search_path = '' as $$
  select private.single_op(p_character_id, jsonb_build_object('t', 'deposit', 'item', p_item_id, 'n', p_qty))
$$;
create or replace function public.bank_withdraw(p_character_id uuid, p_item_id text, p_qty int default 1) returns jsonb
language sql security definer set search_path = '' as $$
  select private.single_op(p_character_id, jsonb_build_object('t', 'withdraw', 'item', p_item_id, 'n', p_qty))
$$;
create or replace function public.bank_gold_transfer(p_character_id uuid, p_amount bigint) returns jsonb
language sql security definer set search_path = '' as $$
  select private.single_op(p_character_id, jsonb_build_object('t', 'gold', 'n', p_amount))
$$;
-- p_payload: {"key": "<quest id | chest id | enemy type>", "gold": n}
create or replace function public.grant_reward(p_character_id uuid, p_reason text, p_payload jsonb) returns jsonb
language sql security definer set search_path = '' as $$
  select private.single_op(p_character_id, jsonb_build_object('t', 'grant', 'reason', p_reason, 'key', p_payload ->> 'key', 'n', p_payload -> 'gold'))
$$;
create or replace function public.spend_gold(p_character_id uuid, p_reason text, p_amount bigint) returns jsonb
language sql security definer set search_path = '' as $$
  select private.single_op(p_character_id, jsonb_build_object('t', 'spend', 'reason', p_reason, 'n', p_amount))
$$;
create or replace function public.report_death(p_character_id uuid) returns jsonb
language sql security definer set search_path = '' as $$
  select private.single_op(p_character_id, jsonb_build_object('t', 'death'))
$$;

-- Full character for play: stored save with server-owned gold/bank merged in, plus state.
create or replace function public.load_character(p_character_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.characters; w public.wallets;
begin
  select * into c from public.characters where id = p_character_id and owner = private.uid() and not is_deleted;
  if not found then perform private.fail('character_not_found'); end if;
  select * into w from public.wallets where character_id = c.id;
  return jsonb_build_object('ok', true, 'id', c.id, 'slot', c.slot, 'name', c.name, 'class', c.class, 'rev', c.rev,
    'save', case when c.save = '{}'::jsonb then null
                 else (c.save - 'bank') || jsonb_build_object('gold', coalesce(w.gold, 0), 'bank', private.bank_obj(c.id)) end);
end $$;

-- ---------- co-op rooms ----------
create or replace function public.create_coop_room() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v_code text; v_id uuid; v_exp timestamptz := now() + interval '12 hours'; i int := 0;
        A constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ';
begin
  perform private.rate_limit(v_uid, 'coop_create', 10, 3600);
  perform pg_advisory_xact_lock(hashtext('coop_code'));
  loop
    v_code := '';
    for j in 1..4 loop v_code := v_code || substr(A, 1 + floor(random() * 24)::int, 1); end loop;
    exit when not exists (select 1 from public.coop_rooms where code = v_code and expires_at > now());
    i := i + 1; if i > 50 then perform private.fail('no_free_code'); end if;
  end loop;
  insert into public.coop_rooms (code, owner, expires_at) values (v_code, v_uid, v_exp) returning id into v_id;
  insert into public.coop_members (room_id, user_id) values (v_id, v_uid);
  return jsonb_build_object('ok', true, 'code', v_code, 'room_id', v_id, 'topic', 'coop:' || v_id, 'expires_at', v_exp);
end $$;

create or replace function public.join_coop_room(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.uid(); v_code text := upper(btrim(coalesce(p_code, ''))); r public.coop_rooms;
begin
  perform private.rate_limit(v_uid, 'coop_join', 20, 600);
  if v_code !~ '^[A-HJ-NP-Z]{4}$' then perform private.fail('invalid_code'); end if;
  select * into r from public.coop_rooms where code = v_code and expires_at > now() order by created_at desc limit 1;
  if not found then perform private.fail('room_not_found'); end if;
  if not exists (select 1 from public.coop_members where room_id = r.id and user_id = v_uid)
     and (select count(*) from public.coop_members where room_id = r.id) >= 4 then
    perform private.fail('room_full', 'max 4 players');
  end if;
  insert into public.coop_members (room_id, user_id) values (r.id, v_uid) on conflict do nothing;
  return jsonb_build_object('ok', true, 'code', r.code, 'room_id', r.id, 'topic', 'coop:' || r.id, 'expires_at', r.expires_at);
end $$;

-- ---------- privileges ----------
do $$
declare f record;
begin
  -- private functions: nobody but the owner (except the realtime topic check)
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'private' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;
  grant execute on function private.coop_topic_allowed(text) to authenticated;
  -- public RPCs: signed-in users only
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('set_display_name','create_character','delete_character','save_character','econ_batch',
             'shop_buy','shop_sell','bank_deposit','bank_withdraw','bank_gold_transfer','grant_reward','spend_gold','report_death',
             'create_coop_room','join_coop_room','load_character') loop
    execute format('revoke all on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;
