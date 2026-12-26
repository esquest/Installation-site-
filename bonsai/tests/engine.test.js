import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';

const S = { lat: 33.8, exposed: true, soil: 'potting', potW: 6.5, potH: 3.7, factor: 1, units: 'us' };
const H = 3600e3, D = 24 * H;
const T0 = new Date(2026, 11, 26, 9).getTime();
const day = (o = {}, i = 0) => ({ date: E.isoDay(T0 + i * D), hi: 18, lo: 9, rain: 0, gust: 15, rh: 50, et0: 2, code: 1, ...o });
const days = (n, o, from = 0) => Array.from({ length: n }, (_, i) => day(o, i + from));
const kinds = (a) => a.map((x) => x.kind);

test('isoDay uses the local calendar date, not UTC', () => {
  assert.equal(E.isoDay(new Date(2026, 0, 5, 23, 30).getTime()), '2026-01-05');
  assert.equal(E.isoDay(new Date(2026, 0, 5, 0, 10).getTime()), '2026-01-05');
});

test('ET estimate is seasonal and plausible for Los Angeles', () => {
  const jan = E.estimateET(19, 9, 34, 15), jul = E.estimateET(30, 18, 34, 196);
  assert.ok(jan > 1 && jan < 3, `jan ${jan}`);
  assert.ok(jul > 4.5 && jul < 8, `jul ${jul}`);
});
test('ET works in the southern hemisphere and at the poles without NaN', () => {
  assert.ok(E.estimateET(30, 18, -34, 15) > E.estimateET(18, 8, -34, 196));
  for (const l of [-90, -70, 0, 70, 90]) for (const d of [1, 172, 355]) assert.ok(E.estimateET(5, -5, l, d) >= 0);
});

test('without any log the level is unknown and the verdict asks for a soil check', () => {
  const v = E.verdict(S, [], days(7), T0);
  assert.equal(v.level, null);
  assert.equal(v.state, 'unknown');
});
test('just watered means leave it be', () => {
  const v = E.verdict(S, [{ type: 'water', t: T0 - H }], days(10, {}, -1), T0);
  assert.equal(v.state, 'rest');
  assert.ok(v.level > .9);
  assert.ok(v.nextCheck > T0 + D, 'next check is in the future');
});
test('mild winter dries over several days, summer heat in a day or two', () => {
  const log = [{ type: 'water', t: T0 }];
  const next = (o) => (E.verdict(S, log, days(20, o), T0).nextCheck - T0) / D;
  const w = next({ et0: 1.8 }), s = next({ et0: 7, hi: 34 });
  assert.ok(w > 3 && w < 9, `winter ${w}`);
  assert.ok(s > .5 && s < 2, `summer ${s}`);
});
test('dry soil escalates check -> water', () => {
  const log = [{ type: 'water', t: T0 }];
  const seq = []; for (let i = 0; i < 20; i++) seq.push(E.verdict(S, log, days(25), T0 + i * D).state);
  assert.ok(seq.indexOf('rest') === 0 && seq.indexOf('check') > 0 && seq.indexOf('water') > seq.indexOf('check'), seq.join());
});
test('real rain refills an exposed pot, a drizzle or a covered pot does not', () => {
  const log = [{ type: 'water', t: T0 - 5 * D }];
  const lv = (rain, exposed) => E.level({ ...S, exposed }, log, [...days(5, {}, -5), day({ rain })], T0 + 20 * H);
  assert.ok(lv(25, true) > lv(0, true) + .25);
  assert.ok(Math.abs(lv(1, true) - lv(0, true)) < .02);
  assert.equal(lv(25, false), lv(0, false));
});
test('level stays within 0..1', () => {
  const log = [{ type: 'water', t: T0 - 60 * D }];
  assert.equal(E.level(S, log, days(3), T0), 0);
  assert.ok(E.level(S, [{ type: 'water', t: T0 - D }], [day({ rain: 200 }, -1), day({ rain: 200 })], T0) <= 1);
});
test('undated future log entries are ignored', () => {
  assert.equal(E.level(S, [{ type: 'water', t: T0 + 5 * D }], days(3), T0), null);
});

test('a soil check teaches the model, within limits', () => {
  const log = [{ type: 'water', t: T0 - 4 * D }], w = days(8, {}, -4);
  const damp = E.learn(S, log, w, 'damp', T0), dry = E.learn(S, log, w, 'dry', T0);
  assert.ok(damp < 1, `damp ${damp}`); 
  assert.ok(dry > 1, `dry ${dry}`);
  let s = { ...S }; for (let i = 0; i < 50; i++) s.factor = E.learn(s, log, w, 'dry', T0);
  assert.ok(s.factor <= 2.2);
  s = { ...S }; for (let i = 0; i < 50; i++) s.factor = E.learn(s, log, w, 'damp', T0);
  assert.ok(s.factor >= .4);
});
test('a check right after watering teaches nothing', () => {
  assert.equal(E.learn(S, [{ type: 'water', t: T0 - 2 * H }], days(3), 'damp', T0), 1);
});
test('still damp quiets the reminder for a while, dry says water', () => {
  const w = days(20, {}, -6);
  const base = [{ type: 'water', t: T0 - 6 * D }];
  assert.notEqual(E.verdict(S, base, w, T0).state, 'rest');
  assert.equal(E.verdict(S, [...base, { type: 'damp', t: T0 }], w, T0 + H).state, 'rest');
  assert.equal(E.verdict(S, [...base, { type: 'dry', t: T0 }], w, T0 + H).state, 'water');
});
test('holds off watering when frozen, and when a soaking is on its way', () => {
  const log = [{ type: 'water', t: T0 - 9 * D }], past = days(9, {}, -9);
  assert.equal(E.verdict(S, log, [...past, day({ lo: -6, hi: 0 })], T0).hold, 'frozen');
  assert.equal(E.verdict(S, log, [...past, day({ rain: 14 })], T0).hold, 'rain');
  assert.equal(E.verdict({ ...S, exposed: false }, log, [...past, day({ rain: 14 })], T0).hold, undefined);
});

test('water amount scales with the pot', () => {
  const a = E.amount(S);
  assert.ok(a.ml > 250 && a.ml < 500, `${a.ml}`);
  assert.match(a.text, /cup/);
  assert.ok(E.amount({ ...S, potW: 10 }).ml > a.ml);
  assert.match(E.amount({ ...S, units: 'metric' }).text, /ml/);
});

test('alerts: calm winter day is silent', () => assert.deepEqual(E.alerts(S, day()), []));
test('alerts: frost tiers', () => {
  assert.deepEqual(kinds(E.alerts(S, day({ lo: 0 }))), ['frost']);
  assert.deepEqual(kinds(E.alerts(S, day({ lo: -5 }))), ['freeze']);
  assert.deepEqual(kinds(E.alerts(S, day({ lo: -12 }))), ['deepfreeze']);
});
test('alerts: heat tiers', () => {
  assert.deepEqual(kinds(E.alerts(S, day({ hi: 33 }))), ['hot']);
  assert.deepEqual(kinds(E.alerts(S, day({ hi: 38 }))), ['heatwave']);
});
test('alerts: dry wind is caught at moderate gusts, and strong gusts move the pot', () => {
  assert.ok(kinds(E.alerts(S, day({ gust: 42, rh: 14 }))).includes('drywind'));
  assert.ok(kinds(E.alerts(S, day({ gust: 65, rh: 60 }))).includes('gale'));
  assert.ok(!kinds(E.alerts(S, day({ gust: 42, rh: 60 }))).includes('drywind'));
});
test('alerts: rain advice depends on whether rain reaches the pot', () => {
  assert.ok(kinds(E.alerts(S, day({ rain: 12 }))).includes('rain'));
  assert.ok(kinds(E.alerts({ ...S, exposed: false }, day({ rain: 12 }))).includes('raincover'));
  assert.ok(kinds(E.alerts(S, day({ rain: 45 }))).includes('downpour'));
});
test('alerts tolerate missing fields from a weather source', () => {
  assert.deepEqual(E.alerts(S, { date: '2026-12-26', hi: 18, lo: 9 }), []);
});

test('trip plan lists the days someone must check', () => {
  const log = [{ type: 'water', t: T0 }];
  const summer = E.trip(S, log, days(14, { et0: 7, hi: 34 }), E.isoDay(T0 + D), E.isoDay(T0 + 8 * D), T0);
  const winter = E.trip(S, log, days(14, { et0: 1.5 }), E.isoDay(T0 + D), E.isoDay(T0 + 3 * D), T0);
  assert.ok(summer.checkOn.length >= 4, `${summer.checkOn}`);
  assert.equal(winter.checkOn.length, 0);
  assert.equal(summer.nights, 7);
});
test('nobody goes more than five days without touching the soil, however slow the estimate', () => {
  const slow = { ...S, factor: .4, soil: 'potting' }, w = days(30, { et0: .3 }), log = [{ type: 'water', t: T0 }];
  assert.equal(E.verdict(slow, log, w, T0 + 4 * D).state, 'rest');
  assert.ok(E.verdict(slow, log, w, T0).nextCheck <= T0 + 5 * D);
  assert.equal(E.verdict(slow, log, w, T0 + 5 * D).state, 'check');
  const r = E.trip(slow, log, w, E.isoDay(T0), E.isoDay(T0 + 19 * D), T0), stops = [E.isoDay(T0), ...r.checkOn, E.isoDay(T0 + 19 * D)].map(E.parseDay);
  for (let i = 1; i < stops.length; i++) assert.ok((stops[i] - stops[i - 1]) / D <= 5.1, r.checkOn.join());
});
test('trip plan rejects a backwards range', () => {
  assert.equal(E.trip(S, [], [], '2027-01-05', '2027-01-01', T0), null);
});
test('winter rest counts cool nights', () => {
  assert.equal(E.coolNights([...days(5, { lo: 5 }, -5), ...days(3, { lo: 14 }, -8), ...days(4, { lo: 2 }, 1)], T0), 5);
});
test('seasons flip in the southern hemisphere', () => {
  assert.equal(E.careMonth({ lat: 34 }, T0), 11);
  assert.equal(E.careMonth({ lat: -34 }, T0), 5);
});
