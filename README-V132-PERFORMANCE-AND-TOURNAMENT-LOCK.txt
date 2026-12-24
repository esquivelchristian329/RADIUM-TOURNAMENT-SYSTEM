RADIUM V132 — PERFORMANCE AND TOURNAMENT LOCK
Base version: RADIUM V131 — ANYO SUM SCORING AND RESTORED TIEBREAK

CHANGES
1. Supabase write batching
   - Anyo player event cleanup is batched by player IDs.
   - Category roster cleanup is batched by category IDs.
   - Duplicate Anyo registration cleanup is batched.
   - Existing/new registration writes are grouped into batch upsert/insert calls.
   - Court writes and Anyo judge writes are batched.
   - Match topology metadata is persisted in one batch.
   - Match result reads and writes are batched.
   - Anyo judge score/deduction cleanup and inserts are batched.
   - Medal and weigh-in writes are batched.
   - Added a selectIn helper to the Supabase database bridge.

2. Tournament hard lock
   - Control Center displays Supabase lock state and a dedicated LOCK / UNLOCK action.
   - Only a RADIUM Admin can change the lock.
   - Lock state is read from public.tournaments.is_locked on every cloud load.
   - The action calls public.radium_set_tournament_lock; it does not rely on local-only save state.
   - Database triggers reject tournament-data writes while locked, including direct table writes.
   - Tournament lock is distinct from the existing Tournament Manager START status lock.

DATABASE
The connected production RADIUM Supabase project already has the hard-lock migration installed and tested. Do not rerun historical migrations against that project. The consolidated SQL is included at:
  db/migrations/20261222110000_radium_v132_hard_lock_and_performance.sql

TEST NOTES
Static JavaScript syntax checks and ZIP integrity checks are required before release. Browser-level end-to-end testing with the real Admin login and tournament workflow remains necessary before competition use.
