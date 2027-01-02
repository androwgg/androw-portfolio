// Finds charges that come back every month or every year in a pasted bank statement.
const DAY = 864e5, clean = (t) => t.toUpperCase().replace(/[*#].*$/, '').replace(/\d{3,}/g, '').replace(/\s+/g, ' ').trim();
export function parse(text) {
  const out = [];
  for (const l of text.split('\n')) { const m = l.trim().match(/^(\d{4}-\d{2}-\d{2})\s+(.+?)\s+([\d,]+(?:\.\d+)?)$/); if (!m) continue; const at = Date.parse(m[1] + 'T12:00:00Z'), sum = +m[3].replace(/,/g, ''); if (at && sum > 0) out.push({ at, who: clean(m[2]), sum }); }
  return out.sort((a, b) => a.at - b.at);
}
export function find(rows) {
  const by = {}; for (const r of rows) (by[r.who] ??= []).push(r);
  const subs = [];
  for (const [who, l] of Object.entries(by)) {
    if (l.length < 2) continue; const gaps = l.slice(1).map((r, i) => Math.round((r.at - l[i].at) / DAY));
    const every = gaps.every((g) => g >= 26 && g <= 35) ? 'month' : gaps.every((g) => g >= 350 && g <= 380) ? 'year' : null; if (!every) continue;
    const sums = l.map((r) => r.sum), last = sums.at(-1); if (Math.max(...sums) > Math.min(...sums) * 2) continue;
    subs.push({ who, every, last, year: every === 'month' ? last * 12 : last, n: l.length, up: last > sums[0] ? last - sums[0] : 0, from: l[0].at, next: l.at(-1).at + (every === 'month' ? 30 : 365) * DAY });
  }
  return subs.sort((a, b) => b.year - a.year);
}
export const totals = (subs, cut) => ({ all: subs.reduce((n, x) => n + x.year, 0), saved: subs.filter((x) => cut.includes(x.who)).reduce((n, x) => n + x.year, 0) });
export const SAMPLE = `2025-12-28 CLOUD LOCKER YEARLY 899
2026-09-03 FILMBOX *8812 180
2026-09-05 MARKET STREET 7 412.50
2026-09-09 FITLIFE GYM 650
2026-09-15 TUNE PLUS 75
2026-09-21 PHOTO EDIT PRO 240
2026-10-03 FILMBOX *9120 180
2026-10-09 FITLIFE GYM 650
2026-10-11 PHARMACY 88
2026-10-15 TUNE PLUS 75
2026-10-21 PHOTO EDIT PRO 240
2026-11-03 FILMBOX *9377 220
2026-11-09 FITLIFE GYM 650
2026-11-15 TUNE PLUS 75
2026-11-21 PHOTO EDIT PRO 240
2026-11-28 MARKET STREET 7 655
2026-12-03 FILMBOX *9544 220
2026-12-09 FITLIFE GYM 650
2026-12-15 TUNE PLUS 75
2026-12-21 PHOTO EDIT PRO 240
2026-12-28 CLOUD LOCKER YEARLY 1099`;
export const seed = () => ({ v: 1, text: SAMPLE, cut: ['PHOTO EDIT PRO'] });
