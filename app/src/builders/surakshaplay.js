/**
 * Safe at home, a play in nine short scenes on one low stand.
 *
 * A boy, his Mummy and his Papa are at home (a pale house of light stands
 * behind them on every step). On each step there is one danger, far bigger
 * than life, with a soft warm glow behind it while it is warned of. The boy
 * comes to it and puts out a hand; he stops well short, puts both hands
 * behind his back, steps away and shakes his head; and the grown-up does the
 * grown-up's thing: Mummy irons, covers the socket, cuts the tomato, puts
 * the scissors up in their pot, gives the medicine while Papa holds the
 * bottle. On the balcony a ball rolls off the wall and falls and falls, down
 * to a town far below; on the wet floor he runs, slips a little, and then
 * walks through the water with slow small steps.
 *
 * The people are suraksha-folk.js, the things suraksha-things.js; where all
 * stands and the second each word is spoken at in each language are
 * suraksha-plan.js. The words are the lesson's own objects, written by
 * tools/build/homesafety.js; they are brought in here, because the four
 * voices do not say a word at the same second.
 *
 * Nothing here remembers anything: each frame is a sum of the step and the
 * second in it. So a paused lesson holds still, a step gone back to starts
 * again, and thirty headsets agree.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { armTo, blink, breathe, clap, faceTo, footTo, handsBehind, look, person, reachFor, rest, stride, unmake, wave } from './suraksha-folk.js';
import { ACTS, FOLK, PLACE, SAFE_COLOURS as INK, WORDS } from './suraksha-plan.js';
import {
  balcony, beachBall, bottle, bucket, choppingBoard, cupboard, flash, halfTomato, hotIron, ironingBoard, knife, lightHouse, made, mop, pot, puddle, quiet, ripple,
  scissors, socketCover, socketWall, soft, spoon, sweet, table, theStand, tinyTown,
} from './suraksha-things.js';

const { PI } = Math, FLOOR = PLACE.floor;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 until `from`, and 1 from `over` seconds after it. */
const after = (t, from, over = 0.35) => smooth((t - from) / over);
/** 0 before `from` and after `to`, 1 between them, eased at each end. */
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** Comes up a little too big, and settles. */
const pop = (t, from) => { const k = clamp01((t - from) / 0.42); return k <= 0 ? 0 : k < 0.6 ? 1.1 * smooth(k / 0.6) : mix(1.1, 1, smooth((k - 0.6) / 0.4)); };
const veer = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
/** The way to face, from a place on the stand, to look at the child. */
const home = (x, z) => Math.atan2(-x, -z);
const A = new THREE.Vector3(), B = new THREE.Vector3();

/* ------------------------------------------------- who stands where, when -- */

/** Each step begins where the last one ended. `[from second, to second, x, z, run]`. */
const S = {
  mid: [0, -2.1], mum: [0.74, -2.42], dad: [-0.74, -2.42], off: [-4.6, -2.5],
  ironBoy: [-1.33, -2.1], ironBack: [-1.46, -2.12], ironMum: [0.66, -2.36],
  sockBoy: [-0.72, -2.05], sockBack: [-1.0, -2.08], sockMum: [1.62, -2.3], sockNear: [1.34, -2.24],
  knifeBoy: [-1.16, -2.1], knifeBack: [-1.5, -2.12], knifeMum: [0.88, -2.36],
  cutBoy: [-1.42, -2.08], cutBack: [-1.55, -2.1], cutMum: [0.34, -2.46],
  medBoy: [0.2, -2.08], medMum: [0.84, -2.26], medDad: [-1.36, -2.45],
  balBoy: [0.24, -2.12], balBack: [-0.34, -2.12], balMum: [-0.92, -2.3],
  wetFar: [-2.15, -2.3], wetEdge: [-1.4, -2.3], wetEnd: [1.5, -2.3], wetMum: [0.95, -3.2],
};
function cast(act, L) {
  switch (act) {
    case 'hello': return { boy: { start: S.mid, moves: [] }, mummy: { start: S.mum, moves: [] }, papa: { start: S.dad, moves: [] } };
    case 'iron': return {
      papa: { start: S.dad, moves: [[0, 1.3, ...S.off, 1]] },
      mummy: { start: S.mum, moves: [[0, 0.3, ...S.ironMum]] },
      boy: { start: S.mid, moves: [[0.05, 0.75, ...S.ironBack, 1], [L.two + 0.1, L.two + 0.5, ...S.ironBoy], [L.three + 0.5, L.three + 1.0, ...S.ironBack, 0, 'back']] },
    };
    case 'socket': return {
      mummy: { start: S.ironMum, moves: [[0, 0.8, ...S.sockMum], [L.end + 0.5, L.end + 0.9, ...S.sockNear], [L.end + 2.15, L.end + 2.6, ...S.sockMum, 0, 'back']] },
      boy: { start: S.ironBack, moves: [[0.7, 1.4, ...S.sockBoy], [L.two + 0.75, L.two + 1.2, ...S.sockBack, 0, 'back']] },
    };
    case 'knife': return {
      mummy: { start: S.sockMum, moves: [[0, 0.5, ...S.knifeMum]] },
      boy: { start: S.sockBack, moves: [[0.1, 0.5, ...S.knifeBoy], [L.two + 0.2, L.two + 0.6, ...S.knifeBack, 0, 'back']] },
    };
    case 'scissors': return {
      mummy: { start: S.knifeMum, moves: [[0, 0.5, ...S.cutMum]] },
      boy: { start: S.knifeBack, moves: [[0.1, 0.5, ...S.cutBoy], [L.two + 0.3, L.two + 0.7, ...S.cutBack, 0, 'back']] },
    };
    case 'medicine': return {
      boy: { start: S.cutBack, moves: [[0, 0.8, ...S.medBoy, 1]] },
      mummy: { start: S.cutMum, moves: [[0, 0.55, ...S.medMum]] },
      papa: { start: S.off, moves: [[L.papa - 1.75, L.papa - 0.25, ...S.medDad, 1]] },
    };
    case 'balcony': return {
      papa: { start: S.medDad, moves: [[0, 1.1, ...S.off, 1]] },
      mummy: { start: S.medMum, moves: [[0, 1.1, -0.1, -2.62], [1.1, 1.8, ...S.balMum]] },
      boy: { start: S.medBoy, moves: [[0.1, 0.6, ...S.balBoy], [L.two - 0.55, L.two - 0.1, 0.1, -2.12, 0, 'back'], [L.two + 1.9, L.two + 2.7, ...S.balBack]] },
    };
    case 'wet': return {
      mummy: { start: S.balMum, moves: [[0, 0.35, -0.55, -3.9, 1], [0.35, 1.0, 0.95, -3.9, 1], [1.0, 1.5, ...S.wetMum]] },
      boy: { start: S.balBack, moves: [[0, 0.7, ...S.wetFar, 1], [0.8, 1.25, ...S.wetEdge, 1], [L.two + 0.25, 8.3, ...S.wetEnd, -1]] },
    };
    default: return {
      boy: { start: S.wetEnd, moves: [[0, 0.8, ...S.mid]] },
      mummy: { start: S.wetMum, moves: [[0, 0.7, 0.72, -2.36]] },
      papa: { start: S.off, moves: [[0, 0.95, -0.72, -2.36, 1]] },
    };
  }
}

/** Where somebody is at second `t` of a part, how far they have walked, and which way they face. */
function whereabouts(part, t, out) {
  let [x, z] = part.start;
  Object.assign(out, { gone: 0, stride: 0, run: 0, facing: home(x, z) });
  for (const [t0, t1, ex, ez, run = 0, back] of part.moves) {
    const long = Math.hypot(ex - x, ez - z);
    if (t <= t0) break;
    if (t >= t1) { out.gone += long; x = ex; z = ez; out.facing = home(x, z); continue; }
    const s = run < 0 ? clamp01((t - t0) / (t1 - t0)) : smooth((t - t0) / (t1 - t0));
    const turn = Math.min(0.25, (t1 - t0) / 3), going = back ? home(x, z) : veer(Math.atan2(ex - x, ez - z), home(mix(x, ex, s), mix(z, ez, s)), 0.28);
    out.facing = veer(home(ex, ez), veer(home(x, z), going, smooth((t - t0) / turn)), smooth((t1 - t) / turn));
    out.gone += back ? -long * s : long * s;
    out.stride = clamp01(Math.min(t - t0, t1 - t) / 0.12);
    out.run = Math.max(0, run);
    out.slow = run < 0;
    x = mix(x, ex, s); z = mix(z, ez, s);
    break;
  }
  out.x = x; out.z = z;
  return out;
}

/** The language the class is hearing: the folder of the clip that plays, or the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip?.src ?? clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return WORDS.hello[lang] ? lang : 'en';
}

/* --------------------------------------------------------------- pictures -- */

function painted(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
function sprite(map, color, order) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
  s.renderOrder = order;
  return s;
}

/**
 * The Hindi of a word, on a pale card with round corners. All are written at
 * one size, and each card is as wide as its own word: only the browser that
 * writes a word knows how wide it comes out, so it is measured here.
 */
let face = null;
function hindiCard(text) {
  const { words: W } = PLACE, H = 192, SIZE = 138, canvas = document.createElement('canvas');
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false })));
  mesh.visible = false;
  face ??= new FontFace('SurakshaDevanagari', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((loaded) => { document.fonts.add(loaded); })
    // Loud: without the face a headset draws empty boxes for every letter.
    .catch((error) => console.error('[surakshaplay] the Devanagari face did not load', error));
  face.then(() => {
    const c = canvas.getContext('2d'), font = `${SIZE}px "SurakshaDevanagari", sans-serif`;
    c.font = font;
    const m = c.measureText(text), ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    canvas.width = Math.ceil(ink + 84); canvas.height = H;
    c.fillStyle = INK.card;
    c.beginPath(); c.roundRect(3, 3, canvas.width - 6, H - 6, 40); c.fill();
    c.fillStyle = INK.ink; c.strokeStyle = INK.ink; c.lineWidth = 3; c.lineJoin = 'round';
    c.font = font; c.textBaseline = 'alphabetic';
    const x = 42 + m.actualBoundingBoxLeft;
    c.fillText(text, x, 134); c.strokeText(text, x, 134);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    mesh.material.map = map; mesh.material.needsUpdate = true;
    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry((W.cardTall * canvas.width) / H, W.cardTall);
    mesh.userData.ready = true;
  });
  mesh.position.set(0, W.card + W.cardTall / 2, W.z);
  return mesh;
}

/* ------------------------------------------------------------- the places -- */

const IRON = { x: -0.1, z: -2.12, high: 0.52, slide: 0.09 };
const WALL = { x: 0.52, z: -2.62 };
const CUT = { x: -0.05, z: -2.2, high: 0.46 };
const SNIP = { x: -0.6, z: -2.2, high: 0.44, shelf: [1.04, -2.35], tall: 0.72 };
const DOSE = { x: -0.7, z: -2.18, high: 0.42 };
const EDGE = { side: 0.72, back: -2.78, high: 0.68 };
const POOL = { x: -0.5, z: -2.86, rx: 1.15, rz: 0.96 };

AFRAME.registerComponent('surakshaplay', {
  schema: {
    /** The words of each step, in step order: the ids of its objects joined by +, the steps by a space. */
    words: { type: 'string', default: '' },
    /** The Hindi of each step's word, in step order, with a | between them. */
    hindi: { type: 'string', default: '' },
  },

  init() {
    const root = this.root = new THREE.Group();
    this.words = this.data.words.split(/\s+/).filter(Boolean).map((ids) => ids.split('+'));
    const paint = (more = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide, ...more });
    const m = this.matte = paint();
    this.steel = paint({ roughness: 0.35, emissive: '#fff2b0', emissiveIntensity: 0 });
    this.sole = new THREE.MeshStandardMaterial({ color: '#9fb0bd', roughness: 0.5, emissive: '#ff2a08', emissiveIntensity: 0 });
    this.cards = this.data.hindi.split('|').filter(Boolean).map(hindiCard);
    if (this.cards.length) root.add(...this.cards);
    this.stand = theStand(m, PLACE, INK);
    root.add(this.stand, lightHouse(PLACE, INK.light));

    // Everybody is painted from the same two pots: one for bodies, one for eyes and mouths.
    this.inks = { skin: paint({ roughness: 0.9 }), face: paint({ roughness: 0.9 }) };
    this.people = {}; this.at = {};
    for (const name of Object.keys(FOLK)) {
      this.people[name] = person(FOLK[name], this.inks);
      this.at[name] = {};
      root.add(this.people[name].group);
    }

    const round = painted(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
    this.glow = sprite(round, '#ff7d3a', -1);
    const star = painted(128, 128, (c) => {
      c.fillStyle = '#ffffff'; c.beginPath();
      for (let i = 0; i < 8; i += 1) { const a = (i * PI) / 4 - PI / 2, r = i % 2 ? 9 : 62; c[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
      c.fill();
    });
    this.glint = sprite(star, '#ffffff', 5);
    root.add(this.glow, this.glint);

    // The warm light round the wet floor lies flat on the stand.
    this.floorInk = new THREE.MeshBasicMaterial({ map: round, color: '#ff7d3a', transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
    // The heat that rises from the iron: three soft wavy ribbons.
    this.heatInk = new THREE.MeshBasicMaterial({ color: '#ff5a26', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const wavy = () => {
      const p = []; for (let i = 0; i <= 12; i += 1) p.push(new THREE.Vector3(0.035 * Math.sin((i / 12) * PI * 3), (i / 12) * 0.3, 0));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 26, 0.015, 6);
    };

    // The things. Each is made when it is first asked for, and kept.
    this.things = {};
    this.makers = {
      floorGlow: () => { const g = new THREE.Group(), one = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.floorInk)); one.rotation.x = -PI / 2; g.add(one); return g; },
      board: () => ironingBoard(m, IRON.high), iron: () => hotIron(m, this.sole),
      heat: () => { const g = new THREE.Group(), w = wavy(); for (let i = 0; i < 3; i += 1) { const one = quiet(new THREE.Mesh(w, this.heatInk)); one.renderOrder = 3; g.add(one); } return g; },
      wall: () => socketWall(m), cover: () => socketCover(m), flash,
      table4: () => table(m, 1.1, CUT.high), chopping: () => choppingBoard(m), knife: () => knife(m, this.steel),
      tomatoA: () => halfTomato(m), tomatoB: () => halfTomato(m),
      rack: () => made([soft(0.24, 0.86, 0.035, 0.03, 0, 0.43, 0, '#d9975a'), soft(0.28, 0.05, 0.12, 0.015, 0, 0.025, 0.02, '#c98440')], m),
      table5: () => table(m, 0.86, SNIP.high), scissors: () => scissors(m, this.steel), pot: () => pot(m), cupboard: () => cupboard(m, 0.56, SNIP.tall),
      paperA: () => made([soft(0.3, 0.3, 0.012, 0.01, 0, 0, 0, '#ff9ac0')], m), paperB: () => made([soft(0.3, 0.22, 0.012, 0.01, 0, 0, 0, '#ff9ac0')], m),
      clip: () => made([soft(0.36, 0.05, 0.1, 0.015, 0, 0.025, 0, '#4aa3c9')], m),
      table6: () => table(m, 0.76, DOSE.high), bottle: () => bottle(m), sweet: () => sweet(m), spoon: () => spoon(m),
      balcony: () => balcony(m, { floor: FLOOR, ...EDGE }), town: () => tinyTown(m), ball: () => beachBall(m),
      puddle: () => puddle(POOL.rx, POOL.rz), mop: () => mop(m), bucket: () => bucket(m), rippleA: ripple, rippleB: ripple,
      shelfA: () => cupboard(m, 0.92, 0.72), shelfB: () => cupboard(m, 0.92, 0.72),
      iron2: () => hotIron(m, this.sole), bottle2: () => bottle(m), knife2: () => knife(m, this.steel), pot2: () => pot(m), scissors2: () => scissors(m, this.steel),
      rest2: () => made([soft(0.48, 0.2, 0.03, 0.02, 0, 0.1, 0, '#c98440', { rx: -0.35 }), soft(0.48, 0.035, 0.09, 0.01, 0, 0.018, 0.05, '#c98440')], m),
      socket2: () => socketWall(m), cover2: () => socketCover(m),
    };
    this.el.setObject3D('life', root);
  },

  remove() {
    for (const who of Object.values(this.people)) unmake(who);
    for (const ink of [this.inks.skin, this.inks.face, this.matte, this.steel, this.sole, this.heatInk, this.floorInk]) ink.dispose();
    this.root.traverse((o) => {
      if (o.isMesh || o.isSprite) {
        if (o.isMesh) o.geometry.dispose();
        for (const one of [].concat(o.material)) { one.map?.dispose?.(); one.dispose(); }
      }
    });
    this.el.removeObject3D('life');
  },

  tick() {
    const step = Math.min(stepNumber(), ACTS.length), act = ACTS[step - 1], t = stepSeconds(), lang = spoken();
    this.hang(step, t, WORDS[act][lang]);
    for (const one of Object.values(this.things)) one.visible = false;
    // For its first moment a step still has the last one's things, growing small.
    if (step > 1 && t < 0.3) this.scene(ACTS[step - 2], 99, step - 1, lang, 1 - after(t, 0, 0.3));
    this.scene(act, t, step, lang, 1);
    // The stand goes down for the balcony, which is a floor of its own.
    const down = act === 'balcony' ? after(t, 0.05, 0.4) : act === 'wet' ? 1 - after(t, 0, 0.3) : 0;
    this.stand.position.y = -0.34 * down;
    this.stand.visible = down < 1;
  },

  /** One whole picture: the people of a step at its second `t`, and its things, drawn `k` of their size. */
  scene(act, t, step, lang, k) {
    const L = WORDS[act][lang], parts = cast(act, L);
    this.k = k;
    this.clock = step * 7.3 + t;
    this.steel.emissiveIntensity = 0; this.sole.emissiveIntensity = 0; this.heatInk.opacity = 0;
    this.glow.visible = false; this.glint.visible = false;
    for (const [name, who] of Object.entries(this.people)) {
      const part = parts[name];
      rest(who);
      who.group.visible = Boolean(part);
      if (!part) continue;
      const at = whereabouts(part, t, this.at[name]);
      who.group.position.set(at.x, FLOOR, at.z);
      who.group.rotation.set(0, at.facing, 0);
      stride(who, at.gone * (at.slow ? 1.9 : 1), at.stride * (at.slow ? 0.75 : 1), at.run);
      if (at.stride < 1) breathe(who, this.clock);
      blink(who, this.clock);
      who.group.visible = Math.abs(at.x) < 4;
    }
    this[act](t, L, this.people);
  },

  /** Bring in the words of this step at the second this language says them. The title stays up from the step before only if it is the same. */
  hang(step, t, L) {
    this.cards.forEach((card, i) => {
      const size = i === step - 1 && card.userData.ready ? pop(t, L.name + 0.14) : 0;
      card.visible = size > 0;
      if (size) card.scale.setScalar(size);
    });
    for (const id of this.words[step - 1] ?? []) {
      const el = document.getElementById(id);
      if (!el) continue;
      el.object3D.scale.setScalar(pop(t, L.name) || 0.0001);
      const letters = el.components?.letter3d;
      if (letters?.glow) letters.glow.visible = false; // on a pale page its halo is a smudge
    }
  },

  /* ---- small things the steps are made of ---- */

  put(name, x, y, z, size = 1, ry = 0) {
    let p = this.things[name];
    if (!p) {
      p = this.things[name] = this.makers[name]();
      // A late comer is told of its shadows here; those made at the start are told by the stage.
      p.traverse((o) => { if (o.isMesh) { o.castShadow = o.userData.castShadow !== false; o.receiveShadow = o.userData.receiveShadow !== false; } });
      this.root.add(p);
    }
    const s = size * this.k;
    p.visible = s > 0.002;
    p.position.set(x, y, z);
    p.rotation.set(0, ry, 0);
    p.scale.setScalar(Math.max(0.001, s));
    return p;
  },

  /** The soft warm light behind a danger, that swells and sinks. */
  warn(x, y, z, wide, high, much, t) {
    if (this.k < 1) return;
    this.glow.visible = much > 0.01;
    this.glow.position.set(x, y, z);
    const beat = 1 + 0.05 * Math.sin(t * 5);
    this.glow.scale.set(wide * beat, high * beat, 1);
    this.glow.material.opacity = 0.62 * much * (0.88 + 0.12 * Math.sin(t * 5));
  },
  spark(x, y, z, size) {
    if (this.k < 1 || size < 0.01) return;
    this.glint.visible = true; this.glint.position.set(x, y, z); this.glint.scale.setScalar(size); this.glint.material.opacity = 1;
  },

  turn(who, x, z, much) {
    const p = who.group.position;
    who.group.rotation.y = veer(who.group.rotation.y, Math.atan2(x - p.x, z - p.z), much);
  },

  /**
   * What the boy does at every danger: a hand goes out towards it from second
   * `from`; at `stop` he stops, well short ("oh!"), the hand goes behind his
   * back with the other; at `no` he shakes his head; then he smiles, and the
   * hands stay where they are. `hand` is the one that goes out.
   */
  learns(t, from, stop, no, x, y, z, turned = 0.55, hand = 1) {
    const b = this.people.boy, out = during(t, from, stop + 0.3, 0.35), back = after(t, stop + 0.12, 0.35);
    this.turn(b, x, z, turned * after(t, from - 0.3) * (1 - 0.35 * after(t, no + 1.6)));
    if (out > 0) { reachFor(b, hand, x, y, z, out * 0.8); b.body.rotation.x += 0.12 * out; }
    handsBehind(b, back);
    if (t > stop - 0.05 && t < no + 0.1) { look(b, 'open', 'oh'); b.body.rotation.x -= 0.1 * during(t, stop - 0.05, no + 0.2, 0.15); }
    faceTo(b, x, y, z, 0.3 * during(t, from - 0.2, no, 0.3), during(t, from - 0.2, no + 0.1, 0.3));
    b.head.rotation.y += 0.42 * Math.sin((t - no) * 8.5) * during(t, no, no + 1.65, 0.2);
    if (t > no + 1.7) look(b, (this.clock % 3.1) < 0.9 ? 'happy' : 'open', 'laugh');
  },

  /* ---- the steps ---- */

  /** The two cupboards with every danger of the lesson, small and put away. `up` is how far each has come; `covered` once the lesson is learnt. */
  keepsakes(up, covered, t, hop = () => 0) {
    const X = 1.52, z = -2.55, top = FLOOR + 0.72;
    const a = this.put('shelfA', -X, FLOOR, z, up(0), 0.22), b = this.put('shelfB', X, FLOOR, z, up(0.12), -0.22);
    if (!a.visible || !b.visible) return;
    this.put('iron2', -X - 0.2, top + hop(0), z + 0.05, 0.46 * up(0.3), 0.22);
    this.put('bottle2', -X + 0.29, top + hop(2), z + 0.05, 0.5 * up(0.6), 0.1);
    this.put('pot2', X + 0.26, top + hop(3), z, 0.62 * up(0.75), -0.2);
    const s = this.put('scissors2', X + 0.26, top + 0.27 + hop(3), z, 0.52 * up(0.75), -0.2); s.open(0.06);
    this.put('rest2', X - 0.17, top + hop(4), z + 0.02, up(0.9), -0.2);
    // Its handle is on the grown-ups' side; its point is away from all of them.
    const k = this.put('knife2', X - 0.295, top + 0.125 + hop(4), z + 0.065, 0.42 * up(0.9), PI - 0.2); k.rotation.x = -0.3;
    const w = this.put('socket2', -X + 0.03, FLOOR + 0.12 + hop(1), z + 0.25, 0.34 * up(0.45), 0.22);
    if (covered) { A.set(...w.holes); w.updateWorldMatrix(true, false); w.localToWorld(A); this.put('cover2', A.x, A.y, A.z, 0.34 * up(0.45), 0.22); }
  },

  hello(t, L, P) {
    const from = L.two + 0.35;
    this.keepsakes((late) => pop(t, from + late), false, t);
    const hi = during(t, 0.1, L.two + 0.1, 0.3);
    for (const [i, name] of ['boy', 'mummy', 'papa'].entries()) {
      const w = P[name], arm = name === 'papa' ? 0 : 1, again = during(t, L.end + 0.7, 9, 0.35);
      wave(w, arm, t + i * 0.15, Math.max(hi, again));
      look(w, hi > 0.5 && (t % 1.7) > 0.8 ? 'happy' : (this.clock + i) % 3.6 < 0.13 ? 'shut' : 'open', 'laugh');
    }
    // Mummy and Papa show the things, one to each side; the boy looks from one to the other.
    const shows = during(t, from, L.end + 0.7, 0.4);
    armTo(P.mummy, 1, 0.5, 0.42, 0.22, shows); armTo(P.papa, 0, -0.52, 0.42, 0.22, shows);
    P.boy.head.rotation.y += 0.55 * Math.sin((t - from) * 2.6) * shows;
    if (hi <= 0) handsBehind(P.boy, shows);
  },

  iron(t, L, P) {
    const { x, z, high } = IRON, up = pop(t, 0.2), w = P.mummy, top = FLOOR + high;
    this.put('board', x, FLOOR, z, up);
    // To and fro under her hand; it stands still while she warns him, and goes on.
    const warnsAt = during(t, L.three - 0.1, L.end + 0.5, 0.4), slide = Math.sin(t * 2.4) * IRON.slide * (1 - warnsAt);
    const it = this.put('iron', x - 0.04 + slide, top + 0.012, z + 0.02, up);
    A.set(...it.grip); it.localToWorld(A);
    if (up > 0.95) reachFor(w, 0, A.x + 0.1, A.y + 0.03, A.z, after(t, 0.6));
    this.turn(w, x, z + 1.2, 0.3);
    // Her other palm: stop.
    armTo(w, 1, 0.3, 0.52, 0.34, warnsAt * 0.95);
    faceTo(w, P.boy.group.position.x, FLOOR + 0.9, P.boy.group.position.z, 0.3 * warnsAt, warnsAt);
    if (t < L.two) faceTo(w, A.x, A.y - 0.2, A.z, 0.35, 1);
    if (warnsAt < 0.5) look(w, this.clock % 3.6 < 0.13 ? 'shut' : 'open', t > L.end + 0.5 ? 'laugh' : 'smile');
    // Hot: its face glows red, and the heat goes up over its left half.
    const hot = after(t, L.two + 0.15, 0.6);
    this.sole.emissiveIntensity = 1.1 * hot * (0.85 + 0.15 * Math.sin(t * 6));
    this.warn(x - 0.08, top + 0.24, z - 0.36, 1.75, 1.2, hot, t);
    if (hot > 0) {
      const h = this.put('heat', it.position.x - 0.02, top + 0.4, z + 0.05, 1);
      this.heatInk.opacity = 0.85 * hot;
      h.children.forEach((one, i) => {
        const u = (t * 0.5 + i / 3) % 1;
        one.position.set(-0.42 + i * 0.13, -0.1 + 0.1 * i + 0.12 * u, 0);
        one.scale.set(1, 0.9 * Math.sin(PI * (0.12 + 0.8 * u)), 1);
      });
    }
    this.learns(t, L.two + 0.35, L.hot + 0.1, L.three + 0.35, x - 0.5, top + 0.25, z);
  },

  socket(t, L, P) {
    const { x, z } = WALL, up = pop(t, 0.35), w = P.mummy;
    const wall = this.put('wall', x, FLOOR, z, up);
    A.set(...wall.holes); wall.localToWorld(A);
    const hx = A.x, hy = A.y, hz = A.z, covers = L.end + 1.15, on = after(t, covers + 0.55, 0.3);
    this.warn(x, FLOOR + 0.8, z - 0.2, 3.0, 2.5, during(t, L.two - 0.1, covers + 0.8, 0.4), t);
    // One small flash, as his finger comes near and stops.
    const f = pop(t, L.two + 0.35) * (1 - after(t, L.two + 1.3, 0.25));
    if (f > 0) this.put('flash', hx, hy, hz + 0.05, 0.27 * f * (1 + 0.14 * Math.sin(t * 38))).rotation.z = 0.12 * Math.sin(t * 25);
    this.learns(t, 1.2, L.two + 0.35, L.two + 1.35, hx - 0.2, hy, hz + 0.3, 0.5);
    // Mummy brings the cover, and shuts the holes away.
    const brings = after(t, L.end + 0.3, 0.4), k = smooth((t - covers) / 0.6);
    if (brings > 0) {
      A.set(w.group.position.x - 0.36, FLOOR + 0.78, w.group.position.z + 0.2);
      B.set(hx, hy, hz + 0.03); A.lerp(B, k);
      this.put('cover', A.x, A.y, A.z + 0.12 * Math.sin(PI * k), pop(t, L.end + 0.3));
      reachFor(w, 0, A.x + mix(0.1, 0.22, k), A.y - 0.02, A.z + 0.08, brings * (1 - after(t, covers + 0.9, 0.4)));
      faceTo(w, hx, hy, hz, 0.4, 1 - after(t, covers + 1.0));
    }
    if (t < L.end) faceTo(w, P.boy.group.position.x, FLOOR + 0.9, P.boy.group.position.z, 0.4, 1);
    armTo(w, 0, -0.3, 0.55, 0.32, during(t, L.two + 0.3, L.end + 0.1, 0.3));
    if (on > 0.5) { look(w, 'happy', 'laugh'); wave(w, 1, t, after(t, covers + 1.2)); }
  },

  knife(t, L, P) {
    const { x, z, high } = CUT, up = pop(t, 0.15), w = P.mummy, top = FLOOR + high;
    this.put('table4', x, FLOOR, z, up); this.put('chopping', x, top, z, up);
    // The knife is only ever in her hand, its point down at the board and its edge to her own side, never towards the boy.
    // She draws it to her through the tomato, and lays it on its rest at the far end of the board.
    const cuts = L.two + 1.0, base = top + 0.054 + 0.135, foot = top + 0.054 + 0.86 * 0.95, tx = 0.33, lift = after(t, 0.45, 0.4);
    const draw = after(t, cuts, 0.55), lays = after(t, cuts + 0.65, 0.6), rx = 0.36;
    this.put('rack', rx, top + 0.05, z - 0.17, up).rotation.x = -0.12;
    // The tomato: whole, and then two halves that open like a book and roll to the middle of the board.
    const open = after(t, cuts + 0.4, 0.75);
    const a = this.put('tomatoA', mix(tx, -0.4, open), base, z + 0.001 + 0.06 * open, 0.85 * up), b = this.put('tomatoB', mix(tx, -0.07, open), base, z - 0.001 + 0.04 * open, 0.85 * up);
    a.rotation.y = PI * (1 - open); a.rotation.x = -0.12 * open; b.rotation.x = -0.12 * open;
    const kx = mix(mix(0.11, 0.48, draw), rx - 0.03, lays), ky = foot + mix(mix(0.05 + 0.01 * Math.sin(t * 2), 0.012, after(t, cuts - 0.25, 0.25)), 0.055, lays), kz = z + mix(0, -0.1, lays);
    const k = this.put('knife', kx, ky, kz, 0.95 * pop(t, 0.3)); k.rotation.set(-0.12 * lays, 0, PI / 2);
    w.body.rotation.z += 0.1 * lift * (1 - draw);
    reachFor(w, 0, kx + 0.02, ky - 0.1, kz + 0.02, lift * (1 - after(t, cuts + 1.5, 0.45)));
    this.turn(w, x, z + 1.4, 0.35);
    const sharp = during(t, L.sharp - 0.1, L.sharp + 1.1, 0.2), run = clamp01((t - L.sharp + 0.1) / 1.0);
    this.steel.emissiveIntensity = 0.22 * sharp;
    A.set(mix(-0.2, -0.84, run), -0.075, 0.03); k.updateWorldMatrix(true, false); k.localToWorld(A);
    this.spark(A.x, A.y, A.z, 0.3 * sharp);
    this.warn(kx, ky - 0.36, z - 0.4, 1.35, 1.7, during(t, L.sharp - 0.1, L.end + 0.4, 0.4), t);
    this.learns(t, 0.75, L.sharp + 0.25, L.two + 0.35, kx - 0.3, top + 0.5, kz);
    if (t > cuts - 0.4 && t < cuts + 0.8) faceTo(w, tx, base, z, 0.5, 1); else if (t > L.two && t < cuts - 0.4) faceTo(w, P.boy.group.position.x, FLOOR + 0.9, P.boy.group.position.z, 0.3, 1);
    if (t > cuts + 1.1) look(w, this.clock % 2.6 < 0.9 ? 'happy' : 'open', 'laugh');
  },

  scissors(t, L, P) {
    const { x, z, high, shelf: [sx, sz], tall } = SNIP, up = pop(t, 0.15), w = P.mummy, top = FLOOR + high;
    this.put('table5', x, FLOOR, z, up); this.put('cupboard', sx, FLOOR, sz, up, -0.18);
    this.put('pot', sx - 0.02, FLOOR + tall, sz, up);
    // A sheet of pink paper stands on the table; Mummy cuts it across, and the top of it comes off.
    const shuts = L.two + 0.5, off = after(t, L.two - 0.1, 0.45), py = top + 0.05;
    this.put('clip', x, top, z, up); this.put('paperB', x, py + 0.1, z, up);
    const pa = this.put('paperA', x - 0.12 * off, mix(py + 0.365, top + 0.03, off * off), z + 0.17 * off, up); pa.rotation.set(-1.45 * off, 0, 0.25 * off);
    // The scissors: at the paper, pointing left; then shut, and across in front of her as they lie, below her face; then up on end, and down into the pot.
    const s = this.put('scissors', 0, 0, 0, 1.2 * pop(t, 0.3)), over = after(t, shuts, 0.75), rise = after(t, shuts + 0.6, 0.6), d = after(t, shuts + 1.2, 0.45);
    const cutX = mix(x + 0.58, x + 0.3, clamp01((t - 0.9) / (L.two - 0.9)));
    s.position.set(mix(cutX, sx - 0.02, over), mix(py + 0.215, FLOOR + tall + 0.77, rise) - 0.2 * d, mix(mix(z + 0.012, z + 0.2, Math.sin(PI * over)), sz, rise));
    s.rotation.z = -(PI / 2) * (1 - rise);
    s.open(mix(0.05 + 0.2 * Math.abs(Math.sin(t * 5.2)), 0.05, over));
    A.set(0, 0.24, 0.02); s.updateWorldMatrix(true, false); s.localToWorld(A);
    const first = after(t, 0.45) * (1 - after(t, shuts + 0.35, 0.35)), second = after(t, shuts + 0.15, 0.4) * (1 - after(t, shuts + 1.9, 0.45));
    reachFor(w, 0, A.x, A.y, A.z, first); reachFor(w, 1, A.x - 0.04, A.y, A.z, second);
    const sharp = during(t, L.sharp - 0.1, L.sharp + 1.0, 0.2);
    this.steel.emissiveIntensity = 0.22 * sharp;
    A.set(0.0, mix(-0.12, -0.43, clamp01((t - L.sharp + 0.1) / 0.9)), 0.03); s.localToWorld(A); this.spark(A.x, A.y, A.z, 0.28 * sharp);
    this.warn(s.position.x - mix(0.1, 0, over), s.position.y + 0.05, s.position.z - 0.3, 1.5, 1.3, during(t, L.sharp - 0.1, shuts + 2.0, 0.4), t);
    this.learns(t, 0.75, L.sharp + 0.35, L.two + 0.45, x, py + 0.2, z);
    if (t > shuts && t < shuts + 1.7) faceTo(w, s.position.x, s.position.y, s.position.z, 0.35, 1); else if (t < L.two) faceTo(w, x, py + 0.2, z, 0.4, 1);
    if (t > shuts + 1.9) { look(w, this.clock % 2.6 < 1 ? 'happy' : 'open', 'laugh'); armTo(w, 1, 0.42, 0.4, 0.3, after(t, shuts + 2.2, 0.4) * 0.9); }
  },

  medicine(t, L, P) {
    const { x, z, high } = DOSE, up = pop(t, 0.3), b = P.boy, w = P.mummy, d = P.papa, top = FLOOR + high;
    this.put('table6', x, FLOOR, z, up);
    const by = L.papa + 0.1, lifts = after(t, by, 0.5), swing = 0.02 * Math.sin(t * 3);
    const bx = x + 0.14 - 0.04 * lifts, byy = top + (0.16 + swing) * lifts;
    this.put('bottle', bx, byy, z - 0.02, 1.05 * up).rotation.z = 0.08 * lifts;
    this.put('sweet', x - 0.2, top, z + 0.1, 1.1 * up * (1 + 0.3 * during(t, L.sweet - 0.1, L.sweet + 0.5, 0.2)));
    this.warn(bx, top + 0.38, z - 0.35, 1.35, 1.45, during(t, 0.5, L.mummy, 0.4), t);
    // He thinks it is a sweet; it is not.
    this.learns(t, 0.75, L.sweet + 0.1, L.sweet + 0.35, bx + 0.2, top + 0.45, z, 0.5, 0);
    // Mummy gives it, in a spoon.
    const gives = after(t, L.mummy - 0.35, 0.4), sips = L.mummy + 1.0, m = after(t, sips - 0.6, 0.5) * (1 - after(t, sips + 1.1, 0.5));
    if (t > L.two + 0.2) { this.turn(b, w.group.position.x, w.group.position.z + 0.75, 0.55 * after(t, L.two + 0.2, 0.4)); faceTo(b, w.group.position.x, FLOOR + 1.1, w.group.position.z, 0.3, 1 - after(t, sips + 1.5)); }
    this.turn(w, b.group.position.x, b.group.position.z + 0.7, 0.55);
    faceTo(w, b.group.position.x, FLOOR + 0.9, b.group.position.z, 0.3, during(t, L.two, sips + 1.5));
    if (gives > 0) {
      b.group.updateWorldMatrix(true, true);
      A.set(0.0, -b.R * 0.4, b.R * 1.02); b.skull.localToWorld(A);
      B.set(w.group.position.x - 0.18, FLOOR + 0.72, w.group.position.z + 0.36); B.lerp(A.setX(A.x + 0.3).setZ(A.z + 0.02), m);
      const s = this.put('spoon', B.x, B.y, B.z, pop(t, L.mummy - 0.3)); s.rotation.z = 0.05;
      reachFor(w, 0, B.x + 0.03, B.y, B.z, gives);
      const eats = during(t, sips - 0.25, sips + 0.75, 0.15);
      if (eats > 0.3) look(b, 'open', 'oh');
      if (t > sips + 0.75) look(b, this.clock % 2.4 < 1.2 ? 'happy' : 'open', 'laugh');
    }
    // Papa comes, and he has the bottle.
    if (d.group.visible && t > by - 0.3) {
      this.turn(d, x, z + 0.8, 0.4);
      reachFor(d, 1, bx - 0.15, byy + 0.3, z + 0.02, after(t, by - 0.3, 0.35));
      look(d, this.clock % 3.1 < 1 ? 'happy' : 'open', 'laugh');
      wave(d, 0, t, after(t, sips + 1.3));
    } else if (d.group.visible) look(d, 'open', 'laugh');
    if (t > sips + 1.2) look(w, 'happy', 'laugh');
  },

  balcony(t, L, P) {
    const up = after(t, 0.1, 0.5), b = P.boy, w = P.mummy, wx = EDGE.side + 0.065, wy = FLOOR + EDGE.high + 0.065;
    const set = this.put('balcony', 0, 0, 0, 1); set.scale.y = Math.max(0.001, up * this.k); set.visible = set.scale.y > 0.002;
    this.put('town', 2.3, 0.03, -3.05, pop(t, 0.25));
    // The ball lies on the wall; it rolls off, and falls and falls, small and smaller, to the town.
    const falls = L.two + 0.1, r = 0.17, roll = clamp01((t - falls) / 0.45), u = clamp01((t - falls - 0.45) / 1.25), fast = u * u;
    const bx = u > 0 ? mix(wx + 0.3, 1.95, u) : wx + 0.3 * roll * roll, bz = u > 0 ? mix(-2.15, -3.05, u) : -2.15;
    const bounce = t > falls + 1.7 ? 0.1 * Math.abs(Math.sin((t - falls - 1.7) * 6)) * Math.exp(-(t - falls - 1.7) * 2.2) : 0;
    const ball = this.put('ball', bx, (u > 0 ? mix(wy + r - 0.05, 0.1, fast) : wy + r - 0.05 * roll * roll) + bounce, bz, mix(r, 0.045, u) * pop(t, 0.6));
    ball.rotation.z = -3.5 * roll * roll - 6 * u;
    this.warn(wx, wy, -2.72, 1.7, 1.7, during(t, 0.9, falls + 3.2, 0.4), t);
    // He puts up his hands and a foot, to climb; Mummy says no; he steps back.
    const tries = during(t, 0.75, L.two - 0.35, 0.35), back = after(t, L.two + 1.7, 0.5);
    this.turn(b, wx + 0.4, -2.3, mix(0.6, 0.36, after(t, L.two - 0.4, 0.4)) * after(t, 0.5) * (1 - back));
    if (tries > 0) {
      reachFor(b, 1, wx - 0.12, wy - 0.02, -2.2, tries); reachFor(b, 0, wx - 0.12, wy - 0.02, -1.98, tries);
      footTo(b, 1, b.group.position.x + 0.2, FLOOR + 0.2, b.group.position.z + 0.03, tries * 0.9);
    }
    handsBehind(b, after(t, L.two - 0.3, 0.4));
    if (t > L.two - 0.35 && t < falls + 2.0) { look(b, 'open', 'oh'); faceTo(b, ball.position.x, ball.position.y, ball.position.z, 0.3, 1); }
    const no = L.two + 2.7;
    b.head.rotation.y += 0.42 * Math.sin((t - no) * 8.5) * during(t, no, no + 1.7, 0.2);
    if (t > no + 1.75) look(b, 'happy', 'laugh');
    // Her palm is up at the climb; then her hand is on his shoulder.
    const stops = during(t, 1.5, L.two + 0.3, 0.3), holds = after(t, L.two + 2.7, 0.45);
    if (t > 1.5) faceTo(w, b.group.position.x, FLOOR + 0.9, b.group.position.z, 0.45 * (1 - 0.6 * holds), 1);
    armTo(w, 1, 0.42, 0.44, 0.34, stops);
    if (holds > 0) reachFor(w, 1, b.group.position.x - b.wide * 1.1, FLOOR + b.leg + b.torso + 0.02, b.group.position.z - 0.02, holds);
    if (t > no + 1.6) look(w, this.clock % 3.1 < 1 ? 'happy' : 'open', 'laugh');
  },

  wet(t, L, P) {
    const b = P.boy, w = P.mummy;
    const water = this.put('puddle', POOL.x, FLOOR, POOL.z, pop(t, 0.3));
    water.shines.forEach((one, i) => { one.scale.x = 0.85 + 0.2 * Math.sin(t * 2.2 + i * 1.7); });
    // Mummy with her mop.
    const wx = S.wetMum[0], strokes = Math.sin((t - 1.6) * 3.2) * 0.07 * after(t, 1.6, 0.4), mx = wx - 0.42 + strokes, mz = -3.05;
    this.put('bucket', wx + 0.42, FLOOR, -3.4, pop(t, 0.35));
    const mp = this.put('mop', mx, FLOOR, mz, pop(t, 1.25)); mp.rotation.z = 0.1;
    reachFor(w, 0, mx - 0.04, FLOOR + 0.8, mz, after(t, 1.4, 0.3));
    const no = during(t, L.three - 0.1, L.end + 0.6, 0.3), calm = during(t, L.two, L.three, 0.3);
    armTo(w, 1, 0.3, 0.55, 0.34, no); if (calm > 0) armTo(w, 1, 0.28, 0.2 - 0.06 * Math.sin(t * 6), 0.4, calm);
    if (t > 1.4) faceTo(w, b.group.position.x, FLOOR + 0.9, b.group.position.z, 0.35, 1);
    // He comes running and slips a little at the edge: both arms fly out.
    const slip = during(t, 1.15, L.two + 0.25, 0.18), walks = L.two + 0.25, x = b.group.position.x;
    if (t > 1.25 && t < 8.4) this.turn(b, x + 1, b.group.position.z + 0.75, t < walks ? 0.9 : 0.25);
    if (slip > 0) {
      const wob = Math.sin(t * 13) * slip;
      for (const i of [0, 1]) armTo(b, i, b.arms[i].s * 0.42, 0.42 + b.arms[i].s * 0.12 * wob, 0.05, slip);
      b.legs[1].rotation.x = -0.5 * slip; b.legs[1].knee.rotation.x = 0.1; b.body.rotation.z += 0.13 * wob; b.body.rotation.x -= 0.16 * slip;
      look(b, 'open', 'oh');
    } else if (t > walks && t < 8.3) {
      // Slowly: small steps, arms out to each side, eyes on the floor.
      for (const i of [0, 1]) armTo(b, i, b.arms[i].s * 0.4, 0.26 + b.arms[i].s * 0.035 * Math.sin(t * 3.4), 0.08, after(t, walks, 0.4) * (1 - after(t, 7.7, 0.55)));
      faceTo(b, x + 0.6, FLOOR, -1.7, 0.35, 1);
      look(b, this.clock % 3.6 < 0.13 ? 'shut' : 'open', 'calm');
      // A ring on the water from each step.
      const each = 0.62;
      ['rippleA', 'rippleB'].forEach((name, i) => {
        const q = (t - walks) / each + i * 0.5, n = Math.floor(q), k = q - n, at = mix(S.wetEdge[0], S.wetEnd[0], clamp01((t - walks - k * each) / (8.3 - walks)));
        const ring = this.put(name, at + 0.04, FLOOR + 0.014, S.wetEnd[1] + (i ? 0.06 : -0.05), 1);
        ring.scale.set((0.09 + 0.17 * k), (0.06 + 0.11 * k), 1); ring.material.opacity = 0.9 * (1 - k); ring.visible = q > 0 && at < POOL.x + POOL.rx * 0.72;
      });
    }
    const lit = during(t, 0.4, 7.5, 0.5), beat = 1 + 0.02 * Math.sin(t * 5);
    if (lit > 0) { this.put('floorGlow', POOL.x, FLOOR + 0.002, POOL.z, beat).scale.set(POOL.rx * 1.42 * beat, 1, POOL.rz * 1.5 * beat); this.floorInk.opacity = 0.8 * lit * this.k; }
    // On the dry floor at last, his arms down: now he smiles, and she goes on mopping.
    if (t >= 8.3) look(b, t > 8.6 ? 'happy' : 'open', t > 8.5 ? 'smile' : 'calm');
  },

  bye(t, L, P) {
    const b = P.boy, w = P.mummy, d = P.papa;
    // Each danger that was learnt hops once, one after the other.
    this.keepsakes((late) => pop(t, 0.85 + late * 0.5), true, t, (i) => { const k = clamp01((t - L.two - 0.5 - i * 0.42) / 0.4); return 0.1 * Math.sin(PI * k); });
    const shoulder = [FLOOR + b.leg + b.torso + 0.015, b.group.position.z - 0.02], near = after(t, 0.8, 0.4);
    reachFor(w, 0, b.group.position.x + b.wide * 1.12, shoulder[0], shoulder[1], near);
    if (t > 0.9) reachFor(d, 1, b.group.position.x - b.wide * 1.12, shoulder[0], shoulder[1], near);
    // "Be careful": a finger up, all three; then they wave.
    const waves = after(t, L.two + 0.6, 0.4);
    wave(w, 1, t, waves); wave(d, 0, t + 0.2, waves); wave(b, 1, t + 0.1, after(t, L.two + 0.3, 0.4));
    for (const [i, one] of [b, w, d].entries()) look(one, (this.clock + i * 0.7) % 2.6 < 1.2 ? 'happy' : 'open', 'laugh');
    if (t > L.end) clap(b, t, during(t, L.end + 0.2, L.end + 2.0, 0.3));
  },
});
