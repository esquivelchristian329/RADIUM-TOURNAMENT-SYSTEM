RADIUM V134 - SAFETY AND SPEED FIX (based on V133)

SAFETY
- A failed database read now stops the load for Admin/Tournament Manager, and saving is refused until a full load succeeds.
- Saving only deletes teams/players/categories/matches that this browser had loaded or created.
- Category roster rows are written before old ones are removed.
- Large tables are filtered to the current tournament and read in pages of 1,000.
- New records get a permanent ID on first save (they were re-created on later saves).

SPEED
- Inline logo (3 copies) replaced by one image file; landing logos resized.
- TV page refreshes on match changes, with a 10-second backup poll (was every 2 seconds).
- Bracket advancement check runs on match changes, with a 30-second backup (was every 12 seconds).
- New records and audit entries are saved in batches.
- Live bracket display no longer runs overlapping reloads.

ALSO
- Fixed a startup error (rebuildAnyoMedals is not defined) that stopped the rest of the page setup, including ?view= links.

NOT CHANGED
- Database schema (no SQL to run).
- Saving still rewrites whole tables; two devices editing the same record: the last save wins.

TESTED with a fake database and a local browser. NOT tested against the real Supabase project.
