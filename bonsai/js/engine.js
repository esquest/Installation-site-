// The care engine. Pure functions, metric inside, no DOM.
// It keeps a running estimate of how much water is left in the pot, from what the
// weather has drawn out since the last watering, and it is corrected by every soil check.

export const HOUR = 3600e3, DAY = 24 * HOUR;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const pad = (n) => String(n).padStart(2, '0');
export const isoDay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
export const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
export const dayOfYear = (t) => { const d = new Date(t); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / DAY); };

export const SOILS = {
  potting: { label: 'Dark potting soil', hold: .26 },
  mix: { label: 'Half potting, half grit', hold: .2 },
  bonsai: { label: 'Gritty bonsai mix', hold: .15 },
};
export const CHECK_AT = .5, WATER_AT = .25;
/** The estimate can be wrong, so nobody goes longer than this without touching the soil. */
export const MAX_GAP = 5;

/** Month 0..11 as the tree feels it: June in Sydney is December here. */
export const careMonth = (s, t) => (new Date(t).getMonth() + (s.lat < 0 ? 6 : 0)) % 12;

/** Reference evapotranspiration, mm/day (Hargreaves–Samani), when a source gives none. */
export function estimateET(hi, lo, lat, doy) {
  const phi = clamp(lat, -66, 66) * Math.PI / 180;
  const dr = 1 + .033 * Math.cos(2 * Math.PI * doy / 365);
  const dec = .409 * Math.sin(2 * Math.PI * doy / 365 - 1.39);
  const ws = Math.acos(clamp(-Math.tan(phi) * Math.tan(dec), -1, 1));
  const ra = 37.586 * dr * (ws * Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.sin(ws));
  return Math.max(0, .0023 * .408 * ra * ((hi + lo) / 2 + 17.8) * Math.sqrt(Math.max(0, hi - lo)));
}

/** What a typical day looks like when there is no weather for it. Mid-latitude, mild. */
export function typicalDay(s, t) {
  const lat = s.lat ?? 36, north = lat >= 0 ? 1 : -1;
  const swing = -Math.cos(2 * Math.PI * (dayOfYear(t) - 20) / 365) * north;
  const hi = 21 + swing * 8, lo = 10 + swing * 7;
  return { date: isoDay(t), hi, lo, rain: 0, et0: estimateET(hi, lo, lat, dayOfYear(t)), typical: true };
}

/** Millimetres of water the pot can give the tree between soaked and dry. */
const capacity = (s) => Math.max(20, (s.potH - .6) * 25.4) * (SOILS[s.soil] || SOILS.potting).hold;

function drying(s, d, t) {
  const et = d.et0 ?? estimateET(d.hi, d.lo, s.lat ?? 36, dayOfYear(t));
  const canopy = 1.3;                       // the crown is much wider than the pot
  const shelter = s.exposed ? 1 : .75;      // under a roof there is less sun and wind
  const windy = d.rh != null && d.rh < 25 && d.gust > 30 ? 1.35 : 1;
  const cold = d.hi < 5 ? .5 : 1;           // roots barely drink near freezing
  return et * canopy * shelter * windy * cold * (s.factor || 1) / capacity(s);
}
/** Light rain runs off the needles; only what gets through counts. */
const soak = (s, d) => (s.exposed && d.rain > 2 ? (d.rain - 2) * .8 / capacity(s) : 0);

const indexDays = (days) => new Map((days || []).map((d) => [d.date, d]));
const START = { water: 1, repot: 1, damp: .68, dry: .12 };

function lastSoil(log, now) {
  let e = null;
  for (const x of log) if (x.type in START && x.t <= now && (!e || x.t >= e.t)) e = x;
  return e;
}

/** Walk the estimate from one moment to another, a calendar day at a time. */
function run(s, lv, from, to, map, until) {
  let t = from;
  while (t < to) {
    const mid = addDays(new Date(t).setHours(0, 0, 0, 0), 1), end = Math.min(mid, to);
    const d = map.get(isoDay(t)) || typicalDay(s, t), f = (end - t) / DAY;
    const rate = drying(s, d, t) - soak(s, d);
    const next = clamp(lv - rate * f, 0, 1);
    if (until != null && next <= until) return { lv: until, t: rate > 0 ? t + ((lv - until) / rate) * DAY : end };
    lv = next; t = end;
  }
  return { lv, t: to };
}

/** 0 (dry) .. 1 (soaked), or null when nobody has watered or checked yet. */
export function level(s, log, days, now) {
  const e = lastSoil(log, now);
  return e ? run(s, START[e.type], e.t, now, indexDays(days)).lv : null;
}

export function verdict(s, log, days, now) {
  const map = indexDays(days), today = map.get(isoDay(now));
  const lv = level(s, log, days, now);
  if (lv == null) return { state: 'unknown', level: null, nextCheck: now };
  const limit = addDays(lastSoil(log, now).t, MAX_GAP);
  const state = lv <= WATER_AT ? 'water' : lv <= CHECK_AT || now >= limit ? 'check' : 'rest';
  const out = { state, level: lv, nextCheck: state === 'rest' ? Math.min(limit, run(s, lv, now, now + 45 * DAY, map, CHECK_AT).t) : now };
  if (state !== 'rest' && today) {
    if (today.hi <= 1) out.hold = 'frozen';
    else if (s.exposed && today.rain >= 8) out.hold = 'rain';
  }
  return out;
}

/** A soil check that disagrees with the estimate moves the drying speed toward what was found. */
export function learn(s, log, days, found, now) {
  const f = s.factor || 1, e = lastSoil(log, now);
  if (!e || now - e.t < 12 * HOUR) return f;
  const lv = level(s, log, days, now);
  if (found === 'damp' && lv < .55) return clamp(f * (lv < .25 ? .75 : .87), .4, 2.2);
  if (found === 'dry' && lv > .25) return clamp(f * (lv > .5 ? 1.35 : 1.15), .4, 2.2);
  return f;
}

/** One full watering: about a fifth of the soil's volume, so that some runs out below. */
export function amount(s) {
  const r = (s.potW - .7) / 2, h = Math.max(1, s.potH - .6);
  const ml = Math.PI * r * r * h * .82 * 16.387 * .27; // .82: the bowl narrows toward its foot
  if (s.units === 'metric') return { ml, text: `about ${Math.round(ml / 25) * 25} ml` };
  const q = Math.max(1, Math.round(ml / 236.6 * 4)), w = Math.floor(q / 4), fr = ['', '¼', '½', '¾'][q % 4];
  return { ml, text: `about ${w || ''}${fr} cup${q > 4 ? 's' : ''}` };
}

/* ---------- weather, translated into things to do ---------- */
const A = (kind, sev, title, body) => ({ kind, sev, title, body });
export function alerts(s, d) {
  const a = [], { hi, lo, rain = 0, gust = 0, rh = 50 } = d;
  if (lo <= -9) a.push(A('deepfreeze', 3, 'Hard freeze', 'Move the pot into an unheated garage or shed until it passes. In a pot, roots freeze long before the branches mind. Don’t bring it into a heated room.'));
  else if (lo <= -3) a.push(A('freeze', 2, 'Freezing night', 'Set the pot on the ground against the house, out of the wind, and wrap the pot (not the tree) in a towel or burlap. Damp soil protects roots, so water in the morning if it’s dry.'));
  else if (lo <= 1) a.push(A('frost', 1, 'Light frost', 'Leave it outside. A healthy juniper shrugs this off, and the cold is part of its rest. Just don’t let the soil go into the night dry.'));
  if (hi >= 36) a.push(A('heatwave', 3, 'Dangerous heat', 'Water early in the morning and check again before sunset. Give it shade from noon on. A glazed pot in hot sun can cook the roots, so shade the pot first.'));
  else if (hi >= 32) a.push(A('hot', 2, 'Hot day', 'Water in the morning if the soil is drying, then check it again in the evening. Morning sun with afternoon shade is ideal today.'));
  if (gust >= 55) a.push(A('gale', 3, 'Strong gusts', 'Take the pot off the table and set it on the ground against a wall. The wide crown catches wind like a sail.'));
  if (gust >= 30 && rh <= 25 && gust < 55) a.push(A('drywind', 2, 'Dry wind', 'This dries needles faster than roots can refill them. Move it out of the wind, check the soil morning and evening, and mist the foliage early.'));
  if (rain >= 30) a.push(A('downpour', 2, s.exposed ? 'Heavy rain' : 'Heavy rain, but not on your tree', s.exposed ? 'Prop one side of the pot up an inch so that water can’t pool. Check the drain hole is running.' : 'Nothing reaches the pot under cover, so keep to its own schedule.'));
  else if (rain >= 6) a.push(s.exposed ? A('rain', 1, 'Rain waters for you', 'Skip the watering can. Check the soil tomorrow, as the needles can shed more rain than you’d think.')
    : A('raincover', 1, 'Rain it won’t feel', 'Your tree sits under cover. Set it out in the rain for an hour if you can: rainwater rinses salts from the soil.'));
  return a.sort((x, y) => y.sev - x.sev);
}

/** Days within a trip when somebody has to check the soil, if it is soaked on the way out. */
export function trip(s, log, days, from, to, now) {
  const a = parseDay(from), b = parseDay(to);
  if (!(b >= a)) return null;
  const map = indexDays(days), checkOn = [];
  let t = Math.max(now, a + 9 * HOUR), lv = 1;
  const end = b + 18 * HOUR;
  while (t < end) {
    const r = run(s, lv, t, end, map, CHECK_AT);
    r.t = Math.min(r.t, addDays(t, MAX_GAP));
    if (r.t >= end) break;
    checkOn.push(isoDay(r.t)); lv = 1; t = Math.max(r.t, t + HOUR);
  }
  return { nights: Math.round((b - a) / DAY), checkOn: [...new Set(checkOn)], guessed: ![...map.keys()].some((k) => k >= to) };
}

/** Nights at or below 10 °C in the last 30 days: the rest a juniper needs each winter. */
export const coolNights = (days, now) => {
  const a = isoDay(addDays(now, -30)), b = isoDay(now);
  return (days || []).filter((d) => d.date >= a && d.date < b && d.lo <= 10).length;
};
