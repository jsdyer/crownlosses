# Crown Losses

[The $100 game](https://coolcode.ca/crownlosses/) · [Crown Losses](https://coolcode.ca/crownlosses/#tab=losses) · [Crown Claims](https://coolcode.ca/crownlosses/#tab=claims) · [Sources and method](https://coolcode.ca/crownlosses/#method)

Guess the dollar share of federal debt decisions, follow losses and recoveries, or compare claims paid by department in rows and dollars.

<!-- coolcode:guide -->
Play the $100 game. In 2025–26, remissions made up 73.54% of federal debt cases. Guess their share of each $100, then inspect CSV row 1475. Choose Crown Losses to track a misdirected payment or Crown Claims to compare payment rows with dollars.
<!-- /coolcode:guide -->

## The $100 game

A first visit opens [2025–26 remissions](https://coolcode.ca/crownlosses/#tab=game&year=2025&kind=C&view=play). Pick any available fiscal year and decision type. Read the definition and percentage of cases. Enter a whole dollar from 0 to 100, move the slider or tap the plus and minus buttons. The highlighted folders show the published case share. The coins show your guess until you check it or choose **Just show me**. Each grid rounds to whole symbols. The label uses two decimal places and flags a positive amount under a cent. A correct guess matches the nearest dollar.

For the [opening answer](https://coolcode.ca/crownlosses/#tab=game&year=2025&kind=C&view=answer), the 2025–26 Public Accounts CSV gives 7,830,198 remissions among 10,647,740 total cases and $110,989,528 in remissions among $12,694,094,980 in signed dollars. The two calculations are `100 × 7,830,198 ÷ 10,647,740 = 73.54%` and `$100 × 110,989,528 ÷ 12,694,094,980 = $0.87`, rounded. Both denominators include write-offs, forgiveness, remissions and waivers within that single year. A low share of dollars can accompany many small cases.

**Inspect approvals** opens the same year and category ranked by cases, with the largest source row first. The Department of Citizenship and Immigration accounts for 7,463,799 cases in row 1475, or 95.32% of those remissions. That is a row share within one category. The game uses each row’s combined case count across the three approval columns to find this example. The debt table lists the law, department and amounts for each approval type. Counts can include multiple cases for a person. Amounts are accounting decisions and should stay separate from payouts and losses. The publisher’s [supporting documentation](https://donnees-data.tpsgc-pwgsc.gc.ca/ba1/creancerenon-debtforgive/soutien-support-eng.html) defines categories, adjustments and the asterisk in the approval column.

**Next round** follows the configured examples, then cycles through remaining combinations. **Try again** clears the answer. A link contains the fiscal start year, category and whether the answer is visible. A shared answer omits your guess and score.

## What the records mean

Public Accounts of Canada reports cover losses and follow-ups from 2005–06 to 2025–26. One line can cover multiple incidents. Timelines require a single original and consistent references. An incomplete allocation has no percentage.

Crown Claims covers five annual files from 2021–22 through 2025–26. Count each CSV record once. A row can cover many claims. Negative adjustments retain their sign. The 182 rows with a missing department in 2023–24 remain under “No department listed”. Bars combine identical English descriptions within the selected year and filters. Numbers refer to CSV records, with the header counted as 1. The site omits payees and trustees. Never add these payments to the loss series.

The footer shows the date the inputs were checked. This is a reviewed snapshot. The date does not imply continuous monitoring. The publisher links, file names and SHA-256 checksums are in [sources.json](sources.json) and [claims-sources.json](claims-sources.json).

## Privacy and navigation

Search and selection run locally. The tool uses no cookies or browser storage. The link you copy includes the selected record or comparison, so check the URL before sharing it. The shared CoolCode counter identifies the tool. Following a source link opens the publisher’s site. Fonts are self-hosted with their licences in web/. Use relative paths for assets and keep the final navigation pass in scripts/build.py after generating all pages.

## Expand or customize

For the game, edit [web/game-presets.json](web/game-presets.json). Each entry is a fiscal start year and category code, for example `[2019, "A"]`. Use A for write-offs, B for forgiveness, C for remissions or D for waivers. The first valid entry opens by default. Duplicates and unavailable pairs are skipped. An unlisted category has no round. A year needs positive totals for both measures and nonnegative category totals. The ranking view keeps all signed values. No refresh is needed to reorder the examples. Follow steps 4 and 5 below, and adjust the opening example and browser expectations if it changes.

For claims, append a label and a search string to [web/claims-presets.json](web/claims-presets.json). Add one entry per year to [claims-sources.json](claims-sources.json), including the fiscal end year, SHA-256, row count, signed total and count of missing departments. Keep earlier files. Advance the claims edition to the review date. Run `python3 scripts/collect_claims.py --cache /path/to/files --output /tmp/claims-review.json` or omit the cache argument to download. Reconcile groups and row references before copying the result into web/claims.json. Update coverage and the worked examples as needed. Follow steps 4 and 5 for both series.

1. Edit [web/presets.json](web/presets.json). Append a label and exact loss ID as a two-element array. The first entry opens when you choose the Crown Losses tab. Visitors can use the complete index.
2. A preset change needs no network refresh. For a source change, download the official files, check their layout and coverage, calculate each digest with `sha256sum` and edit the URL, file name and digest in sources.json. Advance edition to the actual review date. Python’s standard library is sufficient. Recheck the fields and validation in scripts/collect.py for a new edition.
3. Run `python3 scripts/collect.py --output /tmp/crownlosses-review.json`. Add `--cache /path/to/files` to read the named files offline. Review changes in counts, any missing values, the worked examples and exact source references before copying the result to web/records.json. Keep earlier releases available in Git. Update dates and examples in web/index.html, tool.json, this guide and the tests as needed.
4. Run the checks below. Preview with `python3 -m http.server 8000 --directory dist`. Check the selected examples and the sources on desktop and mobile. Commit only reviewed inputs, source, tests and documentation. Verify both Git email fields and run `git push origin main`. The Pages workflow builds offline and publishes after tests pass.
5. Verify the live game, answer link, selected approval rows and all three original tabs, then follow the [CoolCode release checklist](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) including guide, metadata and operations checks.

## Checks

The build requires Python 3. Browser checks use Playwright and Chromium.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```

## Federal debt decisions

[Explore debt decisions](https://coolcode.ca/crownlosses/#tab=debt). This independent annual series adds the three approval columns within each fiscal year and type. Keep signed Canadian dollars and never combine debt decisions with either of the other tabs. The CSV header counts as row 1.

Review the annual Public Accounts [CSV and notes](https://open.canada.ca/data/en/dataset/257d9576-1d54-43bd-aee8-294c955c956d). Set the SHA-256, checked date and row count in `debt-source.json` after checking the changed records. Run `python3 scripts/debts.py /path/to/download.csv > /tmp/debts.json` or omit the filename to download. The parser accepts both documented sets of column names. Compare annual totals, then copy the result to `web/debts.json`, retain previous editions in Git and run the regular checks and publication steps. The year selector follows available records.
