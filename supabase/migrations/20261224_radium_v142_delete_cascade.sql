-- RADIUM V142: delete a player, team, category or Anyo group entry together with all connected data.
-- Run this whole file once in Supabase: SQL Editor > New query > Run. Safe to run again.
-- Everything happens in one transaction: if any part fails, nothing is deleted.

create schema if not exists private;

-- Delete (or only count) rows whose column is in the id list. Skips tables/columns this project does not have.
create or replace function private.radium_purge(p_table text, p_column text, p_ids uuid[], p_dry boolean)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer := 0;
begin
  if coalesce(cardinality(p_ids), 0) = 0 then return 0; end if;
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = p_table and column_name = p_column) then
    return 0;
  end if;
  if p_dry then
    execute format('select count(*) from public.%I where %I = any($1)', p_table, p_column) into n using p_ids;
  else
    execute format('delete from public.%I where %I = any($1)', p_table, p_column) using p_ids;
    get diagnostics n = row_count;
  end if;
  return n;
end $$;
revoke all on function private.radium_purge(text, text, uuid[], boolean) from public, anon, authenticated;

create or replace function public.radium_delete_cascade(
  p_tournament_id uuid, p_kind text, p_id uuid, p_dry_run boolean default false
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_players uuid[] := '{}';      -- players to delete
  v_teams uuid[] := '{}';
  v_cats uuid[] := '{}';         -- categories to delete
  v_brackets uuid[] := '{}';     -- categories whose bracket is removed
  v_entries uuid[] := '{}';      -- Anyo entries to delete (individual and group)
  v_matches uuid[] := '{}';
  v_perfs uuid[] := '{}';
  v_regs uuid[] := '{}';
  v_played integer := 0;
  v_groups integer := 0;
  v_counts jsonb;
  n_reg integer := 0; n_rpay integer := 0; n_att integer := 0; n_pay integer := 0; n_medal integer := 0; n_draw integer := 0; n_weigh integer := 0; n_court integer := 0;
  d boolean := coalesce(p_dry_run, false);
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not public.has_tournament_role(p_tournament_id, array['admin','tournament_manager']) then
    raise exception 'Only an Admin or Tournament Manager can delete this.';
  end if;
  if exists (select 1 from public.tournaments where id = p_tournament_id and coalesce(is_locked, false)) then
    raise exception 'This tournament is locked. An Admin must unlock it first.';
  end if;

  -- 1. What is being deleted (only rows of this tournament).
  if p_kind = 'player' then
    select coalesce(array_agg(id), '{}') into v_players from public.players where id = p_id and tournament_id = p_tournament_id;
  elsif p_kind = 'team' then
    select coalesce(array_agg(id), '{}') into v_teams from public.teams where id = p_id and tournament_id = p_tournament_id;
    select coalesce(array_agg(id), '{}') into v_players from public.players where team_id = any(v_teams) and tournament_id = p_tournament_id;
  elsif p_kind = 'category' then
    select coalesce(array_agg(id), '{}') into v_cats from public.categories where id = p_id and tournament_id = p_tournament_id;
  elsif p_kind = 'anyo_entry' then
    select coalesce(array_agg(id), '{}') into v_entries from public.anyo_entries where id = p_id and tournament_id = p_tournament_id;
  else
    raise exception 'Unknown delete type: %', p_kind;
  end if;
  if cardinality(v_players) + cardinality(v_teams) + cardinality(v_cats) + cardinality(v_entries) = 0 then
    return jsonb_build_object('found', false);
  end if;

  -- 2. Anyo entries connected to it, including Synchronized / Mixed entries a deleted player belongs to.
  select coalesce(array_agg(distinct x), '{}') into v_entries from (
    select unnest(v_entries) as x
    union select entry_id from public.anyo_entry_members where player_id = any(v_players) and tournament_id = p_tournament_id
    union select anyo_entry_id from public.category_registrations
      where tournament_id = p_tournament_id and anyo_entry_id is not null and (player_id = any(v_players) or team_id = any(v_teams))
    union select id from public.anyo_entries where category_id = any(v_cats) and tournament_id = p_tournament_id
  ) s where x is not null;
  select count(*) into v_groups from public.anyo_entries where id = any(v_entries) and entry_type <> 'Individual';

  -- 3. Brackets: a bracket that contains a deleted player cannot stay valid, so the whole bracket is removed.
  select coalesce(array_agg(distinct x), '{}') into v_brackets from (
    select category_id as x from public.matches
      where tournament_id = p_tournament_id
        and (blue_player_id = any(v_players) or red_player_id = any(v_players) or winner_player_id = any(v_players))
    union select c.id from public.categories c, unnest(v_players) p
      where c.tournament_id = p_tournament_id and c.bracket::text like '%' || p::text || '%'
    union select unnest(v_cats)
  ) s where x is not null;
  select coalesce(array_agg(id), '{}'), count(*) filter (where upper(status::text) in ('LIVE','COMPLETED'))
    into v_matches, v_played from public.matches where category_id = any(v_brackets) and tournament_id = p_tournament_id;

  select coalesce(array_agg(id), '{}') into v_perfs from public.anyo_performances
    where tournament_id = p_tournament_id
      and (entry_id = any(v_entries) or player_id = any(v_players) or team_id = any(v_teams) or category_id = any(v_cats));

  -- 4. Delete, children first. In a dry run the same calls only count.
  perform private.radium_purge('match_results', 'match_id', v_matches, d);
  perform private.radium_purge('anyo_performance_scores', 'performance_id', v_perfs, d);
  perform private.radium_purge('anyo_performance_deductions', 'performance_id', v_perfs, d);
  perform private.radium_purge('anyo_judge_scores', 'performance_id', v_perfs, d);
  perform private.radium_purge('anyo_deductions', 'performance_id', v_perfs, d);
  perform private.radium_purge('anyo_performances', 'id', v_perfs, d);

  select count(*) into n_medal from public.tournament_medals where tournament_id = p_tournament_id and (entry_id = any(v_entries) or player_id = any(v_players) or team_id = any(v_teams) or category_id = any(v_brackets));
  if not d then
    delete from public.tournament_medals where tournament_id = p_tournament_id and (entry_id = any(v_entries) or player_id = any(v_players) or team_id = any(v_teams) or category_id = any(v_brackets));
  end if;

  select coalesce(array_agg(id), '{}'), count(*) into v_regs, n_reg from public.category_registrations
    where tournament_id = p_tournament_id
      and (player_id = any(v_players) or team_id = any(v_teams) or category_id = any(v_cats) or anyo_entry_id = any(v_entries));
  n_rpay := private.radium_purge('registration_payments', 'registration_id', v_regs, d);
  if not d then
    delete from public.category_registrations
      where tournament_id = p_tournament_id
        and (player_id = any(v_players) or team_id = any(v_teams) or category_id = any(v_cats) or anyo_entry_id = any(v_entries));
  end if;

  perform private.radium_purge('matches', 'id', v_matches, d);
  perform private.radium_purge('anyo_entry_members', 'entry_id', v_entries, d);
  perform private.radium_purge('anyo_entry_members', 'player_id', v_players, d);
  perform private.radium_purge('anyo_entries', 'id', v_entries, d);
  n_draw := private.radium_purge('category_players', 'player_id', v_players, d)
          + private.radium_purge('category_players', 'category_id', v_cats, d);
  perform private.radium_purge('player_anyo_events', 'player_id', v_players, d);
  n_weigh := private.radium_purge('weigh_ins', 'player_id', v_players, d)
           + private.radium_purge('weigh_ins', 'category_id', v_cats, d);
  n_court := private.radium_purge('category_court_assignments', 'category_id', v_cats, d);
  n_att := private.radium_purge('team_participations', 'team_id', v_teams, d);
  n_pay := n_rpay + private.radium_purge('team_payments', 'team_id', v_teams, d);
  perform private.radium_purge('players', 'id', v_players, d);
  perform private.radium_purge('teams', 'id', v_teams, d);
  perform private.radium_purge('categories', 'id', v_cats, d);
  if not d then
    update public.categories set bracket = '{}' where id = any(v_brackets) and tournament_id = p_tournament_id;
  end if;

  v_counts := jsonb_build_object(
    'players', cardinality(v_players), 'anyoEntries', cardinality(v_entries), 'groupEntries', v_groups,
    'anyoScores', cardinality(v_perfs), 'matches', cardinality(v_matches), 'playedMatches', v_played,
    'registrations', n_reg, 'drawLots', n_draw, 'weighIns', n_weigh, 'medals', n_medal,
    'attendance', n_att, 'payments', n_pay, 'courtAssignments', n_court);

  return jsonb_build_object('found', true, 'counts', v_counts,
    'players', to_jsonb(v_players), 'entries', to_jsonb(v_entries), 'brackets', to_jsonb(v_brackets),
    'bracketNames', coalesce((select jsonb_agg(name) from public.categories
                              where id = any(v_brackets) and tournament_id = p_tournament_id), '[]'));
end $$;

revoke all on function public.radium_delete_cascade(uuid, text, uuid, boolean) from public, anon;
grant execute on function public.radium_delete_cascade(uuid, text, uuid, boolean) to authenticated;

-- Make the new function visible to the app immediately.
notify pgrst, 'reload schema';
