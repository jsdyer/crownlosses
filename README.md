# Crown Losses

[Crown Losses on CoolCode](https://coolcode.ca/crownlosses/) · [Crown Claims](https://coolcode.ca/crownlosses/#tab=claims) · [Sources and method](https://coolcode.ca/crownlosses/#method)

Follow federal losses and recoveries, or compare claims paid by department in rows and dollars.

<!-- coolcode:guide -->
Open Misdirected payment and switch between the last two reports. Recovery to date rose by six dollars. In Crown Claims, switch 2025–26 from Payment rows to Dollars. Two rows together account for $386,112,000. Open the bar to find both CSV rows.
In Debt decisions, switch 2025–26 from cases to dollars. Remissions lead with 7,830,198 cases. Write-offs lead at $10,857,812,010. Open a bar to check each department, law and approval column.
<!-- /coolcode:guide -->

## What the records mean

Public Accounts of Canada reports cover losses and follow-ups from 2005–06 to 2025–26. One line can cover multiple incidents. Timelines require a single original and consistent references. An incomplete allocation has no percentage.

Crown Claims covers five annual files from 2021–22 through 2025–26. Count each CSV record once. A row can cover many claims. Negative adjustments retain their sign. The 182 rows with a missing department in 2023–24 remain under “No department listed”. Bars combine identical English descriptions within the selected year and filters. Numbers refer to CSV records, with the header counted as 1. The site omits payees and trustees. Never add these payments to the loss series.

The footer shows the date the inputs were checked. This is a reviewed snapshot. The date does not imply continuous monitoring. The publisher links, file names and SHA-256 checksums are in [sources.json](sources.json) and [claims-sources.json](claims-sources.json).

## Privacy and navigation

Search and selection run locally. The tool uses no cookies or browser storage. The link you copy includes the selected record or comparison, so check the URL before sharing it. The shared CoolCode counter identifies the tool. Following a source link opens the publisher’s site. Fonts are self-hosted with their licences in web/. Use relative paths for assets and keep the final navigation pass in scripts/build.py after generating all pages.

## Expand or customize

For claims, append a label and a search string to [web/claims-presets.json](web/claims-presets.json). Add one entry per year to [claims-sources.json](claims-sources.json), including the fiscal end year, SHA-256, row count, signed total and count of missing departments. Keep earlier files. Advance the claims edition to the review date. Run `python3 scripts/collect_claims.py --cache /path/to/files --output /tmp/claims-review.json` or omit the cache argument to download. Reconcile groups and row references before copying the result into web/claims.json. Update coverage and the worked examples as needed. Follow steps 4 and 5 for both series.

1. Edit [web/presets.json](web/presets.json). Append a label and exact loss ID as a two-element array. The first entry opens by default. Visitors can use the complete index.
2. A preset change needs no network refresh. For a source change, download the official files, check their layout and coverage, calculate each digest with `sha256sum` and edit the URL, file name and digest in sources.json. Advance edition to the actual review date. Python’s standard library is sufficient. Recheck the fields and validation in scripts/collect.py for a new edition.
3. Run `python3 scripts/collect.py --output /tmp/crownlosses-review.json`. Add `--cache /path/to/files` to read the named files offline. Review changes in counts, any missing values, the worked examples and exact source references before copying the result to web/records.json. Keep earlier releases available in Git. Update dates and examples in web/index.html, tool.json, this guide and the tests as needed.
4. Run the checks below. Preview with `python3 -m http.server 8000 --directory dist`. Check the selected examples and the sources on desktop and mobile. Commit only reviewed inputs, source, tests and documentation. Verify both Git email fields and run `git push origin main`. The Pages workflow builds offline and publishes after tests pass.
5. Verify the live page, then follow the [CoolCode release checklist](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) including guide, metadata and operations checks.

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
