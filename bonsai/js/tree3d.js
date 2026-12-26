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
  { id: 'trunk', p: [[.25, 3.1, -.35], [.2, 3.65, -.3], [.02, 4.15, -.22], [-.12, 4.62, -.1]], r: [.36, .25], leaf: 9 },
  // the thick limb that leaves the trunk and runs to the front right, then falls
  { id: 'east', p: [[-.12, 4.55, -.1], [.42, 4.95, .3], [1.1, 4.78, .9], [1.85, 4.3, 1.55], [2.55, 3.9, 2.35], [3.1, 3.3, 3.2], [3.75, 2.5, 4.0], [4.55, 1.75, 4.55]], r: [.24, .05], leaf: .34, pad: 1 },
  { id: 'east-b', from: true, p: [[1.7, 4.4, 1.4], [2.5, 4.35, 1.5], [3.4, 3.9, 1.7], [4.3, 3.25, 2.0], [5.1, 2.6, 2.3]], r: [.12, .04], leaf: .35, pad: .95 },
  // the long arching limb to the left which drops past the rim
  { id: 'west', p: [[-.12, 4.55, -.1], [-.6, 5.1, -.12], [-1.4, 5.18, 0], [-2.3, 4.72, .1], [-3.1, 3.95, .25], [-3.7, 3.05, .4], [-4.3, 2.35, .45], [-5.2, 1.95, .35], [-6.15, 1.75, .2]], r: [.2, .045], leaf: .5, pad: .85 },
  { id: 'west-b', p: [[-4.2, 2.45, .45], [-4.35, 1.95, .95], [-4.6, 1.55, 1.5]], r: [.07, .03], leaf: .25, pad: .8 },
  { id: 'west-c', p: [[-2.5, 4.55, .1], [-3.1, 4.45, -.5], [-3.7, 4.4, -.9]], r: [.07, .03], leaf: .3, pad: .8 },
  // short crown shoots which hold the height
  { id: 'crown', p: [[-.6, 5.05, -.12], [-.85, 5.45, -.3], [-1.35, 5.8, -.35], [-1.9, 6.05, -.3]], r: [.09, .035], leaf: .3, pad: 1 },
  { id: 'crown-b', p: [[.4, 4.92, .28], [.55, 5.35, .1], [.45, 5.85, -.1], [.5, 6.2, -.2]], r: [.09, .035], leaf: .3, pad: 1 },
  { id: 'crown-c', p: [[1.0, 4.82, .8], [1.45, 5.15, .5], [1.75, 5.5, .3]], r: [.08, .03], leaf: .3, pad: 1 },
  // the limb that goes back toward the wall
  { id: 'north', p: [[-.05, 4.5, -.15], [.5, 4.78, -.8], [1.2, 4.6, -1.6], [2.0, 4.15, -2.35], [2.9, 3.5, -2.95], [3.7, 2.95, -3.4]], r: [.16, .04], leaf: .42, pad: .9 },
  { id: 'north-b', p: [[1.1, 4.62, -1.5], [.95, 4.95, -2.1], [.7, 5.15, -2.6]], r: [.07, .03], leaf: .25, pad: .85 },
  // small twig in front, over the soil
  { id: 'south', p: [[1.3, 4.65, 1.05], [.95, 4.25, 1.7], [.55, 3.98, 2.2]], r: [.06, .03], leaf: .45, pad: .7 },
];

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
    x.fillStyle = bump ? '#777' : '#8d7768'; x.fillRect(0, 0, w, h);
    for (const [a, b, c, d, e] of strokes) {
      const px = a * w, py = b * h, len = 24 + c * 110, wd = 1 + d * 6;
      const tone = bump ? Math.round(40 + e * 200) : null;
      x.strokeStyle = bump ? `rgba(${tone},${tone},${tone},.55)`
        : e < .3 ? `rgba(66,48,40,${.35 + d * .4})` : e < .72 ? `rgba(176,152,134,${.2 + d * .4})` : `rgba(150,98,76,${.2 + d * .35})`;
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
// One sprig: whorls of three awl-shaped needles up a short stem. Length 1 along +Y.
function sprigGeometry(rand, whorls = 9) {
  const pos = [], nor = [], col = [], idx = [];
  const base = new THREE.Color('#2f5140'), mid = new THREE.Color('#54794f'), tip = new THREE.Color('#9db168');
  const c = new THREE.Color();
  const needle = (o, dir, side, L, W, t) => {
    const n = V().crossVectors(side, dir).normalize();
    const i = pos.length / 3;
    const pts = [
      o.clone().addScaledVector(side, -W * .5), o.clone().addScaledVector(side, W * .5),
      o.clone().addScaledVector(dir, L * .45).addScaledVector(side, -W * .55).addScaledVector(n, -W * .2),
      o.clone().addScaledVector(dir, L * .45).addScaledVector(side, W * .55).addScaledVector(n, -W * .2),
      o.clone().addScaledVector(dir, L),
    ];
    const soft = dir.clone().multiplyScalar(.55).addScaledVector(n, .5).add(V(0, .25, 0)).normalize();
    pts.forEach((p, k) => {
      pos.push(p.x, p.y, p.z); nor.push(soft.x, soft.y, soft.z);
      const f = k < 2 ? 0 : k < 4 ? .5 : 1;
      c.copy(base).lerp(mid, Math.min(1, f * .8 + t * .5)).lerp(tip, Math.pow(t, 2.2) * .6 + f * .12);
      col.push(c.r, c.g, c.b);
    });
    idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3, i + 2, i + 3, i + 4);
  };
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1), y = t * .8;
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI * 2 / 3 + (w % 2) * Math.PI / 3 + (rand() - .5) * .5;
      const open = 1.05 - t * .62 + (rand() - .5) * .22; // needles close up near the tip
      const out = V(Math.cos(a), 0, Math.sin(a));
      const dir = out.clone().multiplyScalar(Math.sin(open)).addScaledVector(UP, Math.cos(open)).normalize();
      const side = V(-Math.sin(a), 0, Math.cos(a));
      needle(V(out.x * .02, y, out.z * .02), dir, side, (.42 - t * .15) * (.85 + rand() * .3), .066, t);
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
  const q = new THREE.Quaternion(), m = new THREE.Matrix4();
  for (const { def, curve, len } of limbs) {
    if (def.leaf > 1) continue;
    const pad = def.pad || 1;
    const n = Math.max(3, Math.round(len * (1 - def.leaf) * 4.6 * pad));
    for (let i = 0; i <= n; i++) {
      const t = Math.min(1, def.leaf + (1 - def.leaf) * ((i + (rand() - .5) * .7) / n));
      if (t < def.leaf * .9) continue;
      const o = curve.getPointAt(Math.max(0, t));
      const tan = curve.getTangentAt(Math.max(0, Math.min(1, t)));
      const side = V().crossVectors(tan, UP).normalize();
      const s = (i % 2 ? 1 : -1);
      const last = i >= n;
      // shoots leave alternately to each side and turn up to the light
      const dir = tan.clone().multiplyScalar(last ? 1 : .45 + rand() * .3)
        .addScaledVector(side, last ? 0 : s * (.35 + rand() * .55))
        .addScaledVector(UP, .35 + rand() * .65).normalize();
      const L = (.42 + rand() * .55) * (.8 + .3 * pad) * (last ? .7 : 1);
      const p1 = o.clone().addScaledVector(dir, L * .55), p2 = o.clone().addScaledVector(dir, L).addScaledVector(UP, L * .28);
      twigs.push([o, p1, p2]);
      const tc = new THREE.CatmullRomCurve3([o, p1, p2]);
      const cnt = Math.round((9 + rand() * 6) * density);
      for (let k = 0; k < cnt; k++) {
        const u = .12 + .88 * Math.pow((k + .5) / cnt, .8);
        const b = tc.getPointAt(Math.min(1, u)), bt = tc.getTangentAt(Math.min(1, u));
        const az = k * 2.4 + rand();
        const e1 = V().crossVectors(bt, Math.abs(bt.y) > .95 ? V(1, 0, 0) : UP).normalize(), e2 = V().crossVectors(bt, e1);
        const spread = k >= cnt - 1 ? .1 : .55 + rand() * .55;
        const d = bt.clone().multiplyScalar(Math.cos(spread))
          .addScaledVector(e1, Math.cos(az) * Math.sin(spread)).addScaledVector(e2, Math.sin(az) * Math.sin(spread))
          .addScaledVector(UP, .28).normalize();
        const size = (.34 + rand() * .2) * (1 - .15 * u);
        q.setFromUnitVectors(UP, d);
        q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, rand() * 6.28));
        m.compose(b, q, V(size, size, size));
        // hand-made occlusion: inside and underneath is darker
        const lift = d.y * .5 + .5;
        const ao = .42 + .36 * lift + .26 * u;
        const old = rand();
        sprigs.push({ m: m.clone(), ao: Math.min(1.08, ao), warm: rand(), brown: old < .012 });
      }
    }
  }
  return { sprigs, twigs };
}

/* ---------- pot ---------- */
function potGeometry() {
  const prof = [ // y, radius, lobe strength
    [0, 1.95, .2], [.05, 2.12, .3], [.18, 2.14, .4], [.24, 2.2, .6], [.5, 2.52, .9], [.95, 2.84, 1], [1.6, 3.04, 1], [2.3, 3.1, 1], [2.85, 3.06, 1], [3.12, 3.02, .9],
    [3.2, 3.06, .8], [3.26, 3.24, .8], [3.36, 3.4, .8], [3.5, 3.45, .8], [3.62, 3.38, .75], [3.69, 3.2, .7], [3.68, 3.02, .65], [3.58, 2.9, .6], [3.3, 2.84, .5], [2.8, 2.8, .4],
  ];
  const A = 192, pos = [], col = [], idx = [];
  const hi = new THREE.Color('#8f5122'), lo = new THREE.Color('#2a160c'), rim = new THREE.Color('#120d0b'), c = new THREE.Color();
  const fine = [];
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < 3; k++) {
    const u = k / 3; fine.push(prof[i].map((v, d) => v + (prof[i + 1][d] - v) * u));
  }
  fine.push(prof.at(-1));
  for (const [y, r, l] of fine) for (let j = 0; j <= A; j++) {
    const a = j / A * Math.PI * 2;
    const lobe = Math.pow(Math.abs(Math.sin(a * 4)), .42); // eight lobes with a soft crease between
    const wave = y > 3.2 ? Math.sin(a * 8 + 1.2) * .035 + Math.sin(a * 3) * .02 : 0;
    const rr = r * (1 - .062 * l * (1 - lobe));
    pos.push(Math.cos(a) * rr, y + wave, Math.sin(a) * rr);
    // glaze runs dark in the creases, and breaks to bronze over the bellies
    const drip = .5 + .5 * Math.sin(a * 23 + Math.sin(a * 7) * 3) * Math.sin(a * 5 + 1);
    let g = Math.pow(lobe, 1.6) * (.62 + .38 * Math.sin(Math.min(1, y / 2.9) * Math.PI)) * (.8 + .2 * drip);
    c.copy(lo).lerp(hi, g);
    const run = 3.12 - drip * .75;
    if (y > run) c.lerp(rim, Math.min(1, (y - run) * 2.2));
    if (y > 3.18) c.copy(rim).lerp(hi, y > 3.6 ? .1 * drip : .02);
    if (y < .2) c.multiplyScalar(.7);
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
  return 3.14 + .3 * Math.exp(-d * d * .55) + Math.sin(x * 5.1 + z * 2) * .025 + Math.sin(z * 7.3 - x * 3) * .02 + Math.sin(x * 13 + z * 11) * .012;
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
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
  const bark = new THREE.MeshStandardMaterial({ map: barkC, bumpMap: barkB, bumpScale: 2.2, roughness: .92 });
  const limbs = LIMBS.map((def) => {
    const pts = def.p.map((a) => V(...a));
    const { g, curve, len } = taperTube(pts, def.r[0], def.r[1], rand, { rad: def.id === 'trunk' ? 18 : 11, knots: def.id === 'trunk' ? .13 : .1 });
    const mesh = new THREE.Mesh(g, bark); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
    return { def, curve, len };
  });
  const { sprigs, twigs } = growFoliage(limbs, rand, density);
  for (const t of twigs) {
    const m = new THREE.Mesh(taperTube(t, .03, .014, rand, { seg: 5, rad: 5 }).g, bark); m.castShadow = true; root.add(m);
  }
  // old stubs where branches were cut
  for (const [x, y, z, dx, dy, dz] of [[.18, 3.95, -.05, .5, .3, .9], [-.1, 4.3, -.3, -.7, .2, -.6]]) {
    const d = V(dx, dy, dz).normalize(), o = V(x, y, z);
    const m = new THREE.Mesh(taperTube([o, o.clone().addScaledVector(d, .2), o.clone().addScaledVector(d, .36)], .1, .07, rand, { seg: 4, rad: 8 }).g, bark);
    m.castShadow = true; root.add(m);
  }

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
  };
  const leaves = new THREE.InstancedMesh(sprigGeometry(rand), leafMat, sprigs.length);
  const c = new THREE.Color();
  sprigs.forEach((s, i) => {
    leaves.setMatrixAt(i, s.m);
    if (s.brown) c.setRGB(1.9, .82, .55); else c.setRGB(.92 + s.warm * .22, 1, 1.02 - s.warm * .2);
    leaves.setColorAt(i, c.multiplyScalar(s.ao * 1.12));
  });
  leaves.castShadow = leaves.receiveShadow = true; leaves.frustumCulled = false;
  root.add(leaves);

  // pot, soil, roots
  const pot = new THREE.Mesh(potGeometry(), new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: .42, roughness: .3, clearcoat: 1, clearcoatRoughness: .13, side: THREE.DoubleSide, envMapIntensity: 1.5 }));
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
  const rootMat = new THREE.MeshStandardMaterial({ color: '#5a4638', roughness: .95 });
  for (let i = 0; i < 95; i++) { // the fine feeder roots showing at the surface in the photos
    let a = rand() * 6.28, x = .2 + Math.cos(a) * .22, z = -.3 + Math.sin(a) * .22; const pts = [];
    const n = 4 + Math.floor(rand() * 4), thick = i < 9 ? .055 : .012 + rand() * .012;
    for (let k = 0; k < n; k++) {
      pts.push(V(x, soilY(x, z) + (k === n - 1 ? -.03 : .03 + rand() * (i < 9 ? .02 : .13)), z));
      a += (rand() - .5) * 1.5; const st = .16 + rand() * .22; x += Math.cos(a) * st; z += Math.sin(a) * st;
    }
    const m = new THREE.Mesh(taperTube(pts, thick, thick * .4, rand, { seg: 12, rad: 5 }).g, rootMat); m.castShadow = m.receiveShadow = true; root.add(m);
  }

  // jiita: the low display board
  const wood = new THREE.CanvasTexture(canvas(512, 256, (x, w, h) => {
    x.fillStyle = '#4b3122'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) { const y = rand() * h; x.strokeStyle = rand() < .5 ? `rgba(24,14,9,${rand() * .35})` : `rgba(136,92,60,${rand() * .22})`; x.lineWidth = .5 + rand() * 1.8; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * .3, y + rand() * 10 - 5, w * .7, y + rand() * 14 - 7, w, y + rand() * 6 - 3); x.stroke(); }
  }));
  wood.colorSpace = THREE.SRGBColorSpace;
  const shape = new THREE.Shape(); const bw = 5.1, bd = 3.55, br = .5;
  shape.moveTo(-bw + br, -bd); shape.lineTo(bw - br, -bd); shape.quadraticCurveTo(bw, -bd, bw, -bd + br); shape.lineTo(bw, bd - br); shape.quadraticCurveTo(bw, bd, bw - br, bd); shape.lineTo(-bw + br, bd); shape.quadraticCurveTo(-bw, bd, -bw, bd - br); shape.lineTo(-bw, -bd + br); shape.quadraticCurveTo(-bw, -bd, -bw + br, -bd);
  const bg = new THREE.ExtrudeGeometry(shape, { depth: .2, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 10 });
  wood.repeat.set(.09, .13); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const board = new THREE.Mesh(bg, new THREE.MeshPhysicalMaterial({ map: wood, roughness: .5, clearcoat: .3, clearcoatRoughness: .35 }));
  board.rotation.x = -Math.PI / 2; board.position.y = -.26; board.receiveShadow = board.castShadow = true;
  scene.add(board);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.ShadowMaterial({ opacity: .26 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.32; floor.receiveShadow = true; scene.add(floor);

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
    setSoil(w) { soilMat.color.set('#b59a7c').lerp(new THREE.Color('#4a382b'), Math.max(0, Math.min(1, w))); soilMat.roughness = 1 - w * .35; wake(); },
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
