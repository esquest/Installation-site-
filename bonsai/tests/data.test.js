import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseForecast, parseMet, fromClaude, mergeDays, SKY } from '../js/weather.js';
import { tidy, merge, blank } from '../js/store.js';
import { calendar } from '../js/ics.js';
import { season, YEAR, TASKS, SEKKI } from '../js/almanac.js';

const fx = (f) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url)));
const sane = (w) => { assert.ok(w.days.length >= 7); for (const d of w.days) { assert.match(d.date, /^\d{4}-\d\d-\d\d$/); assert.ok(d.hi >= d.lo && d.hi < 50 && d.lo > -40); assert.ok(d.et0 >= 0 && d.et0 < 12); assert.ok(d.rain >= 0 && d.gust >= 0 && d.gust < 200); } assert.equal(new Set(w.days.map((d) => d.date)).size, w.days.length); assert.equal(typeof w.now.temp, 'number'); };

test('reads a real Open-Meteo reply, history included', () => { const w = parseForecast(fx('open-meteo.json'), 60); sane(w); assert.ok(w.days.length >= 40); assert.equal(w.aqi, 60); });
test('reads a real MET Norway reply', () => sane(parseMet(fx('met.json'), 35)));
test('a forecast looked up by Claude is checked, not trusted', () => {
  const w = fromClaude({ place: 'X', lat: 34, lon: 999, now: { temp: '<b>' }, days: [{ date: '2026-12-26', hi: 18, lo: 9, rain: null, gust: 1e9 }, { date: 'evil', hi: 1, lo: 0 }, { date: '2026-12-27', hi: 5, lo: 9 }] });
  assert.equal(w.days.length, 1); assert.equal(w.lon, undefined); assert.equal(w.now.temp, 18); assert.equal(w.days[0].gust, 0);
  assert.throws(() => fromClaude({ days: [] })); assert.throws(() => fromClaude(null));
});
test('seen days are kept, newer data wins, old days drop', () => {
  const m = mergeDays([{ date: '2026-01-01', hi: 1 }, { date: '2026-02-01', hi: 1 }], [{ date: '2026-02-01', hi: 2 }], '2026-01-15');
  assert.deepEqual(m, [{ date: '2026-02-01', hi: 2 }]);
});
test('every weather code has a name', () => { for (let i = 0; i < 100; i++) assert.equal(SKY(i).length, 2); });

test('tidy survives junk and keeps good data', () => {
  for (const j of [null, 4, 'x', [], { log: 'no' }, { settings: { potW: 'big', lat: 400 }, log: [null, { type: 'rm -rf' }] }]) { const s = tidy(j); assert.equal(s.settings.potW, 6.5); assert.deepEqual(s.log, []); }
  const s = tidy({ settings: { lat: 33, name: 'Kuro' }, log: [{ id: 'a', type: 'water', t: 5 }, { id: 'b', type: 'note', t: 3, text: 'hi' }], gone: { a: 1 } });
  assert.equal(s.settings.name, 'Kuro'); assert.deepEqual(s.log.map((e) => e.id), ['b']);
});
test('merging two devices loses nothing and respects deletes and undone tasks', () => {
  const a = { ...blank(), log: [{ id: '1', type: 'water', t: 1 }, { id: '2', type: 'note', t: 2 }], done: { x: 10 } };
  const b = { ...blank(), log: [{ id: '3', type: 'water', t: 3 }], gone: { 2: 9 }, done: { x: -12, y: 4 } };
  const m = merge(a, b), n = merge(b, a);
  assert.deepEqual(m.log.map((e) => e.id), ['1', '3']); assert.deepEqual(m.done, { x: -12, y: 4 }); assert.deepEqual(n.log, m.log); assert.deepEqual(n.done, { y: 4, x: -12 });
});

test('calendar file is well formed', () => {
  const c = calendar([{ id: 'a', t: Date.UTC(2026, 0, 1), title: 'Check, the; soil', text: '木'.repeat(80) + '\nx' }]);
  assert.match(c, /SUMMARY:Check\\, the\\; soil/); assert.ok(c.endsWith('END:VCALENDAR\r\n'));
  for (const l of c.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75, l);
});
test('almanac covers every day of a leap year and wraps at new year', () => {
  for (let i = 0; i < 366; i++) { const t = new Date(2028, 0, 1 + i, 12).getTime(), s = season(t); assert.ok(s.end >= new Date(2028, 0, 1 + i).getTime() && s.end - t < 7 * 864e5, new Date(t).toDateString()); }
  assert.equal(season(new Date(2026, 11, 31).getTime()).kanji, '麋角解'); assert.equal(season(new Date(2027, 0, 2).getTime()).kanji, '雪下出麦');
  assert.equal(SEKKI.length, 24); assert.equal(TASKS.length, 12); for (const y of YEAR) assert.equal(y.v.length, 12);
});
