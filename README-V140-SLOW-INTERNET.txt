RADIUM V140 - slow or unstable internet

UPLOAD: replace the whole site, including the new sw.js at the top level.
The site must be opened over https (or localhost).

BEFORE AN EVENT
On each laptop or phone, with good internet: sign in, open the tournament, and open one
scoreboard. Wait half a minute. The app's files are then kept on that device.

WHAT WORKS WITHOUT INTERNET
- Pages open. A scoreboard already open (or opened from the laptop's saved files) keeps scoring and timing.
WHAT STILL NEEDS INTERNET
- Signing in, loading tournament data, saving match and Anyo results.
If a red or yellow "not saved" bar shows, keep the page open. It retries by itself.

FIXED
- A change made offline was lost when the internet came back.
- A change that failed to save on a weak signal stayed unsaved.
- No warning when closing a page with unsaved changes.
- Combative START waited for the server; with no internet the clock would not start.

FASTER
- App files are kept on the device (sw.js).
- The Excel reader downloads only when you import a file.
No database change.
