-- 0007: econ_batch applies the (pre-op) save first, then the ops.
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
  -- save first (the client sends the snapshot taken BEFORE its optimistic op effects), then the ops on top.
  if p_save is not null then
    begin
      v_save := private.apply_save(c, p_save, p_client_version);
    exception when sqlstate 'P0001' then
      v_save := jsonb_build_object('ok', false, 'error', sqlerrm);
    end;
  end if;
  for op in select value from jsonb_array_elements(p_ops) loop
    begin
      r := private.run_op(c.id, op);
    exception when others then
      r := jsonb_build_object('ok', false, 'error', case when sqlstate = 'P0001' then sqlerrm else 'invalid_op' end);
    end;
    v_results := v_results || jsonb_build_array(r || jsonb_build_object('id', op -> 'id'));
  end loop;
  return jsonb_build_object('ok', true, 'save', v_save, 'results', v_results, 'state', private.state(c.id));
end $$;

