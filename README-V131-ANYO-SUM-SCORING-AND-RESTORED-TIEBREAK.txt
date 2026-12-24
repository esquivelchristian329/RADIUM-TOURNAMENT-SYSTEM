RADIUM V131 — ANYO SUM SCORING AND RESTORED-SCORE TIE-BREAK

Changes:
1. Five-judge Anyo scoring slashes out the single highest and single lowest score, then SUMS the remaining three scores.
2. Three-judge Anyo scoring SUMS all three scores. No average is calculated.
3. Deductions are subtracted from the counted judge total to produce the scoreboard total/final score.
4. The Anyo scoreboard save payload stores the counted sum in the legacy average/judge_average compatibility fields, while preserving raw_total, kept_total, dropped scores, deductions, and final_score.
5. Anyo results and print results recalculate totals from the saved judge scores and deductions, so historical saved results are displayed under the corrected formula too.
6. When normal final scores tie, five-judge entries are compared using all five scores restored (sum of all five less deductions).
7. If the restored five-judge totals are still tied and the tie affects a medal position, the existing repeat-performance flow remains active. A tie that remains after a repeat still requires another repeat.
8. Results labels now say COUNTED JUDGES TOTAL instead of JUDGE AVG.
9. Combative brackets, match scoring, Supabase tables, and the existing Anyo repeat-attempt workflow are preserved.

Validation performed:
- JavaScript syntax check for the main bracket logic.
- Inline Anyo scoreboard JavaScript syntax check.
- Formula tests: 5-judge sum and deduction; 3-judge sum and deduction; restored-score tie-break; repeat required only when the restored totals remain tied.
- ZIP integrity check.

Deployment note: This update uses the existing radium_save_anyo_performance RPC and existing anyo_performances columns; no new Supabase schema migration is required.
