// Weather from Open-Meteo (free, no key). Inside a Claude page, where outside requests
// are blocked, Claude can look the forecast up instead.
import { estimateET, dayOfYear, parseDay, isoDay } from './engine.js';

const get = async (url, ms = 9000) => {
  const c = new AbortController(), k = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); }
  finally { clearTimeout(k); }
};
// Two decimals is about half a mile: enough for weather, vague enough for privacy.
const round = (x) => Math.round(x * 100) / 100;

export async function findPlace(q) {
  const r = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=6&language=en`);
  return (r.results || []).map((p) => ({ lat: round(p.latitude), lon: round(p.longitude), name: p.name, region: [p.admin1, p.country_code].filter(Boolean).join(', ') }));
}

export function parseForecast(r, aqi) {
  const d = r.daily, c = r.current;
  return {
    source: 'open-meteo', at: Date.now(), aqi: aqi ?? null,
    now: { temp: c.temperature_2m, rh: c.relative_humidity_2m, day: !!c.is_day, rain: c.precipitation, code: c.weather_code, cloud: c.cloud_cover, wind: c.wind_speed_10m, gust: c.wind_gusts_10m },
    days: d.time.map((date, i) => ({
      date, hi: d.temperature_2m_max[i], lo: d.temperature_2m_min[i], rain: d.precipitation_sum[i] ?? 0, gust: d.wind_gusts_10m_max[i] ?? 0,
      rh: d.relative_humidity_2m_min[i] ?? undefined, et0: d.et0_fao_evapotranspiration[i] ?? undefined, code: d.weather_code[i], sunrise: d.sunrise[i], sunset: d.sunset[i],
    })).filter((x) => x.hi != null && x.lo != null),
  };
}

/** Second source, MET Norway, for when the first is down or over its daily limit. */
const MET_CODE = [[/thunder/, 95], [/snow|sleet/, 71], [/heavyrain/, 65], [/lightrain/, 51], [/rain/, 61], [/fog/, 45], [/partlycloudy/, 2], [/cloudy/, 3], [/fair/, 1], [/clear/, 0]];
const metCode = (s = '') => MET_CODE.find(([r]) => r.test(s))?.[1] ?? 1;
export function parseMet(r, lat, aqi) {
  const by = new Map(), ts = r.properties.timeseries;
  for (const x of ts) {
    const t = Date.parse(x.time), k = isoDay(t), i = x.data.instant.details, h1 = x.data.next_1_hours, h6 = x.data.next_6_hours, s = h1 || h6;
    if (!by.has(k)) by.set(k, { date: k, n: 0, hi: -99, lo: 99, rain: 0, gust: 0, rh: 100, code: 0 });
    const d = by.get(k); d.n += h1 ? 1 : 6;
    // the 6-hour extremes fill the gaps between samples late in the forecast
    d.hi = Math.max(d.hi, i.air_temperature, h1 ? -99 : h6?.details?.air_temperature_max ?? -99);
    d.lo = Math.min(d.lo, i.air_temperature, h1 ? 99 : h6?.details?.air_temperature_min ?? 99);
    d.rh = Math.min(d.rh, i.relative_humidity ?? 100);
    d.gust = Math.max(d.gust, (i.wind_speed_of_gust ?? i.wind_speed * 1.6) * 3.6); // m/s to km/h; gusts run about 1.6 x the mean
    d.rain += s?.details?.precipitation_amount ?? 0;
    const c = metCode(s?.summary?.symbol_code); if (c > d.code) d.code = c;
  }
  const today = isoDay(Date.parse(ts[0].time));
  const days = [...by.values()].filter((d) => d.n >= 18 || d.date === today).map(({ n, ...d }) => ({ ...d, et0: estimateET(d.hi, d.lo, lat, dayOfYear(parseDay(d.date))) }));
  const i = ts[0].data.instant.details, s = ts[0].data.next_1_hours || ts[0].data.next_6_hours;
  return { source: 'met.no', at: Date.now(), aqi: aqi ?? null, days,
    now: { temp: i.air_temperature, rh: i.relative_humidity, day: !/night/.test(s?.summary?.symbol_code || ''), code: metCode(s?.summary?.symbol_code), cloud: i.cloud_area_fraction, wind: i.wind_speed * 3.6, gust: i.wind_speed * 1.6 * 3.6, rain: s?.details?.precipitation_amount ?? 0 } };
}

export async function forecast({ lat, lon }) {
  const at = `latitude=${lat}&longitude=${lon}`;
  const [w, a] = await Promise.all([
    get(`https://api.open-meteo.com/v1/forecast?${at}&current=temperature_2m,relative_humidity_2m,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_gusts_10m_max,relative_humidity_2m_min,et0_fao_evapotranspiration,weather_code,sunrise,sunset&past_days=31&forecast_days=10&timezone=auto`).catch(() => null),
    get(`https://air-quality-api.open-meteo.com/v1/air-quality?${at}&current=us_aqi`, 6000).catch(() => null),
  ]);
  const aqi = a?.current?.us_aqi;
  if (w?.daily) return parseForecast(w, aqi);
  return parseMet(await get(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat}&lon=${lon}`), lat, aqi);
}

export async function forecastFromClaude(sample, place) {
  const today = isoDay(Date.now());
  const r = await sample.json(`Search the web for the current weather and the 7-day forecast for ${place}. Today is ${today}.
Reply with only JSON in this shape, metric units, numbers only, 7 days starting ${today}:
{"place":"City, Region","lat":0,"lon":0,"now":{"temp":0,"cloud":0,"code":0,"gust":0},"days":[{"date":"YYYY-MM-DD","hi":0,"lo":0,"rain":0,"gust":0,"rh":0,"code":0}]}
temp, hi and lo in °C, rain in mm, gust in km/h, rh is the day's lowest relative humidity in percent, cloud is percent cover, code is the WMO weather code (0 clear, 2 partly cloudy, 3 overcast, 45 fog, 61 rain, 71 snow, 95 thunderstorm). Use null for anything you cannot find.`, { webSearch: true });
  return fromClaude(r);
}
/** Trust nothing: keep only finite numbers in believable ranges. */
export function fromClaude(r) {
  const n = (x, a, b) => (typeof x === 'number' && x >= a && x <= b ? x : undefined);
  const lat = n(r?.lat, -90, 90), lon = n(r?.lon, -180, 180);
  const days = (Array.isArray(r?.days) ? r.days : []).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d?.date) && n(d.hi, -60, 60) != null && n(d.lo, -60, 60) != null && d.hi >= d.lo).slice(0, 10)
    .map((d) => ({ date: d.date, hi: d.hi, lo: d.lo, rain: n(d.rain, 0, 600) ?? 0, gust: n(d.gust, 0, 300) ?? 0, rh: n(d.rh, 0, 100), code: n(d.code, 0, 99) ?? 1, et0: estimateET(d.hi, d.lo, lat ?? 36, dayOfYear(parseDay(d.date))) }));
  if (!days.length) throw new Error('No forecast came back');
  const h = new Date().getHours();
  return { source: 'claude', at: Date.now(), aqi: null, place: String(r.place || '').slice(0, 60), lat, lon, days,
    now: { temp: n(r.now?.temp, -60, 60) ?? days[0].hi, cloud: n(r.now?.cloud, 0, 100) ?? 20, code: n(r.now?.code, 0, 99) ?? days[0].code, gust: n(r.now?.gust, 0, 300) ?? days[0].gust, day: h >= 7 && h < 18 } };
}

/** Keep past days we have already seen: they are what the soil estimate is built from. */
export function mergeDays(old, fresh, keepFrom) {
  const m = new Map((old || []).map((d) => [d.date, d]));
  for (const d of fresh) m.set(d.date, d);
  return [...m.values()].filter((d) => d.date >= keepFrom).sort((a, b) => (a.date < b.date ? -1 : 1));
}

export const SKY = (c) => (c == null ? ['clear', 'Clear'] : c === 0 ? ['clear', 'Clear'] : c <= 2 ? ['partly', 'Some cloud'] : c === 3 ? ['cloud', 'Overcast'] : c <= 48 ? ['fog', 'Fog']
  : c <= 57 ? ['drizzle', 'Drizzle'] : c <= 67 || (c >= 80 && c <= 82) ? ['rain', 'Rain'] : c <= 77 || c === 85 || c === 86 ? ['snow', 'Snow'] : ['storm', 'Storm']);
