// Small flat drawings, built from a few shared shapes so that they all look like the same tree.
const G = '#5f9c68', GD = '#407551', GL = '#8cc08a', BARK = '#8f614b', POT = '#93683b', POTD = '#6f4c2b', WET = '#3c2b22', DRY = '#c4a986', W = '#4f97d3', WOOD = '#e6c491', WOODD = '#c99f66', SUN = '#e2573f', BROWN = '#b0743a', GREY = '#8a9a86', BRONZE = '#94705c';
const INK = 'var(--ink)', SOFT = 'var(--soft)', PAPER = 'var(--washi)', LINE = 'var(--mid)';

const line = (d, c = INK, w = 4, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const at = (x, y, s, body, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
const drop = (x, y, s = 1, c = W) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-9C5-2 7 1 7 5a7 7 0 0 1-14 0c0-4 2-7 7-14z" fill="${c}"/>`;
const sun = (x, y, r) => dot(x, y, r, SUN);
const ground = (y = 196) => line(`M24 ${y}H296`, LINE, 4);
const label = (x, y, t, s = 17) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="700" fill="${INK}" text-anchor="middle">${t}</text>`;

const pot = (soil = WET) => `<ellipse cx="0" cy="-3" rx="54" ry="9" fill="${soil}"/><path d="M-60 0H60L46 44q-3 9-13 9H-33q-10 0-13-9z" fill="${POT}"/><rect x="-66" y="-7" width="132" height="14" rx="7" fill="${POTD}"/>`;
const pad = (x, y, w, c = G, d = GD) => `<ellipse cx="${x}" cy="${y + w * .16}" rx="${w}" ry="${w * .4}" fill="${d}"/><ellipse cx="${x - w * .42}" cy="${y}" rx="${w * .52}" ry="${w * .36}" fill="${c}"/><ellipse cx="${x + w * .4}" cy="${y + w * .02}" rx="${w * .54}" ry="${w * .34}" fill="${c}"/><ellipse cx="${x}" cy="${y - w * .14}" rx="${w * .52}" ry="${w * .4}" fill="${c}"/>`;
const crown = (c, d, odd) => line('M-4 0C-14-26 12-34 0-66', BARK, 13) + line('M-3-34C-20-44-34-44-52-46M4-40C24-48 44-40 66-28', BARK, 7) + pad(-56, -54, 36, c, d) + pad(4, -80, 42, c, d) + (odd ? pad(66, -36, 38, BROWN, '#8a5828') : pad(66, -36, 38, c, d));
/** the whole tree in its pot, foot of the pot at 0 */
const tree = ({ c = G, d = GD, soil, odd } = {}) => `<g transform="translate(0 -53)">${crown(c, d, odd)}${pot(soil)}</g>`;

/** a shoot, close up: short needles on a stem. hue(t) colors them from base (0) to tip (1) */
function sprig(hue, bend = 0) {
  let s = line(`M0 0Q0-70 ${bend} -140`, BARK, 6);
  for (let i = 0; i < 13; i++) {
    const t = i / 12, x = bend * t * t, y = -12 - 126 * t, l = 36 - 15 * t;
    for (const k of [-1, 1]) s += line(`M${x.toFixed(1)} ${y.toFixed(1)}l${(k * l).toFixed(1)} ${(-l * .62).toFixed(1)}`, hue(t), 7);
  }
  return s + line(`M${bend}-138v-20`, hue(1), 7);
}
const trio = (hue, bend = [-22, 0, 22]) => at(160, 206, 1, sprig(hue, bend[1])) + at(152, 206, .84, sprig(hue, bend[0]), -36) + at(168, 206, .84, sprig(hue, bend[2]), 36);
const green = () => G;

/** the pot cut open, so that you can see how deep the stick goes */
const open = (soil = WET) => `<path d="M58 88H262L236 184q-4 14-20 14H104q-16 0-20-14z" fill="${POT}"/><path d="M72 88H248L225 178q-2 7-11 7H106q-9 0-11-7z" fill="${soil}"/>${line('M150 90c-4 26-26 34-38 62M156 92c2 30-8 40-6 74M164 90c8 26 26 30 30 56', '#7d5c48', 5)}${line('M156 92C146 66 166 52 152 26', BARK, 18)}${pad(118, 20, 40)}`;
const stick = (x, y, l, wet) => `<g transform="translate(${x} ${y})"><path d="M-6 0L-3.500 ${-l}h7L6 0q-6 5-12 0z" fill="${WOOD}"/><path d="M1 3L1.500 ${-l}h2L6 0q-2 2-5 3z" fill="${WOODD}"/>${wet ? `<path d="M-6 0L-4.600 -66q5-5 9.200 0L6 0q-6 5-12 0z" fill="#6b4630"/>` : ''}</g>`;
const inPot = open() + stick(214, 152, 142);

const can = (x, y) => at(x, y, 1, `<path d="M-6-18L-54-46l-7 8L-8 12z" fill="${SOFT}"/><rect x="-14" y="-30" width="62" height="54" rx="9" fill="${SOFT}"/>${line('M-2-30C2-56 44-56 48-26M48-12c26-2 24 28 0 28', SOFT, 6)}`, -18);
const clock = (x, y, r, a = 60) => `${dot(x, y, r, PAPER)}<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${INK}" stroke-width="5"/><path d="M${x} ${y}V${y - r * .78}A${r * .78} ${r * .78} 0 0 1 ${(x + r * .78 * Math.sin(a * Math.PI / 180)).toFixed(1)} ${(y - r * .78 * Math.cos(a * Math.PI / 180)).toFixed(1)}z" fill="${SUN}"/>${dot(x, y, 4, INK)}`;
const wall = `<rect x="196" y="20" width="100" height="176" fill="${LINE}"/>${line('M196 64h100M196 108h100M196 152h100M246 20v44M222 64v44M270 64v44M246 108v44M222 152v44M270 152v44', PAPER, 3)}`;
const rain = [[60, 40], [104, 24], [150, 38], [206, 22], [252, 42], [82, 78], [276, 84], [44, 112], [290, 128]].map(([x, y]) => line(`M${x} ${y}l-5 18`, W, 5)).join('');
const gust = line('M22 66H122c22 0 22-30 4-28M22 96H92M22 126H78c18 0 18 26 3 24', SOFT, 6);
const tick = (x, y) => dot(x, y, 20, GD) + line(`M${x - 8} ${y}l6 7 11-13`, '#fff', 5);
const cross = (x, y) => dot(x, y, 20, SUN) + line(`M${x - 7} ${y - 7}l14 14M${x + 7} ${y - 7}l-14 14`, '#fff', 5);
const under = (hole) => `<ellipse cx="160" cy="110" rx="112" ry="84" fill="${POTD}"/><ellipse cx="160" cy="106" rx="92" ry="68" fill="${POT}"/>${[[104, 76], [216, 76], [160, 158]].map(([x, y]) => dot(x, y, 11, POTD)).join('')}${hole ? `<ellipse cx="160" cy="106" rx="19" ry="15" fill="#23170f"/>` : ''}`;
const collar = (cover) => `${line('M160 150C132 96 186 74 158 12', BARK, 44)}${line('M148 146C120 150 104 160 74 164M172 146c26 6 46 8 74 20M160 150c-2 12-8 14-14 26', BARK, 14)}${line('M108 158c-12 10-22 8-34 20M130 156c-6 14-14 12-18 24M206 160c10 10 18 8 28 20M186 156c6 12 12 12 16 24', '#b98a6c', 5)}<path d="M20 176q70-12 140-6t140 6v44H20z" fill="${WET}"/>${cover ? `<path d="M20 160q60-16 116-10 24 6 48 0 60-6 116 10v60H20z" fill="#7b5b45"/>${[[50, 178], [84, 166], [112, 186], [148, 174], [180, 190], [214, 168], [246, 184], [276, 172], [72, 200], [136, 204], [230, 204]].map(([x, y]) => dot(x, y, 5, DRY)).join('')}` : ''}`;
const cat = `<path d="M0 0c-26 0-30-30-14-44 4-16 26-16 30 0 14 12 14 44-6 44z" fill="${SOFT}"/>${dot(1, -58, 16, SOFT)}<path d="M-14-62l0-20 13 9zM16-62l0-20-13 9z" fill="${SOFT}"/>${line('M10-3c26 4 34-16 24-30', SOFT, 7)}`;
const scissors = at(160, 104, 1, `${line('M-14 24L40-60M14 24L-40-60', SOFT, 9)}<circle cx="-24" cy="42" r="19" fill="none" stroke="${SOFT}" stroke-width="9"/><circle cx="24" cy="42" r="19" fill="none" stroke="${SOFT}" stroke-width="9"/>`);
const phone = (body) => `<rect x="88" y="12" width="144" height="196" rx="20" fill="${INK}"/><rect x="97" y="21" width="126" height="178" rx="12" fill="var(--paper-2)"/><svg x="97" y="21" width="126" height="178" viewBox="97 21 126 178">${body}</svg>`;
const house = (body) => `<path d="M30 100L160 22l130 78v96H30z" fill="${LINE}"/><path d="M62 112H258v84H62z" fill="${PAPER}"/>${body}`;

const P = {
  stick: inPot + line('M264 88v64M256 88h16M256 152h16', INK, 4) + label(292, 126, '2 in'),
  stickcm: inPot + line('M264 88v64M256 88h16M256 152h16', INK, 4) + label(292, 126, '5 cm'),
  wait: inPot + clock(264, 56, 38),
  damp: at(160, 166, 2.500, stick(0, 0, 80, true)) + [[132, 118, 9], [186, 92, 8], [138, 70, 6], [184, 138, 10], [128, 150, 8], [182, 52, 5]].map(([x, y, r]) => dot(x, y, r, WET)).join('') + `<path d="M0 180q80-14 160-8t160 8v40H0z" fill="${WET}"/>`,
  dry: at(160, 166, 2.500, stick(0, 0, 80)) + `<path d="M0 180q80-14 160-8t160 8v40H0z" fill="${DRY}"/>` + line('M60 180l12 16-8 24M250 178l-10 18 12 24M118 176l6 22', '#977a58', 4),
  pour: at(124, 200, .92, tree()) + can(250, 58) + line('M184 60C174 70 168 94 166 130M192 66C184 76 178 98 176 132', W, 5),
  drain: at(160, 172, .98, tree()) + ground(208) + [[136, 188], [160, 194], [184, 188]].map(([x, y]) => drop(x, y, .9)).join('') + clock(268, 54, 30, 30),
  holeyes: under(true) + tick(254, 40), holeno: under(false) + cross(254, 40),
  tip: at(168, 176, .95, tree(), -34) + ground(206) + line('M66 178c-22-20-26-46-12-68M54 110l-10 14M54 110l12 12', INK, 5),
  newpot: at(98, 200, .72, tree()) + at(238, 196, .8, `<g transform="translate(0 -53)">${pot('#23170f')}</g>`) + line('M150 78c24-26 58-20 76 26M226 104l-16-7M226 104l5-17', INK, 5) + ground(202),
  sunny: sun(256, 58, 36) + at(134, 196, 1, tree()) + ground(),
  noon: sun(160, 42, 24) + line('M36 126C60 46 260 46 284 126', LINE, 5, 'stroke-dasharray="2 11"') + at(160, 200, .8, tree()) + ground(202),
  rain: rain + at(160, 200, .9, tree()) + ground(202),
  roof: rain.slice(0, rain.indexOf(line('M82 78l-5 18', W, 5))) + `<path d="M36 90L160 58l124 32v12H36z" fill="${SOFT}"/>` + line('M56 100v96M264 100v96', SOFT, 6) + at(160, 198, .62, tree()) + ground(200),
  bare: collar(false), cover: collar(true),
  steady: at(160, 198, 1, tree()) + ground(), wobble: at(160, 198, 1, `<g transform="translate(0 -53)"><g transform="rotate(-13)" opacity=".35">${crown(G, GD)}</g><g transform="rotate(9)">${crown(G, GD)}</g>${pot()}</g>`) + ground(),
  nudge: at(160, 198, 1, tree()) + ground() + line('M16 96h34M50 96l-12-10M50 96l-12 10M304 96h-34M270 96l12-10M270 96l12 10', INK, 5),
  tie: at(160, 198, 1, tree()) + line('M104 140C130 124 190 124 216 140', W, 6) + ground(),
  photo: phone(at(160, 160, .56, tree()) + line('M110 164h100', LINE, 3)),
  pets: `<rect x="150" y="100" width="146" height="10" rx="5" fill="${BARK}"/>` + line('M172 110v86M276 110v86', BARK, 7) + at(224, 101, .62, tree()) + at(78, 196, 1.05, cat) + ground(),
  rest: scissors + line('M66 182L254 22', SUN, 11),
  wall: wall + at(142, 196, .92, tree()) + ground(),
  wrap: wall + at(136, 196, .98, tree()) + `<path d="M74 140q62 16 124 0l-10 52q-52 12-104 0z" fill="#e8dcc6"/>` + line('M78 160q58 14 116 0', '#b99f78', 4) + ground(),
  garage: house(at(160, 194, .56, tree())) + ground(),
  shade: sun(276, 34, 22) + `<path d="M40 76C70 6 220 6 250 76z" fill="${SOFT}"/>` + line('M145 74v122', SOFT, 6) + at(150, 196, .7, tree()) + ground(),
  wrapshade: sun(266, 46, 30) + at(136, 196, 1, tree()) + `<path d="M196 116h20v80h-20z" fill="${SOFT}"/>` + ground(),
  wind: gust + at(208, 196, .9, `<g transform="translate(0 -53)"><g transform="skewX(-9)">${crown(G, GD)}</g>${pot()}</g>`) + ground(),
  mist: at(118, 196, .96, tree()) + at(276, 104, 1, `<rect x="-18" y="-4" width="40" height="66" rx="10" fill="${SOFT}"/><path d="M-22-28h36v14H8v12H-4v-12h-18z" fill="${SOFT}"/>`) + [[232, 78], [216, 60], [214, 90], [196, 72], [196, 102], [180, 52]].map(([x, y]) => dot(x, y, 4.500, W)).join('') + ground(),
  tilt: at(156, 186, .95, tree(), 9) + `<rect x="98" y="176" width="34" height="20" rx="3" fill="${BARK}"/>` + drop(224, 184, .9) + drop(240, 170, .7) + ground(),
  soak: at(160, 180, .94, tree()) + `<path d="M62 154H258l-12 40q-3 8-12 8H86q-9 0-12-8z" fill="${W}" opacity=".55"/>`,
  // symptoms
  tips: trio((t) => (t > .66 ? BROWN : G)),
  inner: trio((t) => (t < .36 ? BROWN : G)),
  dull: trio(() => GREY),
  bronze: trio((t) => (t > .3 ? BRONZE : G)),
  webs: trio(green) + line('M66 92Q112 66 160 74T254 92M84 60Q124 58 160 40T236 60M160 40V104M100 118Q130 96 160 104T222 118M66 92L84 60M254 92L236 60', INK, 2, 'opacity=".55"') + [[122, 86], [186, 70], [208, 104], [142, 112]].map(([x, y]) => dot(x, y, 4, SUN)).join(''),
  branch: at(152, 200, 1.05, tree({ odd: true })) + ground(204),
  limp: at(160, 200, 1.05, `<g transform="translate(0 -53)">${line('M-4 0C-14-26 12-34 0-66', BARK, 13)}${line('M-3-34C-24-46-50-40-62-10M4-40C34-52 62-34 76 0', BARK, 7)}${pad(4, -74, 40, GREY, '#6d7d69')}${pot()}<g transform="translate(-66 -6) rotate(-62)">${pad(0, 0, 32, GREY, '#6d7d69')}</g><g transform="translate(80 2) rotate(62)">${pad(0, 0, 32, GREY, '#6d7d69')}</g></g>`) + ground(204),
  pool: at(160, 200, 1.2, `<g transform="translate(0 -53)">${pot()}<ellipse cx="0" cy="-5" rx="55" ry="10" fill="${W}"/>${line('M-4-6C-14-30 12-38 0-90', BARK, 13)}</g>`) + drop(76, 132, 1) + drop(246, 138, 1) + ground(204),
  threads: `<path d="M40 40H280V206H40z" fill="${WET}"/>${line('M160 40C150 90 120 110 100 170M164 40c10 50 34 70 50 130M160 40c0 60 4 90 0 150', '#7d5c48', 9)}${line('M140 92c-20 4-30 20-52 18M128 124c-14 10-10 26-34 36M184 96c20 4 22 20 46 16M198 128c16 4 16 22 38 26M160 130c-12 14-4 26-18 40M162 150c12 8 10 22 24 32', '#f3f0e6', 4)}`,
  other: at(160, 200, 1, tree()) + ground(204) + dot(258, 54, 30, INK) + `<text x="258" y="67" font-size="38" font-weight="700" fill="${PAPER}" text-anchor="middle">?</text>`,
  scratch: `<g transform="translate(160 116) rotate(-14)"><rect x="-150" y="-26" width="300" height="52" rx="26" fill="${BARK}"/><rect x="-34" y="-15" width="68" height="28" rx="14" fill="${GL}"/></g>` + tick(258, 176),
  cut: at(118, 206, .95, line('M0 0Q0-70 0-140', BARK, 8) + line('M0-60L70-104', '#8a5828', 7) + line('M42-86l-4-22M52-92l20 2M66-100l-2-22M70-104l24-4', BROWN, 7) + line('M0-140l-22-18M0-140l22-18M0-122l-28-16M0-122l28-16M0-100l-30-18M0-80l-30-18M0-140v-22', G, 7)) + line('M126 168l34-34M122 144l44 18', SOFT, 7),
};
export const names = Object.keys(P);
export const pic = (n) => `<svg class="pic" viewBox="0 0 320 220" preserveAspectRatio="${n === 'damp' || n === 'dry' ? 'xMidYMax slice' : 'xMidYMid meet'}" aria-hidden="true">${P[n]}</svg>`;
