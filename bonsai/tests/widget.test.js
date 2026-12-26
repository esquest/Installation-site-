// The widget's rules, run without a phone: widget.js is a plain script, so it is loaded with stand-ins for the drawing parts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as engine from '../js/engine.js';

const src = readFileSync(new URL('../widget/widget.js', import.meta.url), 'utf8');
const node = (type) => (...kids) => ({ type, kids });
const names = 'VStack HStack ZStack Spacer Text Icon Circle Path Button List Header Gauge'.split(' ');
let forecast = null, here = { latitude: 35, longitude: 135.8 };
const load = () => new Function(...names, 'fetch', 'location', `let widget; ${src}; return widget;`)(...names.map(node),
  async (url) => ({ ok: true, json: async () => (url.includes('geocoding') ? { results: url.includes('Nowhere') ? undefined : [{ name: 'Portland', latitude: 45.52, longitude: -122.68, country_code: 'US', admin1: 'Oregon' }] } : forecast) }),
  { current: async () => { if (!here) throw new Error('no'); return here; } });
const HOUR = 3600e3, DAY = 24 * HOUR, zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const noon = new Date(2026, 11, 10, 12).getTime();
const flat = (n) => (typeof n === 'string' ? [n] : Array.isArray(n) ? n.flatMap(flat) : n && n.kids ? n.kids.flatMap(flat) : []);
const day = (i, o = {}) => ({ day: Date.UTC(2026, 11, 10 + i) / DAY, hi: 15, lo: 6, rain: 0, gust: 10, rh: 50, et: 2, code: 0, ...o });
const make = (o = {}, settings = {}) => {
  const w = load(), state = { log: [], pace: 1, sky: { at: noon, lat: 35, days: Array.from({ length: 20 }, (_, i) => day(i, o)) } };
  const ctx = (now, family = 'medium') => ({ state, now, family, width: 342, height: family === 'large' ? 358 : 162, locale: 'en-US', timeZone: zone, units: { temperature: 'fahrenheit', system: 'us', hours: 12 }, settings: { location: '', option: 'Under a roof', ...settings } });
  return { w, state, ctx, says: (now, f) => flat(w.render(ctx(now, f))).join('|'), tap: (kind, now) => w.actions.log(ctx(now), { kind }) };
};

test('it never says to water until the soil was felt dry', () => {
  const a = make();
  assert.match(a.says(noon), /Check soil/);
  a.tap('damp', noon); assert.match(a.says(noon), /Leave it be/);
  for (let d = 0; d < 40; d++) assert.doesNotMatch(a.says(noon + d * DAY), /Water now/);
  a.tap('dry', noon + 3 * DAY); assert.match(a.says(noon + 3 * DAY), /Water now\|About 1¼ cups/);
  a.tap('water', noon + 3 * DAY + HOUR); assert.match(a.says(noon + 3 * DAY + HOUR), /Leave it be/);
});

test('five days is the longest it stays quiet, whatever the estimate says', () => {
  const a = make({ et: 0 }); a.tap('water', noon);
  assert.match(a.says(noon + 4 * DAY), /Leave it be/);
  assert.match(a.says(noon + 5 * DAY), /Check soil/);
});

test('the promised day is the day it asks', () => {
  for (const et of [0.5, 1.5, 3, 5, 8]) {
    const a = make({ et }); a.tap('water', noon);
    const said = a.says(noon).match(/Check (\w+)/)[1];
    let d = 0; while (!/Check soil/.test(a.says(new Date(2026, 11, 10 + d, 23, 59).getTime()))) d++;
    const want = d === 0 ? 'tonight' : d === 1 ? 'tomorrow' : new Date(2026, 11, 10 + d).toLocaleDateString('en-US', { weekday: 'short' });
    assert.equal(said, want, `et ${et}`);
  }
});

test('it agrees with the app’s own engine to within a day', () => {
  for (const et of [1, 2, 4, 6]) {
    const a = make({ et }); a.tap('water', noon);
    let d = 0; while (!/Check soil/.test(a.says(noon + d * HOUR))) d++;
    const s = { exposed: false, soil: 'potting', potW: 6.5, potH: 3.7, factor: 1, units: 'us', lat: 35 };
    const days = Array.from({ length: 20 }, (_, i) => ({ date: engine.isoDay(noon + i * DAY), hi: 15, lo: 6, rain: 0, gust: 10, rh: 50, et0: et }));
    const v = engine.verdict(s, [{ type: 'water', t: noon }], days, noon);
    assert.ok(Math.abs(noon + d * HOUR - v.nextCheck) <= DAY, `et ${et}: ${d / 24} days, engine ${(v.nextCheck - noon) / DAY}`);
  }
});

test('rain counts only for a tree out in the rain', () => {
  const wet = make({ et: 4, rain: 12 }, { option: 'Out in the rain' }), dry = make({ et: 4, rain: 12 });
  wet.tap('water', noon); dry.tap('water', noon);
  assert.match(wet.says(noon + 3 * DAY), /Leave it be/);
  assert.match(dry.says(noon + 3 * DAY), /Check soil/);
  assert.match(wet.says(noon), /Rain waters it/); assert.doesNotMatch(dry.says(noon), /Rain waters it/);
});

test('the weather turns into something to do', () => {
  for (const [o, want] of [[{ lo: -12, hi: -2 }, 'Into the garage'], [{ lo: -4 }, 'Wrap the pot'], [{ hi: 38 }, 'Shade from noon'], [{ hi: 33 }, 'Afternoon shade'], [{ gust: 70 }, 'Down by a wall'], [{ gust: 40, rh: 12 }, 'Out of the wind'], [{ lo: 0 }, 'Light frost']])
    assert.match(make(o).says(noon, 'large'), new RegExp(want));
});

test('no watering into frozen soil', () => {
  const a = make({ hi: 0, lo: -8 }); a.tap('dry', noon);
  assert.match(a.says(noon), /Let it thaw\|Frozen soil/);
});

test('a check corrects the pace, and undo takes it back', () => {
  const a = make({ et: 2 }); a.tap('water', noon);
  a.tap('dry', noon + DAY); assert.ok(a.state.pace > 1);
  a.w.actions.undo(a.ctx(noon + DAY)); assert.equal(a.state.pace, 1); assert.equal(a.state.log.length, 1);
  a.tap('water', noon + HOUR); assert.equal(a.state.log.length, 1, 'a second press is the same watering');
});

test('it still works with no weather, and says when a city is unknown', async () => {
  const a = make(); a.state.sky = null; a.tap('water', noon);
  assert.match(a.says(noon, 'large'), /Leave it be/); assert.match(a.says(noon, 'large'), /No weather yet/);
  const b = make({}, { location: 'Nowhere' }); await b.w.load(b.ctx(noon)); assert.match(b.says(noon, 'large'), /City not found/);
  here = null; const c = make(); await c.w.load(c.ctx(noon)); assert.equal(c.state.sky, null); await assert.rejects(c.w.load(c.ctx(noon)));
  here = { latitude: 35, longitude: 135.8 };
});

test('it reads a real forecast', async () => {
  forecast = JSON.parse(readFileSync(new URL('./fixtures/open-meteo.json', import.meta.url)));
  const a = make({}, { location: 'Portland' }); await a.w.load(a.ctx(noon));
  assert.equal(a.state.sky.place, 'Portland, Oregon'); assert.ok(a.state.sky.days.length > 10);
  assert.ok(a.state.sky.days.every((d) => Number.isInteger(d.day) && d.hi >= d.lo));
});
