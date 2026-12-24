RADIUM V133 — EVENT-DRIVEN SUPABASE SYNC FIX

Based on RADIUM V132.

Changes:
- Prevents duplicate Supabase pushes when the tournament payload has not changed.
- Compares a stable tournament-data signature that excludes volatile client save timestamps.
- Treats UI-triggered save calls with unchanged data as already synced.
- During an active save, queues a follow-up only when the actual tournament payload differs from the payload currently being saved.
- After a successful save, retries only if tournament data genuinely changed while that save was in progress.
- After loading from Supabase, records the loaded payload signature so a render or harmless save call does not immediately re-upload the same data.
- Keeps automatic Supabase saving enabled; this does not disable cloud persistence.

Validation:
- JavaScript syntax checks passed for application JS files and inline scripts.
- ZIP integrity check passed.
- Browser end-to-end testing was not performed in this build environment.
