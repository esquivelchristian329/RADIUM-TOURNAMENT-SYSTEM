RADIUM V126 — ANYO ELEMENTARY / SECONDARY LIST SEPARATION

Fix:
- The Anyo directory previously classified categories using preset/name only.
- Legacy/custom Anyo categories without those markers could be placed in the wrong school-level group.
- Classification now checks explicit preset and school-level metadata first, then category name, then saved age ceiling.
- DepEd Anyo categories with age maximum 13 are classified as Elementary; categories above 13 are Secondary.
- Elementary and Secondary remain separate optgroups in the category selector, and each category's entries remain scoped to its own category ID.
- Both bracket.js copies were updated and the script cache version was bumped.

No database rows are moved, deleted, or rewritten by this display fix. Existing registrations remain linked to their original category IDs.

Validation performed:
- JavaScript syntax check on both bracket.js copies.
- Confirmed the two copies contain the same updated classification logic.
- ZIP integrity check.
- Live Supabase verification not performed in this environment.
