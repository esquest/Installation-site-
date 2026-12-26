// Everything lives on the phone. Photos in IndexedDB, the rest in localStorage.
// When the app runs as a Claude page, notes also sync to that page's private database.
const KEY = 'bonsai.v1';
const mem = new Map();
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return mem.get(k) ?? null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { mem.set(k, v); return false; } } };

export const DEFAULTS = { name: '', place: '', lat: null, lon: null, exposed: null, soil: 'potting', potW: 6.5, potH: 3.7, factor: 1, units: 'us', at: 0 };
export const blank = () => ({ v: 1, born: Date.now(), settings: { ...DEFAULTS }, log: [], gone: {}, done: {}, weather: null });

const num = (x, a, b, d) => (typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b ? x : d);
const TYPES = new Set(['water', 'damp', 'dry', 'note', 'photo', 'repot', 'feed', 'trim']);

/** Accept anything, return a sound state. Used for saved data, backups and synced copies. */
export function tidy(r) {
  const b = blank(); if (!r || typeof r !== 'object') return b;
  const s = r.settings || {};
  b.born = num(r.born, 0, 1e14, b.born);
  b.settings = {
    name: String(s.name ?? '').slice(0, 40), place: String(s.place ?? '').slice(0, 80),
    lat: num(s.lat, -90, 90, null), lon: num(s.lon, -180, 180, null), exposed: typeof s.exposed === 'boolean' ? s.exposed : null,
    soil: ['potting', 'mix', 'bonsai'].includes(s.soil) ? s.soil : 'potting',
    potW: num(s.potW, 2, 40, 6.5), potH: num(s.potH, 1, 30, 3.7), factor: num(s.factor, .4, 2.2, 1),
    units: s.units === 'metric' ? 'metric' : 'us', at: num(s.at, 0, 1e14, 0),
  };
  if (Array.isArray(r.log)) b.log = r.log.filter((e) => e && TYPES.has(e.type) && num(e.t, 0, 1e14, null) != null && e.id)
    .map((e) => ({ id: String(e.id), type: e.type, t: e.t, ...(e.text ? { text: String(e.text).slice(0, 2000) } : {}) }));
  for (const k of ['gone', 'done']) if (r[k] && typeof r[k] === 'object') for (const [i, v] of Object.entries(r[k])) if (typeof v === 'number') b[k][i] = v;
  if (r.weather && Array.isArray(r.weather.days)) b.weather = r.weather;
  b.log = b.log.filter((e) => !b.gone[e.id]).sort((x, y) => x.t - y.t);
  return b;
}

/** Two copies of the same diary, joined without losing an entry from either. */
export function merge(a, b) {
  const gone = { ...a.gone, ...b.gone }, m = new Map();
  for (const e of [...a.log, ...b.log]) if (!gone[e.id]) m.set(e.id, e);
  const done = { ...a.done };
  for (const [k, v] of Object.entries(b.done)) if (!(k in done) || Math.abs(v) > Math.abs(done[k])) done[k] = v;
  return { ...a, born: Math.min(a.born, b.born), settings: b.settings.at > a.settings.at ? b.settings : a.settings, gone, done, log: [...m.values()].sort((x, y) => x.t - y.t) };
}

/** Small things that matter only on this phone, only for now: a chopstick in the soil, today's check. */
export const brief = {
  get(k) { try { return JSON.parse(ls.get(`bonsai.${k}`)); } catch { return null; } },
  set(k, v) { ls.set(`bonsai.${k}`, JSON.stringify(v)); },
};

export function load() { try { return tidy(JSON.parse(ls.get(KEY))); } catch { return blank(); } }
export const save = (st) => ls.set(KEY, JSON.stringify(st));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* photos */
let dbp;
const idb = () => (dbp ||= new Promise((ok, no) => {
  const r = indexedDB.open('bonsai', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
}));
const tx = async (mode, f) => { const d = await idb(); return new Promise((ok, no) => { const r = f(d.transaction('photos', mode).objectStore('photos')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
export const photos = {
  put: (id, blob) => tx('readwrite', (s) => s.put(blob, id)),
  get: (id) => tx('readonly', (s) => s.get(id)),
  del: (id) => tx('readwrite', (s) => s.delete(id)),
};
export async function shrink(file, max = 1280) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }));
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); // redrawing also strips the photo's location data
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Could not read that photo'))), 'image/jpeg', .84));
}
