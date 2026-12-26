import * as E from './engine.js';
import * as W from './weather.js';
import { season, YEAR, MONTHS, TASKS, MONTHLY, FIRST_WEEK } from './almanac.js';
import { PARTS, GUIDE, SIGNS } from './guide.js';
import * as Store from './store.js';
import { calendar } from './ics.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const em = (s) => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>');
const view = $('#view'), sheet = $('#sheet'), toastEl = $('#toast');
const inClaude = 'claude' in window;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let st = Store.load(), tab = 'today', tree = null, treeFailed = false, part = 0, monthSel = null, sealed = 0, justTicked = '', wxState = '', cloud = null, sampler = null;

/* ---------- saving ---------- */
let pushT;
function commit() { Store.save(st); if (cloud) { clearTimeout(pushT); pushT = setTimeout(pushCloud, 700); } }
async function pushCloud() { try { const { weather, ...d } = st; await cloud.set(JSON.parse(JSON.stringify(d))); } catch { /* the phone still has it */ } }
async function openCloud() {
  if (!inClaude) return;
  window.claude.use('sample').then((s) => { sampler = s; if (tab === 'today' && !st.weather) render(); }).catch(() => {});
  const db = await window.claude.use('db').catch(() => null); if (!db) return;
  const ref = db.doc('bonsai/diary');
  const pull = async () => { const s = await ref.get(); if (s.exists) { st = Store.tidy({ ...Store.merge(st, Store.tidy(s.data())), weather: st.weather }); Store.save(st); render(); } if (!s.metadata?.fromCache) cloud = ref; };
  try { await pull(); } catch { return; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pull().catch(() => {}); });
}
const setS = (o) => { Object.assign(st.settings, o, { at: Date.now() }); commit(); };
const now = () => Date.now();
const days = () => st.weather?.days || [];
const S = () => st.settings;

/* ---------- words and numbers ---------- */
const us = () => S().units === 'us';
const deg = (c) => `${Math.round(us() ? c * 1.8 + 32 : c)}°`;
const mm = (r) => (us() ? `${(r / 25.4).toFixed(r < 12.7 ? 2 : 1)} in` : `${Math.round(r)} mm`);
const fmt = (t, o) => new Intl.DateTimeFormat('en-US', o).format(t);
const longDay = (t) => fmt(t, { weekday: 'long', month: 'long', day: 'numeric' });
function when(t) {
  const d = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date(now()).setHours(0, 0, 0, 0)) / E.DAY);
  const part = new Date(t).getHours() < 14 ? 'morning' : 'evening';
  return d <= 0 ? `this ${part}` : d === 1 ? `tomorrow ${part}` : d < 7 ? `${fmt(t, { weekday: 'long' })} ${part}` : fmt(t, { month: 'long', day: 'numeric' });
}
const treeName = () => S().name || 'Your juniper';

const ICON = {
  clear: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
  partly: '<path d="M8.5 9.5a4 4 0 1 1 6.6 2.4"/><path d="M11 2.6v1.6M4 5.2l1.2 1.1M18 5.2l-1.2 1.1"/><path d="M7 20h9.5a3.5 3.5 0 0 0 .3-7A5 5 0 0 0 7.300 14 3 3 0 0 0 7 20z"/>',
  cloud: '<path d="M7 18.500h10a4 4 0 0 0 .4-8 6 6 0 0 0-11.500 1.200A3.500 3.500 0 0 0 7 18.500z"/>',
  fog: '<path d="M4 8h12M7 12h13M4 16h11"/>',
  rain: '<path d="M7 14.500h10a3.700 3.700 0 0 0 .4-7.400A5.600 5.600 0 0 0 6.600 8.200 3.200 3.200 0 0 0 7 14.500z"/><path d="m8.500 17.500-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3"/>',
  snow: '<path d="M7 14h10a3.700 3.700 0 0 0 .4-7.400A5.600 5.600 0 0 0 6.600 7.700 3.200 3.200 0 0 0 7 14z"/><path d="M8 18h.01M12 20h.01M16 18h.01M12 17h.01"/>',
  storm: '<path d="M7 14h10a3.700 3.700 0 0 0 .4-7.400A5.600 5.600 0 0 0 6.600 7.700 3.200 3.200 0 0 0 7 14z"/><path d="m12.500 14-2.500 4h4l-2.500 4"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
};
ICON.drizzle = ICON.rain;
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="24" height="24" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- the alcove ---------- */
const HILLS = '<svg viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--h1)" d="M0 62C28 50 44 30 74 28s44 28 72 30 42-34 76-36 52 26 78 34v64H0z"/><path fill="var(--h2)" d="M0 92c36-6 58-22 96-20s62 22 104 18 66-20 100-14v44H0z"/></svg>';
function hourOf() {
  const d = days().find((x) => x.date === E.isoDay(now())), h = new Date().getHours() + new Date().getMinutes() / 60;
  const hr = (s, f) => { const m = /T(\d\d):(\d\d)/.exec(s || ''); return m ? +m[1] + m[2] / 60 : f; };
  const up = hr(d?.sunrise, 6.75), dn = hr(d?.sunset, 18);
  return h < up - .5 || h > dn + .6 ? 'night' : h < up + .8 || h > dn - .9 ? 'dusk' : 'day';
}
function alcove(cls = '') {
  const w = st.weather?.now, sky = W.SKY(w?.code)[0];
  return `<div class="toko ${cls}"><div class="window" data-sky="${sky}" data-hour="${hourOf()}"><div class="orb"></div>${HILLS}<i></i></div><div id="stage" role="img" aria-label="A 3D model of your juniper. Drag to turn it.">${tree ? '' : '<img src="icons/tree.webp" alt="">'}</div>`;
}
async function mountTree() {
  const host = $('#stage'); if (!host) return;
  if (tree) tree.moveTo(host);
  else if (!treeFailed) {
    try { const m = await import('./tree3d.js'); if (!tree) tree = m.createTree($('#stage') || host, { still: calm }); else tree.moveTo($('#stage')); }
    catch (e) { treeFailed = true; console.warn('3D is not available', e); }
  }
  if (treeFailed) return; // the still picture stays
  $('#stage img')?.remove();
  dress();
}
function dress() {
  if (!tree) return;
  const v = E.verdict(S(), st.log, days(), now()), w = st.weather?.now, h = hourOf();
  tree.setSoil(v.level ?? .6);
  tree.setWind(Math.min(1, .12 + (w?.gust || 8) / 70));
  tree.setLight({ day: h === 'night' ? 0 : 1, warm: h === 'dusk' ? .9 : .25, cloud: (w?.cloud ?? 20) / 100 });
  tree.setFree(tab === 'learn');
  if (tab === 'learn') lookAtPart(); else tree.look({ yaw: -.2, pitch: .4, dist: 37, target: [0, 4.05, 0] });
}

/* ---------- Today ---------- */
function verdictCopy(v) {
  const much = E.amount(S()).text;
  if (v.state === 'unknown') return ['Start with the soil', `Push a wooden chopstick two inches into the soil near the rim. Wait ten minutes, pull it out, and tell me what you find.`];
  if (v.hold === 'frozen') return ['Wait for the thaw', 'It’s due for water, but frozen roots can’t drink. Water at midday once it’s above freezing.'];
  if (v.hold === 'rain') return ['Let the rain do it', 'Enough rain is due today to water it for you. Check the soil once it passes.'];
  const last = st.log.filter((e) => ['water', 'damp', 'dry', 'repot'].includes(e.type)).at(-1);
  if (last?.type === 'dry' && now() - last.t < 18 * E.HOUR) return ['Water it now', `You found it dry. Give it ${much} in two slow rounds, five minutes apart, until water runs out below.`];
  if (v.state === 'water') return ['It’s probably thirsty', `Check the soil first. If the top inch is dry, give it ${much} in two slow rounds, until water runs out below.`];
  if (v.state === 'check') return ['Check the soil today', `If the top inch is dry, give it ${much} in two slow rounds. If it’s still damp and cool, wait.`];
  return ['Leave it be', `The soil should still be damp. Check it again ${when(v.nextCheck)}.`];
}
const GAUGE = (l) => (l == null ? 'Not measured yet' : l > .85 ? 'Soaked' : l > E.CHECK_AT ? 'Damp' : l > E.WATER_AT ? 'Drying' : 'Dry');

function taskList(items, prefix) {
  return `<ul class="tasks">${items.map((x) => { const k = `${prefix}:${x.id}`, d = st.done[k] > 0; return `<li class="${d ? 'done' : ''}"><button class="tick ${justTicked === k ? 'now' : ''}" lang="ja" data-act="tick" data-k="${k}" aria-pressed="${d}" aria-label="${esc(x.title)}: ${d ? 'done' : 'not done'}">済</button><div><h3>${esc(x.title)}</h3><p>${esc(x.why)}</p></div></li>`; }).join('')}</ul>`;
}
const monthKey = () => E.isoDay(now()).slice(0, 7);

function todayAlerts() {
  const d = days().find((x) => x.date === E.isoDay(now())), a = d ? E.alerts(S(), d) : [];
  if (st.weather?.aqi > 100) a.push({ sev: 2, title: 'Smoky or dusty air', body: `Air quality is ${Math.round(st.weather.aqi)}. Once it clears, rinse the needles with plain water early in the morning.` });
  return a;
}
function week(v) {
  const t0 = E.isoDay(now()), list = days().filter((d) => d.date >= t0).slice(0, 7);
  if (!list.length) return '';
  const lo = Math.min(...list.map((d) => d.lo)), hi = Math.max(...list.map((d) => d.hi)), sp = Math.max(1, hi - lo), chk = E.isoDay(Math.max(v.nextCheck, now()));
  const told = new Set(todayAlerts().map((a) => a.kind)); // explain each kind of weather once, then just name it
  return `<ul class="week">${list.map((d) => {
    const al = d.date === t0 ? [] : E.alerts(S(), d), [sk, name] = W.SKY(d.code), c = d.date === chk;
    const say = [c ? `<p class="drop">Soil check${v.state === 'rest' ? ' due' : ''}</p>` : '', d.rain >= 1 ? `<p class="soft">${mm(d.rain)} of rain</p>` : '', ...al.filter((a) => !(a.kind === 'raincover' && told.has(a.kind))).map((a) => { const seen = told.has(a.kind); told.add(a.kind); return `<p><b>${a.title}${seen ? '' : '.'}</b>${seen ? '' : ` ${esc(a.body)}`}</p>`; })].join('');
    return `<li><div class="row"><span>${d.date === t0 ? 'Today' : fmt(E.parseDay(d.date), { weekday: 'short' })}</span><span title="${name}" role="img" aria-label="${name}">${icon(sk)}</span><span class="num lo">${deg(d.lo)}</span><span class="range" style="--l:${((d.lo - lo) / sp * 100).toFixed(1)}%;--r:${((hi - d.hi) / sp * 100).toFixed(1)}%"><i></i></span><span class="num">${deg(d.hi)}</span></div>${say ? `<div class="say">${say}</div>` : ''}</li>`;
  }).join('')}</ul>`;
}
function today() {
  const v = E.verdict(S(), st.log, days(), now()), [h, p] = verdictCopy(v), k = season(now()), w = st.weather?.now;
  const fw = FIRST_WEEK.filter((x) => !(st.done[`fw:${x.id}`] > 0)), m = E.careMonth(S(), now());
  const hasPlace = st.weather || S().place;
  return `${alcove()}
    <div class="sky">${w ? `<b class="num">${deg(w.temp)}</b><span class="small">${W.SKY(w.code)[1]}<br>${esc(S().place.split(',')[0])}</span>` : `<b>${esc(S().name || 'Bonsai')}</b>`}</div>
    <button class="gear" data-act="settings" aria-label="Settings">${icon('gear')}</button>
    <a class="ko" href="#almanac" aria-label="Season: ${esc(k.text)}. Open the almanac"><b lang="ja">${k.kanji}</b><span>${esc(k.text)}</span></a>
  </div>
  <section class="verdict">
    <h1>${h}</h1>${now() - sealed < 4000 ? '<div class="seal" lang="ja" aria-hidden="true">済</div>' : ''}
    <p>${esc(p)}</p>
    <div class="stick" role="img" aria-label="Estimated moisture: ${GAUGE(v.level)}"><span style="--lv:${v.level ?? 0}"></span></div>
    <div class="scale"><span>${GAUGE(v.level)}</span><span>${v.level == null ? '' : st.weather ? 'Estimated from your weather' : 'Estimated from the season'}</span></div>
    <div class="acts">${v.state === 'unknown'
    ? '<button class="btn" data-act="log" data-type="damp">It’s damp</button><button class="btn" data-act="log" data-type="dry">It’s dry</button><button class="btn fill wide" data-act="log" data-type="water">I just watered it</button>'
    : '<button class="btn fill wide" data-act="log" data-type="water">I watered it</button><button class="btn" data-act="log" data-type="damp">Soil is damp</button><button class="btn" data-act="log" data-type="dry">Soil is dry</button>'}</div>
    ${todayAlerts().map((a) => `<div class="warn" data-sev="${a.sev}"><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p></div>`).join('')}
  </section>
  <section><h2>${hasPlace ? 'The week ahead' : 'Where does it live?'}</h2>${st.weather ? (S().exposed == null ? coverAsk() : '') + week(v) + wxNote() : placeForm()}</section>
  ${fw.length ? `<section><h2>Its first week with you</h2><p class="soft" style="margin-bottom:12px">Eight small things, most important first. Tap the circle to stamp each one done.</p>${taskList(FIRST_WEEK, 'fw')}</section>` : `<section><h2>This ${esc(MONTHS[new Date(now()).getMonth()])}</h2><p class="soft" style="margin-bottom:12px">${esc(TASKS[m].mood)}</p>${taskList([...TASKS[m].do, ...MONTHLY], monthKey())}</section>`}
  ${homeTip()}`;
}
const coverAsk = () => '<div class="warn" style="margin:0 0 16px"><h3>Does rain reach the pot?</h3><p>It changes how I read the forecast.</p><div class="acts"><button class="btn" data-act="cover" data-v="1">Yes, open sky</button><button class="btn" data-act="cover" data-v="0">No, it’s covered</button></div></div>';
const homeTip = () => (inClaude || navigator.standalone || matchMedia('(display-mode: standalone)').matches || !/iPhone|iPad/.test(navigator.userAgent) ? '' : '<section><h2>Keep it on your Home Screen</h2><p>In Safari, tap the Share button, then “Add to Home Screen”. It opens full screen, works without a signal, and your diary is safer there.</p></section>');
function wxNote() {
  const w = st.weather, mins = Math.round((now() - w.at) / 60e3), old = mins > 60 * 20;
  const by = { 'open-meteo': 'Open-Meteo', 'met.no': 'MET Norway', claude: 'a web search by Claude' }[w.source];
  return `<p class="small soft" style="margin-top:10px">${old ? 'This forecast is getting old. ' : ''}Updated ${mins < 2 ? 'just now' : mins < 90 ? `${mins} minutes ago` : `${Math.round(mins / 60)} hours ago`} from ${by}. <button data-act="refresh" style="text-decoration:underline;min-height:32px">Update</button> ${esc(wxState)}</p>`;
}
const placeForm = () => `<p>I’ll turn your local weather into what to do for the tree.</p>
  <form class="place" data-form="place"><input id="place-q" name="q" aria-label="City or ZIP code" placeholder="City or ZIP code" autocomplete="postal-code" value="${esc(S().place)}" required><button class="btn fill">Find</button></form>
  ${inClaude ? '' : '<button class="btn wide" style="width:100%;margin-top:10px" data-act="locate">Use my location</button>'}
  <div class="results" id="results"></div><p class="small soft" id="place-msg" role="status">${esc(wxState)}</p>`;

/* ---------- Learn ---------- */
function learn() {
  const p = PARTS[part];
  return `${alcove('study')}${PARTS.map((x, i) => `<button class="dot" data-act="part" data-i="${i}" aria-pressed="${i === part}" aria-label="${x.name}"></button>`).join('')}</div>
  <div class="chips">${PARTS.map((x, i) => `<button data-act="part" data-i="${i}" aria-pressed="${i === part}">${x.name}</button>`).join('')}</div>
  <section style="padding-top:12px"><h1>${p.name}</h1><p style="margin-top:8px">${esc(p.text)}</p></section>
  <section><h2>What is it telling me?</h2>${SIGNS.map((x) => `<details class="fold"><summary>${esc(x.sign)}</summary><div class="in"><dl><dt>Likely cause</dt><dd>${esc(x.cause)}</dd><dt>How to tell</dt><dd>${esc(x.check)}</dd><dt>What to do</dt><dd>${esc(x.act)}</dd></dl></div></details>`).join('')}</section>
  <section><h2>The basics</h2>${GUIDE.map((g) => `<details class="fold" id="g-${g.id}"><summary>${esc(g.title)}</summary><div class="in">${g.body.map((b) => `<p>${em(b)}</p>`).join('')}</div></details>`).join('')}</section>`;
}
function lookAtPart() { const p = PARTS[part]; tree?.look(p.view); }
function placeDots() {
  if (tab !== 'learn' || !tree) return;
  document.querySelectorAll('.dot').forEach((d, i) => { const [x, y] = tree.project(PARTS[i].at); d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; });
}

/* ---------- Almanac ---------- */
function almanac() {
  const k = season(now()), cur = E.careMonth(S(), now()), off = S().lat < 0 ? 6 : 0, sel = monthSel ?? cur, cal = (i) => (i + 12 - off) % 12;
  const cool = E.coolNights(days(), now()), hist = days().filter((d) => d.date < E.isoDay(now())).length, wintry = [10, 11, 0, 1].includes(cur);
  return `<div class="term"><div class="v" lang="ja">${k.sekki.kanji}</div><div><h1>${esc(k.sekki.en)}</h1><p>${k.sekki.romaji}. Until ${fmt(k.end, { month: 'long', day: 'numeric' })}, the old almanac says: ${esc(k.text.toLowerCase().replace(/^(paulownia|tachibana|maple)/, (s) => s))}.</p></div></div>
  <section><p>Japanese farmers split the year into 72 short seasons, about five days each. Your tree keeps the same kind of calendar.</p></section>
  <section><h2>The tree’s year</h2><div class="year"><div class="r"><span></span>${MONTHS.map((_, i) => { const c = (i + off) % 12; return `<button data-act="month" data-i="${c}" class="${c === sel ? 'on' : ''}" aria-pressed="${c === sel}" aria-label="${MONTHS[i]}">${MONTHS[i][0]}</button>`; }).join('')}</div>
  ${YEAR.map((r) => `<div class="r"><span>${r.name}</span>${MONTHS.map((_, i) => { const c = (i + off) % 12, n = r.v[c]; return `<span class="${c === sel ? 'on' : ''}">${n ? `<i style="--z:${[0, 5, 10, 16][n]}px"></i>` : ''}</span>`; }).join('')}</div>`).join('')}</div>
  <p class="small soft" style="margin-top:8px">Bigger dots mean more. Tap a month to read about it.</p></section>
  <section><h2>${MONTHS[cal(sel)]}</h2><p style="margin-bottom:6px">${esc(TASKS[sel].mood)}</p><dl class="say6 small">${YEAR.map((r) => `<dt class="soft">${r.name}</dt><dd>${r.say[r.v[sel]]}</dd>`).join('')}</dl>
  <div style="margin-top:14px">${sel === cur ? taskList(TASKS[sel].do, monthKey()) : `<ul class="tasks">${TASKS[sel].do.map((x) => `<li style="grid-template-columns:1fr"><div><h3>${esc(x.title)}</h3><p>${esc(x.why)}</p></div></li>`).join('')}</ul>`}</div></section>
  ${wintry && hist >= 14 ? `<section><h2>Winter rest</h2><p>${cool} of the last ${Math.min(30, hist)} nights dropped below ${us() ? '50°F' : '10°C'}. ${cool >= 20 ? 'That’s proper rest.' : cool >= 8 ? 'That’s some rest. Keep it in your coolest bright spot.' : 'That’s very little. Find it the coldest bright spot you have.'}</p></section>` : ''}
  <section><h2>Put it in your calendar</h2><p>This app can’t send alerts by itself. Add soil checks and seasonal jobs to your calendar, and your phone will remind you.</p><button class="btn fill" style="width:100%;margin-top:14px" data-act="ics">Add reminders to Calendar</button></section>`;
}

/* ---------- Journal ---------- */
const KIND = { water: 'Watered', damp: 'Checked, still damp', dry: 'Checked, dry', note: 'Note', photo: 'Photo', repot: 'Repotted', feed: 'Fed', trim: 'Trimmed' };
function journal() {
  const L = [...st.log].reverse(), ph = st.log.filter((e) => e.type === 'photo'), t = E.isoDay(now());
  const n = st.log.filter((e) => e.type === 'water').length, since = Math.max(1, Math.round((now() - st.born) / E.DAY) + 1);
  return `<div class="term" style="grid-template-columns:1fr"><div><h1>${esc(treeName())}</h1><p>Day ${since} together. Watered ${n} ${n === 1 ? 'time' : 'times'}.</p></div></div>
  <section><div class="acts" style="margin-top:0"><button class="btn fill" data-act="photo">Add a photo</button><button class="btn" data-act="note">Write a note</button></div><input type="file" id="file" accept="image/*" hidden></section>
  ${ph.length > 1 ? `<section><h2>Then and now</h2><div class="cmp"><img data-photo="${ph[0].id}" alt="First photo"><img data-photo="${ph.at(-1).id}" alt="Latest photo"></div><input type="range" id="cmp" min="0" max="100" value="50" aria-label="Slide between the first and latest photo"><div class="scale"><span>${fmt(ph[0].t, { month: 'short', day: 'numeric', year: 'numeric' })}</span><span>${fmt(ph.at(-1).t, { month: 'short', day: 'numeric', year: 'numeric' })}</span></div></section>` : ''}
  <section><h2>Going away?</h2><p>Give me the dates and I’ll work out when someone needs to check the soil, and write them a note.</p>
    <form data-form="trip" style="margin-top:14px"><div class="two"><label>Leaving<input type="date" id="trip-a" name="a" min="${t}" required></label><label>Back<input type="date" id="trip-b" name="b" min="${t}" required></label></div><button class="btn" style="width:100%;margin-top:10px">Plan it</button></form><div id="trip-out"></div></section>
  <section><h2>Diary</h2>${L.length ? `<ul class="log">${L.slice(0, 120).map((e) => `<li><div><b>${KIND[e.type]}</b><br><span class="small soft">${fmt(e.t, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span></div><button class="del" data-act="del" data-id="${esc(e.id)}" aria-label="Delete this entry">Delete</button>${e.text ? `<p style="grid-column:1/-1;white-space:pre-wrap">${esc(e.text)}</p>` : ''}${e.type === 'photo' ? `<img data-photo="${esc(e.id)}" alt="Your tree on ${longDay(e.t)}" loading="lazy">` : ''}</li>`).join('')}</ul>` : '<p class="soft">Nothing yet. A first photo is a good way to begin.</p>'}</section>`;
}
const urls = new Map();
async function fillPhotos() {
  for (const img of document.querySelectorAll('img[data-photo]')) {
    const id = img.dataset.photo;
    try { if (!urls.has(id)) { const b = await Store.photos.get(id); if (!b) { img.alt = 'This photo is on another device'; continue; } urls.set(id, URL.createObjectURL(b)); } img.src = urls.get(id); } catch { img.alt = 'This photo could not be opened'; }
  }
}

/* ---------- settings ---------- */
function openSheet(title, body) {
  sheet.innerHTML = `<div class="head"><h2 id="sheet-title">${title}</h2><button data-act="close">Done</button></div><div class="body">${body}</div>`;
  if (!sheet.open) sheet.showModal();
}
function settings() {
  const s = S(), u = us(), sz = (x) => (u ? x : Math.round(x * 25.4) / 10), opt = (v, l, c) => `<option value="${v}" ${v === c ? 'selected' : ''}>${l}</option>`;
  openSheet('Settings', `
    <label>Its name<input id="s-name" data-set="name" maxlength="40" value="${esc(s.name)}" placeholder="Many bonsai are given one"></label>
    <div><h3>Location</h3>${placeForm()}</div>
    <label>Does rain reach the pot?<select id="s-exp" data-set="exposed">${opt('0', 'No, it’s under a roof or cover', s.exposed ? '1' : '0')}${opt('1', 'Yes, it’s in the open', s.exposed ? '1' : '0')}</select></label>
    <label>Soil<select id="s-soil" data-set="soil">${Object.entries(E.SOILS).map(([k, v]) => opt(k, v.label, s.soil)).join('')}</select></label>
    <div class="two"><label>Pot width, ${u ? 'inches' : 'cm'}<input id="s-w" data-set="potW" inputmode="decimal" value="${sz(s.potW)}"></label><label>Pot height, ${u ? 'inches' : 'cm'}<input id="s-h" data-set="potH" inputmode="decimal" value="${sz(s.potH)}"></label></div>
    <p class="small soft">I guessed these from your photos. Measure the pot to get a better water amount. One full watering is ${E.amount(s).text}.</p>
    <label>Units<select id="s-units" data-set="units">${opt('us', 'Fahrenheit, inches', s.units)}${opt('metric', 'Celsius, millimeters', s.units)}</select></label>
    <div><h3>Backup</h3><p class="small soft" style="margin:4px 0 10px">Your diary is kept ${inClaude ? 'with this private page' : 'only on this phone'}. Copy it somewhere safe now and then. Photos aren’t included.</p>
    <div class="two"><button class="btn" data-act="backup">Copy backup</button><button class="btn" data-act="restore-open">Restore</button></div><div id="restore"></div></div>
    <p class="small soft">${s.factor === 1 ? 'The drying estimate hasn’t been corrected yet. Every soil check teaches it.' : `From your soil checks, this pot dries ${Math.round(Math.abs(s.factor - 1) * 100)}% ${s.factor > 1 ? 'faster' : 'slower'} than I first guessed.`}</p>
    <p class="small soft">Weather from Open-Meteo and MET Norway. Care advice is general guidance for junipers, and a local bonsai club beats any app.</p>`);
}

/* ---------- actions ---------- */
let toastT;
function toast(msg, undo) {
  toastEl.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`; toastEl.classList.add('on');
  if (undo) $('button', toastEl).onclick = () => { undo(); toastEl.classList.remove('on'); };
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), undo ? 7000 : 3500);
}
function add(type, extra = {}) { const e = { id: Store.uid(), type, t: now(), ...extra }; st.log.push(e); return e; }
function drop(id) { st.log = st.log.filter((e) => e.id !== id); st.gone[id] = now(); }

const ACT = {
  log({ type }) {
    const f0 = S().factor;
    if (type !== 'water') { const f = E.learn(S(), st.log, days(), type, now()); if (f !== f0) S().factor = f, S().at = now(); }
    const e = add(type); if (type === 'water') { sealed = now(); setTimeout(() => $('.seal')?.remove(), 4200); }
    commit(); render(true); dress();
    toast(type === 'water' ? 'Watering saved' : type === 'damp' ? 'Good, leave it be' : 'Then it needs water now', () => { drop(e.id); S().factor = f0; sealed = 0; commit(); render(true); dress(); });
  },
  tick({ k }) { const d = !(st.done[k] > 0); st.done[k] = d ? now() : -now(); justTicked = d ? k : ''; commit(); render(true); $(`[data-k="${k}"]`)?.focus({ preventScroll: true }); justTicked = ''; },
  part({ i }) { part = +i; render(true); },
  month({ i }) { monthSel = +i; render(true); },
  settings, close() { sheet.close(); },
  cover({ v }) { setS({ exposed: v === '1' }); render(true); },
  refresh() { refresh(true); },
  photo() { $('#file').click(); },
  note() { openSheet('Write a note', `<form data-form="note" style="display:grid;gap:12px"><textarea id="note-text" name="text" aria-label="Note" placeholder="New growth, a trim, something odd…" required></textarea><label>Kind<select id="note-kind" name="kind"><option value="note">Note</option><option value="trim">Trimmed</option><option value="feed">Fed</option><option value="repot">Repotted</option></select></label><button class="btn fill">Save note</button></form>`); },
  del({ id }) { const e = st.log.find((x) => x.id === id); if (!e) return; drop(id); commit(); render(true); toast('Entry deleted', () => { delete st.gone[id]; st.log.push(e); st.log.sort((a, b) => a.t - b.t); commit(); render(true); }); },
  locate() {
    const m = $('#place-msg'); if (m) m.textContent = 'Asking your phone…';
    navigator.geolocation?.getCurrentPosition((p) => { setPlace({ lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100, name: 'Your garden', region: '' }); },
      () => { if (m) m.textContent = 'Your phone didn’t share its location. Type a city or ZIP code instead.'; }, { maximumAge: 6e5, timeout: 12000 });
  },
  pick({ i }) { setPlace(found[+i]); },
  async backup() { const { weather, ...d } = st; await copy(JSON.stringify(d)) ? toast('Backup copied') : toast('Copying was blocked'); },
  'restore-open'() { $('#restore').innerHTML = '<form data-form="restore" style="display:grid;gap:10px;margin-top:12px"><textarea id="restore-text" name="text" aria-label="Paste your backup" placeholder="Paste your backup here" required></textarea><button class="btn fill">Restore from this</button></form>'; },
  async ics() { await saveFile('bonsai-reminders.ics', calendar(reminders()), 'text/calendar'); },
  async sitter() { const t = $('#sitter').textContent; if (navigator.share && !inClaude) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } } await copy(t) ? toast('Note copied') : toast('Copying was blocked'); },
};
let found = [];
async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
async function saveFile(name, data, type) {
  const file = new File([data], name, { type });
  if (inClaude) { const d = await window.claude.use('downloads').catch(() => null); if (!d) return toast('Saving files isn’t available here'); try { await d.save({ filename: name, data: file }); } catch { toast('The file wasn’t saved'); } return; }
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
function reminders() {
  const out = [], s = S(), base = new Date(now()); let log = st.log, t = now();
  for (let i = 0; i < 40; i++) {
    const v = E.verdict(s, log, days(), t); let at = new Date(Math.max(v.nextCheck, t)); at.setHours(8, 0, 0, 0); if (at.getTime() <= t) at = new Date(E.addDays(at.getTime(), 1));
    t = at.getTime(); if (t > now() + 90 * E.DAY) break;
    out.push({ id: `soil-${E.isoDay(t)}`, t, title: 'Check the bonsai’s soil', text: `Push a chopstick two inches in. If it comes out dry, give ${E.amount(s).text} in two slow rounds.` });
    log = [{ id: 'x', type: 'water', t }];
  }
  for (let i = 1; i <= 12; i++) { const d = new Date(base.getFullYear(), base.getMonth() + i, 1, 9), m = E.careMonth(s, d.getTime()); out.push({ id: `month-${E.isoDay(d.getTime())}`, t: d.getTime(), title: `Bonsai: ${TASKS[m].do[0].title}`, text: `${TASKS[m].mood}\n${TASKS[m].do.map((x) => `- ${x.title}. ${x.why}`).join('\n')}\n- ${MONTHLY[0].title}. ${MONTHLY[0].why}` }); }
  return out;
}
function tripOut(a, b) {
  const r = E.trip(S(), st.log, days(), a, b, now()), el = $('#trip-out');
  if (!r) { el.innerHTML = '<p style="margin-top:12px">The return date is before you leave. Check the dates.</p>'; return; }
  const list = r.checkOn.map((d) => longDay(E.parseDay(d))), much = E.amount(S()).text;
  const note = `Hello! Thank you for looking after ${S().name || 'my juniper bonsai'}.\n\n${list.length ? `Please check it on:\n${list.map((x) => `- ${x}`).join('\n')}` : 'It shouldn’t need water while I’m away, but please look in on it if you can.'}\n\nPush a wooden chopstick two inches into the soil near the rim and wait ten minutes. If it comes out damp, leave it. If it’s dry, pour ${much} slowly over the soil, wait five minutes, and pour the same again. Water should run out of the bottom.\n\nPlease keep it outside. If it goes above ${us() ? '90°F' : '32°C'}, move it to the shade. If it’s very windy, set it on the ground by the wall.`;
  el.innerHTML = `<p style="margin-top:14px">${list.length ? `Soak it as you leave. Someone should check the soil on <b>${esc(list.join(', '))}</b>, and water if it’s dry.` : `Soak it as you leave. It should be fine for ${r.nights} ${r.nights === 1 ? 'night' : 'nights'}.`}${r.guessed ? ' Part of your trip is past the forecast, so I used typical weather. Check again just before you go.' : ''}</p><div class="warn"><p id="sitter" style="white-space:pre-wrap">${esc(note)}</p></div><button class="btn fill" style="width:100%;margin-top:10px" data-act="sitter">${navigator.share && !inClaude ? 'Send this note' : 'Copy this note'}</button>`;
}

const FORM = {
  async place(f) {
    const q = f.get('q').trim(), m = $('#place-msg'), out = $('#results'); if (!q) return;
    m.textContent = 'Looking…'; out.innerHTML = '';
    try { found = await W.findPlace(q); m.textContent = found.length ? '' : 'No match. Try the nearest larger city.'; out.innerHTML = found.map((p, i) => `<button data-act="pick" data-i="${i}">${esc(p.name)} <span class="soft">${esc(p.region)}</span></button>`).join(''); }
    catch { if (inClaude) { setS({ place: q, lat: null, lon: null }); refresh(true); } else m.textContent = 'Couldn’t reach the weather service. Check your connection and try again.'; }
  },
  note(f) { const e = add(f.get('kind'), { text: f.get('text').trim() }); commit(); sheet.close(); render(true); toast('Note saved', () => { drop(e.id); commit(); render(true); }); },
  trip(f) { tripOut(f.get('a'), f.get('b')); },
  restore(f) { let r; try { r = JSON.parse(f.get('text')); if (!r?.settings || !Array.isArray(r.log)) throw 0; } catch { toast('That isn’t a complete backup'); return; } st = Store.tidy({ ...Store.merge(st, Store.tidy(r)), weather: st.weather }); commit(); sheet.close(); render(); toast('Diary restored'); },
};
function setPlace(p) { setS({ lat: p.lat, lon: p.lon, place: [p.name, p.region].filter(Boolean).join(', ') }); st.weather = null; if (sheet.open) sheet.close(); render(true); refresh(true); }

/* ---------- weather ---------- */
let busy = false;
async function refresh(force) {
  const s = S(); if (busy || (s.lat == null && !s.place)) return;
  if (!force && st.weather && now() - st.weather.at < 45 * 60e3) return;
  busy = true; wxState = 'Updating…'; render(true);
  try {
    let w;
    try { if (s.lat == null) throw new Error('no coordinates'); w = await W.forecast(s); }
    catch (e) {
      if (!inClaude || !force) throw e;
      sampler ||= await window.claude.use('sample').catch(() => null); if (!sampler) throw e;
      wxState = 'Claude is looking up your forecast…'; render(true);
      w = await W.forecastFromClaude(sampler, s.place); if (w.lat != null) { s.lat = w.lat; s.lon = w.lon ?? null; s.at = now(); }
    }
    w.days = W.mergeDays(st.weather?.days, w.days, E.isoDay(E.addDays(now(), -45))); st.weather = w; wxState = ''; commit();
  } catch { wxState = 'Couldn’t get the forecast. I’ll use typical weather for the season until it’s back.'; }
  busy = false; render(true); dress();
}

/* ---------- routing ---------- */
const VIEWS = { today, learn, almanac, journal };
function render(keep) {
  const y = scrollY, open = [...document.querySelectorAll('details[open]')].map((d) => $('summary', d).textContent), typed = $('#place-q')?.value, chipsX = $('.chips')?.scrollLeft;
  const host = tree && $('#stage'); if (host) tree.el.remove();
  view.innerHTML = VIEWS[tab]();
  for (const a of document.querySelectorAll('#tabs a')) a.hash === `#${tab}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (keep) { document.querySelectorAll('details').forEach((d) => { if (open.includes($('summary', d).textContent)) d.open = true; }); if (typed && $('#place-q')) $('#place-q').value = typed; if (chipsX && $('.chips')) $('.chips').scrollLeft = chipsX; scrollTo(0, y); }
  mountTree().then(() => { if (tree && !tree.hooked) { tree.hooked = true; tree.onFrame(placeDots); } });
  if (tab === 'journal') fillPhotos();
}
function route() { const h = location.hash.slice(1); const next = VIEWS[h] ? h : 'today'; if (next !== tab) monthSel = null; tab = next; render(); scrollTo(0, 0); }

document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act]?.(b.dataset); else if (e.target === sheet) sheet.close(); });
document.addEventListener('submit', (e) => { const f = e.target.dataset.form; if (f) { e.preventDefault(); FORM[f](new FormData(e.target)); } });
document.addEventListener('input', (e) => { if (e.target.id === 'cmp') $('.cmp').style.setProperty('--x', `${e.target.value}%`); });
document.addEventListener('change', async (e) => {
  const el = e.target, k = el.dataset.set;
  if (k) {
    if (k === 'potW' || k === 'potH') { const n = parseFloat(el.value.replace(',', '.')) / (us() ? 1 : 2.54), [a, b] = k === 'potW' ? [2, 40] : [1, 30]; if (!(n >= a && n <= b)) { toast('That size doesn’t look right'); settings(); return; } setS({ [k]: n }); }
    else setS({ [k]: k === 'exposed' ? el.value === '1' : el.value.trim() });
    if (k === 'units' || k.startsWith('pot')) settings();
    render(true);
  } else if (el.id === 'file' && el.files[0]) {
    try { const b = await Store.shrink(el.files[0]), id = Store.uid(); await Store.photos.put(id, b); st.log.push({ id, type: 'photo', t: now() }); st.done[`${monthKey()}:photo`] = now(); st.done['fw:photo1'] ||= now(); commit(); render(true); toast('Photo saved'); }
    catch { toast('That photo couldn’t be saved'); }
  }
});
addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(true); refresh(); } });

route(); refresh(); openCloud();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && !inClaude && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
