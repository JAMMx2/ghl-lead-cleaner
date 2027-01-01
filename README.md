# GHL Lead Cleaner

**Messy lead CSV in, GoHighLevel-ready CSV out, with a record of every change.**
One HTML file. No install, no account, no upload.

![GHL Lead Cleaner on a computer and a phone](preview.png)

## Use it

1. Open **[jammx2.github.io/ghl-lead-cleaner](https://jammx2.github.io/ghl-lead-cleaner/)**, or download [`index.html`](index.html) and double-click it. The download works offline.
2. Drop in your CSV. Headers can have any names, in any order, or be missing.
3. Pick the states you can sell in (optional).
4. Download the files.

To see it work first, click **Try a sample list**, or drop in [`examples/messy-leads.csv`](examples/messy-leads.csv).

## What you get

| File | What is in it |
|---|---|
| `-ready.csv` | Import this one. No phone or email appears twice, and nobody who opted out is in it |
| `-other-states.csv` | Good leads outside the states you picked |
| `-needs-review.csv` | Rows a person should look at, with the reason on each |
| `-do-not-contact.csv` | Everyone who opted out |
| `-what-changed.csv` | Every change: row, field, before, after, why |

The page shows where every row went, and the count always adds up.

## What it does

| Problem | What happens |
|---|---|
| `(210) 555-0142`, `1-210-555-0142`, `2.105550142E9` | All become `+12105550142` |
| `210-555-0144 x12` | Extension goes to Notes, not onto the end of the number |
| `2.10555E+09` | Excel rounded the digits away. Goes to review |
| Two phones in one cell, or a phone column and a cell column | First goes to Phone, the other to Additional Phone |
| `Smith, John A`, `MARIA DE LA CRUZ`, `John & Mary Smith` | Split into first and last, original kept in Notes when something is left out |
| `RIVER CITY TRUCKING LLC` in the name column | Moved to Company |
| `dan@gmial.com` | Left out of Email and flagged in Notes. It suggests a fix but never guesses for you |
| Same person twice | Merged. Blanks are filled from both rows, and values that disagree are kept in Notes |
| Two people on one phone | Not merged. The second goes to review |
| One row says opted out, another does not | The opt-out wins, and follows that phone and email through the whole file |
| ZIP `2139` in MA | Becomes `02139` |
| State is blank | Filled in from the ZIP |
| `3/4/61`, `1961-03-04`, Excel date numbers | Become `03/04/1961` |
| Columns slid over by one | Goes to review |
| SSN, bank or card numbers | Masked to the last four, in every file |
| Columns GoHighLevel has no field for | Written into Notes, so nothing is lost |
| More than 10,000 people | Split into parts. HighLevel's [troubleshooting page](https://help.gohighlevel.com/support/solutions/articles/48001223155-troubleshooting-bulk-imports-via-csv) lists 20 MB or 10,000 rows as the limit |

It can also tag each lead `priority-hot`, `priority-warm` or `priority-cold` and sort the file that way. The rule is on the page, and you can turn it off.

## Privacy

The page carries a security policy that makes the browser block every network request from it. You can check: open developer tools, go to Network, and clean a file. The only thing it remembers is which states you picked.

## Limits

- It does not check the national Do Not Call registry. Scrub your list before you dial.
- It reads CSV, TSV and text files. Save Excel files as CSV first.
- US phone rules are used for any number without a `+`.
- State comes from the file or the ZIP, never from the area code, because people keep their numbers when they move.
- HighLevel's help pages do not say which values its DND column accepts. Before you import the do-not-contact file, try it with one contact.

## Tests

```
node --test tests/engine.test.js
```

Nothing to install. The tests run the same code block that ships in `index.html`, including 500 randomly generated messy files that check the rows add up, nothing repeats, and no opted-out number gets through.

## License

MIT, by [Moore Solutions](https://mooresolutionsfp.netlify.app). The Libre Franklin font is under the [SIL Open Font License](FONT-LICENSE.txt). Not made by or affiliated with HighLevel.

The Moore Solutions name, logo and background image are not covered by the MIT license. Swap in your own if you build on this.
