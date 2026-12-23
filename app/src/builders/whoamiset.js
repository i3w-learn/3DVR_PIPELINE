/**
 * The pieces of the guessing game "Who am I?" (tools/build/whoami.js): a
 * helper's tools come first, on a table, while the helper stands behind them
 * as a plain grey-blue shape; then the shape fills with colour and it is the
 * doctor.
 *
 *   riddlestage  the low oval stage everything stands on: a flat top of one
 *                colour that takes shadows, and a rim round it
 *   lightround   a pale round of light on the page behind the stage, standing
 *                up and facing the child
 *   qmark        a solid, round question mark that bobs and tips its head
 *   shadeof      draws other things of the lesson as plain shapes of one
 *                colour (a helper nobody has guessed yet), and at a second it
 *                is given lets their own colours rise up them from the feet,
 *                with a few stars
 *   helpertool   one of the eighteen tools, made of plain bright shapes like
 *                a toy: stethoscope, thermometer, medbag, slate, books, bell,
 *                cap, whistle, stopsign, spade, wateringcan, vegbasket,
 *                helmet, hosecoil, extinguisher, letterbox, postbag,
 *                envelopes; and `toycar`, the little car the police officer
 *                stops, and `crates`, what the firefighter's fire burns on
 *
 * Params:
 *   riddlestage  wide and deep (half its width and half its depth, metres),
 *                high, color, rim
 *   lightround   radius, color, glow (the colour of the soft ring round it)
 *   qmark        height, color, bob (metres it rides up and down; 0 = still), phase (two marks
 *                with different phases do not bob as one)
 *   shadeof      of "id, id, ..." (the things it shades), color, reveal (the
 *                second of the step at which the colours begin to rise; -1 =
 *                never), wipe (how many seconds that takes), low and high
 *                (the heights of the feet and of the top of the head)
 *   helpertool   kind, size (how tall it stands, in metres)
 *
 * `shadeof` changes nothing but how the things it names are drawn, and only
 * while it is shown itself: when its step is over they are drawn as they are.
 */

import { picture, sheet, solid } from './drawn.js';
import { stepSeconds } from './lesson-seconds.js';

const blackedOut = (el) => Boolean(el.sceneEl.getAttribute('sky-environment')?.blackout);

/* ------------------------------------------------------- the plain pieces */

/** A flat colour exactly as it is written, whatever the light: as the page is. */
const flat = (color, more = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...more });

AFRAME.registerComponent('riddlestage', {
  schema: {
    wide: { type: 'number', default: 3 },
    deep: { type: 'number', default: 1.5 },
    high: { type: 'number', default: 0.25 },
    color: { type: 'color', default: '#fff6e6' },
    rim: { type: 'color', default: '#f3cf9c' },
    shade: { type: 'color', default: '#6b4a2a' },
    strength: { type: 'number', default: 0.26 },
  },

  init() {
    const { wide, deep, high, color, rim, shade, strength } = this.data;
    const group = new THREE.Group();
    const round = new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2).scale(wide, 1, deep);
    const top = new THREE.Mesh(round, flat(color));
    top.position.y = high;
    // The shadows on it: a second sheet just over the first that shows nothing but shadow.
    const shadows = new THREE.Mesh(round, new THREE.ShadowMaterial({ color: shade, opacity: strength }));
    shadows.position.y = high + 0.002;
    shadows.receiveShadow = true;
    const side = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, high, 96, 1, true).scale(wide, 1, deep), flat(rim));
    side.position.y = high / 2;
    // A thin darker line where the top meets the rim, so the edge of the stage is seen.
    const edge = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96).rotateX(-Math.PI / 2).scale(wide, 1, deep), flat(rim));
    edge.position.y = high + 0.001;
    for (const mesh of [top, shadows, side, edge]) mesh.userData.castShadow = false;
    group.add(top, shadows, side, edge);
    this.flats = [top, side, edge];
    this.el.setObject3D('mesh', group);
  },

  /** "Eyes on me" blacks the page out, and a stage drawn in its own colour has to go dark with it. */
  tick() {
    const dark = blackedOut(this.el);
    for (const mesh of this.flats ?? []) mesh.visible = !dark;
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    if (!group) return;
    group.traverse((one) => { if (one.isMesh) { one.geometry.dispose(); one.material.dispose(); } });
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('lightround', {
  schema: {
    radius: { type: 'number', default: 2 },
    color: { type: 'color', default: '#fff7e2' },
    glow: { type: 'color', default: '#ffeccb' },
  },

  init() {
    const { radius, color, glow } = this.data;
    const group = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CircleGeometry(radius * 1.12, 96), flat(glow));
    ring.position.z = -0.01;
    const round = new THREE.Mesh(new THREE.CircleGeometry(radius, 96), flat(color));
    for (const mesh of [ring, round]) { mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; }
    group.add(ring, round);
    this.el.setObject3D('mesh', group);
  },

  tick() {
    const group = this.el.getObject3D('mesh');
    if (group) group.visible = !blackedOut(this.el);
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    if (!group) return;
    group.traverse((one) => { if (one.isMesh) { one.geometry.dispose(); one.material.dispose(); } });
    this.el.removeObject3D('mesh');
  },
});

/** Paint for the toys: smooth, a little glossy, and seen from inside as well (a basket, a bell). */
let toyMaterial = null;
const toyPaint = () => {
  toyMaterial ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, side: THREE.DoubleSide });
  return toyMaterial;
};

AFRAME.registerComponent('qmark', {
  schema: {
    height: { type: 'number', default: 1 },
    color: { type: 'color', default: '#ff8a3d' },
    bob: { type: 'number', default: 0.05 },
    phase: { type: 'number', default: 0 },
  },

  init() {
    const { height, color } = this.data;
    // Drawn 1.1 tall: a hook, and a dot under it.
    const hook = [[-0.24, 0.74], [-0.2, 0.93], [0, 1.02], [0.21, 0.94], [0.25, 0.76], [0.12, 0.6], [0.01, 0.48], [0, 0.36]].map(([x, y]) => new THREE.Vector3(x, y, 0));
    const thick = 0.09;
    const line = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hook, false, 'centripetal'), 72, thick, 16, false);
    const parts = [
      { geometry: line, color },
      { geometry: new THREE.SphereGeometry(thick, 20, 14), color, x: hook[0].x, y: hook[0].y },
      { geometry: new THREE.SphereGeometry(thick, 20, 14), color, x: 0, y: 0.36 },
      { geometry: new THREE.SphereGeometry(0.115, 24, 16), color, x: 0, y: 0.115 },
    ];
    const mesh = new THREE.Mesh(solid(parts), toyPaint());
    for (const part of parts) part.geometry.dispose();
    const s = height / 1.11;
    mesh.scale.setScalar(s);
    // It turns about its own middle, so the dot swings as the head tips.
    mesh.position.y = -0.55 * s;
    this.holder = new THREE.Group();
    this.holder.position.y = 0.55 * s;
    this.holder.add(mesh);
    const group = new THREE.Group();
    group.add(this.holder);
    this.el.setObject3D('mesh', group);
  },

  tick() {
    if (!this.holder || !this.el.object3D.visible) return;
    const t = stepSeconds();
    const { bob, height, phase } = this.data;
    this.holder.position.y = 0.55 * (height / 1.11) + (bob ? Math.sin(t * 2.4 + phase) * bob : 0);
    this.holder.rotation.z = bob ? Math.sin(t * 1.7 + phase) * 0.1 : 0;
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    if (!group) return;
    group.traverse((one) => { if (one.isMesh) one.geometry.dispose(); });
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------- the plain shape -- */

const smooth = (k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** A colour as the numbers the screen is given (0 to 1 each), not as the light sums it. */
const screenColour = (text) => {
  const c = new THREE.Color(text);
  return new THREE.Vector3(...c.clone().convertLinearToSRGB().toArray());
};

/** A star with four points, flat, facing the child. */
function starShape() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 ? 0.28 : 1;
    const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(shape);
}

AFRAME.registerComponent('shadeof', {
  schema: {
    of: { type: 'string' },
    color: { type: 'color', default: '#7f93b0' },
    reveal: { type: 'number', default: -1 },
    wipe: { type: 'number', default: 0.9 },
    low: { type: 'number', default: 0.25 },
    high: { type: 'number', default: 2.3 },
  },

  init() {
    this.ids = this.data.of.split(',').map((id) => id.trim()).filter(Boolean);
    /** For each thing shaded: the two numbers its paint reads. */
    this.shaded = new Map();
    this.ink = screenColour(this.data.color);
    // The stars of the moment the colours come: made once, shown for a second.
    this.stars = new THREE.Group();
    this.stars.visible = false;
    const gold = flat('#ffd23f', { transparent: true, depthWrite: false });
    const white = flat('#ffffff', { transparent: true, depthWrite: false });
    const star = starShape();
    this.twinkles = Array.from({ length: 9 }, (_, i) => {
      const mesh = new THREE.Mesh(star, i % 3 ? gold : white);
      mesh.userData.castShadow = false;
      // The same places every time: round the figure, none in front of its face.
      const side = i % 2 ? 1 : -1;
      mesh.userData.at = [side * (0.42 + ((i * 37) % 23) / 60), 0.12 + ((i * 53) % 90) / 100, 0.25];
      mesh.userData.big = 0.07 + ((i * 29) % 7) / 100;
      mesh.userData.when = (i % 5) / 6;
      this.stars.add(mesh);
      return mesh;
    });
    this.el.setObject3D('stars', this.stars);
  },

  /** Give every part of the thing a paint that can be told to draw one plain colour above a line. */
  shade(model) {
    const state = { line: { value: 1000 }, ink: { value: this.ink.clone() } };
    model.traverse((part) => {
      if (!part.isMesh) return;
      const own = Array.isArray(part.material) ? part.material : [part.material];
      const made = own.map((material) => {
        const paint = material.clone();
        const before = paint.onBeforeCompile;
        paint.onBeforeCompile = (shader, renderer) => {
          before?.call(paint, shader, renderer);
          shader.uniforms.uShadeLine = state.line;
          shader.uniforms.uShadeInk = state.ink;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying float vShadeHigh;')
            .replace('#include <project_vertex>', '#include <project_vertex>\nvShadeHigh = ( modelMatrix * vec4( transformed, 1.0 ) ).y;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vShadeHigh;\nuniform float uShadeLine;\nuniform vec3 uShadeInk;')
            .replace('#include <dithering_fragment>', 'gl_FragColor.rgb = mix( gl_FragColor.rgb, uShadeInk, smoothstep( uShadeLine - 0.05, uShadeLine + 0.05, vShadeHigh ) );\n#include <dithering_fragment>');
        };
        paint.customProgramCacheKey = () => 'shadeof';
        return paint;
      });
      part.material = Array.isArray(part.material) ? made : made[0];
    });
    return state;
  },

  tick() {
    const shown = this.el.object3D.visible;
    const { reveal, wipe, low, high } = this.data;
    const t = stepSeconds();
    // Above this height the plain colour; below it, the thing's own colours.
    let line = low - 1;
    if (!shown) line = 1000;
    else if (reveal >= 0) line = t < reveal ? low - 1 : low - 0.2 + smooth((t - reveal) / wipe) * (high - low + 0.4);
    if (shown && reveal >= 0 && t >= reveal + wipe) line = 1000;

    let first = null;
    for (const id of this.ids) {
      const el = document.getElementById(id);
      const model = el?.getObject3D('mesh');
      if (!model) continue;
      first ??= el;
      let state = this.shaded.get(el);
      if (!state || state.model !== model) {
        state = { ...this.shade(model), model };
        this.shaded.set(el, state);
      }
      state.line.value = line;
    }

    // The stars: while the colours rise, and for half a second after.
    const k = reveal >= 0 ? (t - reveal) / (wipe + 0.6) : -1;
    const twinkling = shown && first && k >= 0 && k <= 1;
    this.stars.visible = Boolean(twinkling);
    if (!twinkling) return;
    const here = first.object3D.position;
    // The stars group hangs under this thing's own place: put it where the figure stands.
    this.stars.position.copy(here).sub(this.el.object3D.position);
    for (const star of this.twinkles) {
      const own = (k * 1.5 - star.userData.when) / 0.6;
      const size = own > 0 && own < 1 ? Math.sin(own * Math.PI) * star.userData.big : 0;
      star.visible = size > 0.001;
      const [x, y, z] = star.userData.at;
      star.position.set(x, (high - low) * y + 0.1, z);
      star.scale.setScalar(Math.max(size, 0.0001));
      star.rotation.z = own * 1.2;
    }
  },

  remove() {
    // What it shaded is drawn as it is again.
    for (const state of this.shaded.values()) state.line.value = 1000;
    this.twinkles[0].geometry.dispose();
    this.twinkles[0].material.dispose();
    this.twinkles[1].material.dispose();
    this.el.removeObject3D('stars');
  },
});

/* ------------------------------------------------------------ the toys -- */

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const HALF = Math.PI / 2;
const box = (w, h, d, color, x = 0, y = 0, z = 0, turn = {}) => ({ w, h, d, color, x, y, z, ...turn });
const cyl = (top, bottom, h, color, x = 0, y = 0, z = 0, turn = {}, round = 28) => ({ geometry: new THREE.CylinderGeometry(top, bottom, h, round), color, x, y, z, ...turn });
const ball = (r, color, x = 0, y = 0, z = 0, squash = [1, 1, 1]) => ({ geometry: new THREE.SphereGeometry(r, 28, 18).scale(...squash), color, x, y, z });
const dome = (r, color, x = 0, y = 0, z = 0, squash = [1, 1, 1]) => ({ geometry: new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, HALF).scale(...squash), color, x, y, z });
const tube = (through, thick, color, closed = false) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(through.map((p) => V(...p)), closed, 'centripetal'), through.length * 14, thick, 12, closed), color });
const turned = (profile, color, x = 0, y = 0, z = 0) => ({ geometry: new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 36), color, x, y, z });
const hoop = (across, thick, color, x = 0, y = 0, z = 0, turn = {}, arc = Math.PI * 2) => ({ geometry: new THREE.TorusGeometry(across, thick, 12, 36, arc), color, x, y, z, ...turn });
/** A slab with rounded corners, `w` by `h` and `d` thick, standing up and facing the child. */
const slab = (w, h, d, r, color, x = 0, y = 0, z = 0, turn = {}) => {
  const soft = Math.min(d, w, h) * 0.14;
  const a = -w / 2 + soft, b = -h / 2 + soft, ww = w - 2 * soft, hh = h - 2 * soft, rr = Math.max(0.001, Math.min(r, ww / 2, hh / 2));
  const s = new THREE.Shape();
  s.moveTo(a + rr, b); s.lineTo(a + ww - rr, b); s.quadraticCurveTo(a + ww, b, a + ww, b + rr); s.lineTo(a + ww, b + hh - rr);
  s.quadraticCurveTo(a + ww, b + hh, a + ww - rr, b + hh); s.lineTo(a + rr, b + hh); s.quadraticCurveTo(a, b + hh, a, b + hh - rr); s.lineTo(a, b + rr); s.quadraticCurveTo(a, b, a + rr, b);
  const geometry = new THREE.ExtrudeGeometry(s, { depth: d - 2 * soft, bevelEnabled: true, bevelThickness: soft, bevelSize: soft, bevelSegments: 3, curveSegments: 8 });
  geometry.translate(0, 0, -(d - 2 * soft) / 2);
  return { geometry, color, x, y, z, ...turn };
};
/** A flat shape cut out of a sheet `d` thick, facing the child. */
const cut = (points, d, color, x = 0, y = 0, z = 0, turn = {}) => {
  const s = new THREE.Shape();
  points.forEach(([px, py], i) => (i ? s.lineTo(px, py) : s.moveTo(px, py)));
  const geometry = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  geometry.translate(0, 0, -d / 2);
  return { geometry, color, x, y, z, ...turn };
};

const WHITE = '#fdfdfd', STEEL = '#c9d2db', DARK = '#2e3440', RED = '#e3342b', GOLD = '#f4b62c', WOOD = '#c98d4f', WOOD_DARK = '#a86f35';

/** Words in chalk or paint on a see-through sheet `w` by `h` metres, to lay just over a toy's face. */
function written(lines, w, h, color, font = 'bold') {
  const { canvas, ctx } = sheet(512, Math.round((512 * h) / w));
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const each = canvas.height / lines.length;
  lines.forEach((text, i) => {
    let size = each * 0.74;
    ctx.font = `${font} ${size}px "Trebuchet MS", "Arial Rounded MT Bold", Arial, sans-serif`;
    const wide = ctx.measureText(text).width;
    if (wide > 470) { size *= 470 / wide; ctx.font = `${font} ${size}px "Trebuchet MS", "Arial Rounded MT Bold", Arial, sans-serif`; }
    ctx.fillText(text, 256, each * (i + 0.5));
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: picture(canvas), transparent: true, toneMapped: false, depthWrite: false }));
  mesh.userData.castShadow = false;
  return mesh;
}

/** The face of an envelope: white paper, the red and blue edge of air mail, the flap, a stamp and three lines of an address. */
function envelopeFace(w, h, paper) {
  const { canvas, ctx } = sheet(512, Math.round((512 * h) / w));
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  const band = 26;
  for (let i = -2; i < 40; i += 1) {
    ctx.fillStyle = i % 2 ? '#2d6cdf' : '#e3342b';
    for (const y of [0, H - band]) {
      ctx.beginPath();
      ctx.moveTo(i * 34, y + band); ctx.lineTo(i * 34 + 17, y + band); ctx.lineTo(i * 34 + 34, y); ctx.lineTo(i * 34 + 17, y);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.strokeStyle = '#c9c2b2'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, band); ctx.lineTo(W / 2, H * 0.56); ctx.lineTo(W, band); ctx.stroke();
  ctx.fillStyle = '#e3342b'; ctx.fillRect(W - 120, band + 24, 82, 96);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(W - 108, band + 36, 58, 72);
  ctx.fillStyle = '#f4b62c'; ctx.beginPath(); ctx.arc(W - 79, band + 72, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6170';
  [0, 1, 2].forEach((i) => ctx.fillRect(70, H * 0.62 + i * 30, 230 - i * 40, 10));
  return picture(canvas);
}

/**
 * Each toy as its parts (and anything that has a picture on it, as `extra`),
 * drawn about a metre tall, standing on y = 0 and facing the child. `lean`
 * tips the whole of it sideways.
 */
const TOYS = {
  stethoscope() {
    const HOSE = '#1ea896';
    return { parts: [
      tube([[-0.22, 1.0, 0.02], [-0.27, 0.88, 0], [-0.22, 0.68, 0], [-0.08, 0.53, 0], [0, 0.45, 0]], 0.024, STEEL),
      tube([[0.22, 1.0, 0.02], [0.27, 0.88, 0], [0.22, 0.68, 0], [0.08, 0.53, 0], [0, 0.45, 0]], 0.024, STEEL),
      ball(0.045, DARK, -0.21, 1.02, 0.02), ball(0.045, DARK, 0.21, 1.02, 0.02),
      ball(0.05, HOSE, 0, 0.45, 0),
      tube([[0, 0.45, 0], [0, 0.3, 0], [0.03, 0.15, 0.02], [0.16, 0.05, 0.04], [0.34, 0.05, 0.05], [0.46, 0.14, 0.05], [0.47, 0.25, 0.05]], 0.034, HOSE),
      cyl(0.15, 0.15, 0.06, STEEL, 0.47, 0.37, 0.05, { rx: HALF }),
      cyl(0.115, 0.115, 0.02, '#ffffff', 0.47, 0.37, 0.085, { rx: HALF }),
      cyl(0.05, 0.05, 0.05, STEEL, 0.47, 0.37, 0.0, { rx: HALF }),
    ] };
  },
  thermometer() {
    const ticks = Array.from({ length: 6 }, (_, i) => box(i % 2 ? 0.05 : 0.075, 0.014, 0.02, '#5a6170', 0.03, 0.34 + i * 0.1, 0.072));
    return { lean: -0.2, parts: [
      cyl(0.075, 0.075, 0.82, WHITE, 0, 0.55, 0), ball(0.075, WHITE, 0, 0.96, 0),
      ball(0.12, RED, 0, 0.12, 0),
      box(0.04, 0.46, 0.02, RED, -0.025, 0.42, 0.07),
      ...ticks,
    ] };
  },
  medbag() {
    const GREEN = '#22a56f', TRIM = '#157a5c';
    return { parts: [
      slab(1.0, 0.62, 0.5, 0.12, WHITE, 0, 0.33, 0),
      slab(1.03, 0.16, 0.53, 0.06, TRIM, 0, 0.08, 0),
      slab(0.16, 0.09, 0.08, 0.02, GOLD, 0, 0.63, 0.24),
      hoop(0.2, 0.036, TRIM, 0, 0.63, 0, {}, Math.PI),
      cyl(0.2, 0.2, 0.03, '#e6f6ee', 0, 0.36, 0.25, { rx: HALF }),
      box(0.26, 0.085, 0.03, GREEN, 0, 0.36, 0.27), box(0.085, 0.26, 0.03, GREEN, 0, 0.36, 0.27),
    ] };
  },
  slate() {
    const text = written(['A B C', '1 2 3'], 0.84, 0.54, '#fffbe8');
    text.position.set(0, 0.56, 0.062);
    return { extra: [text], parts: [
      slab(1.04, 0.74, 0.07, 0.04, WOOD, 0, 0.56, 0),
      box(0.9, 0.6, 0.02, '#2f5d50', 0, 0.56, 0.04),
      box(1.04, 0.05, 0.14, WOOD_DARK, 0, 0.2, 0.05),
      box(0.14, 0.035, 0.035, '#ffffff', -0.26, 0.24, 0.08), box(0.12, 0.035, 0.035, '#ffb3c7', 0.0, 0.24, 0.08), box(0.12, 0.035, 0.035, '#9fd8ff', 0.26, 0.24, 0.08),
      box(0.08, 0.19, 0.3, WOOD_DARK, -0.4, 0.095, 0), box(0.08, 0.19, 0.3, WOOD_DARK, 0.4, 0.095, 0),
    ] };
  },
  books() {
    const book = (y, color, turn, w) => [box(w, 0.15, 0.58, color, 0, y, 0, { ry: turn }), box(w - 0.06, 0.1, 0.6, '#fff8e8', 0, y, 0, { ry: turn })];
    return { parts: [
      ...book(0.075, RED, 0.1, 0.84), ...book(0.225, '#2d7fe0', -0.14, 0.76), ...book(0.375, GOLD, 0.06, 0.66),
      // The apple a pupil gives the teacher.
      ball(0.13, '#e3342b', 0.02, 0.57, 0, [1, 0.92, 1]), cyl(0.012, 0.012, 0.09, '#6b4a2a', 0.02, 0.72, 0), ball(0.05, '#4aa63a', 0.07, 0.73, 0, [1.3, 0.35, 0.8]),
    ] };
  },
  bell() {
    return { parts: [
      turned([[0.38, 0], [0.36, 0.04], [0.27, 0.14], [0.2, 0.32], [0.16, 0.5], [0.1, 0.6], [0.0, 0.63]], GOLD),
      hoop(0.375, 0.028, '#dd9a17', 0, 0.02, 0, { rx: HALF }),
      ball(0.075, '#b7791a', 0, 0.03, 0),
      cyl(0.045, 0.06, 0.3, WOOD_DARK, 0, 0.78, 0), ball(0.075, WOOD_DARK, 0, 0.95, 0),
    ] };
  },
  cap() {
    const KHAKI = '#8f9a5c', BAND = '#4d5632';
    return { parts: [
      turned([[0.36, 0.12], [0.4, 0.2], [0.5, 0.33], [0.47, 0.41], [0.3, 0.45], [0.0, 0.46]], KHAKI),
      cyl(0.365, 0.365, 0.14, BAND, 0, 0.09, 0),
      { ...cyl(0.36, 0.36, 0.035, DARK, 0, 0.035, 0.24, { rx: 0.16 }) },
      slab(0.17, 0.19, 0.04, 0.05, GOLD, 0, 0.27, 0.43, { rx: -0.35 }),
    ] };
  },
  whistle() {
    return { parts: [
      cyl(0.2, 0.2, 0.2, STEEL, 0.1, 0.2, 0, { rx: HALF }),
      box(0.46, 0.13, 0.2, STEEL, -0.26, 0.335, 0),
      box(0.1, 0.02, 0.12, DARK, -0.12, 0.405, 0),
      cyl(0.075, 0.075, 0.02, DARK, 0.1, 0.2, 0.1, { rx: HALF }),
      hoop(0.07, 0.02, STEEL, 0.34, 0.2, 0),
      tube([[0.4, 0.2, 0], [0.58, 0.1, 0.04], [0.78, 0.03, 0.1], [0.66, 0.025, 0.26], [0.36, 0.025, 0.22], [0.2, 0.025, 0.3]], 0.02, RED),
    ] };
  },
  stopsign() {
    const text = written(['STOP'], 0.5, 0.2, '#ffffff');
    text.position.set(0, 0.86, 0.034);
    const stripes = [0.14, 0.3, 0.46].map((y) => cyl(0.037, 0.037, 0.07, DARK, 0, y, 0));
    return { extra: [text], parts: [
      cyl(0.16, 0.18, 0.05, DARK, 0, 0.025, 0),
      cyl(0.034, 0.034, 0.52, WHITE, 0, 0.3, 0), ...stripes,
      cyl(0.36, 0.36, 0.05, RED, 0, 0.86, 0, { rx: HALF }, 40),
      hoop(0.315, 0.02, '#ffffff', 0, 0.86, 0.02),
    ] };
  },
  spade() {
    return { lean: 0.1, parts: [
      cut([[-0.19, 0.42], [0.19, 0.42], [0.19, 0.2], [0.1, 0.05], [0, 0], [-0.1, 0.05], [-0.19, 0.2]], 0.03, '#b9c3cd'),
      cyl(0.05, 0.05, 0.14, '#8b949e', 0, 0.45, 0),
      cyl(0.036, 0.036, 0.62, WOOD, 0, 0.8, 0),
      hoop(0.085, 0.03, WOOD_DARK, 0, 1.18, 0),
    ] };
  },
  wateringcan() {
    const CAN = '#2f9bea', TRIM = '#1c72bd';
    return { parts: [
      cyl(0.3, 0.33, 0.5, CAN, 0, 0.25, 0),
      hoop(0.3, 0.022, TRIM, 0, 0.5, 0, { rx: HALF }),
      tube([[0.26, 0.14, 0], [0.5, 0.3, 0], [0.72, 0.54, 0]], 0.05, CAN),
      cyl(0.13, 0.06, 0.09, TRIM, 0.76, 0.58, 0, { rz: -0.78 }),
      tube([[-0.28, 0.44, 0], [-0.5, 0.42, 0], [-0.56, 0.24, 0], [-0.3, 0.1, 0]], 0.032, TRIM),
      tube([[-0.2, 0.5, 0], [0, 0.7, 0], [0.2, 0.5, 0]], 0.03, TRIM),
    ] };
  },
  vegbasket() {
    const WICKER = '#cf9550', BAND = '#a8722f';
    return { parts: [
      turned([[0.0, 0.01], [0.3, 0.01], [0.4, 0.17], [0.48, 0.37]], WICKER),
      hoop(0.48, 0.036, BAND, 0, 0.37, 0, { rx: HALF }), hoop(0.405, 0.022, BAND, 0, 0.18, 0, { rx: HALF }), hoop(0.31, 0.022, BAND, 0, 0.02, 0, { rx: HALF }),
      ball(0.43, '#4f9d3a', 0, 0.33, 0, [1, 0.4, 1]),
      ball(0.14, '#e3342b', -0.2, 0.5, 0.14), ball(0.13, '#e3342b', 0.06, 0.52, 0.24),
      ball(0.19, '#9bd45f', 0.2, 0.55, -0.06), ball(0.11, '#6b3fa0', -0.27, 0.5, -0.12, [1, 1.35, 1]),
      cyl(0.065, 0.0, 0.36, '#f28c28', -0.04, 0.6, -0.08, { rz: 0.55 }), cyl(0.06, 0.0, 0.32, '#f28c28', 0.02, 0.6, 0.04, { rz: -0.4 }),
      ball(0.05, '#3f8a2e', -0.14, 0.75, -0.08, [1, 1.5, 1]), ball(0.05, '#3f8a2e', 0.09, 0.74, 0.04, [1, 1.5, 1]),
      tube([[-0.47, 0.37, 0], [-0.34, 0.8, 0], [0, 0.96, 0], [0.34, 0.8, 0], [0.47, 0.37, 0]], 0.03, BAND),
    ] };
  },
  helmet() {
    const brim = cyl(0.5, 0.53, 0.05, RED, 0, 0.045, -0.05);
    brim.geometry.scale(1, 1, 1.18);
    return { parts: [
      dome(0.41, RED, 0, 0.06, 0, [1, 1.02, 1.08]),
      brim,
      hoop(0.415, 0.045, '#b81f1f', 0, 0.07, 0, { ry: HALF }, Math.PI),
      slab(0.22, 0.26, 0.05, 0.06, GOLD, 0, 0.27, 0.4, { rx: -0.42 }),
    ] };
  },
  hosecoil() {
    const HOSE = '#e2492f';
    const turns = 3.1, steps = 90;
    const spiral = Array.from({ length: steps + 1 }, (_, i) => {
      const a = (i / steps) * turns * Math.PI * 2 + HALF;
      const r = 0.15 + (i / steps) * 0.3;
      return [Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0.0];
    });
    const [ex, ey] = spiral[spiral.length - 1];
    return { parts: [
      { geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral.map((p) => V(...p))), 320, 0.046, 10, false), color: HOSE },
      tube([[ex, ey, 0], [ex + 0.1, ey - 0.25, 0.04], [ex + 0.22, 0.07, 0.07], [ex + 0.42, 0.06, 0.08]], 0.046, HOSE),
      cyl(0.03, 0.06, 0.24, GOLD, ex + 0.56, 0.06, 0.08, { rz: -HALF }),
      cyl(0.07, 0.07, 0.07, GOLD, ex + 0.43, 0.06, 0.08, { rz: -HALF }),
      cyl(0.11, 0.11, 0.08, '#8b949e', 0, 0.5, 0, { rx: HALF }),
    ] };
  },
  extinguisher() {
    return { parts: [
      cyl(0.215, 0.215, 0.05, DARK, 0, 0.025, 0),
      cyl(0.2, 0.2, 0.62, RED, 0, 0.36, 0), ball(0.2, RED, 0, 0.67, 0, [1, 0.62, 1]),
      cyl(0.203, 0.203, 0.2, '#ffffff', 0, 0.4, 0),
      slab(0.17, 0.12, 0.03, 0.03, GOLD, 0, 0.4, 0.195),
      cyl(0.06, 0.06, 0.12, STEEL, 0, 0.83, 0),
      box(0.32, 0.04, 0.07, DARK, 0.07, 0.9, 0), box(0.3, 0.035, 0.06, STEEL, 0.08, 0.97, 0, { rz: 0.16 }),
      tube([[-0.05, 0.85, 0.05], [-0.28, 0.82, 0.08], [-0.37, 0.56, 0.1], [-0.32, 0.3, 0.12]], 0.03, DARK),
      cyl(0.05, 0.03, 0.13, DARK, -0.315, 0.25, 0.12),
    ] };
  },
  letterbox() {
    return { parts: [
      cyl(0.29, 0.3, 0.1, DARK, 0, 0.05, 0),
      cyl(0.26, 0.26, 0.72, RED, 0, 0.46, 0),
      cyl(0.3, 0.3, 0.06, '#c9261f', 0, 0.83, 0), ball(0.285, RED, 0, 0.85, 0, [1, 0.5, 1]),
      box(0.28, 0.055, 0.04, DARK, 0, 0.66, 0.245),
      slab(0.24, 0.18, 0.025, 0.02, '#ffffff', 0, 0.42, 0.257),
      box(0.15, 0.016, 0.012, DARK, 0, 0.455, 0.272), box(0.15, 0.016, 0.012, DARK, 0, 0.415, 0.272), box(0.1, 0.016, 0.012, DARK, -0.025, 0.375, 0.272),
    ] };
  },
  postbag() {
    const LEATHER = '#b06c33', FLAP = '#8a4f22';
    return { parts: [
      slab(0.86, 0.6, 0.3, 0.1, LEATHER, 0, 0.3, 0),
      slab(0.9, 0.34, 0.34, 0.1, FLAP, 0, 0.45, 0.0),
      slab(0.13, 0.13, 0.05, 0.02, GOLD, 0, 0.3, 0.165),
      tube([[-0.41, 0.52, 0], [-0.5, 0.86, 0], [0, 1.02, 0], [0.5, 0.86, 0], [0.41, 0.52, 0]], 0.03, FLAP),
      box(0.34, 0.24, 0.02, '#ffffff', -0.17, 0.66, -0.04, { rz: 0.16 }), box(0.32, 0.22, 0.02, '#ffe9a6', 0.13, 0.67, -0.08, { rz: -0.12 }),
    ] };
  },
  envelopes() {
    const one = (x, y, z, rz, paper) => {
      const group = new THREE.Group();
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.48, 0.03), new THREE.MeshStandardMaterial({ color: paper, roughness: 0.6 }));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.48), new THREE.MeshStandardMaterial({ map: envelopeFace(0.72, 0.48, paper), roughness: 0.6 }));
      face.position.z = 0.0165;
      face.userData.castShadow = false;
      group.add(card, face);
      group.position.set(x, y, z);
      group.rotation.set(-0.2, 0, rz);
      return group;
    };
    return { parts: [], extra: [one(-0.2, 0.34, -0.14, 0.34, '#fff5d6'), one(0.2, 0.33, -0.05, -0.3, '#eaf4ff'), one(0, 0.3, 0.06, 0.04, '#ffffff')] };
  },
  /** The little car the police officer stops: it faces the child's left, the way it drives. */
  toycar() {
    const BODY = '#3f97e6', GLASS = '#dff3fb';
    const wheel = (x, z) => [cyl(0.17, 0.17, 0.12, DARK, x, 0.17, z, { rx: HALF }), cyl(0.08, 0.08, 0.13, '#e9edf2', x, 0.17, z, { rx: HALF })];
    return { parts: [
      slab(1.36, 0.36, 0.7, 0.14, BODY, 0, 0.36, 0),
      slab(0.72, 0.3, 0.62, 0.12, BODY, 0.1, 0.66, 0),
      box(0.26, 0.2, 0.64, GLASS, -0.1, 0.66, 0), box(0.26, 0.2, 0.64, GLASS, 0.3, 0.66, 0),
      ...wheel(-0.42, 0.34), ...wheel(0.42, 0.34), ...wheel(-0.42, -0.34), ...wheel(0.42, -0.34),
      ball(0.06, '#fff6c2', -0.68, 0.4, 0.2), ball(0.06, '#fff6c2', -0.68, 0.4, -0.2),
      box(0.05, 0.08, 0.6, STEEL, -0.69, 0.26, 0),
      // Seen from behind as well: a back window, two red lights and a bumper.
      box(0.03, 0.17, 0.44, GLASS, -0.275, 0.67, 0), box(0.03, 0.17, 0.44, GLASS, 0.475, 0.67, 0),
      ball(0.05, '#e8483a', 0.68, 0.4, 0.22), ball(0.05, '#e8483a', 0.68, 0.4, -0.22),
      box(0.05, 0.08, 0.6, STEEL, 0.69, 0.26, 0),
    ] };
  },
  /** Two crates, one on the other: what burns when the firefighter comes. */
  crates() {
    const crate = (size, x, y, turn) => [
      box(size, size, size, WOOD, x, y + size / 2, 0, { ry: turn }),
      box(size + 0.03, 0.07, size + 0.03, WOOD_DARK, x, y + 0.06, 0, { ry: turn }), box(size + 0.03, 0.07, size + 0.03, WOOD_DARK, x, y + size - 0.06, 0, { ry: turn }),
    ];
    return { parts: [...crate(0.62, 0, 0, 0.12), ...crate(0.44, 0.02, 0.62, -0.3)] };
  },
};

AFRAME.registerComponent('helpertool', {
  schema: {
    kind: { type: 'string', default: 'bell' },
    size: { type: 'number', default: 0.5 },
  },

  init() {
    const make = TOYS[this.data.kind];
    if (!make) throw new Error(`helpertool: no tool called ${this.data.kind}`);
    const { parts, extra = [], lean = 0 } = make();
    const toy = new THREE.Group();
    if (parts.length) {
      const mesh = new THREE.Mesh(solid(parts), toyPaint());
      mesh.castShadow = true;
      toy.add(mesh);
      for (const part of parts) part.geometry?.dispose();
    }
    for (const one of extra) toy.add(one);
    toy.rotation.z = lean;
    // As tall as the lesson says, standing on its own place, with its middle over it.
    toy.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(toy);
    const scale = this.data.size / (bounds.max.y - bounds.min.y);
    const holder = new THREE.Group();
    toy.position.set(-(bounds.min.x + bounds.max.x) / 2, -bounds.min.y, -(bounds.min.z + bounds.max.z) / 2);
    holder.add(toy);
    holder.scale.setScalar(scale);
    this.el.setObject3D('mesh', holder);
  },

  remove() {
    const holder = this.el.getObject3D('mesh');
    if (!holder) return;
    holder.traverse((one) => {
      if (!one.isMesh) return;
      one.geometry.dispose();
      if (one.material !== toyMaterial) { one.material.map?.dispose(); one.material.dispose(); }
    });
    this.el.removeObject3D('mesh');
  },
});
