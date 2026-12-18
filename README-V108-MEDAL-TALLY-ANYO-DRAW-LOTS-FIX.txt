RADIUM V108 — MEDAL TALLY + ANYO DRAW LOTS FIX

1. Reports / Medal Tally
- Elementary and Secondary medal tallies are now calculated from the same finalized category standings displayed in Category Results.
- Combative standings provide player medal positions; Anyo standings provide entry medal positions and the entry team.
- Anyo tie/repeat requirements are respected because pending tie results do not receive a medal until standings finalize.
- The report calculation is read-only and does not write or alter tournament records.
- Duplicate category/competitor/medal rows are deduplicated during report calculation.

2. Anyo Draw Lots
- Individual Anyo roster items represented by temporary local entries are promoted to persistent anyo_entries rows before their draw number is saved.
- The performer is linked through anyo_entry_members and the category registration is linked to the persistent Anyo entry.
- Draw number, draw type, and draw timestamp are saved and verified by reading the saved Anyo entries back from Supabase.
- A failed save/verification reports an error rather than silently skipping temporary entries.
- The in-memory tournament state is updated to use the persistent entry ID after a successful save.

3. Compatibility
- Existing bulk court assignment and individual court assignment functionality are retained.
- No database migration is included. No existing tournament rows are bulk edited or deleted by this update.

Validation performed: JavaScript syntax checks and ZIP integrity check. Live Supabase/browser testing was not available in this build environment.
