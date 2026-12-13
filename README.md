# Stock Market Analysis Dashboard

A static website (HTML + JavaScript, no build step) for back-testing Indian indices, mutual funds and stocks from
price files kept in `data/`. It is hosted on Cloudflare Pages.

## Pages

| Page | File | What it does |
|---|---|---|
| Returns Analysis | `index.html` | Rolling returns (daily to 10 years), price chart, CAGR, all-time-high and 52-week statistics |
| Risk Analysis | `analysis2.html` | Risk vs return, volatility and drawdown charts |
| Tracking Error Analysis | `analysis3.html` | A fund against a benchmark: tracking error, out/under-performance, difference charts |
| Switch Analysis | `analysis4.html` | **Not working; to be rebuilt.** The page stops on load (`currentStocks` is declared in both `js/filters.js` and `js/analysis4.js`). |
| Download NAV Data | `downloaddata.html` | Downloads new price files: mutual fund NAVs, NSE stocks, NSE indices |

Every picker has a search box; spaces are ignored, so `nifty200momentum` finds "NIFTY 200 MOMENTUM 30".

## Run it locally

The pages read files with `fetch`, so open them through a web server, not by double-clicking. Python is needed.

```powershell
powershell -File start-server.ps1
```

Then open http://localhost:8765. Use `-Port 9000` for another port; Ctrl+C stops it. The server tells the browser to
check for a newer file on every visit, so edits show up on the next page load.

## Project layout

```
index.html, analysis2-4.html, downloaddata.html   the pages
script.js            the Returns page
js/                  shared code used by every page (dataLoader.js: finding, reading and merging data files;
                     utils.js: dates and period end dates; priceMovementChart.js: the price movement chart on
                     Returns and Tracking Error) and the other pages' code (analysis2-4.js, filters.js, ...)
css/styles.css       shared styles
data/                price files, one folder per index / fund / stock, plus the lists below
build-lists.mjs      rebuilds the lists in data/ (run with Node)
start-server.ps1     local test server
PLAN.md              known clean-up work
```

Lists at the top of `data/`:

| File | Used for | Made by |
|---|---|---|
| `manifest.json` | Which folders and files the pickers show | `node build-lists.mjs` |
| `DirectMutualFund.json` | Fund list on the Download page (Direct Growth plans with a NAV in the last 30 days, from AMFI) | `node build-lists.mjs` |
| `NSE_Index.json` | Index list on the Download page (from Upstox) | `node build-lists.mjs` |
| `NSE_EQ.json` | Stock list on the Download page | not rebuilt by `build-lists.mjs` |

## How the pages find data

Each folder in `data/` is one item in the pickers; its name becomes the label (`Nifty-200-Momentum-30` → "NIFTY 200 MOMENTUM 30").
The pages look for the list of folders and files in this order:

1. `data/manifest.json`
2. the server's folder listing (the local Python server has one; Cloudflare Pages does not)

If neither is there, the pickers stay empty: Returns and Tracking Error show an error message; Risk only logs it to the
browser console.

All files in a folder are merged and sorted by date. When two files have the same date, the file whose name comes first
(ignoring case) wins.

Readable files: `.csv`, `.html` (a table) and `.json`. Supported layouts include the NSE index export
(`"Index Name","Date","Open","High","Low","Close"`; Open/High/Low may be `-`), `Date,…,Close`, NAV CSVs, and mfapi.in
fund JSON (`"data": [{ "date", "nav" }]`). Stock splits are adjusted from the `stockSplits` map in `js/dataLoader.js`.

A return period (a day, a month, 3 years…) ends on the last trading day on or before its end date, on every page.
For Daily, when no trading day falls inside the period (from a Friday or before a holiday), it ends on the next
trading day.

The price movement chart (Returns and Tracking Error) shows each item's % change in price from its first day between
From and To, using every trading day whatever the Return Interval. An item whose data starts later joins at the level
of the highest line that day and then moves with its own price; a note under the chart title says which line it joined.
Hovering shows every line's own % change since its start and its price; when an item has no price that day (a fund
holiday), it shows the last price and that price's date. On Tracking Error the chart covers only the days both have, like the statistics, so both lines start and end together.

## Adding or updating data

1. Get the file:
   - **Download page**: pick a fund, stock or index and a date range; the file is saved to your Downloads folder.
     Funds come from mfapi.in (saved as JSON), stocks from Upstox (saved as Upstox's JSON response), and indices
     from Upstox (saved in the NSE CSV layout).
   - **Index history before launch**: Upstox only has prices from an index's launch date. NSE has back-calculated
     history (from April 2005 for the momentum indices) at https://www.niftyindices.com/reports/historical-data,
     one year per request, closing price only.
2. Put the file in its folder under `data/` (make a new folder for a new item).
3. Run `node build-lists.mjs` in the project folder.
4. Check it on Returns, Risk and Tracking Error.

## Deploying (Cloudflare Pages)

- **Upload**: run `node build-lists.mjs`, then upload the project folder.
- **Connected to git**: use `node build-lists.mjs` as the build command. `data/` must be committed (it is not in
  `.gitignore`), because Pages can only serve committed files.

`build-lists.mjs` also refreshes the fund and index lists from AMFI and Upstox; if either can't be reached, it keeps
the old list and still succeeds.

## Libraries

Loaded from public CDNs in each page's `<head>`:

- Chart.js 4.6.3 (cdnjs.cloudflare.com)
- chartjs-adapter-date-fns 3.0.0, the date axis add-on (unpkg.com)
- SheetJS xlsx 0.18.5 (cdnjs.cloudflare.com)

Don't use cdn.jsdelivr.net: it can't be reached on the home network, and the charts fail with "Chart is not defined".

## Known issues

- The Switch Analysis page doesn't load (see Pages above).

Older notes: `MODULAR_STRUCTURE.md` (how the `js/` modules fit together) and `DYNAMIC_DISCOVERY_CHANGES.md`
(folder-listing discovery). `test-dynamic-discovery.html` and `test-json-date-parsing.html` are manual test pages.
