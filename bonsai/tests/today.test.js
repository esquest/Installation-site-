import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as T from '../js/today.js';
import { LESSONS, WEATHER, SYMPTOMS, checkCards, waterCards } from '../js/steps.js';
import { TASKS } from '../js/almanac.js';
import { alerts, isoDay, addDays, DAY, amount } from '../js/engine.js';
import { names } from '../js/pictures.js';

const S = { lat: 34, lon: -118, exposed: true, soil: 'potting', potW: 6.5, potH: 3.7, factor: 1, units: 'us' };
const NOW = new Date(2026, 11, 26, 10).getTime();
const days = (over = {}) => Array.from({ length: 7 }, (_, i) => ({ date: isoDay(addDays(NOW, i)), hi: 18, lo: 9, rain: 0, gust: 10, rh: 50, ...over[i] }));
const plan = (o = {}) => T.plan({ settings: S, done: {}, days: days(), aqi: 40, now: NOW, wait: null, found: null, ...o });
const allDone = (t) => Object.fromEntries(LESSONS.map((l) => [`fw:${l.id}`, t]));

test('day one starts with the drain hole, and one lesson is enough for a day', () => {
  const a = plan(); assert.equal(a.kind, 'lesson'); assert.equal(a.lesson.id, 'hole'); assert.equal(a.n, 1);
  const b = plan({ done: { 'fw:hole': NOW - 60e3 } }); assert.equal(b.kind, 'rest'); assert.equal(b.next.id, 'outside');
  const c = plan({ done: { 'fw:hole': NOW - DAY } }); assert.equal(c.lesson.id, 'outside'); assert.equal(c.n, 2);
});
test('a lesson unticked on another device comes back', () => assert.equal(plan({ done: { 'fw:hole': -(NOW - DAY) } }).lesson.id, 'hole'));
test('dangerous weather goes first, until it is dealt with', () => {
  const w = days({ 0: { gust: 60 } }), a = plan({ days: w });
  assert.equal(a.kind, 'weather'); assert.equal(a.wx.kind, 'gale');
  assert.equal(plan({ days: w, done: { [a.wx.key]: NOW } }).kind, 'lesson');
});
test('a freeze before dawn is dealt with the evening before', () => {
  const a = plan({ days: days({ 1: { lo: -5 } }) }); assert.equal(a.kind, 'weather'); assert.equal(a.wx.kind, 'freeze');
  const b = plan({ days: days({ 3: { lo: -5 } }) }); assert.equal(b.kind, 'lesson'); assert.equal(b.soon.kind, 'freeze'); assert.equal(b.soon.in, 2);
  assert.equal(plan({ days: days({ 0: { lo: -5 } }) }).kind, 'lesson', 'this morning’s freeze is over by ten');
});
test('heavy rain matters only where rain falls, smoke matters everywhere', () => {
  const w = days({ 0: { rain: 40 } });
  assert.equal(plan({ days: w }).wx.kind, 'downpour'); assert.equal(plan({ days: w, settings: { ...S, exposed: false } }).kind, 'lesson');
  assert.equal(plan({ aqi: 160 }).wx.kind, 'smoke');
});
test('a chopstick in the soil is never forgotten, and an old one is', () => {
  const a = plan({ wait: NOW - 60e3 }); assert.equal(a.kind, 'wait'); assert.equal(a.ready, false); assert.equal(a.at, NOW + 9 * 60e3);
  assert.equal(plan({ wait: NOW - T.SOAK }).ready, true); assert.equal(plan({ wait: NOW - DAY }).kind, 'lesson');
});
test('soil found dry asks for water before anything else, for that day only', () => {
  assert.equal(plan({ found: { type: 'dry', t: NOW - 60e3 }, days: days({ 0: { gust: 60 } }) }).kind, 'water');
  assert.equal(plan({ found: { type: 'dry', t: NOW - DAY } }).kind, 'lesson');
  assert.equal(plan({ found: { type: 'damp', t: NOW - 60e3 }, done: { 'fw:chop': NOW - 60e3 } }).found, 'damp');
});
test('after the first steps, one small job a day until the month’s are done', () => {
  let done = allDone(NOW - 9 * DAY), t = NOW, seen = [];
  for (let i = 0; i < 4; i++, t += DAY) { const p = plan({ done, now: t }); if (p.kind !== 'job') break; seen.push(p.job.id); done = { ...done, [p.job.key]: t }; assert.equal(plan({ done, now: t }).kind, 'rest'); }
  assert.deepEqual(seen, ['plan', 'photo', 'turn']);
});
test('no weather at all still gives an answer', () => { assert.equal(plan({ days: [], aqi: undefined }).kind, 'lesson'); assert.equal(plan({ days: [], done: allDone(1) }).kind, 'job'); });

const walk = (cards, f) => cards.forEach((c) => { f(c); c.pick?.forEach((p) => { f(p); walk(p.then, f); }); });
test('every card has a drawing that exists', () => {
  const has = (n) => assert.ok(names.includes(n), n);
  for (const set of [checkCards(true), checkCards(false), waterCards('x'), ...LESSONS.filter((l) => !l.check).map((l) => l.cards), ...Object.values(WEATHER).map((w) => w.cards)]) walk(set, (c) => c.pic && has(c.pic));
  for (const s of SYMPTOMS) { has(s.pic); if (s.show) has(s.show); assert.ok(s.h && s.why && s.act); }
});
test('every serious alert has steps to follow', () => {
  const kinds = new Set(); for (const d of [{ lo: -12 }, { lo: -5 }, { hi: 40 }, { hi: 33 }, { gust: 70 }, { gust: 40, rh: 10 }, { rain: 50 }]) for (const a of alerts(S, { hi: 18, lo: 9, rain: 0, gust: 10, rh: 50, ...d })) if (a.sev >= 2) kinds.add(a.kind);
  assert.equal(kinds.size, 7); for (const k of kinds) assert.ok(WEATHER[k], k);
});
test('twelve months of notes, and a pour that can be measured', () => { assert.equal(TASKS.length, 12); assert.match(waterCards(amount(S).text)[0].h, /1¼ cups/); });
test('everything the app needs is kept for offline use', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of ['steps', 'today', 'pictures', 'app', 'engine', 'guide', 'almanac', 'store', 'ics', 'weather', 'tree3d']) assert.ok(sw.includes(`js/${f}.js`), f);
  for (const [, f] of sw.matchAll(/'([\w./-]+\.\w+)'/g)) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
});
