// What does my tree need today? One answer at a time. Pure functions, no DOM.
import * as E from './engine.js';
import { TASKS, MONTHLY } from './almanac.js';
import { LESSONS, WEATHER } from './steps.js';

export const SOAK = 10 * 60e3;                    // how long the chopstick stays in
const COLD = new Set(['freeze', 'deepfreeze']);
const day0 = (t) => new Date(t).setHours(0, 0, 0, 0);
const isDone = (done, k) => done[k] > 0;

/** Serious weather, on the day you have to act. The coldest hour is before dawn, so a freeze is dealt with the evening before. */
export function weather(s, days, aqi, now) {
  const map = new Map((days || []).map((d) => [d.date, d])), out = [];
  for (let i = 0; i < 4; i++) {
    const t = E.addDays(day0(now), i), date = E.isoDay(t), found = [];
    const add = (d, cold) => { if (d) for (const a of E.alerts(s, d)) if (a.sev >= 2 && WEATHER[a.kind] && COLD.has(a.kind) === cold && (a.kind !== 'downpour' || s.exposed)) found.push(a); };
    add(map.get(E.isoDay(E.addDays(t, 1))), true);
    if (!i && new Date(now).getHours() < 9) add(map.get(date), true);
    add(map.get(date), false);
    if (!i && aqi > 100) found.push({ kind: 'smoke', sev: 2, title: 'Smoky or dusty air' });
    for (const a of found.sort((x, y) => y.sev - x.sev)) if (!out.some((o) => o.in === i && o.kind === a.kind)) out.push({ kind: a.kind, title: a.title, sev: a.sev, in: i, date, key: `wx:${date}:${a.kind}` });
  }
  return out;
}

/** This month's small jobs. Standing habits, such as checking the soil, aren't jobs to tick off. */
const HABIT = new Set(['wsoil', 'water4', 'water6', 'water8', 'water11', 'nowarm', 'nofeed', 'hands']);
export const jobs = (s, now) => [...TASKS[E.careMonth(s, now)].do, ...MONTHLY].filter((x) => !HABIT.has(x.id)).map((x) => ({ ...x, key: `${E.isoDay(now).slice(0, 7)}:${x.id}` }));

/**
 * @param o { settings, done, days, aqi, now, wait: when the chopstick went in, found: { type, t } from the last soil check }
 * @returns kind: 'wait' | 'water' | 'weather' | 'lesson' | 'job' | 'rest', with what it is about
 */
export function plan({ settings, done, days, aqi, now, wait, found }) {
  const wx = weather(settings, days, aqi, now), today = day0(now);
  const out = { soon: wx.find((w) => w.in > 0 && !wx.some((x) => x.in === 0 && x.kind === w.kind)) || null, found: found && found.t >= today && found.t <= now ? found.type : null };
  if (wait && now - wait < 12 * E.HOUR && now >= wait) return { ...out, kind: 'wait', ready: now - wait >= SOAK, at: wait + SOAK };
  if (out.found === 'dry') return { ...out, kind: 'water' };
  const urgent = wx.find((w) => w.in === 0 && !isDone(done, w.key));
  if (urgent) return { ...out, kind: 'weather', wx: urgent };
  const left = LESSONS.filter((l) => !isDone(done, `fw:${l.id}`)), list = left.length ? [] : jobs(settings, now), job = list.find((j) => !isDone(done, j.key));
  // one new thing a day is plenty
  const learned = Object.entries(done).some(([k, v]) => v >= today && v <= now && /^(fw|\d{4}-\d\d):/.test(k));
  if (!learned && left.length) return { ...out, kind: 'lesson', lesson: left[0], n: LESSONS.length - left.length + 1 };
  if (!learned && job) return { ...out, kind: 'job', job };
  return { ...out, kind: 'rest', learned, next: left[0] || null };
}
