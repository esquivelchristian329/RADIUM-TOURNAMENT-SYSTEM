RADIUM V109 — ANYO ROSTER VISIBILITY FIX

Based on the V108 project ZIP.

Fixes:
1. Anyo Performers directory now includes active category_registrations with a player_id even when the registration has no anyo_entry_id or anyo_entry_members row.
2. Existing Anyo entries are enriched from direct player-linked category registrations when their member-link row is missing.
3. Registration-only display rows are kept virtual/read-only; this display fix does not create or modify Supabase rows.
4. Draw Lots no longer hides an otherwise registered Anyo performer solely because age is NULL, blank, or not numeric. Known ages continue to be checked against category age limits.
5. Existing persistent Anyo entry IDs, member links, draw numbers, and saved performance records are retained.

Validation performed: JavaScript syntax checks and ZIP integrity test. No live Supabase or browser session was available, so real tournament data must still be verified after deployment.
