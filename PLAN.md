# Plan

Nothing open.

Done on 13 Dec 2026: the data code that existed in three copies now lives once in `js/dataLoader.js` (finding,
reading and merging data files, stock splits) and `js/utils.js` (dates, period end dates). The hard-coded backup file
list is gone (`data/manifest.json` is the list), and the unused `js/analysis1.js` was deleted.
