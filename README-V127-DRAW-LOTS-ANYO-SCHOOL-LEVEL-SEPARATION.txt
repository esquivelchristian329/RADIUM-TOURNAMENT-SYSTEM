RADIUM V127 — DRAW LOTS ANYO ELEMENTARY / SECONDARY SEPARATION

- Fixed the Draw Lots category division classifier to match the Anyo directory/bracket logic.
- DepEd Anyo categories now use explicit preset/school-level metadata first, category name markers second, and saved maximum age as a compatibility fallback.
- Categories with maximum age 13 or below are grouped under Elementary; categories above 13 are grouped under Secondary.
- DepEd-PEKAF Combative categories remain under Secondary.
- Display/filtering fix only: no registrations or Supabase records are moved, deleted, or rewritten.
- Updated the Draw Lots script cache version so browsers load the corrected file.

Validation: JavaScript syntax check and ZIP integrity check. Live Supabase data was not modified or tested.
