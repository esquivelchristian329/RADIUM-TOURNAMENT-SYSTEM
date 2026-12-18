RADIUM V117 – BYE PLAYER SIDE UUID RESOLUTION FIX

PROBLEM
The BYE side action could pass a local temporary player ID (tmp_...) to the Supabase matches.red_player_id / blue_player_id UUID columns, causing PostgreSQL error 22P02.

FIX
- Before changing sides, detect any non-UUID participant IDs in the linked BYE entry and target match.
- Resolve temporary IDs against the active tournament's authoritative Supabase players table.
- Prefer an exact player_number match; if that is not unique, use normalized full name plus team ID.
- Require exactly one match; abort without saving if the player cannot be resolved unambiguously.
- Replace the resolved local references in the in-memory tournament data so the bracket and subsequent operations use the real UUID.
- Use the authoritative Supabase match participant UUIDs when present.
- Preserve the existing pre-match status checks, side swap, read-back verification, and rollback behavior.
- Bump the bracket script cache version to V117.

SAFETY
No fake UUIDs are generated. No database schema or SQL migration is required. If a player cannot be uniquely identified, the operation stops before changing the match.

VALIDATION
All JavaScript files were syntax-checked with Node. Local script references in index.html were checked. ZIP integrity was checked. Live Supabase behavior still requires testing in the user's tournament environment.
