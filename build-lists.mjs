// Refreshes the lists the site reads. Run before every upload: node build-lists.mjs
// Git-connected Cloudflare Pages: use it as the build command.
//   data/manifest.json       every data/ folder and its files (Pages has no folder listing)
//   data/DirectMutualFund.json  Direct Growth funds with a NAV in the last 30 days (AMFI)
//   data/NSE_Index.json      NSE indices Upstox has prices for
// If AMFI or Upstox can't be reached, the old list is kept and the run still succeeds.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const DATA = join(dirname(fileURLToPath(import.meta.url)), 'data');
// Same order as a folder listing, so the first file wins on duplicate dates as before
const byLowerName = (a, b) => { a = a.toLowerCase(); b = b.toLowerCase(); return a < b ? -1 : a > b ? 1 : 0; };
const save = (file, value) => writeFileSync(join(DATA, file), JSON.stringify(value, null, 2) + '\n');

const manifest = {};
const folders = readdirSync(DATA, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort(byLowerName);
for (const folder of folders) {
    const files = readdirSync(join(DATA, folder)).filter(f => /\.(csv|html|json)$/i.test(f)).sort(byLowerName);
    if (files.length) manifest[folder] = files;
}
save('manifest.json', manifest);
console.log(`manifest.json: ${Object.keys(manifest).length} folders`);

async function download(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return response;
}

async function refresh(file, build) {
    try {
        const list = await build();
        save(file, list);
        console.log(`${file}: ${list.length} entries`);
    } catch (error) {
        console.warn(`${file}: kept the old file (${error.message})`);
    }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const amfiDate = s => { const [d, m, y] = s.split('-'); return Date.UTC(+y, MONTHS.indexOf(m), +d); };

await refresh('DirectMutualFund.json', async () => {
    // Line: code;ISIN growth;ISIN reinvest;name;plan;option;NAV;date (older files have no plan/option fields)
    const text = await (await download('https://www.amfiindia.com/spages/NAVAll.txt')).text();
    const rows = text.split(/\r?\n/).filter(line => /^\d+;/.test(line)).map(line => line.split(';'));
    if (rows.length < 1000) throw new Error(`only ${rows.length} schemes in AMFI file`);
    const latest = Math.max(...rows.map(r => amfiDate(r.at(-1))).filter(Number.isFinite));
    const cutoff = latest - 30 * 864e5;
    // AMFI leaves plan/option blank for some funds: keep the name the previous list had for them
    const previousNames = new Map();
    try {
        JSON.parse(readFileSync(join(DATA, 'DirectMutualFund.json'), 'utf8').replace(/^﻿/, '')).forEach(s => previousNames.set(Number(s.schemeCode), s.schemeName));
    } catch (error) {
        console.warn(`no previous fund list, funds with a blank plan in AMFI are left out (${error.message})`);
    }
    const list = rows.flatMap(r => {
        const [name, plan, option] = r.slice(3, -2).map(s => s.trim());
        const label = plan || option ? [name, plan, option].filter(Boolean).join(' - ') : (previousNames.get(Number(r[0])) || name);
        const isDirectGrowth = /direct/i.test(plan || label) && /growth/i.test(option || label) && !/idcw|dividend|bonus/i.test(option || label);
        if (!isDirectGrowth || !(amfiDate(r.at(-1)) >= cutoff)) return [];
        const isin = s => (s && s.trim() !== '-' ? s.trim() : null);
        return [{ schemeCode: Number(r[0]), schemeName: label, isinGrowth: isin(r[1]), isinDivReinvestment: isin(r[2]) }];
    });
    return list.sort((a, b) => byLowerName(a.schemeName, b.schemeName));
});

await refresh('NSE_Index.json', async () => {
    const gz = await (await download('https://assets.upstox.com/market-quote/instruments/exchange/NSE.json.gz')).arrayBuffer();
    const list = JSON.parse(gunzipSync(Buffer.from(gz)).toString())
        .filter(i => i.segment === 'NSE_INDEX')
        .map(({ segment, name, exchange, instrument_type, instrument_key, exchange_token, trading_symbol }) =>
            ({ segment, name, exchange, instrument_type, instrument_key, exchange_token, trading_symbol }));
    if (!list.length) throw new Error('no NSE_INDEX entries in Upstox file');
    return list.sort((a, b) => byLowerName(a.name, b.name));
});
