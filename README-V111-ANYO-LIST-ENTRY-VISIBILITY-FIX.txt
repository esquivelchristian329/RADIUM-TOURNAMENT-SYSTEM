RADIUM V111 — ANYO LIST ENTRY VISIBILITY FIX

Based on the user-provided RADIUM V110 ZIP.

Changes:
- Removed the cross-category Elementary/Secondary duplicate suppression from the Anyo Performers directory.
- The directory now displays every active Anyo entry assigned to the selected category, including Synchronized entries, even if members also appear in another category or age ranges overlap.
- Retained the direct read-only Supabase roster loading and existing missing-link diagnostics.
- Retained V110 Draw Lots input-focus/input-preservation changes and draw-save verification.

Database safety:
- No Supabase rows or schema were changed by preparing this ZIP.
- This UI fix cannot recreate an entry that is already absent from Supabase. Any missing entry must be recovered from an existing backup or original registration source after its identity is confirmed.

Validation performed:
- JavaScript syntax checks and ZIP integrity check.
- Live Android interaction and live Supabase write behavior still require user testing.
