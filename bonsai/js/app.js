import * as E from './engine.js';
import * as W from './weather.js';
import * as T from './today.js';
import { MONTHS, TASKS, MONTHLY } from './almanac.js';
import { PARTS, GUIDE } from './guide.js';
import { LESSONS, WEATHER, SYMPTOMS, checkCards, waterCards } from './steps.js';
import { pic } from './pictures.js';
import * as Store from './store.js';
import { calendar } from './ics.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const em = (s) => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>');
const view = $('#view'), sheet = $('#sheet'), toastEl = $('#toast');
const inClaude = 'claude' in window;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let st = Store.load(), tab = 'home', arg = '', tree = null, treeFailed = false, part = 0, wxState = '', cloud = null, sampler = null;

/* ---------- saving ---------- */
let pushT;
function commit() { Store.save(st); if (cloud) { clearTimeout(pushT); pushT = setTimeout(pushCloud, 700); } }
async function pushCloud() { try { const { weather, ...d } = st; await cloud.set(JSON.parse(JSON.stringify(d))); } catch { /* the phone still has it */ } }
async function openCloud() {
  if (!inClaude) return;
  window.claude.use('sample').then((s) => { sampler = s; if (tab === 'home' && !st.weather) render(); }).catch(() => {});
  const db = await window.claude.use('db').catch(() => null); if (!db) return;
  const ref = db.doc('bonsai/diary');
  const pull = async () => { const s = await ref.get(); if (s.exists) { st = Store.tidy({ ...Store.merge(st, Store.tidy(s.data())), weather: st.weather }); Store.save(st); render(true); } if (!s.metadata?.fromCache) cloud = ref; };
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
const fmt = (t, o) => new Intl.DateTimeFormat('en-US', o).format(t);
const longDay = (t) => fmt(t, { weekday: 'long', month: 'long', day: 'numeric' });
function when(t) {
  const d = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date(now()).setHours(0, 0, 0, 0)) / E.DAY);
  const part = new Date(t).getHours() < 14 ? 'morning' : 'evening';
  return d <= 0 ? `this ${part}` : d === 1 ? `tomorrow ${part}` : d < 7 ? `${fmt(t, { weekday: 'long' })} ${part}` : fmt(t, { month: 'long', day: 'numeric' });
}

const CHEV = '<svg class="chev" viewBox="0 0 12 20" width="9" height="15" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 2 8 8-8 8"/></svg>';
const btn = (act, text, cls = 'fill', data = '') => `<button class="btn ${cls}" data-act="${act}" ${data}>${text}</button>`;
const link = (hash, text, cls = '') => `<a class="btn ${cls}" href="#${hash}">${text}</a>`;
const row = (href, title, sub = '') => `<a class="row" href="#${href}"><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${CHEV}</a>`;
const top = (title, inner = '') => `<header class="bar"><button data-act="back">${CHEV}Back</button>${inner}</header>${title ? `<div class="pad"><h1 tabindex="-1">${title}</h1></div>` : ''}`;

/* ---------- the tree before one sun: red when it needs you ---------- */
function hourOf() {
  const d = days().find((x) => x.date === E.isoDay(now())), h = new Date().getHours() + new Date().getMinutes() / 60;
  const hr = (s, f) => { const m = /T(\d\d):(\d\d)/.exec(s || ''); return m ? +m[1] + m[2] / 60 : f; };
  const up = hr(d?.sunrise, 6.75), dn = hr(d?.sunset, 18);
  return h < up - .5 || h > dn + .6 ? 'night' : h < up + .8 || h > dn - .9 ? 'dusk' : 'day';
}
const alcove = (cls = '') => `<div class="toko ${cls}"><div class="sun"></div><div id="stage" role="img" aria-label="A 3D model of your juniper. Drag to turn it.">${tree ? '' : '<img src="icons/tree.webp" alt="">'}</div>`;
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
  const w = st.weather?.now, h = hourOf(), f = plan().found;
  tree.setSoil(f === 'dry' ? .1 : f ? .85 : .6);
  tree.setWind(Math.min(1, .12 + (w?.gust || 8) / 70));
  tree.setLight({ day: h === 'night' ? 0 : 1, warm: h === 'dusk' ? .9 : .25, cloud: (w?.cloud ?? 20) / 100 });
  tree.setFree(tab === 'parts');
  if (tab === 'parts') lookAtPart(); else tree.look({ yaw: -.2, pitch: .4, dist: 37, target: [0, 4.05, 0] });
}

/* ---------- home: one answer, one button ---------- */
const plan = () => T.plan({ settings: S(), done: st.done, days: days(), aqi: st.weather?.aqi, now: now(), wait: Store.brief.get('wait'), found: Store.brief.get('found') });
const clockAt = (t) => fmt(t, { hour: 'numeric', minute: '2-digit' });
const HOWTO = { repot: 'repot', drainq: 'repot', supplies: 'repot', wire: 'trim', shade: 'heat', plan: 'winter', spot: 'winter' };
const howto = (id) => HOWTO[id] || (/^feed|^stopfeed/.test(id) ? 'feed' : /^trim|^light/.test(id) ? 'trim' : '');

/** [small line, heading, why, button, does it need you now] */
function answer(p) {
  const check = link('check', 'Check the soil', 'fill');
  if (p.kind === 'wait') return p.ready ? ['', 'Pull the chopstick out', 'It’s been in long enough to show you what the roots feel.', link('check', 'Compare it', 'fill'), true]
    : ['', 'The chopstick is in', `Pull it out at ${clockAt(p.at)}.`, link('check', 'See how long is left', 'fill'), false];
  if (p.kind === 'water') return ['', 'Water it now', 'You found the soil dry, and dry roots can’t feed the needles.', link('water', 'Show me how', 'fill'), true];
  if (p.kind === 'weather') { const w = WEATHER[p.wx.kind]; return [esc(p.wx.title), w.h, w.why, link(`wx-${p.wx.kind}`, 'Show me how', 'fill'), true]; }
  if (p.kind === 'lesson') { const l = p.lesson; return [`First steps, ${p.n} of ${LESSONS.length}. About ${l.mins} ${l.mins === 1 ? 'minute' : 'minutes'}`, l.title, l.why, link(l.check ? 'check' : `do-${l.id}`, 'Show me how', 'fill'), false]; }
  if (p.kind === 'job') { const j = p.job, h = howto(j.id); return [`A small job for ${MONTHS[new Date(now()).getMonth()]}`, esc(j.title), esc(j.why), (j.id === 'photo' ? btn('photo', 'Take the photo') : btn('job', 'Done', 'fill', `data-k="${j.key}"`)) + (h ? btn('topic', 'How to do it', '', `data-id="${h}"`) : ''), false]; }
  if (p.found === 'damp') return ['', 'Leave it be', 'Wet roots rot, and the soil is still damp.', '', false];
  if (p.found === 'water') return ['', 'Leave it be', 'It’s had its water. More would push the air out of the soil.', '', false];
  if (p.learned && p.next) return ['', 'That’s all for today', `One thing at a time is plenty. Tomorrow: ${p.next.title.toLowerCase()}.`, check, false];
  return ['', 'Nothing new today', 'Water is all it could need. The chopstick will tell you.', check, false];
}
function home() {
  const p = plan(), [small, h, why, act, due] = answer(p), w = st.weather?.now, asked = act.includes('href="#check"'), notes = [];
  if (st.done['need:hole'] > 0) notes.push(`<div class="note"><p><b>It still needs a pot with a hole.</b> Do this before anything else.</p>${btn('holed', 'It has one now', 'small')}</div>`);
  if (p.soon) notes.push(`<a class="note" href="#wx-${p.soon.kind}"><p><b>${esc(p.soon.title)} ${p.soon.in === 1 ? 'tomorrow' : `on ${fmt(E.parseDay(p.soon.date), { weekday: 'long' })}`}.</b> See what you’ll need to do.</p>${CHEV}</a>`);
  const old = !st.weather || now() - st.weather.at > 20 * E.HOUR;
  if (!S().place && S().lat == null) notes.push(`<button class="note" data-act="place"><p><b>Where does it live?</b> I’ll warn you about frost, heat and wind.</p>${CHEV}</button>`);
  else if (wxState) notes.push(`<div class="note" role="status"><p>${esc(wxState)}</p></div>`);
  else if (old && inClaude) notes.push(`<button class="note" data-act="refresh"><p><b>Look up this week’s weather.</b> I’ll warn you about frost, heat and wind.</p>${CHEV}</button>`);
  return `${alcove(due ? 'due' : '')}
    <a class="sky" href="#week">${w && !old ? `<b class="num">${deg(w.temp)}</b> ${W.SKY(w.code)[1]}` : 'Weather'}</a>
    <a class="guide" href="#guide">Guide</a>
  </div>
  <section class="ask">
    ${small ? `<p class="small soft">${small}</p>` : ''}<h1 tabindex="-1">${h}</h1><p>${why}</p>
    ${act ? `<div class="go">${act}</div>` : ''}
    <div class="also">${asked ? '' : link('check', 'Check the soil')}${link('wrong', 'Something looks wrong')}</div>
    ${notes.slice(0, 2).join('')}
  </section>`;
}

/* ---------- step cards: one picture, one thing to do ---------- */
let flow = null;
const again = (type) => when(E.verdict(S(), [{ id: 'x', type, t: now() }], days(), now()).nextCheck);
const metric = () => !us();
const watered = () => ({ pic: 'steady', h: 'Done. Now leave it be', p: 'More water would push the air out of the soil, and roots need both.', next: `Check it again ${again('water')}.`, widget: 'In your widget, tap Dry and then Watered.' });
function begin(name, id) {
  if (name === 'check') { const w = plan(), i = w.kind === 'wait' ? (w.ready ? 2 : 1) : 0; return { cards: checkCards(metric()), i, from: i }; }
  if (name === 'water') return { cards: waterCards(E.amount(S()).text), i: 0, water: true };
  if (name === 'wrong') return { cards: [{ h: 'What do you see?', p: 'Tap the closest picture.', pick: SYMPTOMS.map((x) => ({ pic: x.pic, label: x.label, then: [{ pic: x.show || x.pic, h: x.h, p: x.why, act: x.act, check: x.check, photo: x.photo && 'opt' }] })) }], i: 0 };
  const set = name === 'wx' ? WEATHER[id] : LESSONS.find((l) => l.id === id);
  return set?.cards ? { cards: [...set.cards], i: 0 } : null;
}
/** what the stick showed, turned into what to do */
function result(type) {
  const d = days().find((x) => x.date === E.isoDay(now()));
  if (type === 'damp') return [{ pic: 'steady', h: 'Leave it be', p: 'Wet roots rot, and the soil is still damp.', next: `Check it again ${again('damp')}.`, widget: 'If your widget is asking, tap Damp.' }];
  if (type === 'unsure') return d?.hi >= 32 ? [{ pic: 'shade', h: 'Check again this evening', p: 'It’s hot, so don’t leave it until tomorrow. Keep it in shade until then.' }]
    : [{ pic: 'steady', h: 'Wait until tomorrow', p: 'If in doubt, don’t water. For this tree a day too late is easier to fix than soil that’s too wet.', next: 'Check it again tomorrow morning.' }];
  if (d && d.hi <= 1) return [{ pic: 'wall', h: 'Let it thaw first', p: 'It’s dry, but frozen roots can’t drink. Water it at midday once it’s above freezing.', widget: 'In your widget, tap Dry.' }];
  return waterCards(E.amount(S()).text);
}
function steps() {
  const f = flow, k = f.cards[f.i], last = f.i === f.cards.length - 1, n = f.cards.length;
  const bar = tab === 'wrong' ? '' : `<span class="pips" role="img" aria-label="Step ${f.i + 1}">${f.cards.map((_, i) => `<i class="${i <= f.i ? 'on' : ''}"></i>`).join('')}</span>`;
  const picks = k.match ? [{ pic: 'damp', label: 'Dark, with bits stuck to it' }, { pic: 'dry', label: 'Pale and clean' }] : k.pick;
  let foot;
  if (k.match) foot = btn('match', 'I can’t tell', 'link', 'data-type="unsure"');
  else if (k.pick) foot = '';
  else if (k.wait) { const t = Store.brief.get('wait') || now(), up = now() - t >= T.SOAK; foot = up ? btn('step', 'Pull it out') : btn('step', 'It’s been ten minutes already', 'link'); }
  else if (k.photo === true) foot = btn('photo', 'Take the photo') + btn('finish', 'I’ve taken one already', 'link');
  else if (k.check) foot = link('check', 'Check the soil', 'fill');
  else if (k.photo) foot = btn('photo', 'Take a photo') + btn('finish', 'Not now', 'link');
  else foot = last && !(f.water && !f.wet) ? btn('finish', k.btn || 'Done') : btn('step', k.btn || 'Next');
  return `${top('', bar)}<section class="card ${picks ? 'choose' : ''}">
    ${k.pic && !picks ? `<div class="pane">${pic(k.pic)}</div>` : ''}
    <h1 tabindex="-1">${esc(k.h)}</h1>${k.p ? `<p>${esc(k.p)}</p>` : ''}${k.act ? `<h2>What to do</h2><p>${esc(k.act)}</p>` : ''}
    ${k.wait ? `<p class="left num" id="left" role="timer">${left()}</p>` : ''}
    ${k.next ? `<p class="next">${esc(k.next)}</p>` : ''}${k.widget ? `<p class="small soft">${esc(k.widget)}</p>` : ''}
    ${picks ? `<div class="picks ${picks.length > 2 ? '' : 'big'}">${picks.map((x, i) => `<button data-act="${k.match ? 'match' : 'pick'}" data-i="${i}" data-type="${i ? 'dry' : 'damp'}"><span class="pane">${pic(x.pic)}</span>${esc(x.label)}</button>`).join('')}</div>` : ''}
  </section>${foot ? `<div class="foot">${foot}</div>` : ''}`;
}
function left() {
  const t = Store.brief.get('wait') || now(), ms = t + T.SOAK - now(); if (ms <= 0) return 'Time’s up';
  const s = Math.ceil(ms / 1000); return `<b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b> <span>Ready at ${clockAt(t + T.SOAK)}. You can close the app, but it can’t ring, so set a timer if you like.</span>`;
}
let wasReady = null;
setInterval(() => {
  const p = Store.brief.get('wait'); if (!p || document.hidden) return;
  const up = now() - p >= T.SOAK, el = $('#left');
  if (el && !up) el.innerHTML = left();
  if (up !== wasReady) { wasReady = up; if (up && (el || tab === 'home')) render(true); }
}, 1000);
function step(i) { flow.i = i; render(); scrollTo(0, 0); $('h1')?.focus({ preventScroll: true }); }
const found_ = (type) => { Store.brief.set('found', { type, t: now() }); Store.brief.set('wait', null); st.done['fw:chop'] = st.done['fw:chop'] > 0 ? st.done['fw:chop'] : now(); commit(); };

/* ---------- guide: everything else, behind one link ---------- */
function guide() {
  const m = E.careMonth(S(), now()), n = LESSONS.filter((l) => st.done[`fw:${l.id}`] > 0).length, ph = st.log.filter((e) => e.type === 'photo').length;
  return `${top('Guide')}
  <section><h2>${MONTHS[new Date(now()).getMonth()]}</h2><p>${esc(TASKS[m].mood)}</p></section>
  <section class="rows">
    ${row('parts', 'Your tree, part by part', 'Turn it around in 3D')}
    ${row('first', 'First steps', n === LESSONS.length ? 'All done' : `${n} of ${LESSONS.length} done`)}
    ${row('diary', 'Photos and notes', ph ? `${ph} ${ph === 1 ? 'photo' : 'photos'}` : 'See how it changes')}
    ${row('week', 'This week’s weather')}
    ${row('away', 'Going away', 'A note for whoever looks after it')}
    <button class="row" data-act="ics"><span><b>Get reminders</b><small>Adds soil checks and monthly jobs to your calendar</small></span>${CHEV}</button>
    <button class="row" data-act="settings"><span><b>Settings</b><small>Location, pot size, units, backup</small></span>${CHEV}</button>
  </section>
  <section><h2>Read more</h2>${GUIDE.map((g) => `<details class="fold"><summary>${esc(g.title)}</summary><div class="in">${topicBody(g)}</div></details>`).join('')}</section>${homeTip()}`;
}
const topicBody = (g) => g.body.map((b) => `<p>${em(b)}</p>`).join('');
const homeTip = () => (inClaude || navigator.standalone || matchMedia('(display-mode: standalone)').matches || !/iPhone|iPad/.test(navigator.userAgent) ? '' : '<section><h2>Keep it on your Home Screen</h2><p>In Safari, tap the Share button, then “Add to Home Screen”. It opens full screen and works without a signal.</p></section>');

function parts() {
  const p = PARTS[part];
  return `${alcove('study')}${PARTS.map((x, i) => `<button class="dot" data-act="part" data-i="${i}" aria-pressed="${i === part}" aria-label="${x.name}"></button>`).join('')}<button class="over" data-act="back">${CHEV}Back</button></div>
  <div class="chips">${PARTS.map((x, i) => `<button data-act="part" data-i="${i}" aria-pressed="${i === part}">${x.name}</button>`).join('')}</div>
  <section class="ask"><h1 tabindex="-1">${p.name}</h1><p>${esc(p.text)}</p></section>`;
}
function lookAtPart() { const p = PARTS[part]; tree?.look(p.view); }
function placeDots() {
  if (tab !== 'parts' || !tree) return;
  document.querySelectorAll('.dot').forEach((d, i) => { const [x, y] = tree.project(PARTS[i].at); d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; });
}


const first = () => `${top('First steps')}<section class="rows">${LESSONS.map((l) => { const d = st.done[`fw:${l.id}`] > 0; return `<a class="row pict ${d ? 'done' : ''}" href="#${l.check ? 'check' : `do-${l.id}`}"><span class="pane">${pic(l.check ? 'stick' : l.cards[0].pic)}</span><span><b>${l.title}</b><small>${d ? 'Done' : `About ${l.mins} ${l.mins === 1 ? 'minute' : 'minutes'}`}</small></span>${CHEV}</a>`; }).join('')}</section>`;

function week() {
  const t0 = E.isoDay(now()), list = days().filter((d) => d.date >= t0).slice(0, 7), sw = st.weather, wx = T.weather(S(), days(), sw?.aqi, now());
  if (!sw || !list.length) return `${top('This week')}<section>${S().place && inClaude ? `<p>${esc(wxState || 'I don’t have a forecast yet.')}</p><div class="go">${btn('refresh', 'Look it up')}</div>` : placeForm()}</section>`;
  const mins = Math.round((now() - sw.at) / 60e3), by = { 'open-meteo': 'Open-Meteo', 'met.no': 'MET Norway', claude: 'a web search by Claude' }[sw.source];
  return `${top('This week')}<section><ul class="week">${list.map((d) => {
    const a = wx.find((x) => x.date === d.date);
    return `<li><span class="soft">${d.date === t0 ? 'Today' : fmt(E.parseDay(d.date), { weekday: 'short' })}</span><span>${W.SKY(d.code)[1]}${a ? `<a href="#wx-${a.kind}">${WEATHER[a.kind].h}</a>` : ''}</span><span class="num soft">${deg(d.lo)} to ${deg(d.hi)}</span></li>`; }).join('')}</ul>
  <p class="small soft">${mins > 1200 ? 'This forecast is getting old. ' : ''}Updated ${mins < 2 ? 'just now' : mins < 90 ? `${mins} minutes ago` : `${Math.round(mins / 60)} hours ago`} from ${by}. ${esc(wxState)}</p><div class="go">${btn('refresh', 'Update', '')}</div></section>`;
}
const placeForm = () => `<p>I’ll turn your local weather into what to do for the tree.</p>
  <form class="place" data-form="place"><input id="place-q" name="q" aria-label="City or ZIP code" placeholder="City or ZIP code" autocomplete="postal-code" value="${esc(S().place)}" required><button class="btn fill">Find</button></form>
  ${inClaude ? '' : '<button class="btn wide" style="width:100%;margin-top:10px" data-act="locate">Use my location</button>'}
  <div class="results" id="results"></div><p class="small soft" id="place-msg" role="status">${esc(wxState)}</p>`;


/* ---------- photos and notes ---------- */
const KIND = { water: 'Watered', damp: 'Checked, still damp', dry: 'Checked, dry', note: 'Note', photo: 'Photo', repot: 'Repotted', feed: 'Fed', trim: 'Trimmed' };
function diary() {
  const L = [...st.log].reverse(), ph = st.log.filter((e) => e.type === 'photo'), day = (t) => fmt(t, { month: 'short', day: 'numeric', year: 'numeric' });
  return `${top('Photos and notes')}
  <section><div class="go two">${btn('photo', 'Add a photo')}${btn('note', 'Write a note', '')}</div></section>
  ${ph.length > 1 ? `<section><h2>Then and now</h2><div class="cmp"><img data-photo="${esc(ph[0].id)}" alt="First photo"><img data-photo="${esc(ph.at(-1).id)}" alt="Latest photo"></div><input type="range" id="cmp" min="0" max="100" value="50" aria-label="Slide between the first and latest photo"><div class="scale"><span>${day(ph[0].t)}</span><span>${day(ph.at(-1).t)}</span></div></section>` : ''}
  <section>${L.length ? `<ul class="log">${L.slice(0, 120).map((e) => `<li><div><b>${KIND[e.type]}</b><br><span class="small soft">${fmt(e.t, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span></div><button class="del" data-act="del" data-id="${esc(e.id)}" aria-label="Delete this entry">Delete</button>${e.text ? `<p>${esc(e.text)}</p>` : ''}${e.type === 'photo' ? `<img data-photo="${esc(e.id)}" alt="Your tree on ${longDay(e.t)}" loading="lazy">` : ''}</li>`).join('')}</ul>` : '<p class="soft">Take the same photo once a month. Junipers change too slowly to notice any other way.</p>'}</section>`;
}
const urls = new Map();
async function fillPhotos() {
  for (const img of document.querySelectorAll('img[data-photo]')) {
    const id = img.dataset.photo;
    try { if (!urls.has(id)) { const b = await Store.photos.get(id); if (!b) { img.alt = 'This photo is on another device'; continue; } urls.set(id, URL.createObjectURL(b)); } img.src = urls.get(id); } catch { img.alt = 'This photo could not be opened'; }
  }
}


/* ---------- going away ---------- */
function away() {
  const n = Math.max(1, Math.min(E.MAX_GAP, Math.floor((E.verdict(S(), [{ id: 'x', type: 'water', t: now() }], days(), now()).nextCheck - now()) / E.DAY))), every = n === 1 ? 'every day' : `every ${n} days`;
  const note = `Hello! Thank you for looking after ${S().name || 'my juniper bonsai'}.\n\nPlease do this ${every}:\n1. Push a wooden chopstick ${us() ? 'two inches' : '5 cm'} into the soil near the edge. Wait ten minutes.\n2. If it comes out dark and damp, do nothing.\n3. If it’s pale and dry, pour ${E.amount(S()).text} slowly over the soil. Wait five minutes and pour the same again. Water should run out underneath.\n\nPlease keep it outside. If it goes above ${us() ? '90°F' : '32°C'}, move it to the shade. If it’s very windy, set it on the ground by a wall. Juniper can make pets sick if they chew it.`;
  return `${top('Going away')}
  <section><ol class="list"><li><b>Soak it as you leave.</b> <a href="#water">Show me how</a></li><li><b>Move it to light shade, out of the wind.</b> It dries more slowly there.</li><li><b>${n > 1 ? `Away for more than ${n} days? ` : ''}Ask someone to check it ${every}.</b> That’s for the weather right now, so look again just before you go.</li></ol></section>
  <section><h2>A note for them</h2><p id="sitter" class="paper">${esc(note)}</p><div class="go">${btn('sitter', navigator.share && !inClaude ? 'Send this note' : 'Copy this note')}</div></section>`;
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
    <div><h3>Backup</h3><p class="small soft" style="margin:4px 0 10px">Your photos’ dates and notes are kept ${inClaude ? 'with this private page' : 'only on this phone'}. Copy it somewhere safe now and then. The photos themselves aren’t included.</p>
    <div class="two"><button class="btn" data-act="backup">Copy backup</button><button class="btn" data-act="restore-open">Restore</button></div><div id="restore"></div></div>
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
const go = (h = '') => { if (location.hash.slice(1) === h) route(); else location.hash = h; };
const monthKey = () => E.isoDay(now()).slice(0, 7);

/** a finished set of cards is remembered, so that home moves on */
function finish() {
  if (tab === 'do') { st.done[`fw:${arg}`] = now(); if (arg === 'hole') st.done['need:hole'] = flow.mark === 'nohole' ? now() : -now(); }
  if (tab === 'wx') { const w = T.weather(S(), days(), st.weather?.aqi, now()).find((x) => x.in === 0 && x.kind === arg); if (w) st.done[w.key] = now(); }
  commit(); go(cameFrom === 'first' ? 'first' : '');
}
const ACT = {
  back() {
    if (flow?.i > 0 && !(flow.from && flow.i <= flow.from)) { if (tab === 'check' && flow.i === 1) Store.brief.set('wait', null); return step(flow.i - 1); }
    go(['parts', 'first', 'diary', 'away'].includes(tab) || (tab === 'week' && cameFrom === 'guide') ? 'guide' : cameFrom === 'first' ? 'first' : '');
  },
  step() {
    const k = flow.cards[flow.i];
    if (k.timer) { Store.brief.set('wait', now()); wasReady = false; }
    if (flow.water && flow.i === flow.cards.length - 1) { flow.wet = true; found_('water'); flow.cards.push(watered()); }
    step(flow.i + 1);
  },
  pick({ i }) {
    const x = flow.cards[flow.i].pick[+i]; flow.mark = x.mark; if (x.set) setS(x.set);
    flow.cards = [...flow.cards.slice(0, flow.i + 1), ...x.then]; step(flow.i + 1);
  },
  match({ type }) {
    if (type === 'unsure') { Store.brief.set('wait', null); } else found_(type);
    const r = result(type); flow.cards = [...flow.cards.slice(0, flow.i + 1), ...r]; flow.water = type === 'dry' && r.length > 1; step(flow.i + 1);
  },
  finish,
  job({ k }) { st.done[k] = now(); commit(); render(true); toast('Done', () => { st.done[k] = -now(); commit(); render(true); }); },
  holed() { st.done['need:hole'] = -now(); commit(); render(true); toast('Good. That was the big one', () => { st.done['need:hole'] = now(); commit(); render(true); }); },
  topic({ id }) { const g = GUIDE.find((x) => x.id === id); openSheet(esc(g.title), topicBody(g)); },
  place() { openSheet('Where does it live?', placeForm()); },
  part({ i }) { part = +i; render(true); },
  settings, close() { sheet.close(); },
  refresh() { refresh(true); },
  photo() { $('#file').click(); },
  note() { openSheet('Write a note', `<form data-form="note" style="display:grid;gap:12px"><textarea id="note-text" name="text" aria-label="Note" placeholder="New growth, a trim, something odd…" required></textarea><label>Kind<select id="note-kind" name="kind"><option value="note">Note</option><option value="trim">Trimmed</option><option value="feed">Fed</option><option value="repot">Repotted</option></select></label><button class="btn fill">Save note</button></form>`); },
  del({ id }) { const e = st.log.find((x) => x.id === id); if (!e) return; drop(id); commit(); render(true); toast('Entry deleted', () => { delete st.gone[id]; st.log.push(e); st.log.sort((a, b) => a.t - b.t); commit(); render(true); }); },
  locate() {
    const m = $('#place-msg'); if (m) m.textContent = 'Asking your phone…';
    navigator.geolocation?.getCurrentPosition((p) => { setPlace({ lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100, name: 'Your garden', region: '' }); },
      () => { if (m) m.textContent = 'Your phone didn’t share its location. Type a city or ZIP code instead.'; }, { maximumAge: 6e5, timeout: 12000 });
  },
  town({ i }) { setPlace(found[+i]); },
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
    out.push({ id: `soil-${E.isoDay(t)}`, t, title: 'Check the bonsai’s soil', text: `Push a chopstick ${us() ? 'two inches' : '5 cm'} in and leave it ten minutes. If it comes out dry, pour ${E.amount(s).text}, wait five minutes, and pour the same again.` });
    log = [{ id: 'x', type: 'water', t }];
  }
  for (let i = 1; i <= 12; i++) { const d = new Date(base.getFullYear(), base.getMonth() + i, 1, 9), m = E.careMonth(s, d.getTime()); out.push({ id: `month-${E.isoDay(d.getTime())}`, t: d.getTime(), title: `Bonsai: ${TASKS[m].do[0].title}`, text: `${TASKS[m].mood}\n${TASKS[m].do.map((x) => `- ${x.title}. ${x.why}`).join('\n')}\n- ${MONTHLY[0].title}. ${MONTHLY[0].why}` }); }
  return out;
}
const FORM = {
  async place(f) {
    const q = f.get('q').trim(), m = $('#place-msg'), out = $('#results'); if (!q) return;
    m.textContent = 'Looking…'; out.innerHTML = '';
    try { found = await W.findPlace(q); m.textContent = found.length ? '' : 'No match. Try the nearest larger city.'; out.innerHTML = found.map((p, i) => `<button data-act="town" data-i="${i}">${esc(p.name)} <span class="soft">${esc(p.region)}</span></button>`).join(''); }
    catch { if (inClaude) { setS({ place: q, lat: null, lon: null }); if (sheet.open) sheet.close(); refresh(true); } else m.textContent = 'Couldn’t reach the weather service. Check your connection and try again.'; }
  },
  note(f) { const e = add(f.get('kind'), { text: f.get('text').trim() }); commit(); sheet.close(); render(true); toast('Note saved', () => { drop(e.id); commit(); render(true); }); },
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
const VIEWS = { home, check: steps, water: steps, do: steps, wx: steps, wrong: steps, guide, parts, first, week, diary, away };
const FLOWS = new Set(['check', 'water', 'do', 'wx', 'wrong']);
const OLD = { today: '', learn: 'parts', almanac: 'guide', journal: 'diary' }; // links from the earlier version
let cameFrom = '';
function render(keep) {
  const y = scrollY, open = [...view.querySelectorAll('details[open]')].map((d) => $('summary', d).textContent), typed = $('#place-q')?.value, chipsX = $('.chips')?.scrollLeft;
  if (tree) tree.el.remove();
  view.innerHTML = VIEWS[tab]();
  if (keep) { view.querySelectorAll('details').forEach((d) => { if (open.includes($('summary', d).textContent)) d.open = true; }); if (typed && $('#place-q')) $('#place-q').value = typed; if (chipsX && $('.chips')) $('.chips').scrollLeft = chipsX; scrollTo(0, y); }
  mountTree().then(() => { if (tree && !tree.hooked) { tree.hooked = true; tree.onFrame(placeDots); } });
  if (tab === 'diary') fillPhotos();
}
function route() {
  let h = location.hash.slice(1); if (h in OLD) h = OLD[h];
  const [, name, id] = /^(do|wx)-(\w+)$/.exec(h) || [, h, ''], was = tab;
  tab = VIEWS[name] ? name : 'home'; arg = id;
  if (was !== tab || was === 'home') cameFrom = was === 'first' || was === 'guide' ? was : FLOWS.has(was) && FLOWS.has(tab) ? cameFrom : '';
  flow = FLOWS.has(tab) ? begin(tab, id) : null; if (FLOWS.has(tab) && !flow) tab = 'home';
  if (sheet.open) sheet.close();
  render(); scrollTo(0, 0); if (was !== tab) $('h1')?.focus({ preventScroll: true });
}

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
    try { const b = await Store.shrink(el.files[0]), id = Store.uid(); await Store.photos.put(id, b); st.log.push({ id, type: 'photo', t: now() }); st.done[`${monthKey()}:photo`] = now(); if (!(st.done['fw:photo1'] > 0)) st.done['fw:photo1'] = now(); commit(); el.value = ''; if (FLOWS.has(tab)) go(cameFrom === 'first' ? 'first' : ''); else render(true); toast('Photo saved'); }
    catch { toast('That photo couldn’t be saved'); }
  }
});
addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (tab === 'home') render(true); refresh(); } });

route(); refresh(); openCloud();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && !inClaude && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
