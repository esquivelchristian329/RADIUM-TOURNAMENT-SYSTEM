RADIUM V110 - ANYO DRAW INPUT FOCUS AND ROSTER FIX

Based on the user-provided RADIUM-V109-ANYO-ROSTER-REGISTRATION-FIX.zip.

Changes:
- Prevents Draw Lots table refreshes from replacing number inputs while an
  operator is focused on a draw-number field. This addresses the reported
  Android behavior where the field briefly receives focus and immediately
  loses it.
- Retains typed draw-number values across a deferred table refresh.
- Adds mobile-friendly input sizing and touch/focus styling.
- Keeps the V109 direct Anyo draw persistence and read-back verification path.
- Keeps cloud roster hydration from forcing a table replacement during input.
- No Supabase schema or live database records were modified.

Validation:
- JavaScript syntax checks and ZIP integrity check performed.
- Live browser/Android interaction and live Supabase persistence were not
  executable in this packaging environment; please test in the deployed app.
