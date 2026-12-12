# Plan

## Later

### Merge the duplicated code
The app works as is. Until this is done, make every change in **all** copies.

The same code exists in three places:
- `script.js` (used by index.html)
- `js/dataLoader.js` (used by analysis2, analysis4, downloaddata)
- `js/analysis3.js` (used by analysis3)

Duplicated pieces: `stockSplits` map, `applyStockSplitAdjustments`, `discoverDataFiles` + `discoverDataFilesFallback`, the file parsers (`parseCSV`, `parseHTMLTable`, `parseJSON`, `parseExcel`), `parseDate`, `loadStockData`.

`js/analysis1.js` is a modular rewrite of `script.js` that no page loads. Either wire it into index.html or delete it as part of this work.

### Fix the out-of-date backup file list
When the server doesn't list folders, the app uses a hard-coded list in `discoverDataFilesFallback` (`script.js:304`). The copies in `js/dataLoader.js:4` and `js/analysis3.js:161` are older and shorter: neither has the Bandhan or quant entries, `dataLoader.js` has no Canara entry, and `analysis3.js` lists the old Canara HTML files rather than the JSON. In `script.js`, some names don't match what's on disk, so those funds don't load in that case:
- `BANDHAN-SmallCap` → folder is `Bhandhan-SmallCap`
- `quant-SmallCap` / `quant_SMALL_CAP.json` → folder is `Quant-SmallCap`, file is `quant_Small_Cap.json`
- `HDFC-MidCap` lists four HTML files that don't exist; the folder holds `HDFC_Mid_Cap_Fund_-_Growth_Option_-_Direct_Plan.json`
- Folders on disk that aren't in the list: `Bandhan-Large-Midcap`, `HDFC Bank`, `ICICI-India-Opportunities`, `Kotak-Nifty200-Momentum30`, `Motilal-Nifty200-Momentum-30`
