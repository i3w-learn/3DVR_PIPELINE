/**
 * "बंदर मामा पहन पजामा" as a little comic play, on one low stand close to
 * the child (tools/build/kavitabandar.js). Nothing else is in the place.
 *
 *   bandarnatak   the stand, a pale round of light behind it, a small feast
 *                 table with one big bowl of steaming rasgullas, Uncle Monkey
 *                 and his clothes, three friends (a girl who serves, a rabbit
 *                 and a squirrel), and the line of the poem in the air
 *
 * Every line is ACTED at its word: he hops into his pajama; strides to the
 * feast; the kurta, the cap and the shoes come to him one by one; he shows
 * off; he snatches a rasgulla and pops it in whole; it is hot, and he jumps
 * at each "उई"; his friends bring him water and fan him and he laughs at
 * himself. At the end he has learned: he BLOWS on the next one. Nobody is hurt
 * and nobody is laughed at.
 *
 * WHEN each word is said is given by the builder for each language (`times`):
 * the Hindi clips are the bare line, the others add its meaning, so the same
 * word comes at a different moment in each.
 *
 * The players are in bandar-cast.js. Everything runs on the step's own clock
 * (lesson-seconds.js): every headset shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { place } from './terrain.js';
import { MOUTH, apply, ball, clamp, dress, girl, made, mix, monkey, pose, rabbit, ring, rodlike, smooth, squirrel, tube, whereIs } from './bandar-cast.js';

/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.25) => clamp(Math.min((t - from) / soft, (to - t) / soft));
/** Up and down again once, between two times. */
const arch = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin(Math.PI * (t - from) / (to - from)));

/** The language the class is hearing: the folder of the clip being played, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/* ------------------------------------------------- steam and glints -- */

function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
/** A curl of steam: a soft S, white in the middle and blue-grey at its edge, so it is seen on a pale page. */
const curlTexture = () => canvasTexture(128, 256, (ctx) => {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const line = (width, color, blur) => {
    ctx.lineWidth = width; ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = blur;
    ctx.beginPath(); ctx.moveTo(64, 236);
    ctx.bezierCurveTo(8, 190, 30, 150, 64, 128); ctx.bezierCurveTo(104, 100, 112, 62, 64, 22);
    ctx.stroke();
  };
  line(30, 'rgba(110,145,190,0.6)', 12); line(17, 'rgba(255,255,255,0.95)', 4);
});
/** A little puff, for his mouth. */
const puffTexture = () => canvasTexture(128, 128, (ctx) => {
  for (const [r, c] of [[56, 'rgba(120,150,185,0.75)'], [48, 'rgba(255,255,255,1)']]) {
    ctx.fillStyle = c;
    for (const [x, y, k] of [[64, 74, 0.72], [42, 70, 0.5], [86, 70, 0.5], [54, 48, 0.52], [78, 50, 0.48]]) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.fill(); }
  }
});
const glintTexture = () => canvasTexture(128, 128, (ctx) => {
  ctx.translate(64, 64);
  const star = (long, thick, color) => {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2, d = i % 2 ? thick : long; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
    ctx.closePath(); ctx.fill();
  };
  star(62, 15, '#ffb400'); star(46, 10, '#fff6c8');
});
let milkPaint = null;
/** What the rasgullas are made of: milk-white, each with its own shaded underside, so a heap of them is still seen as many. */
function milk() {
  milkPaint ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, toneMapped: false });
  return milkPaint;
}
function spriteOf(map, order = 6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.userData.castShadow = false; s.renderOrder = order; s.visible = false;
  return s;
}

/* ----------------------------------------------------------- writing -- */

let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('BandarHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch(() => {});
  return hindiFace;
}
/**
 * A line of the poem in one or two rows, facing the child. `rows`: each a list
 * of `[text, colour]`; `tall`: the height of a letter's body in metres. The
 * browser's own shaper sets the Hindi; the strokes are hardly thickened (2.4%
 * of the letter), so no small mark is filled in.
 */
function writing(rows, tall) {
  const SIZE = 150, PAD = 46, PITCH = SIZE * 1.52;
  const canvas = document.createElement('canvas');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  mesh.visible = false; mesh.renderOrder = 2;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d');
    const font = `${SIZE}px "BandarHindi", sans-serif`;
    ctx.font = font;
    const widths = rows.map((bits) => bits.map(([text]) => ctx.measureText(text).width));
    const across = widths.map((w) => w.reduce((a, b) => a + b, 0));
    canvas.width = Math.ceil(Math.max(...across) + PAD * 2);
    canvas.height = Math.ceil(PITCH * rows.length + SIZE * 0.5);
    ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const ink of [false, true]) {
      rows.forEach((bits, j) => {
        let x = (canvas.width - across[j]) / 2;
        const base = SIZE * 1.18 + j * PITCH;
        bits.forEach(([text, color], i) => {
          ctx.lineWidth = SIZE * (ink ? 0.024 : 0.16); ctx.strokeStyle = ink ? color : '#fffaf0';
          ctx.strokeText(text, x, base);
          if (ink) { ctx.fillStyle = color; ctx.fillText(text, x, base); }
          x += widths[j][i];
        });
      });
    }
    texture.needsUpdate = true;
    const metre = tall / (SIZE * 0.62); // a letter's body is about 0.62 of the font size
    mesh.userData.size = [canvas.width * metre, canvas.height * metre];
  });
  return mesh;
}
const INK = '#4a2816', P_BLUE = '#1f5fd6', P_ORANGE = '#d86a00', P_RED = '#d3202f', P_GREEN = '#0c8458', P_PINK = '#d81b60';
const LINES = {
  title: [[['बंदर मामा', P_ORANGE]], [['पहन ', INK], ['पजामा', P_BLUE]]],
  one: [[['बंदर मामा', INK]], [['पहन ', INK], ['पजामा', P_BLUE], [',', INK]]],
  two: [[['दावत', P_PINK], [' खाने आए।', INK]]],
  three: [[['ढीला ', INK], ['कुर्ता', P_ORANGE], [',', INK]], [['टोपी', P_RED], [', ', INK], ['जूता', P_GREEN], [',', INK]]],
  four: [[['पहन बहुत ', INK], ['इतराए', P_PINK], ['।', INK]]],
  five: [[['रसगुल्ले', P_PINK], [' की कही जो उसने,', INK]], [['मुँह में अपने डाला,', INK]]],
  six: [[['उई-उई', P_RED], [' कर उछल पड़े,', INK]], [['मुँह में पड़ गया ', INK], ['छाला', P_RED], ['!', INK]]],
  bye: [[['टाटा,', P_PINK]], [['बंदर मामा!', P_ORANGE]]],
};

/* ------------------------------------------------- where things stand -- */

const HOME = { x: -0.86, z: -2.45 }, EAT = { x: -0.42, z: -2.5 };
const TABLE = { x: 0.84, z: -2.56, y: 0.42 };
const G = { x: 0.42, z: -3.02 }, S = { x: 1.38, z: -3.04, y: 0.22 }, R = { x: 1.76, z: -2.56 };
/** Behind the stand, where nobody is seen: he comes up from there in the first step. */
const HID = { x: -1.12, z: -3.98, y: -1.95 };
const BALL = 0.088;
/** Where he runs: round behind his friends to the far end of the table, and back the same way (in front he would be too near, and hide the words). */
const ROUND = new THREE.CatmullRomCurve3([[HOME.x, HOME.z], [-0.2, -3.4], [0.85, -3.55], [1.72, -3.3], [1.98, -3.02], [1.6, -3.4], [0.6, -3.55], [-0.3, -3.3], [HOME.x, HOME.z]].map(([x, z]) => new THREE.Vector3(x, 0, z)));

AFRAME.registerComponent('bandarnatak', {
  schema: {
    acts: { type: 'string', default: '' },
    /** `{ act: { hi: [seconds…], en: […], mr: […], or: […] } }`: when the words are said. */
    times: { type: 'string', default: '{}' },
    stand: { type: 'number', default: 0.42 },
    glow: { type: 'color', default: '#fff6e8' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.times = JSON.parse(this.data.times);
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);
    const H = this.data.stand;

    // The stand: a low oval, a pale top, a warm side.
    const stand = made([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.06, 72), matrix: place(0, -0.03, -2.72, { sx: 2.0, sz: 0.98 }), color: '#f6e2c6' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.985, 0.03, 72, 1, true), matrix: place(0, -0.075, -2.72, { sx: 2.0, sz: 0.98 }), color: '#ffffff' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.97, H - 0.08, 72, 1, true), matrix: place(0, -0.08 - (H - 0.08) / 2, -2.72, { sx: 2.0, sz: 0.98 }), color: '#ee9a80', shade: [0.86, 1.02] },
    ], { casts: false, takes: true });
    root.add(stand);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(3.7, 96), new THREE.MeshBasicMaterial({ color: this.data.glow, fog: false, toneMapped: false }));
    glow.position.set(0.22, 0.95, -4.3);
    glow.userData.castShadow = false; glow.userData.receiveShadow = false;
    root.add(glow);

    /* The feast: a low table, a bright cloth, one big bowl. */
    const cloth = new THREE.LatheGeometry([[0, 0], [0.94, 0], [0.99, -0.02], [1.0, -0.06], [1.03, -0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
    const table = made([
      { geometry: cloth, matrix: place(0, 0, 0, { sx: 0.56, sz: 0.36 }), color: '#d6286a', shade: [0.88, 1.05] },
      { geometry: new THREE.CylinderGeometry(1.032, 1.036, 0.035, 48, 1, true), matrix: place(0, -0.285, 0, { sx: 0.56, sz: 0.36 }), color: '#ffcf3f' },
      ...Array.from({ length: 14 }, (_, i) => { const q = (i / 14) * Math.PI * 2; return ball(0.026, Math.sin(q) * 0.57, -0.17, Math.cos(q) * 0.367, i % 2 ? '#ffffff' : '#ffcf3f', { sz: 0.35, ry: q }, [1, 1], 10, 8); }),
      ...[-1, 1].map((s) => rodlike(0.035, 0.035, 0.14, s * 0.36, -0.35, 0.1, '#a8642f')), rodlike(0.24, 0.24, 0.2, S.x - TABLE.x, -0.32, S.z - TABLE.z, '#c98544', {}, 20),
    ], { takes: true });
    table.position.set(TABLE.x, TABLE.y, TABLE.z);
    root.add(table);
    this.bowl = new THREE.Group();
    this.bowl.position.set(TABLE.x, TABLE.y, TABLE.z + 0.02);
    const wall = new THREE.LatheGeometry([[0, 0], [0.16, 0], [0.17, 0.02], [0.26, 0.06], [0.325, 0.13], [0.345, 0.19], [0.33, 0.192], [0.3, 0.13]].map(([x, y]) => new THREE.Vector2(x, y)), 44);
    this.bowl.add(made([
      { geometry: wall, matrix: place(0, 0, 0), color: '#1899ad', shade: [0.8, 1.12] }, ring(0.338, 0.013, 0, 0.19, 0, '#ffffff', { rx: Math.PI / 2 }, Math.PI * 2, 44),
      ...Array.from({ length: 16 }, (_, i) => { const q = (i / 16) * Math.PI * 2; return ball(0.02, Math.sin(q) * 0.315, 0.118, Math.cos(q) * 0.315, '#ffffff', {}, [1, 1], 8, 6); }),
      rodlike(0.315, 0.315, 0.01, 0, 0.165, 0, '#f3b44a', {}, 40),
    ], { takes: true }));
    const heap = [[0, 0.2, 0.2], [-0.19, 0.2, 0.09], [0.19, 0.2, 0.09], [-0.12, 0.2, -0.13], [0.12, 0.2, -0.13], [0, 0.19, 0.0], [-0.1, 0.31, 0.07], [0.1, 0.31, 0.06], [0, 0.31, -0.08], [0, 0.4, 0.02]];
    this.bowl.add(made(heap.map(([x, y, z]) => ball(BALL, x, y, z, '#fbf5ea', {}, [0.66, 1.0], 20, 14)), { material: milk() }));
    root.add(this.bowl);

    this.m = monkey(); this.g = girl(); this.r = rabbit(); this.s = squirrel();
    root.add(this.m.group, this.g.group, this.r.group, this.s.group, this.m.held, this.m.kurtaAir, this.m.capAir, ...this.m.shoesAir);

    // A rasgulla by itself: whole, and with one polite bite out of it.
    const whole = () => made([ball(BALL, 0, 0, 0, '#fbf5ea', {}, [0.72, 1.0], 22, 16)], { material: milk() });
    this.sweet = whole();
    const bitten = whole(), at = bitten.geometry.attributes.position, c = new THREE.Vector3(-BALL * 0.75, BALL * 0.75, BALL * 0.35), v = new THREE.Vector3();
    for (let i = 0; i < at.count; i += 1) { v.fromBufferAttribute(at, i); if (v.distanceTo(c) < BALL * 0.72) { v.sub(c).setLength(BALL * 0.72).add(c); at.setXYZ(i, v.x, v.y, v.z); } }
    bitten.geometry.computeVertexNormals();
    this.bitten = bitten;
    this.shares = [0, 1, 2].map(whole);
    // The serving spoon: its round end is the group's place, the handle goes off to the right.
    this.spoon = new THREE.Group();
    this.spoon.add(made([{ geometry: new THREE.SphereGeometry(0.1, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), matrix: place(0, 0, 0, { sy: 0.7 }), color: '#c8ced8', shade: [0.85, 1.1] }, rodlike(0.013, 0.015, 0.3, 0.23, 0.03, -0.02, '#b9c0cc', { rz: Math.PI / 2 + 0.2 }, 10)]));
    // The water, and the fan.
    this.glass = new THREE.Group();
    this.water = made([rodlike(0.058, 0.05, 0.13, 0, 0.065, 0, '#4db4f2', {}, 22, [0.94, 1.06])]);
    const clear = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.058, 0.19, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.45, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false }));
    clear.position.y = 0.095; clear.renderOrder = 5; clear.userData.castShadow = false;
    this.glass.add(this.water, clear, made([ring(0.07, 0.006, 0, 0.19, 0, '#ffffff', { rx: Math.PI / 2 }), rodlike(0.058, 0.058, 0.012, 0, 0.006, 0, '#d8f0ff')]));
    this.fan = new THREE.Group();
    this.fan.add(made([
      rodlike(0.165, 0.165, 0.012, 0, 0.25, 0, '#ffcf3f', { rx: Math.PI / 2 }, 32), rodlike(0.13, 0.13, 0.018, 0, 0.25, 0, '#e8457a', { rx: Math.PI / 2 }, 32), rodlike(0.075, 0.075, 0.024, 0, 0.25, 0, '#ffffff', { rx: Math.PI / 2 }, 28),
      rodlike(0.014, 0.016, 0.2, 0, 0.02, 0, '#a8642f', {}, 10),
    ]));
    root.add(this.sweet, this.bitten, ...this.shares, this.spoon, this.glass, this.fan);

    const curl = curlTexture(), puff = puffTexture(), glint = glintTexture();
    this.curls = [0, 1, 2, 3].map(() => spriteOf(curl, 3));
    this.sweetSteam = [0, 1].map(() => spriteOf(curl, 7));
    this.puffs = [0, 1, 2, 3, 4, 5].map(() => spriteOf(puff, 7));
    this.glints = [0, 1, 2].map(() => spriteOf(glint, 8));
    root.add(...this.curls, ...this.sweetSteam, ...this.puffs, ...this.glints);

    this.words = Object.fromEntries(Object.entries(LINES).map(([key, rows]) => {
      const w = writing(rows, 0.19);
      w.position.set(1.16, 2.42, -3.2);
      root.add(w);
      return [key, w];
    }));
    this.at = new THREE.Vector3(); this.b = new THREE.Vector3();
  },

  write(key, since, t, until = Infinity) {
    const w = this.words[key];
    if (!w?.userData.size || t < since || t > until) return;
    const u = clamp((t - since) / 0.35), pop = (1 + 0.1 * Math.sin(Math.PI * u)) * (0.65 + 0.35 * smooth(u));
    w.visible = true;
    w.scale.set(w.userData.size[0] * pop, w.userData.size[1] * pop, 1);
    w.material.opacity = Math.min(u * 1.6, clamp((until - t) / 0.2), 1);
  },

  tick() {
    if (!showing(this.el)) return;
    const act = this.acts[Math.max(0, stepNumber() - 1)] ?? 'hello';
    const t = stepSeconds(), T = lessonSeconds();
    const lang = spoken(), said = this.times[act]?.[lang] ?? this.times[act]?.en ?? [];
    const { m: MM, root } = this;

    /* Everybody at rest; the act then changes what it needs. */
    const m = pose(HOME.x, HOME.z), g = pose(G.x, G.z), s = pose(S.x, S.z, { y: S.y }), r = pose(R.x, R.z);
    const crowd = [g, s, r];
    const wear = { pajama: 1, kurta: 1, cap: 1, shoes: 1, long: 0, flare: 0, sway: 0.4 * Math.sin(T * 1.6), cord: 1 };
    const tail = { sway: 0.1, speed: 2, up: 0 };
    for (const o of [MM.held, MM.kurtaAir, MM.capAir, ...MM.shoesAir, this.sweet, this.bitten, ...this.shares, this.spoon, this.glass, this.fan, ...this.sweetSteam, ...this.puffs, ...this.glints]) o.visible = false;
    for (const w of Object.values(this.words)) w.visible = false;
    /** What is worked out after the figures are posed (it hangs on their hands). */
    const later = [];
    let steam = 1;

    crowd.forEach((p, i) => { p.gaze = [clamp((m.x - p.x) * 1.2, -1, 1) * 0.8, 0]; p.turn = -0.22; p.roll = 0.02 * Math.sin(T * 1.5 + i * 2); });
    r.stretch = 0;

    /* ---- moves the acts share ---- */
    const bodyPoint = (f, p, w) => {
      const x = w[0] - p.x, z = w[2] - p.z, c = Math.cos(-p.yaw), n = Math.sin(-p.yaw);
      return [x * c + z * n, w[1] - p.y - f.tall, -x * n + z * c];
    };
    /** Go from one place to another between two times, stepping (or hopping `hop` high). */
    const go = (p, from, to, t0, t1, { hop = 0, steps = 3, face: turn = 1 } = {}) => {
      const k = clamp((t - t0) / (t1 - t0)), e = smooth(k);
      p.x = mix(from.x, to.x, e); p.z = mix(from.z, to.z, e); p.y = mix(from.y ?? 0, to.y ?? 0, e);
      if (k > 0 && k < 1) {
        const way = Math.atan2(to.x - from.x, to.z - from.z);
        p.yaw = way * 0.5 * Math.sin(Math.PI * clamp(k * 1.05)) ** 0.5 * turn;
        if (hop) { const h = Math.abs(Math.sin(k * steps * Math.PI)); p.y += hop * h; p.crouch = 0.25 * (1 - h); } else { p.stride = k * steps * Math.PI; p.amp = 0.75 * Math.sin(Math.PI * k) ** 0.4; p.y += 0.035 * Math.abs(Math.cos(p.stride)); }
      }
      return k;
    };
    const glintAt = (i, x, y, z, since, size = 0.34) => {
      const k = arch(t, since, since + 0.6), q = this.glints[i];
      if (k <= 0) return;
      q.visible = true; q.position.set(x, y, z); q.scale.setScalar(size * k); q.material.opacity = 1; q.material.rotation = (t - since) * 1.2;
    };
    const cheerAll = (since, until, mouth = MOUTH.grin) => crowd.forEach((p, i) => {
      const k = during(t, since + i * 0.08, until, 0.2);
      if (k <= 0) return;
      p.hands = ['clap', 'clap']; p.mouth = mouth; p.y += 0.05 * k * Math.abs(Math.sin(t * 6.5 + i));
      if (mouth === MOUTH.laugh) p.eyes = 'happy';
    });
    const giggle = (since, until) => crowd.forEach((p, i) => {
      if (t < since + i * 0.12 || t > until) return;
      p.eyes = 'happy'; p.mouth = MOUTH.smile; p.hands = [['rest', 'giggle', during(t, since + i * 0.12, until, 0.3)], 'rest'];
      p.y += 0.022 * Math.abs(Math.sin(t * 11 + i)); p.roll += 0.03 * Math.sin(t * 11 + i);
    });
    const gaspAll = (since, until) => crowd.forEach((p, i) => {
      if (t < since || t > until) return;
      const k = during(t, since, until, 0.15);
      p.hands = [['rest', 'gasp', k], ['rest', 'gasp', k]]; p.mouth = MOUTH.oh; p.brow = 1; p.y += 0.1 * arch(t, since, since + 0.35) * (1 - i * 0.2);
    });
    /** Steam from his mouth, a puff at a time. */
    const breathe = (since, until, size = 1, away = 0.55) => later.push(() => {
      if (t < since || t > until + 0.7) return;
      whereIs(root, MM.skull, 0, -0.15, 0.4, this.at);
      this.puffs.forEach((q, i) => {
        const beat = Math.floor((t - since) / 0.75 - i / 6), k = (t - since) / 0.75 - i / 6 - beat;
        if (beat < 0 || since + (beat + i / 6) * 0.75 > until) return;
        const way = i % 2 ? 1 : -1;
        q.visible = true;
        q.position.set(this.at.x + way * (0.12 + away * k), this.at.y + 0.02 + 0.34 * k * k, this.at.z + 0.06);
        q.scale.setScalar((0.09 + 0.15 * k) * size); q.material.opacity = 0.95 * (1 - k) ** 0.7;
      });
    });
    const steamOn = (thing, strength) => {
      this.sweetSteam.forEach((q, i) => {
        const k = (T * 0.75 + i / 2) % 1;
        q.visible = strength > 0.03;
        q.position.set(thing.x + (i ? 0.035 : -0.035), thing.y + 0.1 + 0.16 * k, thing.z + 0.02);
        q.scale.set(0.11, 0.2, 1); q.material.opacity = strength * Math.min(1, 1.9 * Math.sin(Math.PI * k));
      });
    };

    /* ---- the acts, each on times of its own ---- */

    /** He gets into his pajama: holds it up, one leg, the other leg, up it comes, the cord, a pat. */
    const pajamaOn = ({ hold, one, two, pull, snap }) => {
      Object.assign(wear, { pajama: t >= snap - 0.12 ? 1 : 0, kurta: 0, cap: 0, shoes: 0, cord: ramp(t, snap - 0.1, snap + 0.1) });
      const h = MM.held, tall = MM.tall;
      if (t < snap - 0.12) {
        const down = ramp(t, one - 0.34, one - 0.04), up = ramp(t, pull, snap - 0.15);
        const bunch = 0.42;
        h.visible = t >= hold;
        const shown = ramp(t, hold, hold + 0.28);
        const high = tall + 0.33, low = 0.5 * bunch + 0.1;
        h.scale.set(shown, shown * mix(mix(1, bunch, down), 1, up), shown);
        h.position.set(m.x, mix(mix(high, low, down), tall, up), m.z + mix(mix(0.46, 0.12, down), 0, up));
        h.rotation.set(0, 0, 0.09 * Math.sin(t * 9) * (1 - down));
        const waist = h.position.y + 0.12 * h.scale.y - tall;
        const bend = down * (1 - up);
        m.lean = 0.24 * bend; m.crouch = 0.2 * bend; m.nod = 0.06 * bend;
        const drop = 0.5 * (1 - Math.cos(m.crouch * 1.05));
        m.hands = [-1, 1].map((q) => [q * 0.27, waist + drop + 0.1 * bend, mix(mix(0.46, 0.32, down), 0.24, up), 1, -0.3, 0]);
        m.mouth = down < 0.5 ? MOUTH.grin : MOUTH.smile; m.gaze = [0, -0.7 * down * (1 - up)]; m.brow = 0.5;
        // One leg, then the other: each comes high and goes in; he hops on the one he stands on.
        const legs = [arch(t, one - 0.08, one + 0.5), arch(t, two - 0.08, two + 0.5)];
        if (legs[0] > 0 || legs[1] > 0) {
          m.legs = legs.map((k) => ({ lift: 1.62 * k, knee: 0.75 * k, out: 0.42 * k }));
          m.y = 0.1 * Math.max(...legs) * Math.abs(Math.sin((t - one) * 9)); m.crouch = 0; m.roll = 0.14 * (legs[0] - legs[1]); m.mouth = { ...MOUTH.grin, skew: 0.12 };
        }
        if (up > 0 && up < 1) { m.tilt = 0.1 * Math.sin(t * 22); m.y = 0.03 * Math.abs(Math.sin(t * 22)); }
      } else {
        // The cord: out to both sides with a snap, and a pat for his tummy.
        const tug = arch(t, snap - 0.12, snap + 0.42);
        m.squash = 0.07 * arch(t, snap, snap + 0.3); m.y = 0.06 * arch(t, snap + 0.02, snap + 0.35);
        m.hands = [-1, 1].map((q) => [q * (0.07 + 0.34 * tug), 0.15 + 0.03 * tug, 0.36 - 0.05 * tug, 1, 0, 0]);
        m.mouth = tug > 0.4 ? MOUTH.oh : MOUTH.grin; m.brow = tug;
        if (t > snap + 0.5) { m.hands = ['belly', 'belly']; m.mouth = MOUTH.grin; m.eyes = (t - snap) % 2.4 > 1.5 ? 'happy' : 'open'; m.roll = 0.05 * Math.sin(t * 4); m.tilt = 0.04 * Math.sin(t * 8); }
        glintAt(0, m.x + 0.2, tall + 0.3, m.z + 0.42, snap, 0.36);
      }
    };

    /** He strides across to the feast, rubbing his hands; a sniff; his eyes grow round. */
    const toFeast = ({ start, there, sniff = there + 0.1, eyes = sniff + 0.8 }) => {
      Object.assign(wear, { kurta: 0, cap: 0, shoes: 0 });
      go(m, HOME, EAT, start, there, { steps: 3 });
      m.hands = ['rub', 'rub']; m.mouth = MOUTH.grin; m.gaze = [0.6, 0];
      const smell = during(t, sniff, eyes, 0.15);
      if (smell > 0) { m.nod = -0.16 * smell - 0.03 * Math.sin(t * 16) * smell; m.turn = 0.32 * smell; m.eyes = 'shut'; m.mouth = MOUTH.smile; m.y += 0.02 * smell; m.lean = 0.1 * smell; }
      if (t >= eyes) {
        const k = ramp(t, eyes, eyes + 0.25);
        m.turn = 0.34; m.lean = 0.14; m.brow = 1.1 * k; m.gaze = [0.9, -0.45]; m.mouth = t < eyes + 0.7 ? MOUTH.oh : MOUTH.laugh; m.y += 0.1 * arch(t, eyes, eyes + 0.35);
        tail.sway = 0.2; tail.speed = 6;
      }
      crowd.forEach((p, i) => {
        const k = during(t, start - 0.1 + i * 0.1, eyes + 1.6, 0.3);
        p.hands = [['rest', 'namaste', k], ['rest', 'namaste', k]]; p.nod = 0.22 * arch(t, there - 0.4 + i * 0.1, there + 0.7 + i * 0.1); p.mouth = MOUTH.grin; if (p.nod > 0.12) p.eyes = 'happy';
      });
    };

    /** The kurta, the cap, the shoes: each comes big through the air and lands at its word, with a glint. */
    const getDressed = ({ kurta, cap, shoes, again = [], until = 99 }) => {
      const kOn = kurta + 0.12, cOn = cap + 0.12, sOn = shoes + 0.14;
      Object.assign(wear, { kurta: t >= kOn ? 1 : 0, cap: t >= cOn ? 1 : 0, shoes: t >= sOn ? 1 : 0, long: 1 });
      m.mouth = MOUTH.grin; m.gaze = [0, 0.6]; m.brow = 0.6;
      if (t < kOn) {
        const k = clamp((t - (kOn - 0.62)) / 0.62), e = k * k, o = MM.kurtaAir;
        o.visible = k > 0;
        o.position.set(m.x, MM.tall + 1.28 * (1 - e) + 0.02, m.z + 0.02);
        const room = 1 - smooth((k - 0.84) / 0.16); // wide enough to pass over his big head without his face coming through
        o.scale.set(1 + 0.3 * room, 1 + 0.12 * room, 1 + 0.85 * room); o.rotation.z = 0.14 * Math.sin(t * 9) * (1 - e);
        m.hands = [['rest', 'cheer', k * 2], ['rest', 'cheer', k * 2]];
      } else {
        const land = arch(t, kOn, kOn + 0.32);
        m.squash = 0.08 * land; wear.flare = 0.7 * land; wear.sway += 1.5 * Math.sin((t - kOn) * 9) * Math.exp(-(t - kOn) * 2.2);
        m.hands = ['open', 'open'];
      }
      if (t < cOn) {
        const k = clamp((t - (cOn - 0.5)) / 0.5), o = MM.capAir;
        if (k > 0) {
          o.visible = true;
          o.position.set(m.x - 0.62 * (1 - k), MM.tall + 1.15 + 0.24 * Math.sin(Math.PI * (0.25 + 0.75 * k)), m.z + 0.12 * (1 - k));
          o.scale.setScalar(1 + 0.5 * (1 - k)); o.rotation.set(0.3 * (1 - k), k * 7, 0.5 * (1 - k));
        }
      } else m.squash += 0.05 * arch(t, cOn, cOn + 0.25);
      if (t < sOn) {
        const k = clamp((t - (sOn - 0.5)) / 0.5);
        if (k > 0) {
          MM.shoesAir.forEach((o, i) => {
            const q = i ? 1 : -1;
            o.visible = true;
            o.position.set(m.x + q * mix(0.72, 0.125, smooth(k)), 0.09 + 0.5 * Math.sin(Math.PI * k), m.z + 0.35 * (1 - k)); o.rotation.set(0, q * mix(1.3, 0.62, k), 0); o.scale.setScalar(1 + 0.75 * (1 - k));
          });
          m.y = 0.2 * Math.sin(Math.PI * clamp(k * 1.05)) ; m.gaze = [0, -0.8];
          m.legs = [0, 1].map(() => ({ lift: 0.3 * k, knee: 0.3 * k, out: 0.3 * Math.sin(Math.PI * k) }));
        }
      }
      glintAt(0, m.x + 0.34, MM.tall + 0.36, m.z + 0.42, kOn, 0.42);
      glintAt(1, m.x + 0.16, MM.tall + 1.25, m.z + 0.36, cOn, 0.42);
      glintAt(2, m.x + 0.3, 0.24, m.z + 0.42, sOn, 0.42);
      // Each once more: the flapping sleeves, a tip of the cap, a foot held out.
      const [k2, c2, s2] = again;
      if (k2 && t > Math.max(k2 - 0.15, sOn + 0.1) && t < until) {
        const sleeves = during(t, k2 - 0.15, c2 - 0.1, 0.25), tip = during(t, c2 - 0.2, s2 - 0.15, 0.25), foot = during(t, s2 - 0.15, until, 0.3);
        m.gaze = [0, 0];
        if (sleeves > 0) { m.hands = [-1, 1].map((q) => [q * (MM.sx + 1.5 * MM.a), MM.sy + (0.05 + 0.5 * Math.sin(t * 8 + (q > 0 ? 0 : 1.4))) * MM.a, 0.5 * MM.a, 0.2, -1, -0.2]); m.turn = 0.3 * Math.sin((t - k2) * 3.2); m.gaze = [Math.sin((t - k2) * 3.2), -0.4]; m.mouth = MOUTH.laugh; }
        if (tip > 0) { m.hands = ['hips', ['open', [0.36, 1.12, 0.2, 1, 0.2, 0.1], tip]]; m.cock = -0.14 * tip; m.mouth = MOUTH.smirk; m.lids = true; wear.long = 1 - 0.85 * tip; glintAt(1, m.x + 0.12, MM.tall + 1.27, m.z + 0.36, c2, 0.4); }
        if (foot > 0) {
          m.hands = ['hips', 'open']; m.legs = [{}, { lift: 0.62 * foot, knee: 0.12, out: 0.42 * foot }]; m.roll = 0.1 * foot; m.gaze = [0.5, -0.9]; m.nod = 0.16 * foot; m.turn = 0.18; m.mouth = MOUTH.grin; wear.long = mix(1, 0.4, foot);
          glintAt(2, m.x + 0.5, 0.42, m.z + 0.5, s2 + 0.1, 0.42);
        }
      }
      crowd.forEach((p, i) => { p.gaze = [-0.9, 0.3]; p.mouth = MOUTH.grin; for (const x of [kOn, cOn, sOn]) p.y += 0.06 * arch(t, x + i * 0.04, x + 0.3 + i * 0.04); if (t > sOn) { p.hands = ['clap', 'clap']; } });
    };

    /** Chin up, hands on his hips, to and fro; a twirl; the cap; the shoes. */
    const showOff = ({ start, legs: walks, twirl, tip, shoes, until = 99 }) => {
      wear.long = 0.55;
      m.hands = ['hips', 'hips']; m.lids = true; m.mouth = MOUTH.smirk; m.nod = -0.13; m.lean = -0.07; m.brow = 0.4;
      m.cock = 0.06 * Math.sin(t * 5);
      let from = HOME;
      for (const [t0, t1, x] of walks) {
        if (t < t0) break;
        const to = { x, z: HOME.z };
        go(m, from, to, t0, t1, { steps: Math.max(2, Math.round((t1 - t0) / 0.3)) });
        if (t < t1) { m.roll = 0.09 * Math.sin(m.stride); m.amp *= 1.15; m.turn = -0.6 * m.yaw; }
        from = to;
      }
      if (t > start && t < walks[0][0]) m.lean = -0.07 - 0.05 * ramp(t, start, start + 0.3);
      const spin = clamp((t - twirl) / 0.95);
      if (spin > 0 && spin < 1) {
        m.yaw = smooth(spin) * Math.PI * 4; wear.flare = Math.sin(Math.PI * spin) ** 0.6; m.hands = ['open', 'open']; wear.long = 1; m.y = 0.06 * Math.sin(Math.PI * spin); m.lids = false; m.eyes = 'happy'; m.mouth = MOUTH.laugh; tail.up = 0.4;
      } else if (t > twirl) wear.flare = 0.5 * Math.exp(-(t - twirl - 0.95) * 5);
      if (tip && t > tip - 0.1 && t < shoes) { const k = during(t, tip - 0.1, shoes - 0.05, 0.25); m.hands = ['hips', ['hips', [0.36, 1.12, 0.2, 1, 0.2, 0.1], k]]; m.cock = -0.16 * k; wear.long = 0.2; glintAt(0, m.x + 0.14, MM.tall + 1.27, m.z + 0.36, tip + 0.2, 0.42); }
      if (shoes && t >= shoes && t < until) {
        const k = during(t, shoes, until, 0.3), left = (t - shoes) % 1.7 > 0.85 ? 1 : 0;
        const legs = [{}, {}]; legs[1 - left] = { lift: 0.6 * k, knee: 0.12, out: 0.42 * k };
        m.legs = legs; m.roll = (left ? -1 : 1) * 0.09 * k; m.gaze = [left ? -0.6 : 0.6, -0.9]; m.nod = 0.13 * k; m.lids = false; m.mouth = MOUTH.grin; m.lean = 0;
        glintAt(1, m.x + (left ? -0.5 : 0.5), 0.4, m.z + 0.5, shoes + 0.25 + (left ? 0.85 : 0), 0.4);
      }
      giggle(start + 0.5, twirl - 0.1); cheerAll(twirl, tip ? tip + 0.7 : 99); if (tip) giggle(tip + 0.8, 99);
      crowd.forEach((p) => { p.gaze = [clamp((m.x - p.x) * 0.9, -1, 1), 0.1]; });
    };

    /** He asks; the girl holds one out, steaming, on her spoon; he snatches it and in it goes, whole. */
    const eats = ({ start, ask, serve, grab, pop, hint = 999 }) => {
      if (t < start + 0.5) go(m, HOME, EAT, start, start + 0.5, { hop: 0.16, steps: 1, face: 0.5 }); else { m.x = EAT.x; m.z = EAT.z; }
      m.turn = 0.34; m.gaze = [0.8, -0.3]; m.brow = 0.8; m.lean = 0.08; tail.sway = 0.2; tail.speed = 6;
      const asking = t < serve;
      m.mouth = asking && Math.sin(t * 15) > 0 ? MOUTH.grin : MOUTH.laugh;
      m.hands = ['belly', t < ask + 0.2 ? ['rest', [0.6, 0.17 + 0.03 * Math.sin(t * 12), 0.42, 0.3, -1, 0], ramp(t, start + 0.1, start + 0.4)] : 'rub'];
      if (t >= ask + 0.2) m.hands[0] = 'rub';
      // The girl: the spoon into the bowl, and out to him with one on it.
      const dip = ramp(t, start, ask), out = ramp(t, serve - 0.55, serve), back = ramp(t, pop + 0.2, pop + 0.9);
      const lift = Math.sin(Math.PI * out) * 0.05;
      const end = [mix(0.72, 0.04, out), mix(0.8 - 0.05 * dip, 0.76, out) + lift + 0.02 * Math.sin(t * 3), mix(-2.6, -2.42, out)];
      end[0] = mix(end[0], 0.2, back); end[1] = mix(end[1], 0.34, back); end[2] = mix(end[2], -2.8, back);
      this.spoon.visible = true; this.spoon.position.set(...end); this.spoon.rotation.set(0, 0.25, 0);
      g.hands = [bodyPoint(this.g, g, [end[0] + 0.34, end[1] + 0.08, end[2] - 0.1]).concat([0.4, -1, 0]), 'rest'];
      g.mouth = MOUTH.grin; g.gaze = [-0.6, 0];
      const hand = [end[0] - 0.02, end[1] + 0.05, end[2] + 0.02];
      const got = ramp(t, grab - 0.28, grab), eat = ramp(t, grab, mix(grab, pop, 0.5)), into = ramp(t, mix(grab, pop, 0.68), pop - 0.02);
      if (t > grab - 0.28) {
        m.mouth = MOUTH.laugh; m.nod = 0.1 * got - 0.12 * arch(t, grab, pop + 0.1);
        const at = bodyPoint(MM, m, hand);
        const mouth = [0.09, MM.lip[1] - 0.27, MM.lip[2] + 0.12]; // under the ball, so the ball and his open mouth are both seen
        m.hands = ['belly', [[...at, 0.6, -0.8, 0], [...mouth, 1, -0.7, 0], eat]];
        if (got < 1) m.hands[1] = ['rub', [...at, 0.6, -0.8, 0], got];
        if (eat > 0.55) m.mouth = MOUTH.hot;
      }
      if (t > serve - 0.55 && t < pop) {
        later.push(() => {
          const sw = this.sweet;
          sw.visible = true;
          // It grows as it comes out of the bowl: one big white ball, seen all the way into his mouth.
          sw.position.set(end[0], end[1] + mix(0.035, 0.08, out), end[2]);
          if (t >= grab) {
            whereIs(root, MM.arms[1].hand, 0, 0, 0, this.at); this.at.y += 0.13; this.at.z += 0.07;
            whereIs(root, MM.skull, 0, -0.19, 0.27, this.b);
            sw.position.lerp(this.at, ramp(t, grab, grab + 0.12)).lerp(this.b, into);
          }
          sw.scale.setScalar(mix(1, 1.5, out) * (1 - 0.4 * into)); steamOn(sw.position, 1 - eat);
        });
      }
      if (t >= pop) {
        // Whole! Both hands to his cheeks, and one moment of bliss.
        const k = ramp(t, pop, pop + 0.2);
        wear.full = k; wear.side = Math.sin((t - pop) * 2.1);
        m.turn = 0; m.gaze = [0, 0]; m.lean = 0; m.nod = -0.05; m.brow = 0.5;
        m.hands = [['belly', 'cheeks', k], ['belly', 'cheeks', k]];
        m.eyes = 'happy'; m.mouth = { ...MOUTH.chew, h: 0.12 * Math.max(0, Math.sin((t - pop) * 9)), w: 0.24 + 0.05 * Math.sin((t - pop) * 9) };
        m.roll = 0.07 * Math.sin((t - pop) * 2.6); m.y += 0.03 * Math.abs(Math.sin((t - pop) * 2.6)); m.squash = 0.05 * arch(t, pop, pop + 0.3);
        crowd.forEach((p, i) => { p.mouth = t < pop + 1 ? MOUTH.oh : MOUTH.grin; p.brow = 1; if (i && t < pop + 1) p.hands = ['gasp', 'gasp']; });
        if (t > hint) {
          // Something is not right…
          m.eyes = 'open'; m.brow = 1.2; m.roll = 0; m.y = 0; m.mouth = { ...MOUTH.chew, c: 0 }; m.gaze = [0, 0]; m.hands = ['cheeks', 'cheeks']; tail.up = ramp(t, hint + 0.3, hint + 0.9) * 0.7; tail.sway = 0.02;
          m.roll = 0.012 * Math.sin(t * 40) * ramp(t, hint + 0.4, hint + 1.2);
          breathe(hint + 0.5, 99, 0.62, 0.4);
        }
      }
    };

    /** It is HOT: up he goes at each "उई", fanning his mouth; his cap flies off. */
    const jumps = (list, { from = HOME, capAt, until }) => {
      m.mouth = MOUTH.hot; m.brow = 1.3; m.frown = 0.7; m.gaze = [0, 0.2]; m.hands = ['fan', 'fan']; tail.up = 0.85; tail.sway = 0.05; tail.speed = 9; wear.tongue = 0.75;
      m.crouch = 0.18; m.roll = 0.05 * Math.sin(t * 13);
      let first = true;
      for (const [at, high, last] of list) {
        const k = clamp((t - at) / last), up = arch(t, at, at + last);
        if (first) { const e = smooth(k); m.x = mix(from.x, HOME.x, e); m.z = mix(from.z, HOME.z, e); first = false; }
        if (up <= 0) { if (k >= 1) m.squash += 0.09 * arch(t, at + last, at + last + 0.18); continue; }
        m.y = high * up ** 0.75; m.crouch = 0; m.roll = 0;
        const kick = Math.sin((t - at) * 21);
        m.legs = [0, 1].map((i) => ({ lift: (0.5 + 0.42 * kick * (i ? 1 : -1)) * up, knee: (0.75 - 0.4 * kick * (i ? 1 : -1)) * up, out: 0.42 * up }));
        wear.flare = 0.45 * up; m.nod = -0.12 * up;
        crowd.forEach((p, i) => { p.gaze = [-0.9, up]; p.y += 0.04 * arch(t, at + 0.05 * i, at + 0.3); });
      }
      breathe(list[0][0], until, 1);
      flyingCap(capAt);
    };
        /** His cap flies off and lands, plop, on the squirrel, who keeps it warm for him; at `back` it hops home. */
    const flyingCap = (at, back = Infinity) => {
      if (t < at || t >= back + 0.55) return;
      wear.cap = 0;
      later.push(() => {
        const o = MM.capAir, k = smooth((t - at) / 0.8), u = smooth((t - back) / 0.55);
        o.visible = true;
        whereIs(root, this.s.skull, 0, 0.145, 0.0, this.at);
        this.b.set(HOME.x, MM.tall + 1.17, HOME.z);
        const on = t < back ? k : 1 - u;
        // Off his head it drops first and then sails, so it stays under the written line.
        o.position.copy(this.b).lerp(this.at, on); o.position.y = mix(this.b.y, this.at.y, t < back ? Math.sin(on * Math.PI / 2) ** 0.8 : on) + (t < back ? 0.04 : 0.14) * Math.sin(Math.PI * on);
        o.scale.setScalar(mix(1, 0.84, on)); o.rotation.set(0, on * Math.PI * 4, on === 1 ? this.s.turn.rotation.z - 0.06 : 0.5 * Math.sin(Math.PI * on));
      });
    };
    /** Out with his tongue: there it is, one small sore spot. */
    const showsTongue = (since, until) => {
      const k = during(t, since, until, 0.2);
      if (k <= 0) return;
      m.mouth = { ...MOUTH.hot, h: 0.8 }; wear.tongue = 1.05; wear.sore = 1; m.lean = 0.16 * k; m.nod = 0.02; m.crouch = 0.12; m.roll = 0; m.brow = 0.9; m.frown = 1; m.gaze = [0.1, -0.7];
      m.hands = ['gasp', ['fan', [0.17, MM.lip[1] - 0.11, MM.lip[2] + 0.02, 1, -0.6, 0], k]];
    };
    /** Round the table, hop, hop, hop. */
    const roundTable = (since, until) => {
      if (t < since || t > until) return;
      const k = (t - since) / (until - since);
      ROUND.getPointAt(k, this.at); ROUND.getTangentAt(k, this.b);
      const hops = 8, h = Math.abs(Math.sin(k * hops * Math.PI));
      m.x = this.at.x; m.z = this.at.z; m.y = (this.at.z < -3 ? 0.2 : 0.07) * h; m.crouch = 0.34 - 0.2 * h; m.lean = 0.12;
      m.yaw = clamp(Math.atan2(this.b.x, this.b.z), -1.25, 1.25) * 0.8 * Math.sin(Math.PI * k) ** 0.4; m.roll = 0;
      m.legs = null; m.stride = k * hops * Math.PI; m.amp = 0.6;
      m.mouth = MOUTH.hot; m.hands = ['fan', 'fan']; wear.tongue = 0.75; tail.up = 0.6;
      crowd.forEach((p, i) => { const way = clamp((m.x - p.x) * 1.4, -1, 1); p.gaze = [way, 0.1]; p.turn = way * 0.5; p.mouth = MOUTH.oh; p.brow = 1; p.y += 0.03 * Math.abs(Math.sin(t * 8 + i)); });
    };
    /** The rabbit runs for water; the squirrel comes with a fan. He drinks; "aah"; he sits down with a bump and laughs at himself. */
    const comfort = ({ fetch, water, fan, aah, sit, laugh, back }) => {
      const OUT = { x: 2.05, z: -3.95, y: -1.75 }, NEAR = { x: -0.2, z: -2.28 }, SIDE = { x: -1.72, z: -2.42 };
      const drink = [water + 0.25, aah - 0.25];
      if (t > fetch) {
        if (t < fetch + 0.55) go(r, R, OUT, fetch, fetch + 0.55, { hop: 0.45, steps: 1 });
        else if (t < water - 1.25) { Object.assign(r, OUT); r.show = false; } else if (t < water - 0.85) go(r, OUT, { x: 1.85, z: -2.5 }, water - 1.25, water - 0.85, { hop: 0.4, steps: 1 });
        else go(r, { x: 1.85, z: -2.5 }, NEAR, water - 0.85, water, { hop: 0.1, steps: 4 });
        r.mouth = MOUTH.oh; r.brow = 1; r.gaze = [-0.8, 0.4];
        if (t > water) { r.mouth = MOUTH.smile; r.yaw = -0.35; r.gaze = [-0.8, 0.6]; }
      }
      if (t > fan - 1.3) {
        if (t < fan) go(s, S, SIDE, fan - 1.3, fan, { hop: 0.12, steps: 4 }); else { s.x = SIDE.x; s.z = SIDE.z; s.y = 0; s.yaw = 0.5; }
        s.gaze = [0.7, 0.6]; s.turn = 0.2;
        const beat = Math.sin(t * 9) * ramp(t, fan - 0.1, fan + 0.2);
        s.hands = ['rest', [0.2, 0.2, 0.3, 1, -0.6, 0]];
        later.push(() => { whereIs(root, this.s.arms[1].hand, 0, 0, 0, this.at); this.fan.visible = true; this.fan.position.copy(this.at); this.fan.position.z += 0.03; this.fan.rotation.set(0.1, 0.25 + 0.7 * beat, -0.3 - 0.16 * beat); });
      }
      // The glass: in the rabbit's hands, then in his.
      if (t > water - 1.25 && t < aah + 0.35) {
        const his = ramp(t, water, drink[0]), sip = during(t, drink[0], drink[1], 0.22);
        r.hands = t < drink[0] ? [-1, 1].map((q) => [q * 0.075, 0.24 + 0.14 * his, 0.3, 1, -0.5, 0]) : ['clap', 'clap'];
        const hold = [0.0, MM.lip[1] - 0.24 + 0.05 * sip, MM.lip[2] + 0.16];
        if (t > water) {
          m.hands = [-1, 1].map((q) => ['fan', [q * 0.15, hold[1], hold[2] - 0.03, 1, -0.7, 0], his]); m.lean = 0; m.y = 0;
          if (sip > 0) { m.mouth = { ...MOUTH.oh, w: 0.3 }; m.nod = -0.24 * sip; m.eyes = 'shut'; wear.tongue = 0; m.brow = 0.5; m.squash = 0.025 * Math.max(0, Math.sin((t - drink[0]) * 13)) * sip; wear.full = 0.5 * sip; wear.side = 0; }
          if (t > aah) m.hands = [-1, 1].map((q) => [[q * 0.15, hold[1], hold[2] - 0.03, 1, -0.7, 0], 'belly', ramp(t, aah, aah + 0.35)]);
        }
        later.push(() => {
          const o = this.glass; o.visible = t < aah + 0.3;
          whereIs(root, this.r.body, 0, 0.13, 0.34, this.at);
          whereIs(root, MM.skull, 0, -0.2, 0.5, this.b); this.b.y -= 0.14 * (1 - sip) + 0.19;
          o.position.copy(this.at).lerp(this.b, t > water ? his : 0); o.rotation.set(-0.7 * sip * ramp(t, drink[0], drink[1]) - 0.2 * sip, 0, 0);
          o.scale.setScalar(1.3 * (1 - ramp(t, aah + 0.05, aah + 0.3))); this.water.scale.y = 1 - 0.85 * ramp(t, drink[0] + 0.1, drink[1]);
        });
      }
      if (t > drink[1]) { m.mouth = MOUTH.aah; m.eyes = 'happy'; m.brow = 0.4; m.frown = 0; wear.tongue = 0; m.nod = -0.08; tail.up = 0; m.hands = t > aah + 0.35 ? ['belly', 'belly'] : m.hands; m.roll = 0; m.crouch = 0.05; m.squash = 0.05 * during(t, aah, aah + 0.5, 0.2); }
      if (t > sit) {
        const k = ramp(t, sit, sit + 0.25);
        m.sit = k; m.y = 0.12 * arch(t, sit, sit + 0.25) + 0.05 * arch(t, sit + 0.25, sit + 0.45); m.squash = 0.1 * arch(t, sit + 0.25, sit + 0.5); m.mouth = t < laugh ? MOUTH.oh : MOUTH.laugh; m.eyes = t < laugh ? 'open' : 'happy'; m.brow = 1 - ramp(t, laugh, laugh + 0.3) * 0.5; m.crouch = 0;
        wear.flare = 0.25 * k;
        if (t > laugh) { m.hands = ['belly', 'belly']; m.roll = 0.06 * Math.sin(t * 5); m.squash = 0.035 * Math.max(0, Math.sin(t * 14)); m.nod = -0.08 + 0.05 * Math.sin(t * 14); }
      }
      if (laugh && t > laugh + 0.2) crowd.forEach((p, i) => { p.eyes = 'happy'; p.mouth = MOUTH.laugh; p.y += 0.035 * Math.abs(Math.sin(t * 8 + i)); p.roll = 0.05 * Math.sin(t * 5 + i); if (p !== s) p.hands = ['clap', 'clap']; });
      if (back) flyingCap(-1, back);
    };

    /** Comes up from behind the stand, looks round, and hops onto it, in just his fur. */
    const comesIn = (peep, hop) => {
      Object.assign(wear, { pajama: 0, kurta: 0, cap: 0, shoes: 0 });
      const EYES = { x: HID.x, z: HID.z, y: -1.0 };
      if (t < peep) { m.show = false; return; }
      if (t < hop) { const k = ramp(t, peep, peep + 0.35); Object.assign(m, { x: HID.x, z: HID.z, y: mix(HID.y, EYES.y, k) }); m.gaze = [Math.sin((t - peep) * 5) * 0.9, 0.1]; m.brow = 1; m.hands = ['cheer', 'wave']; m.mouth = MOUTH.grin; } else {
        const k = clamp((t - hop) / 0.6);
        m.x = mix(HID.x, HOME.x, k); m.z = mix(HID.z, HOME.z, k); m.y = mix(EYES.y, 0, k) + 0.62 * Math.sin(Math.PI * k); m.squash = 0.09 * arch(t, hop + 0.6, hop + 0.85);
        m.hands = k < 1 ? ['cheer', 'cheer'] : ['rest', 'wave']; m.mouth = MOUTH.laugh;
        if (k < 1) m.legs = [{ lift: 0.7, knee: 1, out: 0.3 }, { lift: 0.7, knee: 1, out: 0.3 }];
      }
    };

    // The whole poem takes three rows under the picture: the stand rises a hand's breadth there, so no shoe is hidden.
    const higher = act === 'all' ? 0.13 * ramp(t, 0, 0.7) : act === 'bye' ? 0.13 * (1 - ramp(t, 0, 0.7)) : 0;
    root.position.y = higher;
    for (const w of Object.values(this.words)) w.position.y = 2.42 - higher;

    /* ---- the steps ---- */
    switch (act) {
      case 'hello': {
        const [name] = said;
        this.write('title', name - 0.1, t);
        crowd.forEach((p, i) => {
          p.turn = 0; p.gaze = [0, 0]; p.mouth = MOUTH.grin;
          if (t < name - 0.2) { const k = during(t, 0.15 + i * 0.12, name - 0.2, 0.3); p.hands = i === 1 ? [['rest', 'wave', k], 'rest'] : ['rest', ['rest', 'wave', k]]; p.y += 0.05 * Math.abs(Math.sin(t * 5 + i)) * k; } else { p.turn = -0.3; p.gaze = [-0.9, 0]; if (t > name + 1.1) { p.hands = ['clap', 'clap']; p.y += 0.04 * Math.abs(Math.sin(t * 6 + i)); } else { p.mouth = MOUTH.oh; p.brow = 1; } }
        });
        comesIn(name - 0.12, name + 0.75);
        const on = name + 1.45;
        if (t > on) {
          // He is on: a wave, a bounce, a wave with the other hand, his tail joining in.
          m.eyes = (t - on) % 3 > 2.1 ? 'happy' : 'open'; m.y = 0.09 * Math.abs(Math.sin((t - on) * 4.2)); m.roll = 0.07 * Math.sin((t - on) * 4.2);
          m.hands = (t - on) % 4 < 2 ? ['hips', 'wave'] : ['wave', 'hips']; m.mouth = MOUTH.laugh; tail.sway = 0.22; tail.speed = 6;
        }
        break;
      }
      case 'one': {
        const [bandar, pahan, pajama] = said;
        this.write('one', bandar - 0.1, t);
        crowd.forEach((p, i) => { p.mouth = MOUTH.grin; p.gaze = [-0.9, 0]; });
        const slow = Math.max(0.75, pajama - pahan);
        pajamaOn({ hold: bandar - 0.2, one: pahan + 0.2, two: pahan + 0.2 + slow, pull: pahan + slow + 0.75, snap: pahan + slow + 1.65 });
        cheerAll(pahan + slow + 1.9, 99);
        break;
      }
      case 'two': {
        const [daawat, , aaye] = said;
        this.write('two', daawat - 0.1, t);
        toFeast({ start: 0.05, there: Math.max(1.35, aaye + 0.25), eyes: Math.max(1.35, aaye + 0.25) + 1.0 });
        break;
      }
      case 'three': {
        const [dheela, kurta, topi, joota, k2, c2, s2] = said;
        this.write('three', dheela - 0.1, t);
        getDressed({ kurta, cap: topi, shoes: joota, again: [k2, c2, s2], until: 7.4 });
        // He hops back from the table to have room for it.
        if (t < 0.4) { const e = smooth(t / 0.4); m.x = mix(EAT.x, HOME.x, e); m.z = mix(EAT.z, HOME.z, e); m.y += 0.12 * Math.sin(Math.PI * e); if (MM.kurtaAir.visible) MM.kurtaAir.position.x = HOME.x; }
        break;
      }
      case 'four': {
        const [pahan, itraaye] = said;
        this.write('four', pahan - 0.1, t);
        const a = itraaye;
        showOff({ start: pahan, legs: [[a, a + 0.75, -1.28], [a + 0.75, a + 1.75, -0.42], [a + 1.75, a + 2.2, HOME.x]], twirl: a + 2.25, tip: a + 3.35, shoes: a + 4.05 });
        break;
      }
      case 'five': {
        const [ras, kahi, , daala] = said;
        this.write('five', ras - 0.1, t);
        eats({ start: Math.max(0, ras - 0.15), ask: kahi, serve: daala - 0.75, grab: daala - 0.35, pop: daala + 0.55, hint: 9.1 });
        break;
      }
      case 'six': {
        const [ui, ui2, uchhal, munh, chhaala, run, ran, j2, j3, water] = said;
        this.write('six', ui - 0.12, t);
        if (t < water) {
          jumps([[ui, 0.12, Math.min(0.42, ui2 - ui - 0.06)], [ui2, 0.2, Math.min(0.45, uchhal - ui2 - 0.05)], [uchhal, 0.42, 0.72], [munh, 0.1, 0.3], [munh + 0.42, 0.1, 0.3], ...(j2 ? [[j2, 0.24, 0.45], [j3, 0.36, 0.6]] : [])], { from: EAT, capAt: uchhal + 0.12, until: water });
          if (t < ui) { m.x = EAT.x; m.z = EAT.z; m.eyes = 'open'; m.mouth = { ...MOUTH.chew, c: 0 }; m.hands = ['cheeks', 'cheeks']; wear.tongue = 0; wear.full = 1; }
          gaspAll(ui, ui2 + 1.2);
          showsTongue(chhaala - 0.12, run - 0.1);
          roundTable(run, ran);
        } else flyingCap(uchhal + 0.12);
        comfort({ fetch: chhaala + 0.2, water, fan: water + 0.2, aah: water + 1.35, sit: water + 1.75, laugh: water + 2.15 });
        if (t > munh && t < run) g.hands = ['cheeks', 'cheeks'];
        break;
      }
      case 'all': {
        const [bandar, pahan, daawat, dheela, kurta, topi, joota, show, ras, kahi, daala, ui, ui2, uchhal, munh, chhaala, end] = said;
        const until = (x) => x - 0.12;
        if (t < bandar) {
          // Back to the beginning: up he gets, a spin, and he is in his own fur again.
          this.write('title', 0.1, t, until(bandar));
          const spin = clamp((t - 0.25) / 1.05), off = t > 0.78;
          wear.cap = 0; if (off) Object.assign(wear, { pajama: 0, kurta: 0, shoes: 0 });
          m.sit = 1 - ramp(t, 0, 0.25); m.yaw = smooth(spin) * Math.PI * 4; wear.flare = Math.sin(Math.PI * spin); m.y = 0.2 * Math.sin(Math.PI * spin); m.eyes = 'happy'; m.mouth = MOUTH.laugh; m.hands = ['open', 'open'];
          if (spin >= 1) m.hands = ['cheer', 'cheer'];
          for (const i of [0, 1, 2]) glintAt(i, m.x + [-0.5, 0.45, 0.1][i], [0.6, 0.9, 1.5][i], m.z + 0.4, 0.62 + i * 0.1, 0.4);
          crowd.forEach((p, i) => { p.mouth = MOUTH.laugh; p.hands = ['cheer', 'cheer']; p.y += 0.06 * Math.abs(Math.sin(t * 7 + i)); });
        } else if (t < daawat - 0.1) {
          this.write('one', bandar - 0.1, t, until(daawat));
          const gap = Math.min(0.5, (daawat - pahan - 1.0) * 0.45);
          pajamaOn({ hold: bandar - 0.1, one: Math.max(bandar + 0.45, pahan - 0.2), two: Math.max(bandar + 0.45, pahan - 0.2) + gap, pull: Math.max(bandar + 0.45, pahan - 0.2) + gap + 0.38, snap: Math.max(bandar + 0.45, pahan - 0.2) + gap + 0.82 });
        } else if (t < dheela - 0.2) {
          this.write('two', daawat - 0.1, t, until(dheela));
          const step = Math.min(0.85, (dheela - daawat) * 0.62);
          toFeast({ start: daawat - 0.1, there: daawat - 0.1 + step, sniff: 98, eyes: daawat - 0.05 + step });
        } else if (t < show - 0.12) {
          this.write('three', dheela - 0.1, t, until(show));
          getDressed({ kurta, cap: topi, shoes: joota });
          const e = ramp(t, dheela - 0.2, dheela + 0.15); m.x = mix(EAT.x, HOME.x, e); m.z = mix(EAT.z, HOME.z, e); m.y += 0.12 * Math.sin(Math.PI * e); if (MM.kurtaAir.visible) MM.kurtaAir.position.x = HOME.x;
        } else if (t < ras - 0.2) {
          this.write('four', show - 0.1, t, until(ras));
          const half = (ras - 0.3 - show - 0.95) / 2;
          showOff({ start: show - 0.1, legs: [[show - 0.1, show + half, -1.15], [show + half, show + half * 2, HOME.x]], twirl: ras - 1.25 });
        } else if (t < ui) {
          this.write('five', ras - 0.1, t, until(ui));
          eats({ start: ras - 0.2, ask: kahi, serve: daala - 0.75, grab: daala - 0.35, pop: daala + 0.12 });
        } else if (t < chhaala + 1.5) {
          this.write('six', ui - 0.1, t);
          jumps([[ui, 0.12, Math.min(0.4, ui2 - ui - 0.05)], [ui2, 0.2, Math.min(0.42, uchhal - ui2 - 0.05)], [uchhal, 0.36, 0.66], [munh, 0.1, 0.28]], { from: EAT, capAt: uchhal + 0.1, until: chhaala + 2 });
          gaspAll(ui, uchhal + 0.8);
          showsTongue(chhaala - 0.1, chhaala + 1.6);
          comfort({ fetch: chhaala, water: chhaala + 1.5, fan: 99, aah: 98, sit: 99, laugh: 99 });
        } else {
          // Water, "aah", his cap again: and then everybody dances until the end.
          const water = chhaala + 1.5, party = water + 2.3;
          if (t < end + 1.6) this.write('six', ui - 0.1, t, end + 1.6); else this.write('title', end + 1.7, t);
          if (t < party) { jumps([[-9, 0, 0.1]], { from: HOME, capAt: -1, until: water + 0.2 }); m.squash = 0; comfort({ fetch: -9, water, fan: 99, aah: water + 1.3, sit: 99, laugh: 0, back: water + 1.75 }); if (t < water + 1.5) crowd.forEach((p) => { p.eyes = 'open'; p.mouth = MOUTH.smile; }); } else {
            const u = t - party, beat = u * 4.4, NEAR = { x: -0.2, z: -2.28 }, SIDE = { x: -1.62, z: -2.6 };
            r.x = NEAR.x; r.z = NEAR.z; go(s, S, SIDE, party - 0.0, party + 1.0, { hop: 0.12, steps: 4 });
            const bar = Math.floor(u / 3.2), spin = clamp((u - bar * 3.2 - 2.2) / 0.9);
            m.y = 0.11 * Math.abs(Math.sin(beat)); m.roll = 0.1 * Math.sin(beat); m.eyes = spin > 0 || bar % 2 ? 'happy' : 'open'; m.mouth = MOUTH.laugh; m.amp = 0.4; m.stride = beat; tail.sway = 0.22; tail.speed = 6;
            // Arms up or in, never out: his friends dance close on both sides and his long sleeves would cover their faces.
            m.hands = bar % 2 ? ['clap', 'clap'] : ['cheer', 'cheer'];
            if (spin > 0 && spin < 1) { m.yaw = smooth(spin) * Math.PI * 2; wear.flare = Math.sin(Math.PI * spin); m.hands = ['cheer', 'cheer']; }
            crowd.forEach((p, i) => { p.y += 0.09 * Math.abs(Math.sin(beat + i * 0.6)); p.roll = 0.09 * Math.sin(beat + i); p.eyes = 'happy'; p.mouth = MOUTH.laugh; p.turn = 0; if (p !== s || u > 1) p.hands = (bar + i) % 2 ? ['clap', 'clap'] : ['cheer', 'cheer']; });
          }
        }
        break;
      }
      case 'bye':
      default: {
        const [, bye, coda] = said;
        const k = (15.7 - coda) / 11, at = (x) => coda + x * k; // the last part is as long as the voice leaves it
        const [walk, blow, bite, thumb, share, bow, leave, gone] = [at(0), at(0.75), at(3.9), at(4.85), at(5.7), at(8.0), at(9.3), at(11)];
        this.write('bye', bye - 0.15, t);
        if (t < bye - 0.15) { m.hands = ['clap', 'clap']; m.mouth = MOUTH.laugh; m.y = 0.09 * Math.abs(Math.sin(t * 6)); cheerAll(0, bye); } else if (t < walk) {
          // "टाटा": both hands, and his tail.
          m.hands = ['wave', 'wave']; m.mouth = MOUTH.laugh; m.y = 0.08 * Math.abs(Math.sin(t * 5)); m.roll = 0.06 * Math.sin(t * 5); tail.up = 0.55; tail.sway = 0.25; tail.speed = 7; m.eyes = (t - bye) % 1.8 > 1.1 ? 'happy' : 'open';
          crowd.forEach((p, i) => { p.turn = 0; p.gaze = [0, 0]; p.mouth = MOUTH.grin; p.hands = i === 1 ? ['wave', 'rest'] : ['rest', 'wave']; p.y += 0.04 * Math.abs(Math.sin(t * 5 + i)); });
        } else if (t < bow) {
          // One more; but wiser now. He blows, and blows, and blows: the steam goes. A small bite.
          go(m, HOME, EAT, walk, blow - 0.1, { steps: 2 });
          const third = (bite - blow) / 3, n = clamp(Math.floor((t - blow) / third), 0, 2), puffing = t > blow && t < bite ? arch((t - blow) % third, third * 0.25, third * 0.98) : 0;
          const cool = t < blow ? 1 : 1 - clamp((t - blow) / (bite - blow)) ** 0.8;
          const near = arch(t, bite, thumb + 0.1), inHand = t > mix(walk, blow, 0.45) && t < share + 0.6;
          const hand = [mix(0.27, 0.1, near), mix(0.47, MM.lip[1] - 0.1, near), MM.lip[2] + mix(0.16, 0.14, near), 1, -0.7, 0];
          m.hands = ['belly', t < blow ? ['rest', hand, ramp(t, walk, blow - 0.2)] : hand];
          m.gaze = [0.45, -0.8]; m.brow = 0.4; m.nod = 0.08; m.turn = 0.16;
          if (t > blow && t < bite) { m.mouth = puffing > 0.25 ? MOUTH.blow : MOUTH.smile; wear.full = 0.5 * (puffing > 0.25 ? 0.5 : clamp(((t - blow) % third) / (third * 0.25))) + 0.35 * puffing; wear.side = 0; m.nod = 0.08 + 0.08 * puffing; m.lean = 0.07 * puffing; m.crouch = 0.05 * puffing; }
          if (near > 0) { m.mouth = near > 0.75 ? MOUTH.grin : MOUTH.chew; m.nod = 0.02; }
          if (t > mix(bite, thumb, 0.6)) { m.mouth = { ...MOUTH.chew, w: 0.26 + 0.05 * Math.sin(t * 10) }; m.eyes = 'happy'; wear.full = 0.35; wear.side = 1; }
          if (t > thumb) {
            m.eyes = 'open'; m.mouth = MOUTH.laugh; m.gaze = [0, 0]; m.nod = 0; m.turn = 0; wear.full = 0;
            // The sweet goes to his other hand; the free one says "good!".
            const up = during(t, thumb, share + 0.1, 0.25); wear.thumb = up > 0.3 ? 1 : 0;
            m.hands = [[-0.12, 0.3, 0.5, 1, -0.5, 0], ['belly', [0.52, 0.72, 0.42, 1, -0.6, 0], up]]; m.roll = -0.05 * up; m.y = 0.05 * arch(t, thumb, thumb + 0.35);
            if (up > 0.3) m.eyes = (t - thumb) > 0.4 && (t - thumb) < 0.7 ? 'happy' : 'open';
          }
          later.push(() => {
            const which = t > mix(bite, thumb, 0.45) ? this.bitten : this.sweet;
            which.visible = inHand;
            whereIs(root, MM.arms[t > thumb ? 0 : 1].hand, 0, -0.03, 0.09, this.at);
            which.position.copy(this.at); which.position.y += 0.05; which.scale.setScalar(ramp(t, mix(walk, blow, 0.45), blow - 0.1) * (1 - ramp(t, share + 0.3, share + 0.6)));
            if (inHand && t < bite) steamOn(which.position, cool);
            if (puffing > 0.25) { // his breath
              whereIs(root, MM.skull, 0, -0.16, 0.42, this.b);
              this.puffs.slice(0, 3).forEach((q, i) => { const u = (puffing * 0.9 + i * 0.33 + t * 2) % 1; q.visible = true; q.position.set(mix(this.b.x + 0.05, this.at.x, u), mix(this.b.y - 0.02, this.at.y + 0.08, u), this.b.z + 0.05); q.scale.setScalar(0.05 + 0.09 * u); q.material.opacity = 0.9 * (1 - u); });
            }
          });
          if (t > share) {
            // "For you, and you, and you." They blow on theirs too.
            m.hands = ['belly', [0.6, 0.17 + 0.03 * Math.sin(t * 6), 0.42, 0.2, -1, 0]]; m.turn = 0.35; m.gaze = [0.8, -0.1]; m.mouth = MOUTH.laugh; wear.full = 0;
            crowd.forEach((p, i) => {
              const f = [this.g, this.s, this.r][i], t0 = share + 0.12 + i * 0.22, u = clamp((t - t0) / 0.6), bitten = ramp(t, bow - 0.7, bow - 0.35);
              const palm = [0.0, f.sy - 0.42 * f.a, 1.35 * f.a];
              p.hands = [[-0.07, palm[1] - 0.05, palm[2], 1, -0.5, 0], [0.07, palm[1] - 0.05, palm[2], 1, -0.5, 0]]; p.turn = 0; p.gaze = [0, u > 0.8 ? -0.7 : 0]; p.mouth = u > 0.95 && Math.sin((t - t0) * 7) > -0.2 && t < bow - 0.6 ? MOUTH.blow : MOUTH.grin; if (t > bow - 0.4) p.eyes = 'happy';
              later.push(() => {
                const o = this.shares[i];
                if (u <= 0 || bitten >= 1) return;
                whereIs(root, f.body, palm[0], palm[1] + 0.05, palm[2], this.at);
                o.visible = true; o.position.set(TABLE.x, TABLE.y + 0.42, TABLE.z).lerp(this.at, smooth(u)); o.position.y += 0.42 * Math.sin(Math.PI * u); o.scale.setScalar(0.9 * (1 - bitten));
              });
            });
          }
        } else {
          // Off with the cap, a deep bow, on again; a wave, and he struts back to his own place and waves there to the end.
          m.x = EAT.x; m.z = EAT.z;
          if (t < leave) {
            const u = clamp((t - bow) / (leave - bow)), down = Math.sin(Math.PI * clamp(u * 1.15)) ** 0.8, off = u > 0.12 && u < 0.88;
            m.lean = 0.5 * down; m.nod = 0.12 * down; m.crouch = 0.15 * down; m.eyes = down > 0.5 ? 'happy' : 'open'; m.mouth = MOUTH.grin; if (off) wear.cap = 0;
            const top = [-0.3, 1.1, 0.22, 1, 0.2, 0.1], side = [-0.74, 0.42, 0.3, 0.3, -0.8, 0];
            m.hands = [u < 0.12 ? ['rest', top, u / 0.12] : u < 0.88 ? [top, side, Math.min(1, (u - 0.12) / 0.2, (0.88 - u) / 0.2)] : [top, 'wave', (u - 0.88) / 0.12], 'belly'];
            if (off) later.push(() => { const o = MM.capAir, near = Math.min(1, (u - 0.12) / 0.2, (0.88 - u) / 0.2); o.visible = true; o.scale.setScalar(1); whereIs(root, MM.skull, 0, 0.27, 0.02, this.b); whereIs(root, MM.arms[0].hand, 0, -0.1, 0.03, this.at); o.position.copy(this.b).lerp(this.at, smooth(near)); o.rotation.set(0, 0, 0.5 * near); });
            tail.up = 0.5; tail.sway = 0.2;
          } else {
            const mid = mix(leave, gone, 0.62);
            go(m, EAT, HOME, leave, mid, { steps: 3 });
            if (t < mid) { m.roll = 0.08 * Math.sin(m.stride); m.nod = -0.1; m.turn = -0.75 * m.yaw; } else { m.y = 0.08 * Math.abs(Math.sin((t - mid) * 5)); m.roll = 0.06 * Math.sin((t - mid) * 5); m.eyes = (t - mid) % 1.8 > 1.1 ? 'happy' : 'open'; }
            m.hands = t < mid ? ['wave', 'hips'] : ['wave', 'wave']; m.mouth = MOUTH.laugh; tail.up = 0.55; tail.sway = 0.25; tail.speed = 7;
          }
          crowd.forEach((p, i) => { const w = t > leave - 0.2; p.hands = w ? (i === 1 ? ['wave', 'rest'] : ['rest', 'wave']) : ['clap', 'clap']; p.mouth = MOUTH.grin; p.turn = w ? -0.25 : -0.3; p.gaze = [-0.8, 0]; p.y += 0.04 * Math.abs(Math.sin(t * 5.5 + i)); if (t > gone) { p.turn = 0; p.gaze = [0, 0]; p.eyes = (t + i) % 1.6 > 0.9 ? 'happy' : 'open'; } });
        }
        break;
      }
    }

    /* ---- everybody into their pose, then what hangs on their hands ---- */
    apply(MM, m, T); apply(this.g, g, T); apply(this.s, s, T); apply(this.r, r, T);
    dress(MM, wear, T);
    MM.tail.userData.lay(T, tail);
    // The rabbit's ears say how he feels.
    this.r.ears.forEach((e, i) => { const q = i ? 1 : -1, droop = r.brow > 0.5 ? 0 : 0.12; e.rotation.z = -q * (0.1 + droop + 0.05 * Math.sin(T * 2.2 + i)); e.rotation.x = -0.05; });
    this.s.brush.rotation.z = 0.08 * Math.sin(T * 2.4); this.s.brush.rotation.y = 0;
    for (const f of later) f();

    // The bowl is hot from the first step: three slow curls, always.
    this.curls.forEach((q, i) => {
      const k = (T * 0.3 + i / 4) % 1;
      q.visible = steam > 0;
      q.position.set(TABLE.x + [-0.17, -0.05, 0.07, -0.1][i] + 0.03 * Math.sin(T * 1.3 + i), TABLE.y + 0.5 + 0.4 * k, TABLE.z + 0.06);
      q.scale.set(0.15 + 0.07 * k, 0.27 + 0.1 * k, 1); q.material.opacity = 0.92 * Math.min(1, 1.8 * Math.sin(Math.PI * k));
      q.material.rotation = i % 2 ? 0.12 : -0.12;
    });
  },

  remove() { this.el.removeObject3D('mesh'); },
});
