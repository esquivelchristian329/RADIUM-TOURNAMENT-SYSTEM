# V142: delete with all connected data

## Do this once (required)
1. Back up the database (Supabase > Database > Backups, or export the tables).
2. Supabase > SQL Editor > New query.
3. Paste all of `supabase/migrations/20261224_radium_v142_delete_cascade.sql` and press Run.
4. Upload the new system files and reload every device.

Until step 3 is done, delete buttons show a message and delete nothing.

## What gets deleted
| Delete | Also removed |
|---|---|
| Player | Anyo entries (including the whole Synchronized/Mixed entry), Anyo scores, brackets the player is in, draw lots, registrations, weigh-ins, medals |
| Team | All its players (as above), team attendance, team payments |
| Category | Bracket and matches, Anyo entries and scores, registrations, draw lots, weigh-ins, medals, court assignment |
| Group entry (Synchronized/Mixed) | Its members list, scores, registration, medals. Players are kept |

A warning lists the counts before anything is deleted. There is no undo.
Only Admin or Tournament Manager can delete; a locked tournament refuses.
Unticking an event on a player's form is not a delete: it does not remove an earlier registration.
