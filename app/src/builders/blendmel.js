/**
 * Two letters glide together and are said as one: the English blends.
 *
 *   blendmel    the low stage, the letters of each word, their gliding
 *               together, and the thing the word names
 *   blendpart   an object of the lesson that `blendmel` draws for it: the
 *               frog, the train and the stars. Each is an object of its own
 *               because each has a noise of its own (the croak, the horn,
 *               the clapping), and the lesson plays an object's noise when
 *               that object is asked for by name
 *
 * ## What a child sees
 *
 * A blend is one step, in three beats, to the voice's "B and L say bluh.
 * Bluh, block. Block!":
 *
 *   1  "B and L"        two big lower-case letters stand apart on the stage,
 *                       each in its own colour, and each hops as it is named
 *   2  "say bluh"       the two glide to each other until they touch: they
 *                       give a little, a shine runs over them, stars fly
 *                       from where they met, and the two jump once as one
 *   3  "Bluh, block."   the pair goes up, smaller, and the rest of the word
 *                       slides in after it in a quiet slate: the child reads
 *                       "bl" and "ock" as "block", the blend still in its two
 *                       colours. Its Hindi comes under it on a card, and the
 *                       thing itself arrives on the stage and does what such
 *                       a thing does: blue blocks tumble into a tower, a crab
 *                       scuttles in sideways and snaps its claws, a pennant
 *                       runs up its pole, a frog hops in and croaks, a bunch
 *                       of grapes swings on its vine and drops a grape, a
 *                       plate spins down and laddoos land on it, a snake
 *                       slides in and lifts its head, a stone rolls in, rocks
 *                       and bumps down in a puff of dust, a toy train puffs in.
 *
 * Before the first, `hello`: a b and an l with faces, arms and feet run in,
 * wave, run to each other and hold hands, and then stand close as one pair;
 * the nine things then pop up small along the front of the stage. After the
 * last, `bye`: the nine things stand in three rows of three,
 * each with its word under it, and each jumps as the voice names it.
 *
 * Nothing is drawn round anything and nothing points: what is being said is
 * the thing that is moving.
 *
 * The letters are the outlines `letter3d` uses (lib/fonts/letters-3d.json),
 * drawn here because the same solid letter has to stand, hop, glide, give at
 * the join and then rise and shrink into its word, in time with the voice.
 *
 * ## Time
 *
 * Every frame asks only "it is second 2.1 of step 5" (lesson-seconds.js), so
 * every headset shows the same thing, and Pause holds it still.
 *
 * `acts` is what each step is, in step order: `hello`, `blend:0` …
 * `blend:8`, `bye`. `plan` says where everything is and when; both are
 * written by tools/build/blends.js.
 */

import { drum, painted, pot } from './habithome.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2, HALF = Math.PI / 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Out past its place and back, as a thing that pops up does. */
const pop = (k) => { const c = clamp01(k); return c < 1 ? 1 - Math.pow(1 - c, 3) * Math.cos(c * 7.5) : 1; };
/** Up and down once over `long` seconds, from `from`. */
const swell = (t, from, long) => { const k = (t - from) / long; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI); };
/** A knock that dies away: 1 at the moment, swinging to nothing. */
const ring = (t, from, long = 0.7) => { const u = t - from; return u < 0 || u > long ? 0 : Math.exp(-5.5 * u) * Math.cos(17 * u) * (1 - u / long); };
/** A fall onto a place with two small bounces: how high it is, as a share of the fall. */
function dropped(k) {
  if (k <= 0) return 1;
  if (k >= 1) return 0;
  if (k < 0.5) return 1 - (k / 0.5) ** 2;
  if (k < 0.8) return 0.22 * Math.sin(((k - 0.5) / 0.3) * Math.PI);
  return 0.07 * Math.sin(((k - 0.8) / 0.2) * Math.PI);
}
/** Fast, a little past its place, and back: a thing that settles. */
const outBack = (k) => { const c = clamp01(k) - 1; return 1 + c * c * (2.6 * c + 1.6); };
/** Fast at first and slowing to a stop. */
const easeOut = (k) => 1 - (1 - clamp01(k)) ** 3;
const mix = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

/** A rectangle `w` by `h` about the origin, its corners rounded to `r`. */
function roundedShape(w, h, r) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return shape;
}

/** A box with every edge eased, its middle at the origin. */
function softBox(w, h, d, r) {
  const b = Math.min(r, d / 2 - 0.001);
  const g = new THREE.ExtrudeGeometry(roundedShape(w - 2 * b, h - 2 * b, r), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(d - 2 * b) / 2);
  return g;
}

/** Parts as one thing of matte colour that throws and takes shadow. */
function made(parts, material = flatMaterial()) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A mesh that neither throws nor takes shadow: light, smoke, a card. */
function quiet(mesh) {
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

const ball = (r, x, y, z, color, turn = {}, shade = [0.84, 1.06], across = 16, down = 12) => ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });
const shaded = (part, shade = [0.84, 1.05]) => ({ ...part, shade });

/** What eyes are made of, smoother than skin: an eye is wet and takes a little shine. */
let wet = null;
const eyeStuff = () => (wet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 }));

/**
 * Two eyes as one piece, to be drawn flat for a moment to blink. `r` is one
 * eye's radius, `apart` how far each is from the middle; they look out along
 * +z, and a little toward `look` (-1 left, 1 right).
 */
function eyesMesh(r, apart, look = 0) {
  const parts = [];
  for (const side of [-1, 1]) {
    parts.push({ geometry: new THREE.SphereGeometry(r, 18, 14), matrix: place(side * apart, 0, 0), color: '#ffffff', shade: [0.93, 1.0] });
    parts.push({ geometry: new THREE.SphereGeometry(r * 0.56, 14, 10), matrix: place(side * apart + look * r * 0.18, -r * 0.04, r * 0.6, { sz: 0.8 }), color: '#1b1612' });
    parts.push({ geometry: new THREE.SphereGeometry(r * 0.2, 8, 6), matrix: place(side * apart + look * r * 0.18 + r * 0.22, r * 0.24, r * 1.02), color: '#ffffff' });
  }
  const mesh = new THREE.Mesh(mergeParts(parts), eyeStuff());
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A blink now and then: 1 open, nearly 0 shut. */
const blink = (t, every = 3.1, late = 0) => (((t + late) % every) < 0.12 ? 0.1 : 1);

/** A smile: a thin dark curve, its ends turned up, lying in the plane that faces +z. `w` is how wide. */
const smilePart = (w, x, y, z, color = '#5a2a1c', thick = 0.012, turn = {}) => {
  const span = 1.9, R = w / (2 * Math.sin(span / 2));
  return { geometry: new THREE.TorusGeometry(R, thick, 6, 20, span), matrix: place(x, y + R, z, { rz: -HALF - span / 2, ...turn }), color };
};

let glintMap = null;
/** A soft white streak, long and thin: the shine that runs over two letters that have met. */
const glintPicture = () => (glintMap ??= painted(128, 32, (c) => {
  c.translate(64, 16);
  c.scale(1, 0.25);
  const soft = c.createRadialGradient(0, 0, 0, 0, 0, 64);
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.35, 'rgba(255,255,255,0.75)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(-64, -64, 128, 128);
}));

let puffMap = null;
/** A soft round of white: a puff of smoke. */
const puffPicture = () => (puffMap ??= painted(96, 96, (c) => {
  const soft = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.55, 'rgba(255,255,255,0.92)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(0, 0, 96, 96);
}));

/** A sparkle: a star of four long points, one unit from middle to tip. */
function starShape() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 ? 0.32 : 1, a = (i / 8) * TAU + HALF;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/* ------------------------------------------------------------ letters -- */

/** Font units to the em of lib/fonts/letters-3d.json. */
const EM = 1000;

/**
 * One outline as three.js shapes, one unit to the em, the letter standing on
 * its base line. A font's y points down and three.js's up, so y is turned
 * over (see letter3d.js for what happens if it is not).
 */
function shapesOf(glyph) {
  const path = new THREE.ShapePath();
  const s = 1 / EM;
  for (const c of glyph.commands) {
    switch (c[0]) {
      case 'M': path.moveTo(c[1] * s, -c[2] * s); break;
      case 'L': path.lineTo(c[1] * s, -c[2] * s); break;
      case 'Q': path.quadraticCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s); break;
      case 'C': path.bezierCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s, c[5] * s, -c[6] * s); break;
      case 'Z': path.currentPath?.closePath(); break;
      default: break;
    }
  }
  return path.toShapes(false);
}

/** How far a letter's rounded edge stands out from its outline, in ems. */
const EDGE = 0.012;

/**
 * A solid letter one em big, standing on its base line (a tail hangs below
 * it), the middle of its outline over the origin. Returns the group to move
 * and its material to light.
 */
function solidLetter(glyph, color, deep) {
  const geometry = new THREE.ExtrudeGeometry(shapesOf(glyph), { depth: deep, bevelEnabled: true, bevelThickness: 0.018, bevelSize: EDGE, bevelSegments: 2, curveSegments: 7 });
  geometry.translate(-(glyph.box[0] + glyph.box[2]) / 2 / EM, 0, -deep / 2);
  // Its face in its colour and its sides darker, as the colours of its corners: one material, so one letter is one thing to draw.
  const face = new THREE.Color(color), side = face.clone().multiplyScalar(0.7);
  const colours = new Float32Array(geometry.getAttribute('position').count * 3);
  for (const { start, count, materialIndex } of geometry.groups) {
    const one = materialIndex === 0 ? face : side;
    for (let i = start; i < start + count; i += 1) one.toArray(colours, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.clearGroups();
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0, emissive: face.clone(), emissiveIntensity: 0 });
  const mesh = new THREE.Mesh(geometry, paint);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  const group = new THREE.Group();
  group.add(mesh);
  group.visible = false;
  return { group, mesh, paint };
}

/** The face the browser writes Hindi in, fetched once. */
let writing;
const FAMILY = 'BlendmelWriting';
function loadWriting(url) {
  writing ??= new FontFace(FAMILY, `url(${url})`).load().then((face) => { document.fonts.add(face); }, (error) => { console.error(`[blendmel] could not load ${url}`, error); });
  return writing;
}

/**
 * A word on a pale card that faces the child, written by the browser so that
 * matras and half letters sit where they should. `height` is the card's, in
 * metres; the sheet it is painted on is wider than the card and clear.
 */
function wordCard(text, height, { card = '#fff3b0', ink = '#4a2c12' } = {}) {
  const W = 1024, H = 192;
  let share = 0.5;
  const texture = painted(W, H, (ctx) => {
    const size = H * 0.66;
    ctx.font = `${size}px "${FAMILY}", sans-serif`;
    const wide = Math.min(W - 40, ctx.measureText(text).width + size * 0.8);
    share = wide / W;
    const x0 = (W - wide) / 2, r = H * 0.3;
    ctx.fillStyle = card;
    ctx.beginPath();
    ctx.moveTo(x0 + r, 6); ctx.lineTo(x0 + wide - r, 6); ctx.quadraticCurveTo(x0 + wide, 6, x0 + wide, 6 + r);
    ctx.lineTo(x0 + wide, H - 6 - r); ctx.quadraticCurveTo(x0 + wide, H - 6, x0 + wide - r, H - 6);
    ctx.lineTo(x0 + r, H - 6); ctx.quadraticCurveTo(x0, H - 6, x0, H - 6 - r);
    ctx.lineTo(x0, 6 + r); ctx.quadraticCurveTo(x0, 6, x0 + r, 6);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, W / 2, H * 0.5 + size * 0.31);
  });
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  const sheet = quiet(new THREE.Mesh(
    new THREE.PlaneGeometry(height * W / H, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false, fog: false }),
  ));
  sheet.userData.wide = height * (W / H) * share;
  sheet.visible = false;
  sheet.renderOrder = 3;
  return sheet;
}

/* ------------------------------------------------------- the pictures -- */
/*
 * Each is drawn standing on the middle of the stage's top, in its own metres,
 * and gives back `{ group, wide, high, update(since, t) }`: `since` is how
 * many seconds it has been there, `t` the second of the step. It comes in by
 * itself (it tumbles, scuttles, hops, rolls), so nothing has to pop it up.
 * Long after it has come (`since` of 50 and more) it is at rest and only
 * breathes: that is how it stands small in the hello and the goodbye.
 *
 * `edge` is how far from the middle the stage ends, in the picture's own
 * metres. A thing that travels in begins there, and grows out of nothing as
 * it comes on (`gate`): nothing is ever seen walking on air beside the stage.
 * And nothing goes higher than the room under the word, or it would cross it.
 */

/** How much of itself a thing at `x` shows: none beyond the end of the stage, all of it `margin` inside. */
const gate = (x, edge, margin = 0.4) => smooth((edge - Math.abs(x)) / margin + 0.12);

/* ---- block: three blue blocks tumble in and are a tower ---- */

function blockPicture(edge) {
  const group = new THREE.Group();
  const S = 0.31;
  const BLUES = ['#1c5fd0', '#3d94f4', '#1747a6'];
  const blocks = BLUES.map((color) => {
    const pale = mix(color, '#ffffff', 0.62);
    const parts = [{ geometry: softBox(S, S, S, 0.03), matrix: place(0, 0, 0), color, shade: [0.84, 1.06] }];
    // A paler square let into each side and the top, as a toy block has.
    const P = S * 0.62, out = S / 2 + 0.002;
    for (const [x, y, z, turn] of [[0, 0, out, {}], [0, 0, -out, {}], [out, 0, 0, { ry: HALF }], [-out, 0, 0, { ry: HALF }], [0, out, 0, { rx: HALF }], [0, -out, 0, { rx: HALF }]]) {
      parts.push({ geometry: softBox(P, P, 0.012, 0.004), matrix: place(x, y, z, turn), color: pale, shade: [0.94, 1.03] });
    }
    // A round stud in the middle of the pale square in front and behind: something for the eye when it turns.
    for (const z of [out + 0.008, -out - 0.008]) {
      parts.push({ geometry: new THREE.CylinderGeometry(S * 0.13, S * 0.13, 0.014, 20), matrix: place(0, 0, z, { rx: HALF }), color });
    }
    const pivot = new THREE.Group();
    pivot.add(made(parts));
    group.add(pivot);
    return pivot;
  });
  // Where each rests: one on another, each turned a little, as a child stacks them.
  const REST = [{ x: 0, y: S / 2, ry: 0.16 }, { x: 0.025, y: S * 1.5, ry: -0.24 }, { x: -0.015, y: S * 2.5, ry: 0.34 }];
  const LONG = 0.75;
  return {
    group, wide: 0.5, high: S * 3 + 0.02,
    update(since) {
      const sway = Math.sin(since * 2.1) * 0.01 * smooth((since - 2.6) / 0.6) + ring(since, 4.6, 0.9) * 0.04;
      blocks.forEach((block, i) => {
        const from = 0.05 + i * 0.62;
        const k = since > 20 ? 1 : (since - from) / LONG;
        block.visible = k > 0;
        if (!block.visible) return;
        const rest = REST[i];
        const side = i % 2 ? 1 : -1;
        const c = clamp01(k), still = smooth(c);
        // It tumbles in from one end of the stage, up over the ones already there, and drops square onto them.
        const x = lerp(side * (edge + 0.05), rest.x, easeOut(c));
        const over = i ? 0.04 : 0;
        const y = lerp(S * 0.62, rest.y + over, smooth(c / 0.35)) - over * smooth((c - 0.72) / 0.28) + (i === 2 ? swell(since, 4.6, 0.5) * 0.06 : 0);
        block.position.set(x + sway * (i + 0.5) * 0.8, y, 0);
        block.rotation.set(0, rest.ry + (1 - still) * 1.2 * side, -(1 - still) * 4.4 * side - sway * (i + 0.5));
        const g = gate(x, edge), land = ring(since, from + LONG, 0.4);
        block.scale.set(g * (1 + land * 0.06), g * (1 - land * 0.08), g * (1 + land * 0.06));
      });
    },
  };
}

/* ---- crab: scuttles in sideways and snaps its claws ---- */

function crabPicture(edge) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const RED = '#e8432c', DEEP = '#c22f1c', PALE = '#ff8a6a';
  const parts = [
    ball(0.3, 0, 0.3, 0, RED, { sx: 1.36, sy: 0.64, sz: 0.98 }, [0.74, 1.08], 28, 18),
    ball(0.24, 0, 0.245, 0.12, PALE, { sx: 1.18, sy: 0.42, sz: 0.74 }, [0.9, 1.04]),
    // Three paler spots on its back.
    ball(0.05, -0.15, 0.45, -0.02, PALE, { sy: 0.4 }), ball(0.06, 0.02, 0.475, -0.06, PALE, { sy: 0.4 }), ball(0.045, 0.17, 0.445, -0.01, PALE, { sy: 0.4 }),
    smilePart(0.2, 0, 0.2, 0.292, '#6a1c10', 0.011, { rx: -0.1 }),
  ];
  for (const side of [-1, 1]) {
    // A stalk for each eye, a rosy cheek, and an arm up to where the claw is.
    parts.push(rod([side * 0.11, 0.44, 0.12], [side * 0.13, 0.62, 0.15], 0.024, RED, 8));
    parts.push(ball(0.045, side * 0.25, 0.25, 0.23, '#ffb3ba', { sy: 0.6, sz: 0.3 }));
    parts.push(rod([side * 0.33, 0.33, 0.14], [side * 0.56, 0.4, 0.19], 0.04, RED, 8));
    parts.push(ball(0.05, side * 0.56, 0.4, 0.19, RED));
    parts.push(rod([side * 0.56, 0.4, 0.19], [side * 0.62, 0.54, 0.21], 0.036, RED, 8));
  }
  body.add(made(parts));

  const eyes = [-1, 1].map((side) => {
    const one = eyesMesh(0.08, 0, 0);
    // eyesMesh draws a pair; with nothing between them they are one eye drawn twice in a place.
    one.position.set(side * 0.13, 0.67, 0.16);
    body.add(one);
    return one;
  });

  // Six legs, three a side, each bent down at its knee; they paddle when it walks.
  const legs = [];
  for (const side of [-1, 1]) {
    for (const [i, z] of [-0.13, 0.0, 0.13].entries()) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.34, 0.27, z);
      leg.add(made([
        rod([0, 0, 0], [side * 0.17, 0.05, 0], 0.026, DEEP, 8),
        rod([side * 0.17, 0.05, 0], [side * 0.25, -0.25, 0.01], 0.022, DEEP, 8),
        ball(0.028, side * 0.17, 0.05, 0, DEEP), ball(0.024, side * 0.25, -0.25, 0.01, DEEP),
      ]));
      body.add(leg);
      legs.push({ leg, side, i });
    }
  }

  // The claws: a fat hand with one finger that stays and one that snaps.
  const claws = [-1, 1].map((side) => {
    const claw = new THREE.Group();
    claw.position.set(side * 0.62, 0.54, 0.21);
    claw.add(made([
      ball(0.125, 0, 0.09, 0, RED, { sx: 0.95, sy: 1.12, sz: 0.8 }, [0.8, 1.08]),
      ball(0.06, side * -0.05, 0.25, 0, RED, { sx: 0.72, sy: 1.75, sz: 0.7, rz: side * 0.18 }, [0.86, 1.08]),
    ]));
    const thumb = new THREE.Group();
    thumb.position.set(side * 0.055, 0.16, 0);
    thumb.add(made([ball(0.052, side * 0.012, 0.085, 0, RED, { sx: 0.7, sy: 1.7, sz: 0.7 }, [0.86, 1.08])]));
    claw.add(thumb);
    body.add(claw);
    return { claw, thumb, side };
  });

  const SCALE = 0.92;
  group.scale.setScalar(SCALE);
  const END = edge / SCALE;
  /** When it snaps, in seconds since it came. */
  const SNAPS = [1.95, 2.3, 3.7, 4.05, 5.3, 5.65];
  return {
    group, wide: 1.38, high: 0.86,
    update(since) {
      const come = easeOut(since / 1.7);
      // In from the right, sideways, and later to and fro a little.
      const stroll = smooth((since - 2.8) / 0.8) * Math.sin((since - 2.8) * 1.25) * 0.22;
      const going = (1 - come) + Math.abs(Math.cos((since - 2.8) * 1.25)) * smooth((since - 2.8) / 0.8) * 0.5;
      body.position.x = (1 - come) * (END + 0.25) + stroll;
      body.scale.setScalar(Math.max(0.001, gate(body.position.x, END)));
      body.position.y = Math.abs(Math.sin(since * 13)) * 0.022 * Math.min(1, going * 2);
      body.rotation.z = Math.sin(since * 13) * 0.03 * Math.min(1, going * 2);
      for (const { leg, side, i } of legs) {
        const beat = Math.sin(since * 13 + i * 2.1 + (side > 0 ? 0 : Math.PI)) * Math.min(1, going * 2.2);
        leg.rotation.z = side * beat * 0.28;
        leg.rotation.y = beat * 0.2;
      }
      const snap = SNAPS.reduce((most, at) => Math.max(most, swell(since, at, 0.3)), 0);
      for (const { claw, thumb, side } of claws) {
        thumb.rotation.z = -side * (0.18 + snap * 0.8);
        claw.rotation.z = side * (-0.1 + Math.sin(since * 2.2 + side) * 0.08 - snap * 0.12);
        claw.position.y = 0.54 + snap * 0.03;
      }
      const lid = blink(since, 2.9);
      for (const one of eyes) one.scale.y = lid;
    },
  };
}

/* ---- flag: a plain pennant runs up its pole and waves ---- */

function flagPicture() {
  const outer = new THREE.Group();
  // The pole stands left of the middle, so that pole and pennant together are over it.
  const group = new THREE.Group();
  group.position.x = -0.33;
  outer.add(group);
  const HIGH = 1.04, LONG = 0.82, TALL = 0.52;
  group.add(made([
    shaded(pot([[0, 0], [0.2, 0], [0.2, 0.035], [0.13, 0.06], [0.07, 0.1], [0, 0.1]], 0, 0, 0, '#c99a4c', {}, 32), [0.8, 1.04]),
    shaded(drum(0.024, 0.028, HIGH, 0, HIGH / 2 + 0.04, 0, '#f4f1ea', {}, 14), [0.86, 1.02]),
    ball(0.05, 0, HIGH + 0.06, 0, '#ffc21a'),
  ]));
  // The pennant: a long triangle of one colour, hoisted by its short side. It is drawn flat and bent every frame.
  const COLOUR = '#e3134f';
  const cloth = new THREE.PlaneGeometry(LONG, TALL, 20, 6);
  const still = Float32Array.from(cloth.getAttribute('position').array);
  const flag = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ color: COLOUR, roughness: 0.8, metalness: 0, side: THREE.DoubleSide }));
  flag.castShadow = true;
  flag.receiveShadow = false;
  flag.userData.receiveShadow = false;
  group.add(flag);
  return {
    group: outer, wide: 1.06, high: HIGH + 0.11,
    update(since) {
      // Up the pole, hand over hand, then at the top.
      const up = since > 20 ? 1 : smooth((since - 0.25) / 1.4);
      const pull = since > 20 ? 0 : Math.sin(clamp01((since - 0.25) / 1.4) * Math.PI * 4) * 0.014 * (1 - up);
      flag.position.set(0.028, lerp(0.38, HIGH - TALL / 2 - 0.005, up) + pull, 0);
      const p = cloth.getAttribute('position');
      const wind = 0.4 + 0.6 * up;
      for (let i = 0; i < p.count; i += 1) {
        const x0 = still[i * 3], y0 = still[i * 3 + 1];
        const u = (x0 + LONG / 2) / LONG; // 0 at the pole, 1 at the point
        const wave = Math.sin(u * 6.5 - since * 6.2) * 0.075 * u * wind + Math.sin(u * 3.1 - since * 3.4) * 0.04 * u * wind;
        p.setXYZ(i, u * LONG * (1 - 0.06 * wind * Math.abs(Math.sin(u * 6.5 - since * 6.2)) * u), y0 * (1 - u * 0.95) - u * u * 0.07 * (1 - wind * 0.7) + Math.sin(u * 5 - since * 5) * 0.012 * u, wave);
      }
      p.needsUpdate = true;
      cloth.computeVertexNormals();
    },
  };
}

/* ---- frog: hops in, three hops, and croaks ---- */

/** How wide the frog is in its own units, toe to toe, and how high its eyes are. */
const FROG_WIDE = 0.92, FROG_EYE = 0.668;
const frogs = new Map();
/** The frog of "Five little frogs" (froglog.js), shape for shape, so that the two lessons have one frog. */
function frogShapes(green, belly, toes) {
  const key = `${green} ${belly} ${toes}`;
  if (frogs.has(key)) return frogs.get(key);
  const dark = mix(green, '#1f5a1c', 0.45);
  const b = (r, across = 16, down = 12) => new THREE.SphereGeometry(r, across, down);
  const parts = [];
  parts.push({ geometry: b(0.31, 22, 16), matrix: place(0, 0.27, -0.02, { sy: 0.86, sz: 0.95 }), color: green, shade: [0.74, 1.05] });
  parts.push({ geometry: b(0.25, 20, 14), matrix: place(0, 0.225, 0.115, { sx: 0.9, sy: 0.86, sz: 0.64 }), color: belly, shade: [0.88, 1.03] });
  parts.push({ geometry: b(0.29, 26, 18), matrix: place(0, 0.47, 0.03, { sx: 1.12, sy: 0.7, sz: 0.98 }), color: green, shade: [0.88, 1.08] });
  parts.push({ geometry: b(0.262, 22, 14), matrix: place(0, 0.41, 0.07, { sx: 1.0, sy: 0.46, sz: 0.9 }), color: belly, shade: [0.92, 1.04] });
  {
    const R = 0.26, lean = 0.77, span = 1.9;
    parts.push({ geometry: new THREE.TorusGeometry(R, 0.0115, 6, 22, span), matrix: place(0, 0.432 + R * Math.cos(lean), 0.316 - R * Math.sin(lean), { rx: -lean, rz: -HALF - span / 2 }), color: '#2c5a22' });
  }
  for (const side of [-1, 1]) {
    parts.push({ geometry: b(0.128, 16, 12), matrix: place(side * 0.168, 0.652, 0.055), color: green, shade: [0.9, 1.08] });
    parts.push({ geometry: b(0.05, 12, 8), matrix: place(side * 0.262, 0.44, 0.196, { ry: side * 0.75, sy: 0.62, sz: 0.3 }), color: '#ff9aa6' });
    parts.push({ geometry: b(0.011, 8, 6), matrix: place(side * 0.045, 0.548, 0.293), color: dark });
    parts.push({ geometry: b(0.068, 12, 10), matrix: place(side * 0.215, 0.15, 0.2, { rz: side * 0.16, sy: 2.1 }), color: green, shade: [0.8, 1.04] });
    parts.push({ geometry: b(0.082, 12, 8), matrix: place(side * 0.232, 0.03, 0.285, { sx: 1.1, sy: 0.36, sz: 1.15 }), color: green, shade: [0.86, 1.02] });
    for (const [dx, dz] of [[-0.06, 0.06], [0, 0.092], [0.06, 0.06]]) parts.push({ geometry: b(0.034, 8, 6), matrix: place(side * 0.232 + dx, 0.032, 0.285 + dz, { sy: 0.8 }), color: toes, shade: [0.9, 1.04] });
    parts.push({ geometry: b(0.17, 16, 12), matrix: place(side * 0.33, 0.165, -0.06, { sx: 0.62, sy: 0.78, sz: 1.05 }), color: green, shade: [0.7, 1.0] });
    parts.push({ geometry: b(0.1, 12, 8), matrix: place(side * 0.365, 0.03, 0.11, { ry: side * 0.3, sx: 0.72, sy: 0.3, sz: 1.45 }), color: green, shade: [0.84, 1.0] });
    for (const [dx, dz] of [[-0.045, 0.125], [0.008, 0.155], [0.058, 0.12]]) parts.push({ geometry: b(0.034, 8, 6), matrix: place(side * (0.385 + dx), 0.032, 0.12 + dz, { sy: 0.8 }), color: toes, shade: [0.9, 1.04] });
  }
  for (const [x, y, z, r] of [[0.1, 0.5, -0.2, 0.06], [-0.13, 0.46, -0.22, 0.05], [0.0, 0.36, -0.3, 0.055], [-0.08, 0.61, -0.14, 0.04], [0.16, 0.34, -0.25, 0.04]]) {
    parts.push({ geometry: b(r, 8, 6), matrix: place(x, y, z, { sz: 0.45 }), color: dark });
  }
  const eyes = [];
  for (const side of [-1, 1]) {
    eyes.push({ geometry: b(0.103, 18, 14), matrix: place(side * 0.168, 0, 0.115), color: '#ffffff', shade: [0.93, 1.0] });
    eyes.push({ geometry: b(0.06, 14, 10), matrix: place(side * 0.158, 0.002, 0.178, { sz: 0.82 }), color: '#1b1612' });
    eyes.push({ geometry: b(0.021, 8, 6), matrix: place(side * 0.158 + 0.026, 0.03, 0.224), color: '#ffffff' });
    eyes.push({ geometry: b(0.01, 6, 4), matrix: place(side * 0.158 - 0.02, -0.018, 0.226), color: '#ffffff' });
  }
  const shapes = {
    body: mergeParts(parts),
    eyes: mergeParts(eyes),
    throat: mergeParts([{ geometry: b(0.088, 16, 12), matrix: place(0, 0, 0), color: belly, shade: [0.92, 1.05] }]),
  };
  frogs.set(key, shapes);
  return shapes;
}

/** A frog `wide` metres across, sitting on the origin and looking along +z. `puff(k)` swells its throat, `lids(k)` shuts its eyes. */
function frogToy(wide) {
  const shapes = frogShapes('#62c63a', '#f7f3a6', '#b5e56a');
  const frog = new THREE.Group();
  const body = new THREE.Mesh(shapes.body, flatMaterial());
  body.castShadow = true; body.receiveShadow = false; body.userData.receiveShadow = false;
  const eyes = new THREE.Mesh(shapes.eyes, eyeStuff());
  eyes.position.y = FROG_EYE;
  eyes.castShadow = false; eyes.userData.castShadow = false;
  const throat = new THREE.Mesh(shapes.throat, flatMaterial());
  throat.position.set(0, 0.345, 0.172);
  throat.castShadow = false; throat.userData.castShadow = false;
  frog.add(body, eyes, throat);
  const inner = new THREE.Group();
  inner.add(frog);
  frog.scale.setScalar(wide / FROG_WIDE);
  return {
    group: inner, frog,
    puff(k) { throat.scale.set(1 + k * 0.9, 1 + k * 0.7, 1 + k * 1.3); },
    lids(open) { eyes.scale.y = open; },
    /** Wide and low as it lands, tall and thin as it leaps: `k` from -1 to 1. */
    squash(k) { const s = wide / FROG_WIDE; frog.scale.set(s * (1 - k * 0.12), s * (1 + k * 0.2), s * (1 - k * 0.12)); },
  };
}

function frogPicture(edge) {
  const group = new THREE.Group();
  const WIDE = 0.98;
  const toy = frogToy(WIDE);
  group.add(toy.group);
  // Three hops from the left: where each begins and ends, and when.
  const SPOTS = [-(edge + 0.05), -edge * 0.6, -edge * 0.27, 0];
  const HOP = 0.5, REST = 0.14;
  /** When its throat swells: as the voice says "frog", and again for the croak the lesson plays. */
  const CROAKS = [2.25, 3.3, 3.75, 5.2, 5.65];
  return {
    group, wide: WIDE, high: WIDE * 0.86,
    update(since) {
      let x = 0, y = 0, lean = 0, squash = 0;
      const n = Math.floor(since / (HOP + REST));
      if (since < 3 * (HOP + REST)) {
        const k = clamp01((since - n * (HOP + REST)) / HOP);
        x = lerp(SPOTS[n], SPOTS[n + 1], smooth(k));
        y = Math.sin(k * Math.PI) * (0.13 - n * 0.01);
        lean = Math.cos(k * Math.PI) * 0.3;
        squash = Math.sin(k * Math.PI) * 0.7 - ring(since, n * (HOP + REST) + HOP, 0.3) * 0.9;
      } else {
        squash = -ring(since, 3 * (HOP + REST) - REST, 0.35) * 0.9;
      }
      const croak = CROAKS.reduce((most, at) => Math.max(most, swell(since, at, 0.36)), 0);
      // It looks where it is going while it hops, and at the child when it has come.
      const turn = (1 - smooth((since - 1.5) / 0.5)) * 0.85;
      // From a little further back, where the stage is narrow at its end, and forward as it comes.
      toy.group.position.set(x, y + croak * 0.025, -0.3 * clamp01(Math.abs(x) / edge));
      toy.group.scale.setScalar(Math.max(0.001, gate(x, edge)));
      toy.group.rotation.set(0, turn, -lean * 0.55 * (turn / 0.85));
      toy.group.rotation.x = -lean * (1 - turn / 0.85) * 0.2;
      toy.squash(squash + croak * 0.12);
      toy.puff(croak);
      toy.lids(blink(since, 3.3, 0.7));
    },
  };
}

/* ---- grapes: a bunch swings on its vine and drops one grape ---- */

/** A vine leaf: five points, flat in the plane that faces +z, one unit across, its stalk end at the origin. */
function leafGeometry() {
  const shape = new THREE.Shape();
  const pts = [[0, 0], [0.2, -0.06], [0.48, 0.02], [0.4, 0.2], [0.56, 0.42], [0.3, 0.44], [0.26, 0.7], [0.08, 0.56], [0, 0.86], [-0.08, 0.56], [-0.26, 0.7], [-0.3, 0.44], [-0.56, 0.42], [-0.4, 0.2], [-0.48, 0.02], [-0.2, -0.06]];
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= pts.length; i += 1) {
    const [x, y] = pts[i % pts.length], [px, py] = pts[i - 1];
    shape.quadraticCurveTo((px + x) / 2 + (y - py) * 0.12, (py + y) / 2 - (x - px) * 0.12, x, y);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -0.01);
  return g;
}

function grapesPicture() {
  const group = new THREE.Group();
  const VINE = '#5f9a34', LEAF = '#4fae3c', WOOD = '#8a6a3a';
  // The vine: up out of the stage, over in a hook, and a little way down again.
  const curve = new THREE.CatmullRomCurve3([[-0.34, 0, 0], [-0.41, 0.32, 0.02], [-0.35, 0.66, 0], [-0.19, 0.88, 0], [0.0, 0.95, 0], [0.13, 0.925, 0], [0.17, 0.87, 0]].map((p) => new THREE.Vector3(...p)));
  const TIP = [0.17, 0.87, 0];
  const plant = new THREE.Group();
  const parts = [
    { geometry: new THREE.TubeGeometry(curve, 40, 0.03, 10, false), matrix: place(0, 0, 0), color: WOOD, shade: [0.8, 1.08] },
    ball(0.065, -0.34, 0.02, 0, WOOD, { sy: 0.5 }),
    // Three leaves, each hanging out from the stem and none of them higher than the top of the hook.
    { geometry: leafGeometry(), matrix: place(-0.39, 0.5, 0.035, { rz: 1.35, sx: 0.36, sy: 0.36, sz: 1 }), color: LEAF, shade: [0.86, 1.06] },
    { geometry: leafGeometry(), matrix: place(-0.25, 0.83, 0.035, { rz: 1.8, sx: 0.3, sy: 0.3, sz: 1 }), color: mix(LEAF, '#2f8f2f', 0.4), shade: [0.86, 1.06] },
    { geometry: leafGeometry(), matrix: place(0.1, 0.9, -0.05, { rz: -2.6, sx: 0.26, sy: 0.26, sz: 1 }), color: LEAF, shade: [0.86, 1.06] },
  ];
  // A tendril: a little curl off the stem.
  const curl = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => { const a = i * 0.62; return new THREE.Vector3(-0.4 - 0.011 * i - Math.cos(a) * 0.035, 0.26 + Math.sin(a) * 0.035 + i * 0.004, 0.03); }));
  parts.push({ geometry: new THREE.TubeGeometry(curl, 30, 0.008, 6, false), matrix: place(0, 0, 0), color: VINE });
  plant.add(made(parts));
  group.add(plant);

  // The bunch: big round grapes in rows, fewer and fewer to the point, hung from the tip of the vine.
  const GRAPE = 0.08, DOWN = GRAPE * 1.3;
  const PURPLES = ['#7b3cc4', '#6a2fb0', '#8c4ad2', '#5f28a2'];
  const bunch = new THREE.Group();
  bunch.position.set(...TIP);
  const fruit = [rod([0, 0, 0], [0, -0.07, 0], 0.014, VINE, 6)];
  let n = 0;
  const rows = [3, 4, 3, 2];
  rows.forEach((count, row) => {
    const y = -0.13 - row * DOWN;
    for (const depth of [0.05, -0.055]) {
      const here = depth < 0 ? count - 1 : count;
      for (let i = 0; i < here; i += 1) {
        const x = (i - (here - 1) / 2) * GRAPE * 1.62;
        fruit.push(ball(GRAPE, x, y - (depth < 0 ? DOWN * 0.5 : 0), depth, PURPLES[n % PURPLES.length], {}, [0.72, 1.12], 14, 10));
        // A spark of light on each grape in front.
        if (depth >= 0) fruit.push(ball(GRAPE * 0.2, x - GRAPE * 0.34, y + GRAPE * 0.4, depth + GRAPE * 0.78, '#e9d6ff', {}, [1, 1], 6, 4));
        n += 1;
      }
    }
  });
  bunch.add(made(fruit));
  group.add(bunch);
  /** How far under the tip of the vine the point of the bunch hangs: the one grape that will drop. */
  const LONG = 0.13 + rows.length * DOWN;

  const loose = made([ball(GRAPE, 0, 0, 0, '#8c4ad2', {}, [0.72, 1.12], 16, 12), ball(GRAPE * 0.2, -GRAPE * 0.34, GRAPE * 0.4, GRAPE * 0.78, '#e9d6ff', {}, [1, 1], 6, 4)]);
  group.add(loose);
  const FALL = 2.9;
  return {
    group, wide: 0.92, high: 1.0,
    update(since) {
      // The vine grows up out of the stage; the bunch comes with it, swinging, and swings less and less.
      const still = since > 20;
      const grown = still ? 1 : outBack(since / 0.6);
      plant.scale.set(lerp(0.6, 1, clamp01(grown)), Math.max(0.001, Math.min(grown, 1.02)), 1);
      const hung = still ? 1 : pop((since - 0.3) / 0.5);
      const swing = (still ? 0 : Math.exp(-0.7 * Math.max(0, since - 0.3)) * Math.cos((since - 0.3) * 3.6) * 0.42) + Math.sin(since * 1.4) * 0.03 + ring(since, FALL, 0.8) * 0.1;
      bunch.visible = since > 0.3;
      bunch.position.y = TIP[1] * Math.min(1, grown);
      bunch.rotation.z = swing;
      bunch.scale.setScalar(Math.max(0.001, hung));
      // One grape lets go, falls, bounces twice and rolls a little way.
      const u = since - FALL;
      loose.visible = bunch.visible;
      if (u <= 0) {
        loose.position.set(TIP[0] + Math.sin(swing) * LONG * hung, bunch.position.y - Math.cos(swing) * LONG * hung, 0.02);
        loose.scale.setScalar(Math.max(0.001, hung));
        loose.rotation.z = 0;
      } else {
        const roll = smooth(u / 1.6);
        loose.position.set(TIP[0] + roll * 0.3, GRAPE + dropped(clamp01(u / 1.1)) * (TIP[1] - LONG - GRAPE), 0.05);
        loose.rotation.z = -roll * 0.3 / GRAPE;
        loose.scale.setScalar(1);
      }
    },
  };
}

/* ---- plate: spins down like a coin, and laddoos land on it ---- */

function platePicture(edge) {
  const group = new THREE.Group();
  const R = 0.6, LEAN = 0.45;
  const lean = new THREE.Group(); // tipped to the child, so that its face is seen
  const spin = new THREE.Group(); // and turning about its own middle
  group.add(lean); lean.add(spin);
  const BLUE = '#2f97e8';
  const parts = [
    shaded(pot([[0, 0], [0.3, 0], [0.37, 0.014], [0.55, 0.062], [R, 0.072], [R, 0.088], [0.54, 0.084], [0.385, 0.04], [0.32, 0.028], [0, 0.028]], 0, 0, 0, '#ffffff', {}, 72), [0.9, 1.03]),
    // A blue band round the rim and a thin gold line inside it.
    { geometry: new THREE.TorusGeometry(0.535, 0.028, 8, 72), matrix: place(0, 0.078, 0, { rx: HALF, sz: 0.35 }), color: BLUE },
    { geometry: new THREE.TorusGeometry(0.385, 0.009, 6, 72), matrix: place(0, 0.043, 0, { rx: HALF, sz: 0.5 }), color: '#f2b526' },
    { geometry: new THREE.TorusGeometry(R - 0.007, 0.01, 6, 72), matrix: place(0, 0.082, 0, { rx: HALF }), color: mix(BLUE, '#ffffff', 0.4) },
  ];
  // White dots round the band: they are what shows it turning.
  for (let i = 0; i < 12; i += 1) parts.push(ball(0.021, Math.cos(i / 12 * TAU) * 0.535, 0.086, Math.sin(i / 12 * TAU) * 0.535, '#ffffff', { sy: 0.35 }, [1, 1], 10, 6));
  spin.add(made(parts));
  // Three laddoos: two side by side and one on them.
  const LADDOO = 0.135;
  const SPOTS = [[-0.135, 0.028 + LADDOO, 0.04], [0.135, 0.028 + LADDOO, 0.04], [0, 0.028 + LADDOO * 2.55, 0.0]];
  const sweets = SPOTS.map((spot, i) => {
    const sweetParts = [{ geometry: new THREE.SphereGeometry(LADDOO, 20, 16), matrix: place(0, 0, 0), color: '#f6a81e', shade: [0.78, 1.1], lumpy: 0.07 }];
    // Bits of nut and melon seed pressed into it.
    for (let j = 0; j < 11; j += 1) {
      const a = j * 2.4 + i, b = 0.35 + ((j * 37) % 10) / 10;
      sweetParts.push(ball(0.015, Math.cos(a) * Math.sin(b) * LADDOO, Math.cos(b) * LADDOO * 0.98, Math.sin(a) * Math.sin(b) * LADDOO, j % 2 ? '#fff0c2' : '#d77a12', {}, [1, 1], 6, 4));
    }
    const sweet = made(sweetParts);
    lean.add(sweet);
    return sweet;
  });
  lean.rotation.x = LEAN;
  const COME = 1.5;
  return {
    group, wide: R * 2, high: 0.76,
    update(since) {
      // It slides in from the end of the stage, spinning like a plate that has been spun, slower and slower, and rocks once as it stops.
      const still = since > 20;
      const r = still ? 1 : easeOut(since / COME);
      const x = (1 - r) * (edge + 0.1);
      spin.rotation.y = still ? 0 : -(1 - r) * 15;
      lean.rotation.z = still ? 0 : ring(since, COME * 0.85, 0.9) * 0.1;
      lean.position.set(x, R * Math.sin(LEAN) + 0.004, 0);
      lean.scale.setScalar(Math.max(0.001, gate(x, edge)));
      sweets.forEach((sweet, i) => {
        const from = COME + 0.3 + i * 0.45;
        const j = still ? 1 : (since - from) / 0.6;
        sweet.visible = j > 0;
        if (!sweet.visible) return;
        const [sx, sy, sz] = SPOTS[i];
        const hop = swell(since, 4.9 + i * 0.16, 0.4) * 0.05;
        sweet.position.set(sx, sy + dropped(j) * 0.4 + hop, sz);
        sweet.rotation.z = (1 - smooth(j)) * 3 * (i % 2 ? 1 : -1);
        const land = ring(since, from + 0.3, 0.35);
        sweet.scale.set(1 + land * 0.08, 1 - land * 0.1, 1 + land * 0.08);
      });
    },
  };
}

/* ---- snake: slides in in an S, lifts its head and puts out its tongue ---- */

function snakePicture(edge) {
  const outer = new THREE.Group();
  // It is drawn with its neck right of the middle; this puts the whole of it over the middle of its place.
  const group = new THREE.Group();
  group.position.x = 0.17;
  outer.add(group);
  const N = 48, NECK = 0.36; // beads along it, and the share of them that are its neck
  const GREEN = '#3fae49', BAND = '#ffd84a';
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 9), new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0 }), N);
  beads.castShadow = true;
  beads.receiveShadow = false;
  beads.userData.receiveShadow = false;
  beads.frustumCulled = false;
  const tint = new THREE.Color();
  for (let i = 0; i < N; i += 1) beads.setColorAt(i, tint.set(i % 5 === 3 ? BAND : i % 5 === 2 || i % 5 === 4 ? mix(GREEN, '#2c8f3a', 0.5) : GREEN));
  beads.instanceColor.needsUpdate = true;
  group.add(beads);

  // The head: a fat oval with big eyes, rosy cheeks and a smile, looking along +z.
  const head = new THREE.Group();
  const HR = 0.185;
  head.add(made([
    ball(HR, 0, 0, 0, GREEN, { sx: 1.05, sy: 0.84, sz: 1.28 }, [0.8, 1.08], 24, 16),
    ball(HR * 0.8, 0, -HR * 0.3, HR * 0.24, '#d9f08a', { sx: 1.0, sy: 0.5, sz: 1.2 }, [0.9, 1.04]),
    smilePart(HR * 0.95, 0, -HR * 0.34, HR * 1.2, '#1f5a26', 0.011, { rx: -0.3 }),
    ball(0.013, -0.034, HR * 0.08, HR * 1.25, '#1f5a26'), ball(0.013, 0.034, HR * 0.08, HR * 1.25, '#1f5a26'),
    ball(0.04, -HR * 0.8, -HR * 0.2, HR * 0.72, '#ffa3ae', { sx: 0.5 }), ball(0.04, HR * 0.8, -HR * 0.2, HR * 0.72, '#ffa3ae', { sx: 0.5 }),
  ]));
  const eyes = eyesMesh(HR * 0.36, HR * 0.46, 0);
  eyes.position.set(0, HR * 0.52, HR * 0.6);
  head.add(eyes);
  // The tongue: thin and red, forked at its end; it flicks out and in.
  const tongue = new THREE.Group();
  tongue.position.set(0, -HR * 0.42, HR * 1.12);
  const LICK = HR / 0.14;
  tongue.add(made([
    { geometry: new THREE.BoxGeometry(0.022, 0.008, 0.16), matrix: place(0, 0, 0.08), color: '#e8334a' },
    { geometry: new THREE.BoxGeometry(0.012, 0.008, 0.07), matrix: place(-0.014, 0, 0.185, { ry: -0.4 }), color: '#e8334a' },
    { geometry: new THREE.BoxGeometry(0.012, 0.008, 0.07), matrix: place(0.014, 0, 0.185, { ry: 0.4 }), color: '#e8334a' },
  ]));
  head.add(tongue);
  group.add(head);

  const at = new THREE.Vector3(), matrix = new THREE.Matrix4(), size = new THREE.Vector3(), none = new THREE.Quaternion();
  /** A point on a cubic curve through four corners. */
  const cubic = (p0, p1, p2, p3, u, out) => {
    const v = 1 - u;
    return out.set(
      v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
      v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
      v * v * v * p0[2] + 3 * v * v * u * p1[2] + 3 * v * u * u * p2[2] + u * u * u * p3[2],
    );
  };
  const FLICKS = [3.0, 3.5, 4.9, 5.4];
  const COME = 1.9;
  /** How far back it starts: its head, stretched out ahead, is then at the left end of the stage. */
  const BACK = edge + 0.17 + 0.82;
  return {
    group: outer, wide: 1.85, high: 0.92,
    update(since) {
      const come = since > 20 ? 1 : easeOut(since / COME);
      const shift = (1 - come) * -BACK;
      const moving = since > 20 ? 0.12 : (1 - come) + 0.12;
      const phase = since > 20 ? since * 1.1 : since * 8 * (1 - come * 0.86) + come * since * 1.1;
      const rise = since > 20 ? 1 : smooth((since - COME + 0.25) / 0.8);
      const nod = Math.sin(since * 1.7) * 0.025;
      const R0 = 0.105;
      // Along the stage: a wave that runs down its length.
      const lying = (x) => 0.2 * Math.sin(x * 6.4 - phase) * (0.55 + moving);
      const base = [0.2, R0, lying(0.2)];
      // The neck: flat and stretched out ahead while it travels, then up in an S with the head on top.
      const up1 = [0.68, 0.14, 0.08], up2 = [0.16 + nod, 0.5, 0.14], up3 = [0.48 + nod * 1.6, 0.7, 0.2];
      for (let i = 0; i < N; i += 1) {
        const s = i / (N - 1); // 0 at the head, 1 at the tip of the tail
        const r = R0 * (s < NECK ? 0.86 + 0.14 * (s / NECK) : 1 - 0.8 * ((s - NECK) / (1 - NECK)) ** 2.2);
        if (s >= NECK) {
          const x = lerp(0.2, -1.05, (s - NECK) / (1 - NECK));
          at.set(x + shift, r, lying(x));
        } else {
          const u = 1 - s / NECK;
          const fx = 0.2 + u * 0.62;
          cubic(base, up1, up2, up3, u, at);
          at.set(lerp(fx, at.x, rise) + shift, lerp(r, at.y, rise), lerp(lying(fx), at.z, rise));
        }
        const shown = gate(at.x + 0.17, edge, 0.3);
        if (i === 0) { head.position.copy(at); head.scale.setScalar(Math.max(0.001, shown)); }
        size.setScalar(Math.max(0.0001, r * shown));
        beads.setMatrixAt(i, matrix.compose(at, none, size));
      }
      beads.instanceMatrix.needsUpdate = true;
      // It looks where it is going while it slides, and at the child once its head is up.
      head.rotation.set(-0.1 * rise, lerp(HALF, -0.22, rise), Math.sin(since * 1.7) * 0.05 * rise);
      head.position.y += 0.02 * rise;
      const flick = FLICKS.reduce((most, when) => Math.max(most, swell(since, when, 0.34)), 0);
      tongue.visible = flick > 0.03;
      tongue.scale.set(LICK, LICK, Math.max(0.001, flick * LICK));
      tongue.rotation.x = Math.sin(since * 40) * 0.12 * flick;
      eyes.scale.y = blink(since, 3.4, 1.1);
    },
  };
}

/* ---- stone: rolls in, rocks, and settles with a bump and a puff of dust ---- */

function stonePicture(edge) {
  const group = new THREE.Group();
  const R = 0.36, WIDE = 1.06, TALL = 0.94;
  const GREY = '#8e98a3';
  const rolling = new THREE.Group();
  const parts = [{ geometry: new THREE.SphereGeometry(R, 28, 20), matrix: place(0, 0, 0, { sx: WIDE, sy: TALL }), color: GREY, shade: [0.62, 1.12], lumpy: 0.035 }];
  /** A round patch let into its surface at the angles `a` (round) and `b` (down from the top): a ball sunk nearly all the way in. */
  const patch = (a, b, r, color, across = 12, down = 8) => ball(r, Math.cos(a) * Math.sin(b) * (R * WIDE - r * 0.86), Math.cos(b) * (R * TALL - r * 0.86), Math.sin(a) * Math.sin(b) * (R - r * 0.86), color, {}, [0.9, 1.06], across, down);
  // Paler and darker patches: a stone is not one grey, and they show it turning. Moss on its top, and a few dark specks.
  for (const [a, b, r, color] of [[1.2, 1.3, 0.17, '#9ca6b0'], [2.5, 1.9, 0.13, '#828c97'], [0.4, 1.95, 0.12, '#9ca6b0'], [3.6, 1.2, 0.14, '#828c97'], [4.7, 1.5, 0.15, '#9ca6b0'], [5.6, 2.0, 0.12, '#828c97']]) parts.push(patch(a, b, r, color));
  for (const [a, b, r] of [[2.4, 0.5, 0.13], [1.6, 0.32, 0.1], [3.3, 0.6, 0.09], [2.9, 0.95, 0.07]]) parts.push(patch(a, b, r, '#7fb64a'));
  for (let i = 0; i < 14; i += 1) parts.push(patch(i * 2.4, 0.5 + ((i * 29) % 17) / 10, 0.022, '#5d6770', 6, 4));
  rolling.add(made(parts));
  group.add(rolling);
  // Dust: a few soft puffs the colour of the stage, low at its foot, when it stops and when it bumps down.
  const dust = Array.from({ length: 6 }, () => {
    const puff = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: puffPicture(), color: '#d6c29b', transparent: true, depthWrite: false, opacity: 0, toneMapped: false, fog: false })));
    puff.renderOrder = 4;
    puff.visible = false;
    group.add(puff);
    return puff;
  });
  const ROLL = 1.9, HOP = 4.05, DOWN = HOP + 0.42;
  /** Where it starts, and how far it turns in rolling from there to the middle. */
  const START = edge + 0.2, TURNS = (edge + 0.2) / R;
  return {
    group, wide: 0.8, high: R * TALL * 2,
    update(since) {
      const still = since > 20;
      const k = still ? 1 : easeOut(since / ROLL);
      // It rolls in from the right end of the stage, a little past its place, and rocks to and fro till it lies still;
      const rock = still ? 0 : ring(since, ROLL * 0.82, 1.3) * 0.09;
      // then, once, a small jump on the spot and a bump down.
      const hop = still ? 0 : swell(since, HOP, 0.42);
      const bump = still ? 0 : ring(since, DOWN, 0.4);
      rolling.position.x = (1 - k) * START - rock;
      rolling.rotation.z = -(1 - k) * TURNS + rock / R;
      // It is a little wider than it is tall, so its middle rises and falls as it turns.
      rolling.position.y = R * lerp(TALL, WIDE, Math.abs(Math.sin(rolling.rotation.z))) + hop * 0.09;
      const shown = Math.max(0.001, gate(rolling.position.x, edge));
      rolling.scale.set(shown * (1 + bump * 0.05), shown * (1 - bump * 0.07), shown * (1 + bump * 0.05));
      // Dust at its foot: as it stops, and as it bumps down.
      const from = since >= DOWN ? DOWN : ROLL * 0.82;
      const u = still ? -1 : (since - from) / 0.75;
      dust.forEach((puff, i) => {
        puff.visible = u > 0 && u < 1;
        if (!puff.visible) return;
        const side = i % 2 ? 1 : -1, far = 0.26 + (i >> 1) * 0.05;
        puff.position.set(side * (far + easeOut(u) * (0.1 + (i >> 1) * 0.04)), 0.05 + easeOut(u) * (0.05 + (i % 3) * 0.035), 0.12 + (i % 3) * 0.05);
        puff.scale.setScalar(0.09 + u * (0.13 + (i % 3) * 0.03));
        puff.material.opacity = Math.sin(Math.min(1, u * 5) * HALF) * (1 - u) * 0.75;
      });
    },
  };
}

/* ---- train: a toy engine and two coaches puff in ---- */

function trainPicture(edge) {
  const group = new THREE.Group();
  const train = new THREE.Group();
  group.add(train);
  const WHEEL = 0.085, FLOOR = WHEEL + 0.07;
  const DARK = '#2b3440';
  const wheels = [];
  // A wheel: dark, with a bright hub and four spokes that show it turning.
  const wheelParts = (hub) => [
    { geometry: new THREE.CylinderGeometry(WHEEL, WHEEL, 0.04, 24), matrix: place(0, 0, 0, { rx: HALF }), color: DARK },
    { geometry: new THREE.CylinderGeometry(WHEEL * 0.74, WHEEL * 0.74, 0.046, 24), matrix: place(0, 0, 0, { rx: HALF }), color: hub },
    { geometry: new THREE.BoxGeometry(WHEEL * 1.4, 0.022, 0.052), matrix: place(0, 0, 0), color: DARK },
    { geometry: new THREE.BoxGeometry(0.022, WHEEL * 1.4, 0.052), matrix: place(0, 0, 0), color: DARK },
    { geometry: new THREE.CylinderGeometry(WHEEL * 0.26, WHEEL * 0.26, 0.058, 14), matrix: place(0, 0, 0, { rx: HALF }), color: '#ffffff' },
  ];
  const addWheels = (car, xs, deep, hub) => {
    for (const x of xs) for (const z of [deep, -deep]) {
      const wheel = made(wheelParts(hub));
      wheel.position.set(x, WHEEL, z);
      car.add(wheel);
      wheels.push(wheel);
    }
  };

  // The engine, heading right: a red boiler, a blue cab with a yellow roof, a tall chimney.
  const engine = new THREE.Group();
  const RED = '#e63b2e', BLUE = '#2a78e0', YELLOW = '#ffc628';
  engine.add(made([
    { geometry: softBox(0.84, 0.07, 0.3, 0.02), matrix: place(0, FLOOR, 0), color: DARK },
    shaded({ geometry: new THREE.CylinderGeometry(0.15, 0.15, 0.46, 28), matrix: place(0.15, FLOOR + 0.18, 0, { rz: HALF }), color: RED }, [0.8, 1.08]),
    { geometry: new THREE.CylinderGeometry(0.156, 0.156, 0.04, 28), matrix: place(0.02, FLOOR + 0.18, 0, { rz: HALF }), color: YELLOW },
    { geometry: new THREE.CylinderGeometry(0.156, 0.156, 0.04, 28), matrix: place(0.26, FLOOR + 0.18, 0, { rz: HALF }), color: YELLOW },
    ball(0.15, 0.38, FLOOR + 0.18, 0, mix(RED, '#000000', 0.12), { sx: 0.35 }),
    // The cab, its window and its roof.
    { geometry: softBox(0.3, 0.4, 0.3, 0.025), matrix: place(-0.25, FLOOR + 0.23, 0), color: BLUE, shade: [0.84, 1.06] },
    { geometry: softBox(0.17, 0.15, 0.31, 0.02), matrix: place(-0.25, FLOOR + 0.3, 0), color: '#dff3ff' },
    { geometry: softBox(0.38, 0.05, 0.36, 0.02), matrix: place(-0.25, FLOOR + 0.455, 0), color: YELLOW, shade: [0.9, 1.05] },
    // Chimney, dome and whistle.
    shaded(drum(0.062, 0.045, 0.2, 0.3, FLOOR + 0.42, 0, DARK, {}, 18), [0.9, 1.1]),
    drum(0.074, 0.074, 0.035, 0.3, FLOOR + 0.52, 0, YELLOW, {}, 18),
    ball(0.062, 0.1, FLOOR + 0.33, 0, YELLOW, { sy: 0.8 }),
    drum(0.016, 0.016, 0.08, -0.04, FLOOR + 0.36, 0, YELLOW, {}, 10),
    // Buffer and lamp in front.
    { geometry: softBox(0.05, 0.09, 0.3, 0.015), matrix: place(0.44, FLOOR + 0.01, 0), color: YELLOW },
    ball(0.04, 0.4, FLOOR + 0.3, 0, '#fff6c9'),
  ]));
  // The driver at the window: a round smiling face under a blue cap.
  const driver = new THREE.Group();
  driver.position.set(-0.25, FLOOR + 0.3, 0.158);
  driver.add(made([
    ball(0.058, 0, 0, 0, '#e3a877', { sz: 0.5 }, [0.92, 1.04]),
    ball(0.06, 0, 0.022, -0.004, '#1c4fa8', { sy: 0.62, sz: 0.5 }),
    { geometry: softBox(0.1, 0.014, 0.04, 0.005), matrix: place(0.012, 0.03, 0.02), color: '#1c4fa8' },
    ball(0.0095, -0.02, 0.0, 0.03, '#2b1d14'), ball(0.0095, 0.022, 0.0, 0.03, '#2b1d14'),
    smilePart(0.036, 0.001, -0.03, 0.028, '#7a2f1c', 0.0045),
  ]));
  engine.add(driver);
  addWheels(engine, [-0.25, 0.02, 0.27], 0.155, RED);
  engine.position.x = 0.72;
  train.add(engine);

  // Two coaches: a green one and an orange one, each with three windows.
  const cars = [engine];
  for (const [i, color] of ['#2fb36b', '#ff9a2e'].entries()) {
    const coach = new THREE.Group();
    const roof = mix(color, '#000000', 0.18);
    const parts = [
      { geometry: softBox(0.62, 0.07, 0.3, 0.02), matrix: place(0, FLOOR, 0), color: DARK },
      { geometry: softBox(0.58, 0.3, 0.29, 0.03), matrix: place(0, FLOOR + 0.18, 0), color, shade: [0.84, 1.06] },
      { geometry: softBox(0.64, 0.05, 0.33, 0.022), matrix: place(0, FLOOR + 0.35, 0), color: roof, shade: [0.9, 1.06] },
      // The coupling to the one in front.
      { geometry: softBox(0.12, 0.03, 0.05, 0.01), matrix: place(0.35, FLOOR, 0), color: DARK },
    ];
    for (const x of [-0.18, 0, 0.18]) parts.push({ geometry: softBox(0.125, 0.12, 0.3, 0.02), matrix: place(x, FLOOR + 0.215, 0), color: '#dff3ff' });
    coach.add(made(parts));
    addWheels(coach, [-0.18, 0.18], 0.155, color);
    coach.position.x = -0.07 - i * 0.72;
    train.add(coach);
    cars.push(coach);
  }

  // Smoke: round white puffs out of the chimney, each growing as it goes up and thinning to nothing.
  const PUFFS = 10;
  const puffs = Array.from({ length: PUFFS }, () => {
    const puff = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: puffPicture(), color: '#b7c3d1', transparent: true, depthWrite: false, opacity: 0, toneMapped: false, fog: false })));
    puff.renderOrder = 4;
    group.add(puff);
    return puff;
  });
  // The whistle's jet of steam, for the toot.
  const steam = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: puffPicture(), color: '#c4d0dd', transparent: true, depthWrite: false, opacity: 0, toneMapped: false, fog: false })));
  steam.renderOrder = 4;
  group.add(steam);

  const COME = 2.7, START = -(edge + 1.2), TOOT = 3.1;
  const whereAt = (since) => (since > 20 ? 0 : START * (1 - easeOut(since / COME)));
  /** Where the middle of each car is along the train. */
  const HOME = cars.map((car) => car.position.x);
  return {
    group, wide: 2.3, high: 0.74,
    update(since) {
      const x = whereAt(since);
      const moving = since > 20 ? 0 : 1 - easeOut(since / COME);
      const toot = swell(since, TOOT, 0.9) + swell(since, TOOT + 1.2, 0.5);
      train.position.x = x;
      cars.forEach((car, i) => {
        // Each rocks a little on its wheels, and jolts as the train stops.
        car.position.y = Math.abs(Math.sin(since * 11 + i * 1.3)) * 0.008 * Math.min(1, moving * 6) + (i === 0 ? toot * 0.012 : 0);
        car.rotation.z = Math.sin(since * 11 + i * 1.3) * 0.012 * Math.min(1, moving * 6) - ring(since, COME + i * 0.08, 0.5) * 0.03;
        // Each comes on at the end of the stage, as out of a tunnel that is not there.
        car.scale.setScalar(Math.max(0.001, gate(x + HOME[i], edge, 0.35)));
      });
      for (const wheel of wheels) wheel.rotation.z = -x / WHEEL;
      driver.rotation.z = Math.sin(since * 2.3) * 0.08;
      // The chimney's puffs: each is born at the chimney where the engine was then, and stays there as the train goes on.
      const RATE = 3.5, LIFE = PUFFS / RATE;
      puffs.forEach((puff, i) => {
        const age = (since + i / RATE) % LIFE; // seconds since this one was born
        const born = since - age;
        const k = age / LIFE;
        puff.visible = born >= 0 && Math.abs(whereAt(born) + 1.02) <= edge && !(since > 20 && i % 3);
        if (!puff.visible) return;
        // One puffed out while the train ran under the word stays low; once it stands, they go up.
        const stood = since > 20 ? 0.25 : clamp01(1 + whereAt(born) / 0.25);
        puff.position.set(whereAt(born) + 1.02 - age * 0.06 + Math.sin(age * 2.6 + i) * 0.025 * k, FLOOR + 0.6 + Math.pow(k, 0.8) * lerp(0.1, 0.5, stood), 0.02);
        puff.scale.setScalar(0.1 + k * lerp(0.1, 0.2, stood));
        puff.material.opacity = Math.sin(Math.min(1, k * 6) * HALF) * (1 - k) ** 1.2 * 0.9;
      });
      const jet = swell(since, TOOT, 0.9);
      steam.position.set(x + 0.72 - 0.04, FLOOR + 0.44 + jet * 0.08, 0.02);
      steam.scale.set(0.07 + jet * 0.05, 0.1 + jet * 0.13, 1);
      steam.material.opacity = jet * 0.95;
      steam.visible = jet > 0.01;
    },
  };
}

const PICTURES = { block: blockPicture, crab: crabPicture, flag: flagPicture, frog: frogPicture, grapes: grapesPicture, plate: platePicture, snake: snakePicture, stone: stonePicture, train: trainPicture };

/* ------------------------------------------------------------ the show -- */

/**
 * A face, two arms and two feet for a letter, for "Hello kids!": the letter
 * itself is who runs and holds hands. They are hung on the letter's own
 * group, which is `em` big, and drawn here in metres. `limbs` says where on
 * the letter they go, in ems from the middle of its outline (blends.js).
 */
function letterFriend(letter, limbs, em, deep, color) {
  const group = new THREE.Group();
  group.scale.setScalar(1 / em);
  const front = (deep / 2 + 0.018) * em;
  const dark = mix(color, '#000000', 0.32), pale = mix(color, '#ffffff', 0.25);
  // Two round eyes on its stalk, wider than the stalk is, and a smile under them.
  const eyes = eyesMesh(0.075, 0.082, 0);
  eyes.position.set(limbs.stem * em, limbs.eyes * em, front + 0.035);
  group.add(eyes);
  // A smile that shows on its letter: dark on a light colour, white on a deep one.
  const [red, green, blue] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const bright = red * 0.2126 + green * 0.7152 + blue * 0.0722 > 0.42;
  const mouth = made([smilePart(0.105, 0, 0, 0, bright ? '#6a2c0a' : '#ffffff', 0.013)]);
  mouth.castShadow = false;
  mouth.position.set(limbs.stem * em, limbs.mouth * em, front + 0.006);
  group.add(mouth);
  // An arm each side, drawn pointing out along +x from its shoulder, and swung by turning it.
  const arms = limbs.arms.map(([x, y]) => {
    const arm = new THREE.Group();
    arm.position.set(x * em, y * em, 0);
    arm.add(made([rod([0, 0, 0], [0.2, 0, 0], 0.03, dark, 8), ball(0.058, 0.225, 0, 0, pale)]));
    group.add(arm);
    return arm;
  });
  // Two feet, a little in front of it.
  const feet = limbs.feet.map((x) => {
    const foot = made([ball(0.075, 0, 0, 0, dark, { sy: 0.5, sz: 1.35 })]);
    foot.position.set(x * em, 0.03, front + 0.02);
    group.add(foot);
    return foot;
  });
  letter.group.add(group);
  return { group, eyes, mouth, arms, feet };
}

/** The language the class is hearing: the folder of the clip that is playing, or the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

AFRAME.registerComponent('blendpart', {
  init() {
    // Empty until `blendmel` hangs its frog, its train or its stars here.
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
  },
  remove() { this.el.removeObject3D('mesh'); },
});

AFRAME.registerComponent('blendmel', {
  schema: {
    /** What each step is, in step order, parted by spaces: `hello`, `blend:0` …, `bye`. */
    acts: { type: 'string', default: 'hello' },
    /** Where everything is and when it moves (tools/build/blends.js), as JSON. */
    plan: { type: 'string', default: '{}' },
  },

  init() {
    this.acts = this.data.acts.trim().split(/\s+/).map((act) => { const [kind, n] = act.split(':'); return { kind, word: Number(n ?? -1) }; });
    const plan = this.plan = JSON.parse(this.data.plan);
    this.root = new THREE.Group();
    this.el.setObject3D('mesh', this.root);

    const [x, top, z] = plan.at;
    this.here = new THREE.Vector3(x, top, z);

    // The stage: low and long, round at its ends, a paler top inside a rim, its edge eased. It is turned as a round one and then drawn out sideways.
    const { wide, deep: R, top: topColour, side: sideColour, rim } = plan.stage;
    const stage = made([
      shaded(pot([[0, 0], [R + 0.02, 0], [R + 0.02, 0.03], [R, 0.05], [R, top - 0.025], [R - 0.025, top], [0, top]], 0, 0, 0, sideColour, {}, 96), [0.82, 1.02]),
      { geometry: new THREE.CylinderGeometry(R - 0.07, R - 0.07, 0.006, 96), matrix: place(0, top + 0.003, 0), color: topColour },
      { geometry: new THREE.TorusGeometry(R - 0.045, 0.012, 6, 96), matrix: place(0, top, 0, { rx: HALF }), color: rim },
      { geometry: new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.035, 96, 1, true), matrix: place(0, top - 0.085, 0), color: plan.stage.band },
    ]);
    stage.scale.x = wide / R;
    stage.position.set(x, 0, z);
    this.root.add(stage);

    // A great round of paler page behind everything, like the light of a lamp on a wall.
    if (plan.disc) {
      const disc = quiet(new THREE.Mesh(new THREE.CircleGeometry(plan.disc.radius, 96), new THREE.MeshBasicMaterial({ color: plan.disc.color, toneMapped: false, fog: false })));
      disc.position.set(x, plan.disc.y, z - plan.disc.back);
      this.root.add(disc);
    }

    // The things the words name.
    this.things = plan.words.map((word) => {
      const thing = PICTURES[word.thing]?.(word.edge ?? 1.4) ?? { group: new THREE.Group(), wide: 1, high: 1, update() {} };
      // Its own place within a holder: the holder is moved and sized, the thing moves itself inside it.
      const holder = new THREE.Group();
      holder.add(thing.group);
      holder.visible = false;
      this.root.add(holder);
      return { ...thing, holder };
    });

    // The shine that runs over two letters that have met, and small stars for the moment they meet.
    this.shine = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: glintPicture(), transparent: true, depthWrite: false, opacity: 0, toneMapped: false, fog: false })));
    this.shine.renderOrder = 5;
    this.shine.visible = false;
    this.root.add(this.shine);
    const star = starShape();
    this.stars = Array.from({ length: 12 }, (_, i) => {
      const one = quiet(new THREE.Mesh(star, new THREE.MeshBasicMaterial({ color: i % 3 ? '#ffb400' : '#ffffff', transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide })));
      one.visible = false;
      one.renderOrder = 5;
      this.root.add(one);
      return one;
    });
    this.starsAt = new THREE.Vector3();
    this.called = {};
    this.given = {};

    this.el.emit('object3dset', { type: 'mesh', object: this.root }, true);
    this.words = [];
    this.build();
  },

  /** The letters and the cards, once the outlines and the Hindi face are here. */
  async build() {
    const { glyphs } = await loadOutlines();
    const plan = this.plan;
    await loadWriting(plan.font);
    const lettersOf = (entry) => entry.letters.map(({ char, color }, i) => {
      const glyph = glyphs[char];
      if (!glyph) { console.warn(`[blendmel] no outline for "${char}"`); return null; }
      const letter = solidLetter(glyph, color, plan.deep);
      // Each a hair behind the one before it, so that two that touch do not flicker.
      letter.back = i * 0.003;
      this.root.add(letter.group);
      return letter;
    });
    const cardOf = (entry) => {
      if (!entry.hindi) return null;
      const card = wordCard(entry.hindi, plan.card.high);
      this.root.add(card);
      return card;
    };
    this.words = plan.words.map((word) => ({ ...word, parts: lettersOf(word), card: cardOf(word) }));
    this.title = { ...plan.title, parts: lettersOf(plan.title), card: cardOf(plan.title) };
    // The two of "Hello kids!": a b and an l with faces, arms and feet.
    this.carried = lettersOf(plan.hello);
    this.friends = this.carried.map((letter, i) => letter && letterFriend(letter, plan.hello.limbs[i], plan.hello.em, plan.deep, plan.hello.letters[i].color));
    // The letters came after the first walk that switches shadows on: have it walk again.
    this.el.components.shadowed?.apply();
    this.ready = true;
  },

  /**
   * Hang the frog, the train and the stars on the lesson objects that are
   * theirs (`blendpart`), once those are there. Until then, and if the lesson
   * has no such object, they stay on this one and only their noise is missing.
   */
  give() {
    let all = true;
    for (const [id, what] of Object.entries(this.plan.parts ?? {})) {
      if (this.given[id]) continue;
      const el = this.el.sceneEl.querySelector(`#${CSS.escape(id)}`);
      const home = el?.components?.blendpart?.group;
      if (!home) { all = false; continue; }
      if (what === 'stars') home.add(this.shine, ...this.stars);
      else for (const [n, word] of this.plan.words.entries()) if (word.thing === what) home.add(this.things[n].holder);
      this.given[id] = true;
      el.components.shadowed?.apply();
      el.emit('object3dset', { type: 'mesh', object: home }, true);
    }
    this.givenAll = all;
  },

  /** Whether a thing throws a shadow: not in the goodbye, where it stands in the air over its word. */
  shade(thing, on) {
    if (thing.shades === on) return;
    thing.casters ??= (() => { const list = []; thing.holder.traverse((one) => { if (one.isMesh && one.castShadow) list.push(one); }); return list; })();
    for (const one of thing.casters) one.castShadow = on;
    thing.shades = on;
  },

  /** Put one letter where it is to be: `em` its size, lit `lit`, wide and short by `give`. */
  put(letter, x, y, em, { lit = 0, give = 0, lean = 0, casts = false, z = 0 } = {}) {
    if (!letter) return;
    const g = letter.group;
    g.visible = em > 0.002;
    g.position.set(x, y, this.here.z - letter.back + z);
    g.scale.set(em * (1 + give), em * (1 - give), em);
    g.rotation.z = lean;
    letter.mesh.castShadow = casts;
    letter.paint.emissiveIntensity = lit;
  },

  /** A word set as type is, its middle at `x`, its base line at `y`: every letter of it, `em` big. `lit(i)` lights a letter. */
  setWord(word, x, y, em, lit = () => 0, grow = 1) {
    word.parts.forEach((letter, i) => this.put(letter, x + word.set[i] * em * grow, y, em * grow, { lit: lit(i) }));
  },

  /** The noise of one of the lesson's objects (see `blendpart`), once, at its second. Whoever joins the step late has missed it. */
  call(id, at, t) {
    const late = t - at;
    if (late < 0) { this.called[id] = false; return; }
    if (this.called[id]) return;
    this.called[id] = true;
    if (late < 0.4) this.el.emit('performer-calls', { id });
  },

  tick() {
    if (!this.ready) return;
    if (!this.givenAll) this.give();
    const act = this.acts[stepNumber() - 1] ?? this.acts[0];
    const t = stepSeconds();

    // Everything is put away, and each step takes out what it shows.
    for (const word of [...this.words, this.title]) {
      for (const letter of word.parts) if (letter) letter.group.visible = false;
      if (word.card) word.card.visible = false;
    }
    for (const letter of this.carried) if (letter) letter.group.visible = false;
    for (const thing of this.things) { thing.holder.visible = false; thing.holder.rotation.z = 0; this.shade(thing, act.kind !== 'bye'); }
    this.shine.visible = false;
    this.starsFrom = -1;

    if (act.kind === 'hello') this.hello(t);
    else if (act.kind === 'blend') this.blend(act.word, t);
    else if (act.kind === 'bye') this.bye(t);
    this.fly(t);
  },

  /** One blend: two letters hop, glide together, go up into their word, and the thing comes. */
  blend(n, t) {
    const word = this.words[n];
    if (!word) return;
    const plan = this.plan, T = plan.times, here = this.here;
    const E = plan.big.em, e = plan.word.em;
    const slide = smooth((t - T.slide[0]) / (T.slide[1] - T.slide[0]));
    const met = T.slide[1];
    const rise = smooth((t - T.rise[0]) / (T.rise[1] - T.rise[0]));
    const knock = ring(t, met);
    const jump = swell(t, met + 0.22, 0.42);
    const said = swell(t, T.say, 0.7) + swell(t, T.again, 0.7);
    const em = lerp(E, e, rise);
    const foot = here.y + plan.big.lift + word.tail * E;

    for (const i of [0, 1]) {
      const letter = word.parts[i];
      // It comes down onto the stage at the start of the step, and hops when the voice names it.
      const land = (t - 0.08 - i * 0.12) / 0.45;
      const named = swell(t, T.hop[i], 0.5);
      const grow = pop(land);
      const x = here.x + lerp(lerp(word.apart[i], word.tight[i], slide) * E, word.set[i] * e, rise);
      // A letter with a tail stands on it; the other stands on the stage too, and comes up to the same line of writing as they meet.
      const own = here.y + plan.big.lift + word.tails[i] * E;
      const base = lerp(lerp(own, foot, slide), plan.word.base, rise);
      const y = base + (1 - smooth(land * 1.2)) * 0.3 + named * 0.16 * (1 - rise) + jump * 0.14 * (1 - rise) + said * 0.03;
      const hurry = Math.sin(slide * Math.PI);
      this.put(letter, x, y, Math.max(0.001, em * grow * (1 + named * 0.07 + said * 0.07)), {
        lit: named * 0.4 + swell(t, met - 0.05, 0.9) * 0.4 + said * 0.3,
        give: knock * 0.07 * (1 - rise) - named * 0.04,
        lean: (i === 0 ? -1 : 1) * hurry * 0.06,
        casts: rise < 0.2,
      });
    }
    // The rest of the word slides in after the pair, a letter at a time.
    for (let i = 2; i < word.parts.length; i += 1) {
      const k = (t - T.rest - (i - 2) * T.gap) / 0.32;
      if (k <= 0) continue;
      const c = outBack(k);
      this.put(word.parts[i], here.x + (word.set[i] + (1 - c) * 0.55) * e, plan.word.base + said * 0.03, Math.max(0.001, e * (0.5 + 0.5 * clamp01(k * 2)) * (1 + said * 0.07)), { lit: said * 0.25 });
    }
    // Its Hindi, on a card under it.
    if (word.card) {
      const k = (t - T.card) / 0.4;
      word.card.visible = k > 0;
      if (k > 0) {
        word.card.position.set(here.x, plan.card.y, here.z + 0.01);
        word.card.scale.setScalar(Math.max(0.001, pop(k)));
      }
    }
    // The shine over the pair as they meet, and the stars from where they met.
    const run = (t - met + 0.05) / 0.55;
    if (run > 0 && run < 1 && rise < 0.5) {
      const half = (word.tight[1] - word.tight[0]) * E * 0.5 + E * 0.3;
      this.shine.visible = true;
      this.shine.position.set(here.x + lerp(-half, half, smooth(run)), foot + E * 0.42, here.z + plan.deep * E + 0.05);
      this.shine.scale.set(E * 0.95, E * 0.2, 1);
      this.shine.material.rotation = 1.15;
      this.shine.material.opacity = Math.sin(run * Math.PI) * 0.9;
    }
    this.starsFrom = met;
    this.starsAt.set(here.x + word.seam * E, foot + E * 0.4, here.z + plan.deep * E);
    this.starSize = 1;

    // The thing itself arrives on the stage and does what such a thing does.
    const thing = this.things[n];
    const since = t - T.thing;
    thing.holder.visible = since > 0;
    if (since > 0) {
      thing.holder.position.set(here.x, here.y, here.z + (word.front ?? 0));
      thing.holder.scale.setScalar(word.size ?? 1);
      thing.update(since, t);
    }
    for (const [id, at] of Object.entries(word.calls ?? {})) this.call(id, at, t);
  },

  /** "Hello kids!": a b and an l run in, wave, run to each other and hold hands, and stand close as one pair. */
  hello(t) {
    const plan = this.plan, H = plan.hello, here = this.here;
    const T = H.times[spoken()] ?? H.times.en;
    const together = smooth((t - T.together[0]) / (T.together[1] - T.together[0]));
    const one = smooth((t - T.blend) / 0.4);
    const met = T.blend + 0.4;
    const knock = ring(t, met, 0.6);
    const held = swell(t, T.together[1] + 0.05, 0.45);
    const cheer = swell(t, met + 0.25, 0.45) + swell(t, met + 0.8, 0.45);

    this.carried.forEach((letter, i) => {
      const friend = this.friends[i];
      if (!letter || !friend) return;
      const side = i ? 1 : -1;
      const come = smooth((t - 0.15 - i * 0.15) / 0.85);
      const place = lerp(lerp(H.apart[i], H.hold[i], together), H.tight[i], one) * H.em;
      const x = here.x + lerp(side * H.from, place, come);
      // Running: a quick bob, a lean the way it goes, and its feet one after the other.
      const running = Math.sin(come * Math.PI) + Math.sin(together * Math.PI);
      const bob = Math.abs(Math.sin(t * 12)) * 0.045 * Math.min(1, running);
      const y = here.y + H.lift + bob + held * 0.06 + cheer * 0.08;
      this.put(letter, x, y, H.em * Math.max(0.001, pop((t - 0.1 - i * 0.15) / 0.5)), {
        lit: swell(t, met - 0.1, 0.9) * 0.4 + cheer * 0.12,
        give: knock * 0.06,
        lean: side * Math.min(1, running) * 0.07,
        casts: true,
        z: -H.back,
      });
      friend.feet.forEach((foot, j) => { foot.position.y = 0.03 + Math.max(0, Math.sin(t * 12 + j * Math.PI)) * 0.05 * Math.min(1, running); });
      // Its outer arm waves hello and goes up to cheer; its inner arm reaches for the other's hand, holds it, and is put away when the two stand close.
      const outer = friend.arms[i ? 1 : 0], inner = friend.arms[i ? 0 : 1];
      const wave = smooth(swell(t, 0.75 + i * 0.15, 1.5) * 1.6);
      const up = Math.max(wave, Math.min(1, cheer));
      const flap = Math.sin(t * 11) * 0.28 * wave;
      outer.rotation.z = i ? lerp(-1.15, 0.95 + flap, up) : Math.PI - lerp(-1.15, 0.95 + flap, up);
      const reach = smooth((t - T.together[0] - 0.25) / (T.together[1] - T.together[0] - 0.25));
      inner.rotation.z = i ? Math.PI - lerp(-1.15, 0, reach) : lerp(-1.15, 0, reach);
      inner.scale.setScalar(Math.max(0.001, 1 - one));
      // It looks at the child; at the other while they run together and hold hands; and at the child again. And it blinks.
      const other = smooth((t - T.together[0] + 0.2) / 0.3) - smooth((t - met + 0.1) / 0.3);
      friend.eyes.rotation.y = -side * 0.55 * other;
      friend.eyes.scale.y = blink(t, 2.7, i * 0.45);
    });
    const run = (t - met + 0.05) / 0.55;
    const mid = here.y + H.lift + H.em * 0.4;
    if (run > 0 && run < 1) {
      this.shine.visible = true;
      this.shine.position.set(here.x + lerp(-0.45, 0.45, smooth(run)), mid, here.z - H.back + plan.deep * H.em + 0.12);
      this.shine.scale.set(H.em * 0.95, H.em * 0.2, 1);
      this.shine.material.rotation = 1.15;
      this.shine.material.opacity = Math.sin(run * Math.PI) * 0.9;
    }
    if (t > met) { this.starsFrom = met; this.starsAt.set(here.x + H.seam * H.em, mid, here.z - H.back + 0.1); this.starSize = 1; }

    // The lesson's name over them, its first two letters in their two colours, and its Hindi.
    const k = pop((t - 0.15) / 0.6);
    this.setWord(this.title, here.x, plan.word.base, plan.word.em, (i) => (i < 2 ? swell(t, met - 0.1, 0.9) * 0.45 : 0), Math.max(0.001, k));
    if (this.title.card) {
      const c = (t - 0.5) / 0.4;
      this.title.card.visible = c > 0;
      this.title.card.position.set(here.x, plan.card.y, here.z + 0.01);
      this.title.card.scale.setScalar(Math.max(0.001, pop(c)));
    }

    // "Let us hear them!": the nine things pop up small along the front of the stage, one after another.
    this.things.forEach((thing, n) => {
      const from = T.peep + n * H.beat;
      const p = (t - from) / 0.45;
      thing.holder.visible = p > 0;
      if (p <= 0) return;
      const [px, pz, size] = H.spots[n];
      const hop = swell(t, from + 0.1, 0.4);
      thing.holder.position.set(here.x + px, here.y + hop * 0.05, here.z + pz);
      thing.holder.scale.setScalar(Math.max(0.001, size * outBack(p)));
      thing.update(50 + t + n, t);
    });
  },

  /** The goodbye: the nine things in three rows of three, each with its word; each comes forward and jumps as it is named, and all cheer. */
  bye(t) {
    const plan = this.plan, B = plan.bye, here = this.here;
    const lang = spoken();
    const named = B.named[lang] ?? B.named.en;
    const cheerAt = B.cheer[lang] ?? B.cheer.en;
    this.things.forEach((thing, n) => {
      const word = this.words[n];
      const [cx, cy] = B.cells[n];
      const come = (t - 0.05 - n * 0.04) / 0.4;
      if (come <= 0) return;
      const turn = swell(t, named[n] - 0.08, 0.8);
      const cheer = swell(t, cheerAt + (n % 3) * 0.08, 0.5) + swell(t, cheerAt + 0.7 + (n % 3) * 0.08, 0.5) + swell(t, cheerAt + 1.4 + (n % 3) * 0.08, 0.5);
      const up = turn * 0.03 + cheer * 0.05;
      const grow = Math.max(0.001, outBack(come));
      const fit = Math.min(B.box[0] / thing.wide, B.box[1] / thing.high);
      thing.holder.visible = true;
      // The one named comes a little forward, swells about its own middle and rocks: it stays clear of the words over and under it.
      const more = turn * 0.09;
      thing.holder.position.set(here.x + cx, cy + B.gap + up - more * thing.high * fit / 2, here.z + turn * 0.1);
      thing.holder.scale.setScalar(fit * grow * (1 + more));
      thing.holder.rotation.z = Math.sin(clamp01((t - named[n] + 0.08) / 0.8) * TAU * 1.5) * 0.09 * turn;
      thing.update(50 + t + n * 0.7, t);
      for (const [i, letter] of word.parts.entries()) {
        const em = B.em * grow * (1 + turn * 0.2);
        this.put(letter, here.x + cx + word.set[i] * em, cy + cheer * 0.03, em, { lit: i < 2 ? turn * 0.55 + cheer * 0.2 : turn * 0.3, z: turn * 0.1 + 0.02 });
      }
    });
    if (t > cheerAt) { this.starsFrom = cheerAt; this.starsAt.set(here.x, B.cells[4][1] + B.gap + B.box[1] * 0.5, here.z + 0.35); this.starSize = 2.6; }
    this.call('cheer', B.clap[lang] ?? B.clap.en, t);
  },

  /** Small stars fly out from `starsAt`, from the second `starsFrom` of the step. */
  fly(t) {
    const starsAt = this.starsAt, starsFrom = this.starsFrom, big = this.starSize ?? 1;
    this.stars.forEach((star, i) => {
      const u = starsFrom < 0 ? -1 : (t - starsFrom) / 0.8;
      star.visible = u > 0 && u < 1;
      if (!star.visible) return;
      const a = (i / this.stars.length) * TAU + 0.3, far = (0.14 + 0.5 * (1 - (1 - u) ** 2)) * (i % 2 ? 1 : 0.62) * big;
      star.position.set(starsAt.x + Math.cos(a) * far, starsAt.y + Math.sin(a) * far * 0.8 + u * 0.05, starsAt.z + 0.06);
      star.rotation.z = u * 3 + i;
      star.scale.setScalar((i % 2 ? 0.08 : 0.055) * Math.sin(Math.min(1, u * 1.6) * HALF) * (1 - u * u) * (0.6 + big * 0.4));
      star.material.opacity = 1 - u * u;
    });
  },

  remove() {
    // The matte material is every builder's; it is not this one's to throw away.
    const shared = flatMaterial();
    const mine = [this.root, this.shine, ...this.stars, ...this.things.map((thing) => thing.holder)];
    for (const top of mine) {
      top.traverse((one) => {
        one.geometry?.dispose();
        for (const material of [].concat(one.material ?? [])) if (material !== shared && material !== wet) { material.map?.dispose?.(); material.dispose?.(); }
      });
      if (top !== this.root) top.removeFromParent();
    }
    this.el.removeObject3D('mesh');
  },
});
