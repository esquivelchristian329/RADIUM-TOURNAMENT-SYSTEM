RADIUM V115 – BYE SIDE CSS TEXT-RENDER FIX

Source: RADIUM V114 – Individual BYE Red/Blue Side Assignment.

Fixes:
- Removed the duplicated BYE side CSS accidentally appended after the closing </html> tag in index.html. This markup was being displayed as ordinary text by the browser.
- Preserved the valid BYE red/blue styling in css/app.css and css/bracket.css.
- Added a cache-busting version to the css/app.css reference so deployed browsers request the updated stylesheet.
- Preserved V114 individual BYE player side-switching logic and bracket progression behavior.

No database schema or tournament records were changed.

Validation: JavaScript syntax checks and ZIP integrity checks performed. Browser/deployed visual verification remains necessary.
