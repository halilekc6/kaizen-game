-- econ_log stays append-only for direct writes, but rows may go with their character (FK cascade on account/character delete).
create or replace function private.econ_log_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;
  raise exception using errcode = 'P0001', message = 'econ_log_is_append_only';
end $$;
revoke all on function private.econ_log_append_only() from public, anon, authenticated;
