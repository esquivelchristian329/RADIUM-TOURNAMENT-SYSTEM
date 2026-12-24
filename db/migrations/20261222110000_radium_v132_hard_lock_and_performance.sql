-- RADIUM V132: Supabase-enforced tournament hard lock.
-- Safe to apply to the existing RADIUM schema; the production project already
-- has this migration applied and verified.

ALTER TABLE public.tournaments
  ADD COLUMN IF NOT EXISTS is_locked boolean NOT NULL DEFAULT false;

-- Cover the Anyo performance category foreign key used during scoring/result retrieval.
CREATE INDEX IF NOT EXISTS idx_anyo_performances_category_id ON public.anyo_performances(category_id);

COMMENT ON COLUMN public.tournaments.is_locked IS
  'RADIUM Control Center hard lock. When true, tournament-data writes are rejected until an Admin unlocks through radium_set_tournament_lock.';

CREATE OR REPLACE FUNCTION private.radium_resolve_lock_tournament_id(p_table text, p_row jsonb)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE v_id uuid;
BEGIN
  IF p_row IS NULL THEN RETURN NULL; END IF;
  IF p_table = 'tournaments' THEN RETURN nullif(p_row->>'id','')::uuid; END IF;
  IF p_row ? 'tournament_id' THEN RETURN nullif(p_row->>'tournament_id','')::uuid; END IF;
  IF p_table = 'category_players' THEN
    SELECT c.tournament_id INTO v_id FROM public.categories c WHERE c.id = nullif(p_row->>'category_id','')::uuid;
  ELSIF p_table IN ('match_results','anyo_deductions','anyo_judge_scores') THEN
    SELECT m.tournament_id INTO v_id FROM public.matches m WHERE m.id = nullif(p_row->>'match_id','')::uuid;
  ELSIF p_table IN ('anyo_performance_scores','anyo_performance_deductions') THEN
    SELECT p.tournament_id INTO v_id FROM public.anyo_performances p WHERE p.id = nullif(p_row->>'performance_id','')::uuid;
  END IF;
  RETURN v_id;
END;
$function$;

REVOKE ALL ON FUNCTION private.radium_resolve_lock_tournament_id(text,jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.radium_tournament_write_lock_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_old_row jsonb;
  v_new_row jsonb;
  v_old_tid uuid;
  v_new_tid uuid;
  v_locked boolean;
  v_control_bypass text := coalesce(current_setting('radium.allow_locked_tournament_control', true), '');
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') THEN
    v_old_row := to_jsonb(OLD);
    v_old_tid := private.radium_resolve_lock_tournament_id(TG_TABLE_NAME, v_old_row);
  END IF;
  IF TG_OP IN ('INSERT','UPDATE') THEN
    v_new_row := to_jsonb(NEW);
    v_new_tid := private.radium_resolve_lock_tournament_id(TG_TABLE_NAME, v_new_row);
  END IF;
  IF v_control_bypass <> 'on' THEN
    IF v_old_tid IS NOT NULL THEN
      SELECT t.is_locked INTO v_locked FROM public.tournaments t WHERE t.id = v_old_tid FOR SHARE;
      IF coalesce(v_locked,false) THEN
        RAISE EXCEPTION 'TOURNAMENT_LOCKED: This tournament is locked in RADIUM Control Center. An Admin must unlock it before changes can be saved.' USING ERRCODE = '42501';
      END IF;
    END IF;
    IF v_new_tid IS NOT NULL AND v_new_tid IS DISTINCT FROM v_old_tid THEN
      SELECT t.is_locked INTO v_locked FROM public.tournaments t WHERE t.id = v_new_tid FOR SHARE;
      IF coalesce(v_locked,false) THEN
        RAISE EXCEPTION 'TOURNAMENT_LOCKED: This tournament is locked in RADIUM Control Center. An Admin must unlock it before changes can be saved.' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION private.radium_tournament_write_lock_guard() FROM PUBLIC, anon, authenticated;

DO $block$
DECLARE v_table record; v_child text;
BEGIN
  FOR v_table IN
    SELECT t.table_name FROM information_schema.tables t
    WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
      AND t.table_name NOT IN ('audit_logs','tournament_snapshots')
      AND EXISTS (SELECT 1 FROM information_schema.columns c
        WHERE c.table_schema = 'public' AND c.table_name = t.table_name AND c.column_name = 'tournament_id')
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS radium_tournament_write_lock_guard ON public.%I', v_table.table_name);
    EXECUTE format('CREATE TRIGGER radium_tournament_write_lock_guard BEFORE INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION private.radium_tournament_write_lock_guard()', v_table.table_name);
  END LOOP;
  FOREACH v_child IN ARRAY ARRAY['category_players','match_results','anyo_deductions','anyo_judge_scores','anyo_performance_scores','anyo_performance_deductions']
  LOOP
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=v_child AND table_type='BASE TABLE') THEN
      EXECUTE format('DROP TRIGGER IF EXISTS radium_tournament_write_lock_guard ON public.%I', v_child);
      EXECUTE format('CREATE TRIGGER radium_tournament_write_lock_guard BEFORE INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION private.radium_tournament_write_lock_guard()', v_child);
    END IF;
  END LOOP;
  EXECUTE 'DROP TRIGGER IF EXISTS radium_tournament_write_lock_guard ON public.tournaments';
  EXECUTE 'CREATE TRIGGER radium_tournament_write_lock_guard BEFORE INSERT OR UPDATE OR DELETE ON public.tournaments FOR EACH ROW EXECUTE FUNCTION private.radium_tournament_write_lock_guard()';
END;
$block$;

CREATE OR REPLACE FUNCTION public.radium_set_tournament_lock(p_tournament_id uuid, p_locked boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE v_role text; v_locked boolean := coalesce(p_locked,false);
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT upper(trim(coalesce(p.role,''))) INTO v_role FROM public.profiles p WHERE p.id = auth.uid();
  IF v_role IS DISTINCT FROM 'ADMIN' THEN RAISE EXCEPTION 'Only a RADIUM Admin can lock or unlock the tournament'; END IF;
  PERFORM set_config('radium.allow_locked_tournament_control','on',true);
  UPDATE public.tournaments t
  SET is_locked = v_locked,
      settings = jsonb_set(coalesce(t.settings,'{}'::jsonb), '{controlLocked}', to_jsonb(v_locked), true),
      updated_at = clock_timestamp()
  WHERE t.id = p_tournament_id;
  IF NOT FOUND THEN
    PERFORM set_config('radium.allow_locked_tournament_control','off',true);
    RAISE EXCEPTION 'Tournament not found';
  END IF;
  PERFORM set_config('radium.allow_locked_tournament_control','off',true);
  RETURN v_locked;
END;
$function$;

REVOKE ALL ON FUNCTION public.radium_set_tournament_lock(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.radium_set_tournament_lock(uuid,boolean) TO authenticated;
