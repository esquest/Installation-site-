// Bonsai, one habit: feel the soil, tap Damp or Dry, and the widget says when to look again.
// The pot is the gauge of the soil. The sun behind the tree turns red when the tree needs you.
// The care rules are those of ../js/engine.js, a calendar day at a time.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const RAIN = "Out in the rain", ROOF = "Under a roof";
const P = (light, dark) => ({ light, dark });
const LEAF = P("#2F6B4A", "#3B8259"), LEAF2 = P("#4C9166", "#5DAA7C"), WOOD = P("#6B4630", "#AD7F62"), WATER = P("#2E6FA8", "#5AA0DB"), SUN = P("#D8432B", "#E0533A");

// from parts.js, as they are
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const ground = P("#F1F5F0", "#151D18"), ink = P("#1C2A21", "#ECF2ED"), gray = P("#1C2A21B8", "#ECF2EDB8");
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
const second = (s, font = 13, o = {}) => t(s, font, "regular", { color: gray, ...o });
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;
const hourOf = (ms, zone) => Number(formatOf("en-US", { timeZone: zone, hour: "numeric", hourCycle: "h23" }).format(new Date(ms)));

// SOIL. How much of the pot's water is left: 1 soaked, 0 dry. An estimate from the weather, so 5 days is the longest it is trusted.
const START = { water: 1, damp: 0.68, dry: 0.12 }, CHECK_AT = 0.5, MAX_GAP = 5, HOLD = 20; // HOLD: mm of water in this pot, 6.5 by 3.7 inches of potting soil
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const evaporation = (hi, lo, lat, n) => { // mm a day (Hargreaves), when the weather service gives none
  const phi = clamp(lat, -66, 66) * Math.PI / 180, dec = 0.409 * Math.sin(2 * Math.PI * n / 365 - 1.39), ws = Math.acos(clamp(-Math.tan(phi) * Math.tan(dec), -1, 1));
  const ra = 37.586 * (1 + 0.033 * Math.cos(2 * Math.PI * n / 365)) * (ws * Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.sin(ws));
  return Math.max(0, 0.0023 * 0.408 * ra * ((hi + lo) / 2 + 17.8) * Math.sqrt(Math.max(0, hi - lo)));
};
const skyOn = (ctx, day) => (ctx.state.sky?.days ?? []).find(x => x.day === day);
function loss(ctx, day) { // the share of the water that 1 day takes. Below 0 when rain gives more
  const lat = ctx.state.sky?.lat ?? 36, n = dayOfYear(day), swing = -Math.cos(2 * Math.PI * (n - 20) / 365) * (lat < 0 ? -1 : 1), open = settingsOf(ctx).option === RAIN;
  const d = skyOn(ctx, day) ?? { hi: 21 + swing * 8, lo: 10 + swing * 7, rain: 0, gust: 0, rh: 50 };
  const dry = (d.et ?? evaporation(d.hi, d.lo, lat, n)) * 1.3 * (open ? 1 : 0.75) * (d.rh < 25 && d.gust > 30 ? 1.35 : 1) * (d.hi < 5 ? 0.5 : 1) * ctx.state.pace;
  return (dry - (open && d.rain > 2 ? (d.rain - 2) * 0.8 : 0)) / HOLD;
}
const TICKS = [0, 8, 20];   // the hours at which the picture moves on: the soil is worked out for the last one, so timeline() can draw each change
function soil(ctx) {
  const e = ctx.state.log.at(-1), zone = ctx.timeZone, today = dayOf(ctx.now, zone);
  if (!e) return { state: "check", left: null, today };
  const first = dayOf(e.t, zone), from = hourOf(e.t, zone) / 24, hour = TICKS.findLast(h => h <= hourOf(ctx.now, zone));
  const leftAt = (last, part) => { let left = e.left ?? START[e.kind]; for (let day = Math.max(first, last - 30); day <= last; day++) left = clamp(left - loss(ctx, day) * Math.max(0, (day === last ? part : 1) - (day === first ? from : 0)), 0, 1); return left; };
  const left = leftAt(today, hour / 24);
  if (e.kind === "dry") return { state: skyOn(ctx, today)?.hi <= 1 ? "frozen" : "water", left: Math.min(left, 0.12), today };
  if (left <= CHECK_AT || today >= first + MAX_GAP) return { state: "check", left, today };
  let next = hour < 20 ? today : today + 1;
  while (next < first + MAX_GAP && leftAt(next, 20 / 24) > CHECK_AT) next++;
  return { state: "rest", left, today, next };
}
const HERO = { check: "Check soil", water: "Water now", frozen: "Let it thaw", rest: "Leave it be" };
function line(ctx, s) {
  const metric = ctx.units.system === "metric";
  if (s.state === "water") return metric ? "About 300 ml" : "About 1¼ cups";
  if (s.state === "frozen") return "Frozen soil";
  if (s.state === "check") return ctx.family !== "small" ? "Use a chopstick" : metric ? "5 cm down" : "2 inches down";
  return "Check " + when(ctx, s);
}
const when = (ctx, s) => (s.next === s.today ? "tonight" : s.next === s.today + 1 && ctx.family !== "small" ? "tomorrow" : sayDay(s.next, ctx.locale, { weekday: "short" }));

// WEATHER. What a day asks of you, the most serious first, else its sky: [text, asks].
function advice(ctx, d) {
  const open = settingsOf(ctx).option === RAIN, { hi, lo, rain, gust, rh } = d;
  const act = lo <= -9 ? "Into the garage" : hi >= 36 ? "Shade from noon" : gust >= 55 ? "Down by a wall" : lo <= -3 ? "Wrap the pot" : hi >= 32 ? "Afternoon shade"
    : gust >= 30 && rh <= 25 ? "Out of the wind" : open && rain >= 30 ? "Rain: tilt pot" : open && rain >= 6 ? "Rain waters it" : null;
  return act ? [act, true] : [lo <= 1 ? "Light frost" : skyWord(d.code), false];
}
const skyWord = c => (c <= 1 ? "Clear" : c === 2 ? "Some cloud" : c === 3 ? "Overcast" : c <= 48 ? "Fog" : c <= 57 ? "Drizzle" : c <= 67 || (c >= 80 && c <= 82) ? "Rain" : c <= 77 || c === 85 || c === 86 ? "Snow" : "Storm");
const range = (ctx, d) => { const f = ctx.units.temperature === "fahrenheit", v = c => Math.round(f ? c * 1.8 + 32 : c); return v(d.lo) + "° to " + v(d.hi) + (f ? "°F" : "°C"); };
const ahead = ctx => (ctx.state.sky?.days ?? []).filter(d => d.day >= dayOf(ctx.now, ctx.timeZone)).slice(0, 6);
const name = (ctx, d) => (d.day === dayOf(ctx.now, ctx.timeZone) ? "Today" : sayDay(d.day, ctx.locale, { weekday: "short" }));
function alertLine(ctx) { // medium: the next day that asks for something
  const days = ahead(ctx), d = days.slice(0, 3).find(x => advice(ctx, x)[1]);
  if (ctx.state.sky?.missing) return "City not found";
  return !days.length ? "No weather yet" : !d ? "Today " + range(ctx, days[0]) : d === days[0] ? advice(ctx, d)[0] : name(ctx, d) + ": " + advice(ctx, d)[0].toLowerCase();
}
const MONTH = [["keep it cold", "Outside, and check the soil every few days"], ["look at the roots", "Repot next month only if they circle the pot"], ["repot if it needs it", "Feed once the new tips are green"], ["feed", "Every 2 weeks, on soil that is damp"], ["shorten long shoots", "Cut the stem, never across the needles"], ["trim to shape", "A quarter of the green at most"],
  ["afternoon shade", "No plant food in high heat"], ["no trimming", "Check the soil morning and evening"], ["feed again", "Give it full sun as the days cool"], ["last feeds", "A good month to try wire on a branch"], ["stop feeding", "Pick a bright winter spot outside"], ["keep it outside", "It needs weeks of cool nights to rest"]];
function month(ctx) {
  const m = partsOf(dayOf(ctx.now, ctx.timeZone)), tip = MONTH[(m.month - 1 + (ctx.state.sky?.lat < 0 ? 6 : 0)) % 12];
  return VStack({ align: "leading", spacing: 6, ...LEFT }, t(sayDay(dayAt(m.year, m.month, 1), ctx.locale, { month: "long" }) + ": " + tip[0], 15, "semibold"), second(tip[1]));
}

// THE TREE, on a sheet of 160 x 100.
const pad = (cx, y, w, h) => { const X = k => (cx + w * k) / 160, Y = k => (y - h * k) / 100; return [["M", X(-0.5), Y(0)], ["C", X(-0.56), Y(0.5), X(-0.36), Y(0.85), X(-0.19), Y(0.72)], ["C", X(-0.1), Y(1.12), X(0.14), Y(1.1), X(0.22), Y(0.68)], ["C", X(0.4), Y(0.8), X(0.57), Y(0.42), X(0.5), Y(0)], ["Q", X(0), Y(-0.16), X(-0.5), Y(0)], ["Z"]]; };
const at = (...steps) => steps.map(([c, ...v]) => [c, ...v.map((n, i) => n / (i % 2 ? 100 : 160))]);
function tree(ctx, w, s) {
  const h = w / 1.6, size = { width: w, height: h }, fill = (d, c, o) => Path({ d, fill: c, ...size, ...o });
  const limb = (d, k) => Path({ d: at(...d), stroke: WOOD, lineWidth: w * k / 160, lineCap: "round", ...size });
  const full = s.left == null ? 0 : Math.max(0.06, s.left), y = 94 - 25 * full, side = 100 - y;   // the pot narrows to its foot
  const inner = (top) => { const k = (94 - top) / 25 * 8; return at(["M", 60 - k, top], ["L", 100 + k, top], ["L", 100, 94], ["L", 60, 94], ["Z"]); };
  return ZStack({ align: "topLeading", ...size, label: s.left == null ? "Bonsai, soil not checked yet" : s.left > CHECK_AT ? "Bonsai, soil still damp" : "Bonsai, soil drying out" },
    Circle({ fill: s.state === "rest" ? { color: ink, opacity: 0.09 } : SUN, width: w * 0.4, height: w * 0.4, offset: { x: w * 0.47, y: 0 } }),
    limb([["M", 80, 64], ["C", 88, 52, 72, 46, 78, 26]], 6), limb([["M", 80, 52], ["C", 70, 38, 48, 40, 24, 56]], 4), limb([["M", 81, 50], ["C", 92, 38, 116, 40, 138, 60]], 4),
    fill([...pad(50, 42, 46, 18), ...pad(111, 44, 46, 18)], LEAF), fill([...pad(79, 28, 52, 24), ...pad(23, 60, 40, 16), ...pad(138, 63, 40, 16)], LEAF2),
    fill(inner(69), { color: WOOD, opacity: 0.28 }), full ? fill(inner(y), WATER, { accentable: true }) : null,
    fill([...at(["M", 47, 62], ["L", 113, 62], ["L", 113, 69], ["L", 47, 69], ["Z"]), ...at(["M", 62, 94], ["L", 98, 94], ["L", 98, 99], ["L", 62, 99], ["Z"])], WOOD));
}

// CONTROLS. Always the same place: 2 answers when the soil is due, else 1 button and Undo.
const pill = (label, solid, h) => t(label, 15, "semibold", { height: h, maxWidth: "infinity", color: solid ? ground : ink, clip: "capsule", ...(solid ? { background: ink } : { border: { color: { color: ink, opacity: 0.28 }, width: 1 } }) });
function buttons(ctx, s, h, o) {
  const key = (label, kind, solid) => Button({ action: "log", args: { kind }, maxWidth: "infinity" }, pill(label, solid, h));
  const undo = Button({ action: "undo", hidden: !ctx.state.log.length }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, color: ink, width: h, height: h, border: { color: { color: ink, opacity: 0.28 }, width: 1 }, clip: "circle" }));
  return HStack({ spacing: 8, ...o }, s.state === "check" ? [key("Damp", "damp", true), key("Dry", "dry", true)] : [undo, s.state === "rest" ? key("It's dry", "dry", false) : key("Watered", "water", s.state === "water")]);
}
const refresh = Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh weather", font: 17, color: gray, width: 32, height: 32, frameAlign: "topTrailing" }));
const words = (ctx, s, font) => VStack({ align: "leading", spacing: 6, ...LEFT }, t(HERO[s.state], font, "bold", { accentable: true, ...LEFT }), second(line(ctx, s), 15, LEFT));
const city = ctx => { const place = settingsOf(ctx).location.trim() && (ctx.state.sky?.missing ? "City not found" : ctx.state.sky?.place); return place ? second(place, 13, { minScale: 0.8, ...LEFT }) : null; };

const age = ctx => (ctx.state.sky?.at && ctx.now - ctx.state.sky.at > 6 * 3600000 ? Text({ date: ctx.state.sky.at, style: "relative", font: 13, color: gray, fixedSize: true }) : null);   // only when the weather is old
function week(ctx, rowHeight, corner = 0) {
  const days = ahead(ctx), sky = ctx.state.sky;
  if (!days.length) return VStack({ spacing: 8, ...FULL }, Icon("cloud", { font: 34, style: "duotone", color: gray }), second(sky?.missing ? "City not found" : "No weather yet", 15));
  return List({ id: "week", spacing: 0 },
    Header({ height: 32, padding: { trailing: corner } }, t(sky.place ?? "This week", 17, "semibold", { minScale: 0.75, ...LEFT }), corner ? age(ctx) : null),
    days.map(d => { const [text, asks] = advice(ctx, d);
      return HStack({ spacing: 8, height: rowHeight, maxWidth: "infinity", id: "d" + d.day }, second(name(ctx, d), 15, { width: 48, frameAlign: "leading" }),
        t(text, 15, asks ? "bold" : "regular", LEFT), second(range(ctx, d), 15)); }));
}

async function find(typed) {
  const ask = async q => { const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=" + encodeURIComponent(q)); if (!r.ok) throw new Error("HTTP " + r.status + " for the city: " + (await r.text()).slice(0, 200)); return (await r.json()).results?.[0]; };
  let hit = await ask(typed); const w = typed.split(/\s+/);
  if (!hit && !typed.includes(",") && w.length > 1) hit = (await Promise.all([1, 2].filter(k => w.length > k).map(k => ask(w.slice(0, -k).join(" ") + ", " + w.slice(-k).join(" "))))).find(Boolean);
  return hit && { lat: hit.latitude, lon: hit.longitude, place: [hit.name, ["US", "CA", "AU"].includes(hit.country_code) ? hit.admin1 : hit.country].filter(Boolean).join(", ") };
}

widget = {
  layout: 2,
  settings: {
    location: { title: "Location", type: "text", default: "", reload: true },
    option: { title: "The tree stands", type: "list", choices: [ROOF, RAIN], default: ROOF },
  },
  perSettings: ["sky"],
  initialState: { log: [], pace: 1, sky: null },   // pace: how fast this pot dries beside the estimate. Each check corrects it
  refreshMinutes: 180,
  async load(ctx) {
    const typed = settingsOf(ctx).location.trim();
    let spot;
    if (typed) { spot = await find(typed); if (!spot) { ctx.state.sky = { missing: true, days: [] }; return; } }
    else try { const here = await location.current({ maxAge: 3600 }); spot = { lat: here.latitude, lon: here.longitude }; } catch (e) { if (ctx.state.sky) { ctx.state.sky = null; return; } throw e; }
    const lat = Math.round(spot.lat * 100) / 100, lon = Math.round(spot.lon * 100) / 100;
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon + "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_gusts_10m_max,relative_humidity_2m_min,et0_fao_evapotranspiration,weather_code&past_days=14&forecast_days=7&timezone=auto");
    if (!r.ok) throw new Error("HTTP " + r.status + " for the forecast: " + (await r.text()).slice(0, 200));
    const d = (await r.json()).daily;
    const days = d.time.map((date, i) => ({ day: dayOf(date), hi: d.temperature_2m_max[i], lo: d.temperature_2m_min[i], rain: d.precipitation_sum?.[i] ?? 0, gust: d.wind_gusts_10m_max?.[i] ?? 0, rh: d.relative_humidity_2m_min?.[i] ?? 50, et: d.et0_fao_evapotranspiration?.[i] ?? undefined, code: d.weather_code?.[i] ?? 1 })).filter(x => x.hi != null && x.lo != null);
    ctx.state.sky = { at: ctx.now, lat, place: spot.place, days };
  },
  // Midnight moves the days on, 8 and 20 o'clock begin and end the hours for a check, and weather 6 hours old starts to show its age.
  timeline(ctx) { const d = new Date(ctx.now), old = (ctx.state.sky?.at ?? 0) + 6 * 3600000 + 1000; return [old, ...[0, 1, 2, 3].flatMap(i => TICKS.map(h => new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, h).getTime() + 1000))].filter(x => x > ctx.now).sort((a, b) => a - b).map(x => ({ at: x, state: {} })); },
  relevantNow(ctx) { const h = hourOf(ctx.now, ctx.timeZone); return soil(ctx).state !== "rest" && h >= 8 && h < 20; },
  actions: {
    log(ctx, { kind }) {
      const s = soil(ctx), log = ctx.state.log, last = log.at(-1), before = ctx.state.pace;
      if (last && s.left != null && ctx.now - last.t > DAY / 2 && last.kind !== "dry") {   // the finger is right, the estimate learns
        if (kind === "damp" && s.left < 0.55) ctx.state.pace = clamp(before * (s.left < 0.25 ? 0.75 : 0.87), 0.4, 2.2);
        if (kind === "dry" && s.left > 0.25) ctx.state.pace = clamp(before * (s.left > 0.5 ? 1.35 : 1.15), 0.4, 2.2);
      }
      if (kind === "water" && last?.kind === "water" && ctx.now - last.t < DAY / 2) { last.t = ctx.now; return; }   // a second press is the same watering
      log.push({ kind, t: ctx.now, pace: before });
      ctx.state.log = log.slice(-60);
    },
    undo(ctx) { const e = ctx.state.log.pop(); if (e) ctx.state.pace = e.pace; },
    async refresh(ctx) { await widget.load(ctx); },
  },
  leftOut: { small: ["refresh"] },
  render(ctx) {
    const s = soil(ctx), f = ctx.family, W = ctx.width, H = ctx.height, root = { containerBackground: { linear: [ground, ground] }, tint: ink, color: ink, design: "rounded", lineGap: 3, padding: 4, ...FULL };
    if (f === "small") { const place = city(ctx); return VStack({ ...root, align: "leading", spacing: 0 }, ZStack({ margin: { top: -10 } }, tree(ctx, place ? 40 : 74, s)), Spacer({ minLength: 4 }), words(ctx, s, 17), place && Spacer({ height: 6 }), place, Spacer({ minLength: 8 }), buttons(ctx, s, 32, { margin: { horizontal: -4, bottom: -4 } })); }
    if (f === "medium") return HStack({ ...root, spacing: 14 }, VStack({ align: "leading", spacing: 8, width: 124 }, tree(ctx, 124, s), city(ctx)),
      ZStack({ align: "topTrailing", ...FULL }, VStack({ align: "leading", spacing: 8, ...FULL, frameAlign: "topLeading" }, words(ctx, s, 20), second(alertLine(ctx), 13, LEFT), Spacer({ minLength: 0 }), buttons(ctx, s, 36, { margin: { horizontal: -4, bottom: -4 } })), refresh));
    const act = HStack({ spacing: 8 }, words(ctx, s, 20), buttons(ctx, s, 40, { width: 148, margin: { trailing: -4 } }));
    const top = (w, room) => ZStack({ align: "topTrailing", width: room, height: w / 1.6 }, HStack({ width: room }, tree(ctx, w, s), Spacer({ minLength: 0 })), f === "extraWide" ? null : HStack({ align: "top", spacing: 4 }, age(ctx), refresh));
    if (f === "large") return VStack({ ...root, align: "leading", spacing: 0 }, top(144, W - 40), Spacer({ height: 10 }), act, Spacer({ height: 10 }), VStack({ height: H - 40 - 158 }, week(ctx, Math.floor((H - 40 - 158 - 32) / 4))));
    if (f === "extraLarge") return VStack({ ...root, align: "leading", spacing: 0 }, top(208, W - 40), Spacer({ height: 12 }), act, Spacer({ height: 14 }), VStack({ height: H - 40 - 260 }, week(ctx, Math.floor((H - 40 - 260 - 32) / 6))), Spacer({ height: 14 }), month(ctx));
    const half = (W - 40 - 32) / 2;
    return HStack({ ...root, spacing: 32 }, VStack({ align: "leading", spacing: 0, width: half, maxHeight: "infinity" }, top(312, half), Spacer({ minLength: 8 }), act, Spacer({ minLength: 8 }), month(ctx)), ZStack({ align: "topTrailing", width: half, maxHeight: "infinity" }, week(ctx, Math.floor((H - 40 - 32) / 6), 32), refresh));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const s = soil(ctx); return s.state === "rest" ? Gauge({ value: s.left, min: 0, max: 1, valueLabel: sayDay(s.next, ctx.locale, { weekday: "short" }), label: "Soil", style: "circularCapacity" }) : VStack({ spacing: 0 }, Icon("plant", { font: 20, style: "fill" }), t(s.state === "check" ? "Check" : s.state === "water" ? "Water" : "Wait", 13, "semibold", { color: undefined })); },
    rectangular: ctx => { const s = soil(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, HStack({ spacing: 4 }, Icon("plant", { font: 14, style: "fill" }), Text("Bonsai", { font: 15, weight: "semibold" })), Text(HERO[s.state], { font: 15, lineLimit: 1 }), Text(s.state === "rest" ? "Check " + when(ctx, s) : s.state === "check" ? "Damp or dry?" : line(ctx, s), { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const s = soil(ctx); return Text(s.state === "rest" ? "Bonsai: check " + when(ctx, s) : s.state === "check" ? "Bonsai: check soil" : s.state === "water" ? "Bonsai: water now" : "Bonsai: soil is frozen"); },
  },
  control: ctx => { const s = soil(ctx); return { title: "Log watering", value: s.state === "rest" ? "Check " + when(ctx, s) : HERO[s.state], icon: "plant", action: "log", args: { kind: "water" } }; },
};
