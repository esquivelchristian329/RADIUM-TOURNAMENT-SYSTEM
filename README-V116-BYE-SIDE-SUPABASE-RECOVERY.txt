RADIUM V116 – BYE PLAYER SIDE ASSIGNMENT / SUPABASE RECOVERY

FIX
- BYE side changes no longer fail immediately when the in-memory bracket is missing the linked next-round match object.
- The bracket controller now recovers the target match from Supabase by match ID and category ID, restores it to its saved round/match position, and continues the side assignment.
- The player currently assigned to the match is checked against the authoritative Supabase RED/BLUE participant columns. Stale targetSlot metadata is corrected before swapping sides.
- Match start/result state is checked against Supabase before allowing the change.
- The participant columns are updated directly and read back for verification. If verification fails after an update, the code attempts to restore the original participant columns and local bracket state.
- Bumped the bracket.js cache version in index.html so browsers do not keep using the previous controller.

SAFETY
- The change is limited to the linked, not-yet-started target match.
- No database schema or SQL migration is required.
- Existing match result advancement logic is not changed.

VALIDATION
- All 21 JavaScript files passed Node syntax checks.
- index.html has no duplicate IDs in the static scan.
- All local script src targets referenced by index.html exist.
- Live Supabase/browser behavior still requires testing in the user's deployed environment.
