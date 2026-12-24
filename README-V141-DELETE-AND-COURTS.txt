RADIUM V141

UPLOAD the whole folder, then close and reopen RADIUM on EVERY device and tab
(an old tab still open can add deleted players back).

FIXED
- Deleted players and teams came back.
- Categories > Court Assignment was empty (its code was never loaded).

DELETING A PLAYER
- Needs internet.
- In a bracket not yet started: you are asked first, and that bracket must be generated again.
- With matches running or completed, or an Anyo score: not deleted, to keep results.
DELETING A TEAM
- Not deleted if it still has players or payment records.

If a message says the player or team was NOT deleted, or Court Assignment shows a red
message, take a screenshot of it.

Files: js/delete-records.js and js/court-assignments.js (new), js/cloud-sync.js,
js/persistent-snapshots.js, index.html. No database change.
