// A procedural likeness of one particular tree: a dwarf Japanese garden juniper,
// 13 in across and 7 in tall, in a lobed bronze-glazed pot. Units are inches.
// The branch skeleton was plotted by eye from four photographs taken around it.
import * as THREE from '../vendor/three.module.min.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- skeleton ---------- */
// p: points, r: radius at start and end, leaf: where foliage begins (0..1), pad: fullness
const LIMBS = [
  { id: 'trunk', p: [[.25, 3.1, -.35], [.2, 3.65, -.3], [.02, 4.15, -.22], [-.12, 4.62, -.1]], r: [.35, .22], leaf: 9 },
  // the thick limb that leaves the trunk and runs to the front right, then falls
  { id: 'east', p: [[-.12, 4.55, -.1], [.42, 4.95, .3], [1.1, 4.78, .9], [1.85, 4.3, 1.55], [2.55, 3.9, 2.35], [3.1, 3.3, 3.2], [3.75, 2.5, 4.0], [4.55, 1.75, 4.55]], r: [.2, .045], leaf: .32, pad: 1 },
  { id: 'east-b', from: true, p: [[1.7, 4.4, 1.4], [2.5, 4.35, 1.5], [3.4, 3.9, 1.7], [4.3, 3.25, 2.0], [5.1, 2.6, 2.3]], r: [.12, .04], leaf: .35, pad: .95 },
  // the long arching limb to the left which drops past the rim
  { id: 'west', p: [[-.12, 4.55, -.1], [-.6, 5.1, -.12], [-1.4, 5.18, 0], [-2.3, 4.72, .1], [-3.1, 3.95, .25], [-3.7, 3.05, .4], [-4.3, 2.35, .45], [-5.2, 1.95, .35], [-6.15, 1.75, .2]], r: [.175, .04], leaf: .47, pad: .95 },
  { id: 'west-b', p: [[-4.2, 2.45, .45], [-4.35, 1.95, .95], [-4.6, 1.55, 1.5]], r: [.07, .03], leaf: .25, pad: .8 },
  { id: 'west-c', p: [[-2.5, 4.55, .1], [-3.1, 4.45, -.5], [-3.7, 4.4, -.9]], r: [.07, .03], leaf: .3, pad: .8 },
  // short crown shoots which hold the height
  { id: 'crown', p: [[-.6, 5.05, -.12], [-.85, 5.45, -.3], [-1.35, 5.8, -.35], [-1.9, 6.05, -.3]], r: [.09, .035], leaf: .3, pad: 1 },
  { id: 'crown-b', p: [[.4, 4.92, .28], [.55, 5.35, .1], [.45, 5.85, -.1], [.5, 6.2, -.2]], r: [.09, .035], leaf: .3, pad: 1 },
  { id: 'crown-c', p: [[1.0, 4.82, .8], [1.45, 5.15, .5], [1.75, 5.5, .3]], r: [.08, .03], leaf: .3, pad: 1 },
  // the limb that goes back toward the wall
  { id: 'north', p: [[-.05, 4.5, -.15], [.5, 4.78, -.8], [1.2, 4.6, -1.6], [2.0, 4.15, -2.35], [2.9, 3.5, -2.95], [3.7, 2.95, -3.4]], r: [.14, .035], leaf: .38, pad: .9 },
  { id: 'north-b', p: [[1.1, 4.62, -1.5], [.95, 4.95, -2.1], [.7, 5.15, -2.6]], r: [.07, .03], leaf: .25, pad: .85 },
  // small twig in front, over the soil
  { id: 'south', p: [[1.3, 4.65, 1.05], [.95, 4.25, 1.7], [.55, 3.98, 2.2]], r: [.06, .03], leaf: .45, pad: .7 },
];

const curveLen = (pts) => pts.slice(1).reduce((a, p, i) => a + p.distanceTo(pts[i]), 0);
function taperTube(points, r0, r1, rand, { seg = 0, rad = 10, knots = .1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const len = curve.getLength();
  seg = seg || Math.max(8, Math.round(len * 9));
  const fr = curve.computeFrenetFrames(seg, false);
  const pos = [], uv = [], idx = [];
  const phase = rand() * 9;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = curve.getPointAt(t);
    const base = r0 + (r1 - r0) * Math.pow(t, .8);
    for (let j = 0; j <= rad; j++) {
      const a = (j / rad) * Math.PI * 2;
      const wob = 1 + knots * (Math.sin(a * 3 + t * len * 1.7 + phase) * .6 + Math.sin(a * 2 - t * len * 3.1 + phase * 2) * .5);
      const r = base * wob;
      const n = fr.normals[i], b = fr.binormals[i];
      pos.push(c.x + (n.x * Math.cos(a) + b.x * Math.sin(a)) * r,
        c.y + (n.y * Math.cos(a) + b.y * Math.sin(a)) * r,
        c.z + (n.z * Math.cos(a) + b.z * Math.sin(a)) * r);
      uv.push(j / rad * 2, t * len * .55);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) {
    const a = i * (rad + 1) + j, b = a + rad + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { g, curve, len };
}

/* ---------- painted textures ---------- */
function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
function barkMaps(rand) {
  const strokes = Array.from({ length: 900 }, () => [rand(), rand(), rand(), rand(), rand()]);
  const paint = (bump) => canvas(256, 512, (x, w, h) => {
    x.fillStyle = bump ? '#777' : '#a08d7f'; x.fillRect(0, 0, w, h);
    for (const [a, b, c, d, e] of strokes) {
      const px = a * w, py = b * h, len = 24 + c * 110, wd = 1 + d * 6;
      const tone = bump ? Math.round(40 + e * 200) : null;
      x.strokeStyle = bump ? `rgba(${tone},${tone},${tone},.55)`
        : e < .3 ? `rgba(78,60,52,${.25 + d * .4})` : e < .72 ? `rgba(204,186,170,${.2 + d * .4})` : `rgba(158,112,94,${.2 + d * .35})`;
      x.lineWidth = wd; x.lineCap = 'round';
      for (const oy of [-h, 0, h]) for (const ox of [-w, 0, w]) {
        x.beginPath(); x.moveTo(px + ox, py + oy);
        x.quadraticCurveTo(px + ox + (d - .5) * 16, py + oy + len / 2, px + ox + (c - .5) * 14, py + oy + len); x.stroke();
      }
    }
  });
  return [paint(false), paint(true)].map((c, i) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (!i) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

/* ---------- foliage ---------- */
// One sprig: whorls of three awl-shaped needles crowded on a stubby stem. About 1 unit tall along +Y.
function sprigGeometry(rand, whorls = 6) {
  const pos = [], nor = [], col = [], idx = [];
  const base = new THREE.Color('#29463c'), mid = new THREE.Color('#517a55'), tip = new THREE.Color('#a3b56c');
  const c = new THREE.Color();
  const needle = (o, dir, side, L, W, t) => {
    const n = V().crossVectors(side, dir).normalize(), i = pos.length / 3;
    const pts = [
      o.clone(),
      o.clone().addScaledVector(dir, L * .42).addScaledVector(side, -W * .62).addScaledVector(n, -W * .25),
      o.clone().addScaledVector(dir, L * .42).addScaledVector(side, W * .62).addScaledVector(n, -W * .25),
      o.clone().addScaledVector(dir, L).addScaledVector(n, L * .06),
    ];
    const soft = dir.clone().multiplyScalar(.7).addScaledVector(n, .35).add(V(0, .3, 0)).normalize();
    pts.forEach((p, k) => {
      pos.push(p.x, p.y, p.z); nor.push(soft.x, soft.y, soft.z);
      const f = k < 1 ? 0 : k < 3 ? .5 : 1;
      c.copy(base).lerp(mid, Math.min(1, f * .75 + t * .45)).lerp(tip, Math.min(1, t * t * .5 + f * f * .3));
      col.push(c.r, c.g, c.b);
    });
    idx.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
  };
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1), y = t * .56;
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI * 2 / 3 + (w % 2) * Math.PI / 3 + (rand() - .5) * .6;
      const open = 1.28 - t * .82 + (rand() - .5) * .3;
      const out = V(Math.cos(a), 0, Math.sin(a));
      const dir = out.clone().multiplyScalar(Math.sin(open)).addScaledVector(UP, Math.cos(open)).normalize();
      needle(V(out.x * .025, y, out.z * .025), dir, V(-Math.sin(a), 0, Math.cos(a)), (.5 - t * .06) * (.85 + rand() * .3), .1, t);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function growFoliage(limbs, rand, density) {
  const sprigs = [], twigs = [];
  const q = new THREE.Quaternion(), spin = new THREE.Quaternion(), m = new THREE.Matrix4();
  const put = (b, d, size, core, reach) => {
    q.setFromUnitVectors(UP, d).multiply(spin.setFromAxisAngle(UP, rand() * 6.28));
    m.compose(b, q, V(size, size * (.9 + rand() * .25), size));
    // hand-made occlusion: the heart and the underside of each clump sit in shade
    const rel = Math.min(1, b.distanceTo(core) / reach), lift = Math.max(-1, Math.min(1, (b.y - core.y) / reach));
    sprigs.push({ m: m.clone(), ao: Math.min(1.14, .46 + .36 * rel + .24 * lift + .14 * (d.y * .5 + .5)), warm: rand(), brown: rand() < .01 });
  };
  for (const { def, curve, len } of limbs) {
    if (def.leaf > 1) continue;
    const pad = def.pad || 1, span = len * (1 - def.leaf), n = Math.max(2, Math.round(span / .5));
    for (let i = 0; i <= n; i++) {
      const last = i === n, t = last ? 1 : Math.min(.98, def.leaf + (1 - def.leaf) * ((i + (rand() - .5) * .55) / n));
      if (t < def.leaf * .85) continue;
      const o = curve.getPointAt(t), tan = curve.getTangentAt(t), side = V().crossVectors(tan, UP).normalize(), s = i % 2 ? 1 : -1;
      const dir = tan.clone().multiplyScalar(last ? 1 : .3 + rand() * .35).addScaledVector(side, last ? 0 : s * (.45 + rand() * .55)).addScaledVector(UP, .3 + rand() * .5).normalize();
      const L = (.42 + rand() * .42) * (.75 + .3 * pad), end = o.clone().addScaledVector(dir, L);
      twigs.push([[o, o.clone().addScaledVector(dir, L * .5).add(V(0, -.02, 0)), end], .032, .018]);
      const e1 = V().crossVectors(dir, Math.abs(dir.y) > .95 ? V(1, 0, 0) : UP).normalize(), e2 = V().crossVectors(dir, e1);
      const subs = Math.round((7.5 + rand() * 3) * pad), reach = .85 * (.8 + .25 * pad), core = o.clone().addScaledVector(dir, L * .85);
      for (let k = 0; k < subs; k++) {
        const az = k * 2.4 + rand() * .7, spread = k === 0 ? .1 : .5 + rand() * .85, u = .3 + .7 * rand();
        const b0 = o.clone().addScaledVector(dir, L * u);
        const d = dir.clone().multiplyScalar(Math.cos(spread)).addScaledVector(e1, Math.cos(az) * Math.sin(spread)).addScaledVector(e2, Math.sin(az) * Math.sin(spread)).addScaledVector(UP, .42).normalize();
        const l2 = (.3 + rand() * .4) * (.8 + .25 * pad), b1 = b0.clone().addScaledVector(d, l2);
        twigs.push([[b0, b0.clone().addScaledVector(d, l2 * .5), b1], .015, .009]);
        const cnt = Math.round((8 + rand() * 4) * density);
        for (let j = 0; j < cnt; j++) {
          const v = (j + .6) / cnt, a2 = j * 2.4 + rand(), sp = j === cnt - 1 ? .08 : .75 + rand() * .45;
          const f1 = V().crossVectors(d, Math.abs(d.y) > .95 ? V(1, 0, 0) : UP).normalize(), f2 = V().crossVectors(d, f1);
          const dd = d.clone().multiplyScalar(Math.cos(sp)).addScaledVector(f1, Math.cos(a2) * Math.sin(sp)).addScaledVector(f2, Math.sin(a2) * Math.sin(sp)).addScaledVector(UP, .22).normalize();
          put(b0.clone().addScaledVector(d, l2 * (.15 + .85 * v)), dd, (.25 + rand() * .11), core, reach);
        }
      }
    }
  }
  return { sprigs, twigs };
}

/** Join many small static pieces into one, so the phone draws them in a single call. */
function join(geos) {
  let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
  const out = new THREE.BufferGeometry(), idx = new Uint32Array(ni); let vo = 0, io = 0;
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(nv * n); let o = 0; for (const g of geos) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, n)); }
  for (const g of geos) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[io + i] = a[i] + vo; io += a.length; vo += g.attributes.position.count; g.dispose(); }
  out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}

/* ---------- pot ---------- */
function potGeometry() {
  const prof = [ // y, radius, lobe strength
    [0, 1.95, .2], [.05, 2.12, .3], [.18, 2.14, .4], [.24, 2.2, .6], [.5, 2.52, .9], [.95, 2.84, 1], [1.6, 3.04, 1], [2.3, 3.1, 1], [2.85, 3.06, 1], [3.12, 3.02, .9],
    [3.2, 3.06, .8], [3.26, 3.24, .8], [3.36, 3.4, .8], [3.5, 3.45, .8], [3.62, 3.38, .75], [3.69, 3.2, .7], [3.68, 3.02, .65], [3.58, 2.9, .6], [3.3, 2.84, .5], [2.8, 2.8, .4],
  ];
  const A = 192, pos = [], col = [], idx = [];
  const hi = new THREE.Color('#9c7046'), gold = new THREE.Color('#c79a60'), lo = new THREE.Color('#35211a'), rim = new THREE.Color('#2a1d14'), c = new THREE.Color();
  const fine = [];
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < 4; k++) {
    const u = k / 4; fine.push(prof[i].map((v, d) => v + (prof[i + 1][d] - v) * u));
  }
  fine.push(prof.at(-1));
  const blot = (a, y) => Math.sin(a * 5 + y * 2.1 + Math.sin(a * 3 - y * 3) * 1.6) * .5 + Math.sin(a * 13 - y * 5 + Math.sin(a * 9 + y * 4) * 2) * .3 + Math.sin(a * 31 + y * 17 + Math.sin(y * 9 + a * 4) * 2) * .2;
  for (const [y, r, l] of fine) for (let j = 0; j <= A; j++) {
    const a = j / A * Math.PI * 2, up = y > 3.18;
    const lobe = Math.pow(Math.abs(Math.sin(a * 4)), up ? .8 : .3); // eight broad lobes; the crease is a narrow line
    const wave = up ? (Math.sin(a * 8 + 1.2) * .03 + Math.sin(a * 3 + .5) * .03 + Math.sin(a * 19) * .008) * Math.min(1, (y - 3.18) * 4) : 0;
    const rr = r * (1 - (up ? .03 : .045) * l * (1 - lobe)) + (up ? Math.sin(a * 11 + 2) * .012 : blot(a, y) * .008);
    pos.push(Math.cos(a) * rr, y + wave, Math.sin(a) * rr);
    const b = blot(a, y), run = 3.02 - (.5 + .5 * Math.sin(a * 17 + Math.sin(a * 6) * 3)) * .5;
    c.copy(lo).lerp(hi, Math.pow(lobe, 1.2) * (.66 + .34 * b)).lerp(gold, Math.max(0, b - .35) * .5 * lobe);
    if (y > run) c.lerp(rim, Math.min(.85, (y - run) * 1.6));
    if (up) c.copy(rim).lerp(gold, Math.max(0, .1 + .11 * blot(a, y)));
    if (y < .2) c.multiplyScalar(.6);
    col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < fine.length - 1; i++) for (let j = 0; j < A; j++) {
    const a = i * (A + 1) + j, b = a + A + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const soilY = (x, z) => {
  const d = Math.hypot(x - .2, z + .3);
  return 3.1 + .38 * Math.exp(-d * d * .42) + Math.sin(x * 5.1 + z * 2) * .025 + Math.sin(z * 7.3 - x * 3) * .02 + Math.sin(x * 13 + z * 11) * .012;
};
function soilGeometry() {
  const R = 26, A = 72, pos = [], uv = [], idx = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) {
    const r = 2.93 * i / R, a = j / A * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    pos.push(x, soilY(x, z), z); uv.push(x * .3, z * .3);
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) {
    const a = i * (A + 1) + j, b = a + A + 1; idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* ---------- light to reflect in the glaze ---------- */
function environment(renderer) {
  const s = new THREE.Scene();
  const panel = (w, h, x, y, z, i, col = '#fff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  s.background = new THREE.Color('#5b625a');
  panel(9, 12, -13, 7, 9, 7, '#fff4e2'); panel(3, 12, 13, 4, 8, 3.4, '#dfe9f2'); panel(16, 8, 0, 15, 0, 3); panel(40, 40, 0, -9, 0, .28, '#6a5038');
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, .03);
  pm.dispose();
  return rt.texture;
}

/* ---------- the scene ---------- */
export function createTree(host, { density = 1, still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = environment(renderer);
  scene.environmentIntensity = .55;
  const cam = new THREE.PerspectiveCamera(24, 1, 1, 120);
  const rand = rng(1107);
  const root = new THREE.Group();
  scene.add(root);

  // wood
  const [barkC, barkB] = barkMaps(rand);
  const bark = new THREE.MeshStandardMaterial({ map: barkC, bumpMap: barkB, bumpScale: 3.4, roughness: .9 });
  const woodGeo = [];
  const limbs = LIMBS.map((def) => {
    const pts = def.p.map((a, i) => { const p = V(...a); if (i > 1 && i < def.p.length - 1 && def.id !== 'trunk') p.add(V((rand() - .5) * .16, (rand() - .5) * .14, (rand() - .5) * .16)); return p; });
    const trunk = def.id === 'trunk';
    const { g, curve, len } = taperTube(pts, def.r[0], def.r[1], rand, { rad: trunk ? 20 : 12, knots: trunk ? .15 : .15, seg: Math.round((trunk ? 26 : 8) + (trunk ? 0 : curveLen(pts) * 11)) });
    woodGeo.push(g);
    return { def, curve, len };
  });
  const { sprigs, twigs } = growFoliage(limbs, rand, density);
  for (const [pts, a, b] of twigs) woodGeo.push(taperTube(pts, a, b, rand, { seg: 4, rad: 5 }).g);
  // old stubs where branches were cut
  for (const [x, y, z, dx, dy, dz] of [[.18, 3.95, -.05, .5, .3, .9], [-.1, 4.3, -.3, -.7, .2, -.6], [-1.5, 5.1, .05, .1, .7, .7], [1.2, 4.6, 1.05, .8, .5, -.4]]) {
    const d = V(dx, dy, dz).normalize(), o = V(x, y, z);
    woodGeo.push(taperTube([o, o.clone().addScaledVector(d, .16), o.clone().addScaledVector(d, .3)], .09, .065, rand, { seg: 4, rad: 8 }).g);
  }
  const woodMesh = new THREE.Mesh(join(woodGeo), bark); woodMesh.castShadow = woodMesh.receiveShadow = true; root.add(woodMesh);
  // peeling flakes and the dry bases of old needles, which make the limbs look scaly up close
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute([-.35, 0, 0, .35, 0, 0, 0, 1, .32], 3)); fg.setIndex([0, 1, 2]); fg.computeVertexNormals();
  const NF = 760, flakes = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ roughness: .95, side: THREE.DoubleSide }), NF);
  { const total = limbs.reduce((a, l) => a + l.len, 0), mm = new THREE.Matrix4(), cc = new THREE.Color(); let i = 0;
    for (const l of limbs) for (let k = Math.floor(NF * l.len / total); k > 0 && i < NF; k--, i++) {
      const t = rand(), c = l.curve.getPointAt(t), tan = l.curve.getTangentAt(t), r = l.def.r[0] + (l.def.r[1] - l.def.r[0]) * Math.pow(t, .8);
      const a = V(rand() - .5, rand() - .5, rand() - .5), out = a.addScaledVector(tan, -a.dot(tan)).normalize(), side = V().crossVectors(tan, out).normalize(), h = .06 + rand() * .1;
      mm.makeBasis(side.multiplyScalar(h * (.6 + rand() * .7)), tan.clone().multiplyScalar(h), out.clone().multiplyScalar(h)); mm.setPosition(c.addScaledVector(out, r * .96));
      flakes.setMatrixAt(i, mm); flakes.setColorAt(i, cc.set(['#a98f7d', '#8a6c5a', '#c2ab98', '#6d5446', '#a87c66'][Math.floor(rand() * 5)]));
    }
    flakes.count = i; }
  flakes.castShadow = flakes.receiveShadow = true; root.add(flakes);

  // foliage
  const wind = { value: 0 }, clock = { value: 0 };
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74, side: THREE.DoubleSide, envMapIntensity: .6 });
  leafMat.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind; s.uniforms.uT = clock;
    s.vertexShader = 'uniform float uWind,uT;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(transformed,1.);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        float ph = instanceMatrix[3].x*.7+instanceMatrix[3].z*.9;
        float reach = length(instanceMatrix[3].xz)*.16;
        mvPosition.x += uWind*reach*(sin(uT*1.7+ph)+.4*sin(uT*4.3+ph*3.))*.07;
        mvPosition.y += uWind*reach*sin(uT*2.1+ph*1.3)*.045;
      #endif
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
    // light both faces of a needle alike, or the ones seen from behind turn black
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  const leaves = new THREE.InstancedMesh(sprigGeometry(rand), leafMat, sprigs.length);
  const c = new THREE.Color();
  sprigs.forEach((s, i) => {
    leaves.setMatrixAt(i, s.m);
    if (s.brown) c.setRGB(1.8, .8, .55); else c.setRGB(.9 + s.warm * .22, 1, 1.06 - s.warm * .22);
    leaves.setColorAt(i, c.multiplyScalar(s.ao * 1.1));
  });
  leaves.castShadow = leaves.receiveShadow = true; leaves.frustumCulled = false;
  root.add(leaves);

  // pot, soil, roots
  const pot = new THREE.Mesh(potGeometry(), new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: .62, roughness: .36, clearcoat: .9, clearcoatRoughness: .16, side: THREE.DoubleSide, envMapIntensity: 2.3 }));
  pot.castShadow = pot.receiveShadow = true; root.add(pot);
  const soilTex = new THREE.CanvasTexture(canvas(256, 256, (x, w, h) => {
    x.fillStyle = '#8a7a6a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 3800; i++) { const v = rand(); x.fillStyle = v < .5 ? `rgba(40,28,20,${rand() * .6})` : v < .85 ? `rgba(190,160,130,${rand() * .45})` : `rgba(225,205,180,${rand() * .5})`; const s = 1 + rand() * 4; x.fillRect(rand() * w, rand() * h, s, s * (.5 + rand())); }
  }));
  soilTex.wrapS = soilTex.wrapT = THREE.RepeatWrapping; soilTex.colorSpace = THREE.SRGBColorSpace;
  const soilMat = new THREE.MeshStandardMaterial({ map: soilTex, bumpMap: soilTex, bumpScale: 5, roughness: 1 });
  const soil = new THREE.Mesh(soilGeometry(), soilMat); soil.receiveShadow = true; root.add(soil);
  const chips = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07, 0), new THREE.MeshStandardMaterial({ roughness: .95 }), 520);
  const o = new THREE.Object3D();
  for (let i = 0; i < 520; i++) {
    const a = rand() * 6.28, r = Math.sqrt(rand()) * 2.78, x = Math.cos(a) * r, z = Math.sin(a) * r, big = rand() < .07;
    o.position.set(x, soilY(x, z) + .015, z); o.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    o.scale.set((.4 + rand() * .7) * (big ? 2.4 : 1), .3 + rand() * .5, (.4 + rand() * .8) * (big ? 1.4 : 1)); o.updateMatrix();
    chips.setMatrixAt(i, o.matrix);
    chips.setColorAt(i, c.set(['#3a281d', '#4b3425', '#6d4a31', '#2a1d15', '#8b6a4c'][Math.floor(rand() * (big ? 5 : 4.2))]));
  }
  chips.receiveShadow = chips.castShadow = true; root.add(chips);
  const rootMat = new THREE.MeshStandardMaterial({ color: '#7d6654', roughness: .95 });
  const rootGeo = [];
  for (let i = 0; i < 230; i++) { // the fine feeder roots showing at the surface in the photos
    let a = rand() * 6.28; const d0 = i < 9 ? .2 : rand() * 1.1; let x = .2 + Math.cos(a) * d0, z = -.3 + Math.sin(a) * d0; const pts = [];
    const n = 4 + Math.floor(rand() * 4), thick = i < 9 ? .06 : .009 + rand() * .011;
    for (let k = 0; k < n; k++) {
      pts.push(V(x, soilY(x, z) + (k === n - 1 ? -.03 : .02 + rand() * (i < 9 ? .02 : .15)), z));
      a += (rand() - .5) * 1.7; const st = .13 + rand() * .2; x += Math.cos(a) * st; z += Math.sin(a) * st;
    }
    rootGeo.push(taperTube(pts, thick, thick * .4, rand, { seg: 9, rad: 4 }).g);
  }
  const hair = new THREE.Mesh(join(rootGeo), rootMat); hair.castShadow = hair.receiveShadow = true; root.add(hair);

  // jiita: the low display board
  const wood = new THREE.CanvasTexture(canvas(512, 256, (x, w, h) => {
    x.fillStyle = '#3a281e'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) { const y = rand() * h; x.strokeStyle = rand() < .5 ? `rgba(24,14,9,${rand() * .35})` : `rgba(120,88,64,${rand() * .16})`; x.lineWidth = .5 + rand() * 1.8; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * .3, y + rand() * 10 - 5, w * .7, y + rand() * 14 - 7, w, y + rand() * 6 - 3); x.stroke(); }
  }));
  wood.colorSpace = THREE.SRGBColorSpace;
  const shape = new THREE.Shape(); const bw = 4.35, bd = 3.3, br = .7;
  shape.moveTo(-bw + br, -bd); shape.lineTo(bw - br, -bd); shape.quadraticCurveTo(bw, -bd, bw, -bd + br); shape.lineTo(bw, bd - br); shape.quadraticCurveTo(bw, bd, bw - br, bd); shape.lineTo(-bw + br, bd); shape.quadraticCurveTo(-bw, bd, -bw, bd - br); shape.lineTo(-bw, -bd + br); shape.quadraticCurveTo(-bw, -bd, -bw + br, -bd);
  const bg = new THREE.ExtrudeGeometry(shape, { depth: .1, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 10 });
  wood.repeat.set(.09, .13); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const board = new THREE.Mesh(bg, new THREE.MeshPhysicalMaterial({ map: wood, roughness: .5, clearcoat: .3, clearcoatRoughness: .35 }));
  board.rotation.x = -Math.PI / 2; board.position.y = -.16; board.receiveShadow = board.castShadow = true;
  scene.add(board);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.ShadowMaterial({ opacity: .26 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.22; floor.receiveShadow = true; scene.add(floor);

  // light
  const sun = new THREE.DirectionalLight('#fff1dc', 3.1);
  sun.position.set(-8, 14, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8.5, right: 8.5, top: 8.5, bottom: -8.5, near: 2, far: 40 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  scene.add(sun);
  const sky = new THREE.HemisphereLight('#e7efe8', '#6b5a48', .75); scene.add(sky);
  const rimL = new THREE.DirectionalLight('#dbe6f5', .9); rimL.position.set(9, 6, -9); scene.add(rimL);

  /* ---------- turntable: sideways drag turns it, vertical drag still scrolls the page ---------- */
  const view = { yaw: -.12, pitch: .36, dist: 34, tYaw: -.12, tPitch: .36, tDist: 34, vel: 0, target: V(0, 3.15, 0) };
  const el = renderer.domElement;
  el.style.touchAction = 'pan-y'; el.style.display = 'block';
  const ptr = new Map(); let pinch = 0, moved = 0;
  el.addEventListener('pointerdown', (e) => { ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; view.vel = 0; try { el.setPointerCapture(e.pointerId); } catch {} wake(); });
  el.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) {
      view.tYaw -= dx * .0085; view.vel = -dx * .0085; moved += Math.abs(dx) + Math.abs(dy);
      if (e.pointerType === 'mouse' || free) view.tPitch = Math.max(.02, Math.min(1.25, view.tPitch + dy * .006));
    } else {
      const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) view.tDist = Math.max(15, Math.min(44, view.tDist * pinch / d)); pinch = d;
    }
    wake();
  });
  const up = (e) => { ptr.delete(e.pointerId); pinch = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  let free = false;

  let W = 1, H = 1;
  function resize() {
    W = host.clientWidth || 1; H = host.clientHeight || 1;
    renderer.setSize(W, H, false); el.style.width = '100%'; el.style.height = '100%';
    cam.aspect = W / H; cam.updateProjectionMatrix(); wake();
  }
  const ro = new ResizeObserver(resize); ro.observe(host);

  const listeners = new Set(), pv = V();
  let raf = 0, last = 0, awake = 0, visible = true, dead = false;
  const wake = () => { awake = performance.now() + 900; if (!raf && !dead) raf = requestAnimationFrame(frame); };
  function place() {
    // keep the full 13 inches in frame however narrow the phone is
    const fit = Math.max(1, .92 / cam.aspect);
    const d = view.dist * fit;
    cam.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * d + view.target.x, Math.sin(view.pitch) * d + view.target.y, Math.cos(view.yaw) * Math.cos(view.pitch) * d + view.target.z);
    cam.lookAt(view.target);
    board.rotation.z = 0;
  }
  function draw() { place(); renderer.render(scene, cam); for (const f of listeners) f(); }
  function frame(t) {
    raf = 0; if (dead || !visible || document.hidden) return;
    const breeze = wind.value > 0 && !still;
    if (breeze || t < awake) raf = requestAnimationFrame(frame);
    if (t - last < (t < awake ? 12 : 32)) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t; clock.value += dt;
    if (!ptr.size) { view.tYaw += view.vel; view.vel *= .93; if (Math.abs(view.vel) > .0004) awake = t + 300; }
    const k = 1 - Math.exp(-dt * 11);
    view.yaw += (view.tYaw - view.yaw) * k; view.pitch += (view.tPitch - view.pitch) * k; view.dist += (view.tDist - view.dist) * k;
    draw();
  }
  const io = new IntersectionObserver((es) => { visible = es.at(-1).isIntersecting; if (visible) wake(); }); io.observe(host);
  document.addEventListener('visibilitychange', wake);

  const shadows = () => { renderer.shadowMap.needsUpdate = true; };
  shadows();

  const api = {
    el, sprigs: sprigs.length,
    /** wind 0..1 */
    setWind(w) { wind.value = still ? 0 : w; wake(); },
    /** moisture 0..1: wet soil is dark, dry soil is pale */
    setSoil(w) { soilMat.color.set('#b59a7c').lerp(new THREE.Color('#33261d'), Math.max(0, Math.min(1, w))); soilMat.roughness = 1 - w * .35; wake(); },
    /** mood: sun height 0..1, warmth 0..1, night */
    setLight({ day = 1, warm = .3, cloud = 0, side = -1 } = {}) {
      sun.color.set('#ffffff').lerp(new THREE.Color('#ffb070'), warm);
      sun.intensity = (day ? 3.2 : 1.7) * (1 - cloud * .5);
      if (!day) sun.color.set('#ffe2bd');
      sun.position.set(side * 9, day ? 9 + 6 * (1 - warm) : 13, 9);
      sky.intensity = day ? .75 + cloud * .5 : .42;
      scene.environmentIntensity = day ? .55 : .36;
      floor.material.opacity = (day ? .28 : .4) * (1 - cloud * .4);
      shadows(); wake();
    },
    look({ yaw, pitch, dist, target } = {}) {
      if (yaw != null) { const tw = Math.PI * 2; let d = (yaw - view.tYaw) % tw; if (d > Math.PI) d -= tw; if (d < -Math.PI) d += tw; view.tYaw += d; }
      if (pitch != null) view.tPitch = pitch; if (dist != null) view.tDist = dist; if (target) view.target.set(...target);
      view.vel = 0; if (still) { view.yaw = view.tYaw; view.pitch = view.tPitch; view.dist = view.tDist; } wake();
    },
    setFree(v) { free = v; el.style.touchAction = v ? 'none' : 'pan-y'; },
    project(a) { pv.set(...a).project(cam); return [(pv.x * .5 + .5) * W, (-pv.y * .5 + .5) * H, pv.z]; },
    onFrame(f) { listeners.add(f); return () => listeners.delete(f); },
    snap(o = {}) { Object.assign(view, o); view.tYaw = view.yaw; view.tPitch = view.pitch; view.tDist = view.dist; shadows(); draw(); },
    moveTo(h) { ro.disconnect(); io.disconnect(); host = h; h.append(el); ro.observe(h); io.observe(h); resize(); },
    wake, info: () => renderer.info.render,
    dispose() { dead = true; ro.disconnect(); io.disconnect(); renderer.dispose(); el.remove(); },
  };
  api.setSoil(.7); resize(); draw();
  return api;
}
