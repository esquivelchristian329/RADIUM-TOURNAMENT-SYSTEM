RADIUM V113 — TOURNAMENT-WIDE BYE PLAYER COLOR

Source: RADIUM V111 uploaded by the user.

Changes:
- Added a BYE Player Color setting to Admin Bracket.
- The selected color applies to BYE player cards in every category in the tournament.
- The BYE label and player/team text automatically use a contrasting foreground color for readability.
- The saved tournament setting is used by both the Admin Bracket and the separate Live Bracket display.
- Saving requires an Admin or Tournament Manager account and confirms the saved setting by reading it back.
- The setting is stored inside the existing tournament settings JSON. No database schema or migration is required.

No tournament records or database data were changed while preparing this ZIP.

Validation:
- JavaScript syntax checks and ZIP integrity checks were run before delivery.
- Live Supabase save/read-back and browser rendering must still be confirmed in the deployed environment.
