RADIUM V114 — INDIVIDUAL BYE PLAYER RED / BLUE SIDE ASSIGNMENT

Source: RADIUM V113 uploaded by the user.

Changes:
- Replaced the incorrect tournament-wide BYE background color picker with an individual RED / BLUE side control on each BYE player entry.
- Moving a BYE player swaps the two entrants in that next-round match; the opposing feeder match's nextSlot routing is updated so its winner continues into the vacated side.
- Admin Bracket connector now targets the selected RED or BLUE slot.
- Live Bracket shows the player's RED / BLUE side and its connector follows the selected slot.
- Side changes save through the existing tournament sync and explicitly update/verify the unplayed target match participant columns.
- Side changes are blocked after the target match has a confirmed result.
- No database schema migration is required.

Validation:
- All JavaScript files are syntax-checked.
- ZIP integrity is checked.
- Live Supabase and browser interaction still require testing in the deployed tournament.
