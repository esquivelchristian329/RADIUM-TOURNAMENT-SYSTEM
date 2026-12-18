RADIUM V124 — MANUAL FIVE-PARTICIPANT BRACKET PLACEMENT

NEW FEATURE
The Admin Bracket page now includes CUSTOM / MANUAL BRACKET PLACEMENT.
It supports the five-competitor fight-diagram arrangement supplied by the user:

  Match 1: manually selected RED vs BLUE; winner advances directly to Final RED.
  Match 2: manually selected RED vs BLUE; winner advances to Semifinal RED.
  Semifinal: the fifth manually selected competitor enters on BLUE; winner advances to Final BLUE.
  Final: winner of Match 1 vs winner of the Semifinal.

HOW TO USE
1. Select the category on Admin Bracket.
2. Click MANUAL ARRANGE (5 PLAYERS).
3. Select five different verified competitors in the five slots.
4. Click SAVE MANUAL BRACKET.
5. Review the bracket. The four playable matches are created in Supabase and
   each receives a permanent UUID. The winner paths are saved in match metadata.
6. Lock the bracket when the arrangement is approved.

SAFETY
- Only exactly five verified, registered competitors are accepted by this custom
  template. Other participant counts should continue to use Generate / Regenerate.
- Manual placement is blocked if any match in the category has started or finished.
- Existing unstarted matches are replaced only after administrator confirmation.
- Match deletion is scoped to the selected tournament AND category.
- The manual arrangement creates 4 playable matches (N - 1).
- No SQL migration is required.

VALIDATION
- All JavaScript files passed Node syntax checks.
- HTML IDs checked for duplicates.
- ZIP integrity checked after packaging.
- Live Supabase execution still requires testing against the user's tournament.
