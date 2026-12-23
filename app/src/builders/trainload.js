/**
 * What the letter train carries, besides its letters (lettertrain.js).
 *
 *   trainword   a word on a small pale sign: the name of what rides on the
 *               coach, its first letter in the colour of the coach
 *   trainthing  a few things that ride on a coach and are made here of plain
 *               shapes, because no model said them clearly enough: a tomato, a
 *               coconut, a kite, a flowerpot, a bow, and the little stands
 *               that hold a spoon, a plate, an umbrella and a fish
 *
 * Made for the Hindi consonants (tools/build/vyanjan.js).
 *
 * ## The word
 *
 * The child hears "क से कमल". The coach shows क and a lotus rides on it; the
 * sign beside the lotus shows कमल, with its क in the paint of the coach and
 * the rest dark, so that the letter on the coach and the first letter of the
 * word are seen to be the same one.
 *
 * A Hindi word cannot be set letter by letter: the vowel signs sit round the
 * consonants and two consonants may join into one shape (चम्मच, लट्टू,
 * षट्कोण). So the word is written by the browser's own shaper onto a canvas,
 * in the Devanagari face the app ships (lib/fonts), and the canvas is the
 * face of the sign. The first letter's colour is the same word drawn again,
 * let through only as far as that letter is wide and no higher than its top
 * line: a vowel sign over it (ठे) is not the letter.
 *
 * Every sign in the lesson is this one sign: the title on its wagon, the name
 * of a group over its small train, the word beside a picture.
 *
 * Params (trainword):
 *   text    the word
 *   lead    the colour of its first letter ('' : all of it is `ink`)
 *   ink     the colour of the rest
 *   card    the colour of the sign, and `rim` of the edge round it
 *   tall    how tall a letter may be, from the line it stands on to its top
 *           line, in metres
 *   wide    how wide the word may be, in metres: a long word is written
 *           smaller, to fit
 *   anchor  left | centre: which point of the sign the entity's own place is
 *           (always half way up it)
 *   post    metres of post under it (0: none): it stands on something
 *
 * Params (trainthing):
 *   kind    tomato | coconut | kite | gamla | bow | easel | holder | bowl
 *   size    how big, in metres: what it measures is said at each kind below
 *   color   a colour of its own, where the kind has one
 *   wide, lean   for the easel: how wide its board is, and how far it leans back
 *
 * Every thing stands on 0 0 0 and faces +z, the child.
 */

import { lessonSeconds } from './lesson-seconds.js';

/** The easel: a board of dark wood, so that a pale thing (a steel spoon, a steel plate) stands off it, and a paler ledge. */
const WOOD = '#6b4226';
const WOOD_DARK = '#c99a5e';

/* ------------------------------------------------------------- the word -- */

/** The Devanagari face, fetched once. */
let face = null;
function loadFace() {
  face ??= new FontFace('TrainHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
    .then((f) => { document.fonts.add(f); })
    .catch(() => {});
  return face;
}

/** A flat outline with round corners, `w` by `h`, about its middle. */
function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** The font's size on the canvas, and how much of that a letter's body is (top line to the line it stands on). */
const FONT = 170;
const BODY = 0.62;

AFRAME.registerComponent('trainword', {
  schema: {
    text: { type: 'string', default: '' },
    lead: { type: 'string', default: '' },
    ink: { type: 'color', default: '#2a2018' },
    card: { type: 'color', default: '#fff6e2' },
    rim: { type: 'color', default: '#5b4636' },
    tall: { type: 'number', default: 0.3 },
    wide: { type: 'number', default: 1.3 },
    anchor: { type: 'string', default: 'left' },
    post: { type: 'number', default: 0 },
  },

  init() {
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    this.materials = [];
    // Until the face has come the sign is its likely size, with nothing on it: a thing in the scene always has a size.
    const letters = [...this.data.text].filter((c) => !/[\u093c-\u094d\u0900-\u0903]/.test(c)).length || 1;
    this.plate(Math.min(this.data.wide, letters * 0.95 * this.data.tall), this.data.tall);
    this.el.emit('model-loaded', { format: 'built', model: this.group }, false);
    loadFace().then(() => { if (this.group) this.write(); });
  },

  paint(color, rough = 0.7) {
    const material = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
    this.materials.push(material);
    return material;
  },

  /**
   * The sign itself, for a word `wide` metres long whose letters are `body`
   * metres tall; `tall` metres from top to bottom (left out: the usual
   * height). Returns where the word begins.
   */
  plate(wide, body, tall = 0) {
    for (const old of this.plates ?? []) { old.removeFromParent(); old.geometry.dispose(); }
    this.plates = [];
    const pad = body * 0.42;
    const w = wide + pad * 2, h = Math.max(body * 2.05, tall);
    const left = this.data.anchor === 'left' ? 0 : -w / 2;
    const add = (geometry, material, x, y, z) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.userData.castShadow = false;
      mesh.receiveShadow = false;
      mesh.userData.receiveShadow = false;
      this.group.add(mesh);
      this.plates.push(mesh);
      return mesh;
    };
    this.cardPaint ??= this.paint(this.data.card, 0.75);
    this.rimPaint ??= this.paint(this.data.rim, 0.6);
    const edge = Math.max(0.012, body * 0.05);
    const round = body * 0.42;
    add(new THREE.ExtrudeGeometry(roundedRect(w, h, round), { depth: 0.02, bevelEnabled: false, curveSegments: 10 }), this.cardPaint, left + w / 2, 0, 0);
    add(new THREE.ExtrudeGeometry(roundedRect(w + edge * 2, h + edge * 2, round + edge), { depth: 0.02, bevelEnabled: false, curveSegments: 10 }), this.rimPaint, left + w / 2, 0, -0.012);
    if (this.data.post > 0) {
      this.postPaint ??= this.paint('#7a5a3a', 0.9);
      // Two posts under a wide sign, one under a narrow one.
      const posts = w > 1.2 ? [-w * 0.3, w * 0.3] : [0];
      for (const x of posts) add(new THREE.CylinderGeometry(0.022, 0.022, this.data.post + 0.04, 10), this.postPaint, left + w / 2 + x, -h / 2 - this.data.post / 2 + 0.02, -0.03);
    }
    this.size = { wide: w, tall: h };
    return { x: left + pad, w, h };
  },

  write() {
    const { text, lead, ink, tall, wide } = this.data;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const font = `${FONT}px "TrainHindi", sans-serif`;
    const PAD = Math.ceil(FONT * 0.12);
    ctx.font = font;
    const measured = ctx.measureText(text);
    const up = Math.ceil(Math.max(measured.actualBoundingBoxAscent, FONT * 0.8));
    const down = Math.ceil(Math.max(measured.actualBoundingBoxDescent, FONT * 0.3));
    canvas.width = Math.ceil(measured.width + PAD * 2);
    canvas.height = up + down + PAD * 2;
    const base = PAD + up;
    const draw = (color) => {
      ctx.font = font;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.lineJoin = 'round';
      // The face is a thin one: every stroke is drawn a little thicker, as a sign painter's brush would.
      ctx.lineWidth = FONT * 0.035;
      ctx.strokeStyle = color; ctx.strokeText(text, PAD, base);
      ctx.fillStyle = color; ctx.fillText(text, PAD, base);
    };
    draw(ink);
    if (lead) {
      // The same word again in the other colour, let through only as far as its first letter is wide: the shaper has still set one whole word.
      const first = ctx.measureText([...text][0]).width;
      // And only the letter itself: a vowel sign or a dot written over its top line (ठे, रे, झं) stays dark, as the rest
      // of the word is. क has nothing over its top line, so its height is where that line is.
      const over = Math.floor(base - ctx.measureText('क').actualBoundingBoxAscent - ctx.lineWidth / 2 - 1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, over, PAD + first, canvas.height - over);
      ctx.clip();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      draw(lead);
      ctx.restore();
    }

    // As tall as it may be, unless that makes it too wide.
    const perBody = measured.width / (FONT * BODY);
    const body = Math.min(tall, wide / perBody);
    const metre = body / (FONT * BODY);
    // A word that hangs far under its line (लट्टू, षट्कोण) or climbs far over it would run off the sign: the sign
    // grows for it, and the word moves up or down on it until it has `edge` of plain card over it and under it.
    const edge = body * 0.2;
    const inkUp = measured.actualBoundingBoxAscent * metre, inkDown = measured.actualBoundingBoxDescent * metre;
    const at = this.plate(measured.width * metre, body, inkUp + inkDown + edge * 2);
    const line = Math.min(at.h / 2 - edge - inkUp, Math.max(-body / 2, -at.h / 2 + edge + inkDown));

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    this.texture = texture;
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false });
    this.materials.push(material);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(canvas.width * metre, canvas.height * metre), material);
    // The line the letters stand on is half a body under the middle of the sign, unless the word needs it elsewhere.
    mesh.position.set(at.x + (measured.width * metre) / 2, line + ((up - down) / 2) * metre, 0.024);
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    mesh.renderOrder = 2;
    this.group.add(mesh);
    this.el.emit('object3dset', { type: 'mesh', object: this.group }, true);
  },

  remove() {
    this.el.removeObject3D('mesh');
    this.group = null;
    this.texture?.dispose();
    for (const material of this.materials) material.dispose();
  },
});

/* ------------------------------------------------------------ the things -- */

const tmpColor = new THREE.Color();

/** Where a piece goes: moved, turned (radians) and sized. */
function move(x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, s = 1 } = {}) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
    new THREE.Vector3(sx * s, sy * s, sz * s),
  );
}

/**
 * Several shapes as one, each in its own colour, so that a whole thing is
 * one thing to draw. A piece: { geometry, matrix, color }, where `color` is a
 * colour or a function of a point of the piece (as it lies before `matrix`)
 * that sets the colour it is given.
 */
function join(pieces) {
  const parts = pieces.map(({ geometry, matrix, color = '#ffffff' }) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    const before = g.attributes.position.clone();
    if (matrix) g.applyMatrix4(matrix);
    return { g, before, color };
  });
  const count = parts.reduce((sum, { g }) => sum + g.attributes.position.count, 0);
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), colour = new Float32Array(count * 3);
  let at = 0;
  for (const { g, before, color } of parts) {
    const n = g.attributes.position.count;
    position.set(g.attributes.position.array, at * 3);
    normal.set(g.attributes.normal.array, at * 3);
    if (typeof color === 'function') {
      for (let i = 0; i < n; i += 1) {
        color(before.getX(i), before.getY(i), before.getZ(i), tmpColor);
        colour.set([tmpColor.r, tmpColor.g, tmpColor.b], (at + i) * 3);
      }
    } else {
      tmpColor.set(color);
      for (let i = 0; i < n; i += 1) colour.set([tmpColor.r, tmpColor.g, tmpColor.b], (at + i) * 3);
    }
    at += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  return out;
}

/** A flat piece through the given corners ([x, y] each, counter-clockwise seen from +z), seen from both sides. */
function flat(corners, z = 0) {
  const shape = new THREE.Shape(corners.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ShapeGeometry(shape).translate(0, 0, z);
}

/**
 * A tomato, `size` metres tall, standing on 0 0 0: bright red, five gentle
 * lobes, a dimple on top with a green star and a stalk in it. It is tipped
 * towards the child, who looks up at it, so that the star is seen.
 */
function tomato(size) {
  const r = size / 1.72;
  const body = new THREE.SphereGeometry(r, 36, 24);
  const p = body.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const round = Math.hypot(x, z) / r, phi = Math.atan2(z, x);
    const lobe = 1 + 0.03 * Math.cos(5 * phi) * round;
    const dimple = y > 0 ? 1 - 0.2 * (1 - round) ** 3 : 1;
    p.setXYZ(i, x * lobe, y * 0.86 * dimple, z * lobe);
  }
  body.computeVertexNormals();
  const tip = 0.5; // radians it is tipped towards the child
  const red = new THREE.Color('#e8231c'), deep = new THREE.Color('#c2140f');
  const pieces = [
    // A little darker underneath, as a round thing is.
    { geometry: body, color: (x, y, z, c) => c.copy(deep).lerp(red, Math.min(1, Math.max(0, (y / r + 1) * 0.75))) },
    // The shine: a small pale patch, up and to the left, as a painter puts one.
    { geometry: new THREE.SphereGeometry(r * 0.2, 12, 8), matrix: move(-r * 0.42, r * 0.3, r * 0.74, { sx: 1.3, sy: 0.7, sz: 0.2, rz: 0.6, ry: -0.5 }), color: '#ffd9cf' },
    { geometry: new THREE.CylinderGeometry(r * 0.05, r * 0.07, r * 0.3, 8), matrix: move(0, r * 0.88, 0), color: '#3f8f2f' },
  ];
  // The star: five green points lying out from the stalk, drooping over the shoulder.
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    pieces.push({
      geometry: new THREE.ConeGeometry(r * 0.17, r * 0.6, 8).translate(0, r * 0.3, 0),
      matrix: new THREE.Matrix4().multiplyMatrices(move(0, r * 0.78, 0, { ry: a }), move(0, 0, 0, { rz: -1.25, sz: 0.3 })),
      color: '#4aa832',
    });
  }
  const whole = join(pieces);
  whole.applyMatrix4(move(0, 0, 0, { rx: tip }));
  whole.computeBoundingBox();
  whole.translate(0, -whole.boundingBox.min.y, 0);
  return whole;
}

/**
 * Two coconuts: a whole brown one, `size` metres tall, and beside it one
 * broken open, its white inside turned to the child.
 */
function coconut(size) {
  const r = size / 2.15;
  const brown = new THREE.Color('#8a5a30'), dark = new THREE.Color('#5e3a1c'), pale = new THREE.Color('#a9763f');
  // The husk: brown, with darker threads running from top to bottom.
  const husk = (x, y, z, c) => {
    const phi = Math.atan2(z, x);
    const thread = 0.5 + 0.5 * Math.sin(phi * 23 + y * 31 / r * 0.2);
    c.copy(dark).lerp(brown, 0.35 + 0.65 * thread).lerp(pale, thread > 0.9 ? 0.5 : 0);
  };
  const pieces = [];
  // The whole one, to the left, a little taller than it is wide.
  const whole = move(-r * 0.92, r * 1.07, -r * 0.1, { sy: 1.07, rz: 0.12 });
  pieces.push({ geometry: new THREE.SphereGeometry(r, 40, 24), matrix: whole, color: husk });
  // Its three eyes, towards the child, and the tuft on top.
  for (const [ex, ey] of [[-0.2, 0.5], [0.2, 0.5], [0, 0.22]]) {
    const n = new THREE.Vector3(ex, ey, Math.sqrt(1 - ex * ex - ey * ey));
    pieces.push({
      geometry: new THREE.SphereGeometry(r * 0.105, 12, 8),
      matrix: new THREE.Matrix4().multiplyMatrices(whole, move(n.x * r * 0.97, n.y * r * 0.97, n.z * r * 0.97, { sz: 0.35 })),
      color: '#3a2212',
    });
  }
  pieces.push({ geometry: new THREE.ConeGeometry(r * 0.2, r * 0.32, 9), matrix: new THREE.Matrix4().multiplyMatrices(whole, move(0, r * 1.02, 0)), color: '#b98a52' });

  // The half: a bowl of shell lying back, its open face up and towards the child.
  const half = move(r * 0.98, r * 0.9, r * 0.12, { rx: 1.0, ry: -0.18 });
  // The shell is the lower half of a ball (its rim in the plane y = 0), the open side up before it is turned.
  pieces.push({ geometry: new THREE.SphereGeometry(r, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), matrix: half, color: husk });
  // The cut: a ring of white, and a thin edge of shell round it.
  const ring = (inner, outer, y, color) => pieces.push({ geometry: new THREE.RingGeometry(inner, outer, 48).rotateX(-Math.PI / 2), matrix: new THREE.Matrix4().multiplyMatrices(half, move(0, y, 0)), color });
  ring(r * 0.9, r, 0.001, '#6b4220');
  ring(r * 0.68, r * 0.91, 0.003, '#fffdf6');
  // The hollow: the inside of a smaller ball, white at its lip and a soft grey-blue at its bottom, so that it is seen to be hollow.
  const lip = new THREE.Color('#fbf8ee'), pit = new THREE.Color('#cfd9de');
  const inside = new THREE.SphereGeometry(r * 0.69, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  inside.scale(1, 0.82, 1);
  // Turned inside out: its faces look inwards.
  const idx = inside.index.array;
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = t; }
  inside.computeVertexNormals();
  pieces.push({ geometry: inside, matrix: half, color: (x, y, z, c) => c.copy(lip).lerp(pit, Math.min(1, -y / (r * 0.5))) });
  const out = join(pieces);
  out.computeBoundingBox();
  out.translate(-(out.boundingBox.min.x + out.boundingBox.max.x) / 2, -out.boundingBox.min.y, 0);
  return out;
}

/**
 * A flowerpot (गमला): a big pot of red clay, `size` metres tall with its
 * plant, a painted band round it, and a small plant with one flower.
 */
function gamla(size) {
  const k = size / 1.0;
  const clay = new THREE.Color('#c9623a'), clayPale = new THREE.Color('#de7d4f'), clayDark = new THREE.Color('#a84a28');
  const H = 0.6 * k, top = 0.37 * k, foot = 0.22 * k;
  const profile = [
    [0, 0], [foot, 0], [foot + 0.015 * k, 0.02 * k], [top - 0.03 * k, H - 0.11 * k],
    [top + 0.02 * k, H - 0.1 * k], [top + 0.04 * k, H - 0.07 * k], [top + 0.04 * k, H - 0.02 * k], [top + 0.015 * k, H],
    [top - 0.04 * k, H], [top - 0.06 * k, H - 0.04 * k],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const pieces = [{
    geometry: new THREE.LatheGeometry(profile, 44),
    // The rim is a paler clay; the body darkens a little towards its foot.
    color: (x, y, z, c) => (y > H - 0.105 * k ? c.copy(clayPale) : c.copy(clayDark).lerp(clay, Math.min(1, y / (H * 0.5)))),
  }];
  // The earth in it.
  pieces.push({ geometry: new THREE.CircleGeometry(top - 0.05 * k, 30).rotateX(-Math.PI / 2), matrix: move(0, H - 0.045 * k, 0), color: '#5a3a22' });
  // The painted band: two white lines and a row of white dots between them, as a potter paints one.
  const radiusAt = (y) => foot + 0.015 * k + ((top - 0.03 * k) - (foot + 0.015 * k)) * ((y - 0.02 * k) / (H - 0.13 * k));
  for (const y of [0.2 * k, 0.36 * k]) pieces.push({ geometry: new THREE.TorusGeometry(radiusAt(y) + 0.002 * k, 0.007 * k, 6, 48).rotateX(Math.PI / 2), matrix: move(0, y, 0), color: '#fff8ea' });
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2, y = 0.28 * k, rr = radiusAt(y);
    pieces.push({ geometry: new THREE.SphereGeometry(0.022 * k, 10, 8), matrix: move(Math.cos(a) * rr, y, Math.sin(a) * rr, { ry: -a, sx: 0.4 }), color: '#fff8ea' });
  }
  // The plant: a small one. Three stems, a few round leaves, one flower.
  const green = '#3e9b3a', greenPale = '#58b84a';
  const stem = (x, z, tall, leanX, leanZ) => {
    const m = move(x, H - 0.05 * k, z, { rz: leanX, rx: leanZ });
    pieces.push({ geometry: new THREE.CylinderGeometry(0.011 * k, 0.014 * k, tall, 7).translate(0, tall / 2, 0), matrix: m, color: green });
    return m;
  };
  const leaf = (m, up, side, long, turn = 0) => pieces.push({
    geometry: new THREE.SphereGeometry(1, 12, 8),
    matrix: new THREE.Matrix4().multiplyMatrices(m, move(side * long * 0.55, up, 0.01 * k, { rz: side * 0.5, ry: turn, sx: long * 0.6, sy: long * 0.3, sz: long * 0.08 })),
    color: side > 0 ? green : greenPale,
  });
  const mid = stem(0, 0, 0.3 * k, 0, 0);
  leaf(mid, 0.1 * k, 1, 0.13 * k); leaf(mid, 0.14 * k, -1, 0.13 * k); leaf(mid, 0.2 * k, 1, 0.1 * k, 0.3);
  const left = stem(-0.12 * k, 0.02 * k, 0.2 * k, 0.35, 0);
  leaf(left, 0.1 * k, -1, 0.12 * k); leaf(left, 0.17 * k, 1, 0.1 * k); leaf(left, 0.2 * k, -1, 0.09 * k, -0.3);
  const right = stem(0.13 * k, 0.02 * k, 0.18 * k, -0.4, 0);
  leaf(right, 0.09 * k, 1, 0.12 * k); leaf(right, 0.16 * k, -1, 0.1 * k); leaf(right, 0.18 * k, 1, 0.09 * k, 0.3);
  // The flower, on the middle stem, its face to the child.
  const flower = new THREE.Matrix4().multiplyMatrices(mid, move(0, 0.33 * k, 0.02 * k, { rx: 0.25 }));
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    pieces.push({ geometry: new THREE.SphereGeometry(1, 10, 8), matrix: new THREE.Matrix4().multiplyMatrices(flower, move(Math.cos(a) * 0.055 * k, Math.sin(a) * 0.055 * k, 0, { rz: a, sx: 0.05 * k, sy: 0.032 * k, sz: 0.012 * k })), color: i % 2 ? '#ff5f93' : '#ff7fa8' });
  }
  pieces.push({ geometry: new THREE.SphereGeometry(0.03 * k, 12, 8), matrix: new THREE.Matrix4().multiplyMatrices(flower, move(0, 0, 0.012 * k, { sz: 0.6 })), color: '#ffd23f' });
  return join(pieces);
}

/**
 * A small easel: a board of pale wood leaning back `lean` degrees on a
 * ledge, for a thin thing to be shown on (a spoon, a bow, a plate). The
 * board is `wide` by `size` metres; the ledge's top is 0.06 over 0 0 0.
 */
function easel(wide, tall, lean) {
  const a = (lean * Math.PI) / 180;
  const board = new THREE.ExtrudeGeometry(roundedRect(wide, tall, Math.min(0.07, wide * 0.18)), { depth: 0.03, bevelEnabled: false, curveSegments: 8 });
  // Leaning back about its lower edge, which is on the ledge.
  const stand = new THREE.Matrix4().multiplyMatrices(move(0, 0.05, -0.02, { rx: -a }), move(0, tall / 2, -0.03));
  const pale = new THREE.Color(WOOD), edge = new THREE.Color(WOOD_DARK);
  const pieces = [
    { geometry: board, matrix: stand, color: (x, y, z, c) => c.copy(z > 0.02 ? pale : edge) },
    // The ledge, with a lip in front so that nothing slides off.
    { geometry: new THREE.BoxGeometry(wide * 0.92, 0.05, 0.16), matrix: move(0, 0.025, 0.04), color: WOOD_DARK },
    { geometry: new THREE.BoxGeometry(wide * 0.92, 0.03, 0.02), matrix: move(0, 0.065, 0.11), color: WOOD_DARK },
    // The leg behind.
    { geometry: new THREE.BoxGeometry(0.05, tall * 0.8, 0.03), matrix: move(0, tall * 0.36, -0.03 - tall * 0.3, { rx: a * 1.2 }), color: WOOD_DARK },
  ];
  return join(pieces);
}

/**
 * A bow with an arrow on its string (धनुष), `size` metres tall, standing on
 * its lower tip in a small block of wood: the string straight up and down on
 * the child's left, the bow bent away from it to the right, the arrow across
 * the middle, pointing right. Thick and plain, as a toy bow is, so that its
 * shape is seen from the child's seat.
 */
function bow(size) {
  const foot = 0.07;
  const h = size - foot;
  const V = (x, y) => new THREE.Vector3(x * h, foot + y * h, 0);
  const wood = new THREE.Color('#b9722b'), tip = new THREE.Color('#6e3f18');
  const limb = new THREE.CatmullRomCurve3([V(-0.04, 0), V(0.05, 0.07), V(0.2, 0.27), V(0.27, 0.5), V(0.2, 0.73), V(0.05, 0.93), V(-0.04, 1)]);
  const pieces = [
    // The bow: darker at its two tips.
    { geometry: new THREE.TubeGeometry(limb, 48, h * 0.038, 12), color: (x, y, z, c) => c.copy(wood).lerp(tip, Math.min(1, Math.max(0, Math.abs((y - foot) / h - 0.5) * 2 - 0.72) / 0.28)) },
    // The grip: a red binding round the middle, with a gold band at each end.
    { geometry: new THREE.CylinderGeometry(h * 0.05, h * 0.05, h * 0.2, 14), matrix: move(0.27 * h, foot + 0.5 * h, 0), color: '#d7322a' },
    { geometry: new THREE.CylinderGeometry(h * 0.056, h * 0.056, h * 0.03, 14), matrix: move(0.265 * h, foot + 0.61 * h, 0), color: '#f6b72c' },
    { geometry: new THREE.CylinderGeometry(h * 0.056, h * 0.056, h * 0.03, 14), matrix: move(0.265 * h, foot + 0.39 * h, 0), color: '#f6b72c' },
    // The string, tip to tip.
    { geometry: new THREE.CylinderGeometry(h * 0.011, h * 0.011, h, 6), matrix: move(-0.04 * h, foot + 0.5 * h, 0), color: '#3b2a1a' },
    // The arrow: its shaft from the string out past the grip, a steel head, and red feathers by the string.
    { geometry: new THREE.CylinderGeometry(h * 0.018, h * 0.018, h * 0.62, 8), matrix: move(0.27 * h, foot + 0.5 * h, h * 0.06, { rz: Math.PI / 2 }), color: '#7a4a22' },
    { geometry: new THREE.ConeGeometry(h * 0.06, h * 0.15, 4), matrix: move(0.64 * h, foot + 0.5 * h, h * 0.06, { rz: -Math.PI / 2 }), color: '#59636e' },
    { geometry: flat([[-0.04 * h, foot + 0.5 * h], [0.1 * h, foot + 0.5 * h], [0.04 * h, foot + 0.58 * h], [-0.08 * h, foot + 0.58 * h]], h * 0.06), color: '#e03a2f' },
    { geometry: flat([[-0.08 * h, foot + 0.42 * h], [0.04 * h, foot + 0.42 * h], [0.1 * h, foot + 0.5 * h], [-0.04 * h, foot + 0.5 * h]], h * 0.06), color: '#e03a2f' },
    // The block it stands in.
    { geometry: new THREE.BoxGeometry(h * 0.34, foot, h * 0.2), matrix: move(0.02 * h, foot / 2, 0), color: '#c99a5e' },
  ];
  const out = join(pieces);
  // Its middle, left to right, is over 0 0 0.
  out.computeBoundingBox();
  out.translate(-(out.boundingBox.min.x + out.boundingBox.max.x) / 2, 0, 0);
  return out;
}

/** A stand for an umbrella: a short round pot of blue clay, `size` metres tall, open at the top. */
function holder(size) {
  const r = size * 0.42;
  const profile = [[0, 0], [r * 0.82, 0], [r, size * 0.12], [r * 0.9, size * 0.9], [r * 1.02, size], [r * 0.8, size], [r * 0.72, size * 0.85]].map(([x, y]) => new THREE.Vector2(x, y));
  const blue = new THREE.Color('#2f7fd0'), pale = new THREE.Color('#fff8ea');
  return join([
    { geometry: new THREE.LatheGeometry(profile, 32), color: (x, y, z, c) => c.copy(Math.abs(y - size * 0.55) < size * 0.07 ? pale : blue) },
    { geometry: new THREE.CircleGeometry(r * 0.78, 24).rotateX(-Math.PI / 2), matrix: move(0, size * 0.9, 0), color: '#1d4f86' },
  ]);
}

/**
 * A flat paper kite, as a child in India flies one (पतंग): a square on its
 * point, its top half one colour and its bottom another, a straight stick
 * down it and a bowed stick across, a small paper tail at its foot. Its
 * middle is at 0 0 0 and it faces +z; `a` is from its middle to a corner.
 */
function kitePaper(a, color) {
  const top = new THREE.Color(color), bottom = new THREE.Color('#ffb703'), tail = new THREE.Color('#12924f'), stick = '#6e431c';
  const pieces = [
    { geometry: flat([[-a, 0], [a, 0], [0, a]]), color: (x, y, z, c) => c.copy(top) },
    { geometry: flat([[-a, 0], [0, -a], [a, 0]]), color: (x, y, z, c) => c.copy(bottom) },
    // A round of the other colour in each half, as kites are painted.
    { geometry: new THREE.CircleGeometry(a * 0.16, 24).translate(0, a * 0.42, 0.003), color: (x, y, z, c) => c.copy(bottom) },
    { geometry: new THREE.CircleGeometry(a * 0.16, 24).translate(0, -a * 0.42, 0.003), color: (x, y, z, c) => c.copy(top) },
    // The paper tail: a small triangle at the foot.
    { geometry: flat([[0, -a * 0.86], [-a * 0.2, -a * 1.2], [a * 0.2, -a * 1.2]], 0.002), color: (x, y, z, c) => c.copy(tail) },
    // The straight stick.
    { geometry: new THREE.CylinderGeometry(a * 0.018, a * 0.018, a * 2, 6), matrix: move(0, 0, 0.008), color: stick },
  ];
  // The bowed stick: from the left corner up over the middle to the right corner.
  const bow = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-a, 0, 0.008), new THREE.Vector3(0, a * 1.05, 0.008), new THREE.Vector3(a, 0, 0.008));
  pieces.push({ geometry: new THREE.TubeGeometry(bow, 24, a * 0.016, 6), color: stick });
  return join(pieces);
}

/** The kite's ribbon: a thread hanging from 0 0 0 with two small paper bows on it, `long` metres. */
function kiteRibbon(long, color) {
  const pieces = [{ geometry: new THREE.CylinderGeometry(0.004, 0.004, long, 5).translate(0, -long / 2, 0), color: '#8a5a2b' }];
  const colours = [color, '#ffb703'];
  for (let i = 0; i < 2; i += 1) {
    const y = -long * (0.42 + i * 0.5), w = long * 0.3;
    pieces.push({ geometry: flat([[0, y], [-w, y + w * 0.55], [-w, y - w * 0.55]], 0.001), color: colours[i] });
    pieces.push({ geometry: flat([[0, y], [w, y - w * 0.55], [w, y + w * 0.55]], 0.001), color: colours[i] });
  }
  return join(pieces);
}

AFRAME.registerComponent('trainthing', {
  schema: {
    kind: { type: 'string', default: 'tomato' },
    size: { type: 'number', default: 0.8 },
    color: { type: 'color', default: '#ff3f8e' },
    wide: { type: 'number', default: 0.5 },
    lean: { type: 'number', default: 14 },
    /** The kite: how high over 0 0 0 its middle flies, and how far it leans (degrees). */
    high: { type: 'number', default: 0.6 },
    tilt: { type: 'number', default: 12 },
  },

  init() {
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    this.materials = [];
    const { kind, size } = this.data;
    if (kind === 'kite') this.kite();
    else if (kind === 'bowl') this.bowl();
    else {
      const geometry = kind === 'coconut' ? coconut(size)
        : kind === 'gamla' ? gamla(size)
          : kind === 'bow' ? bow(size)
          : kind === 'easel' ? easel(this.data.wide, size, this.data.lean)
            : kind === 'holder' ? holder(size)
              : tomato(size);
      const rough = kind === 'tomato' ? 0.32 : kind === 'coconut' ? 0.85 : 0.7;
      const mesh = new THREE.Mesh(geometry, this.paint({ vertexColors: true, roughness: rough, metalness: 0, side: kind === 'coconut' ? THREE.FrontSide : THREE.DoubleSide }));
      // What is shown on an easel throws no shadow on its board: that would be a second, dark spoon beside the spoon.
      if (kind === 'easel') mesh.userData.receiveShadow = false;
      this.group.add(mesh);
    }
    this.group.traverse((o) => { if (o.isMesh && o.userData.castShadow !== false) { o.castShadow = true; o.receiveShadow = o.userData.receiveShadow !== false; } });
    this.el.emit('model-loaded', { format: 'built', model: this.group }, false);
  },

  paint(options) {
    const material = new THREE.MeshStandardMaterial(options);
    this.materials.push(material);
    return material;
  },

  /**
   * The kite, flying on its string over 0 0 0, where the string is made
   * fast. It hangs from the point the string is tied to, and swings a little
   * about that point as the wind takes it.
   */
  kite() {
    const { size, high, tilt, color } = this.data;
    const a = size / 2;
    const paper = this.paint({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
    this.flying = new THREE.Group();
    this.flying.position.set(0, high, 0);
    // Leaning back a little into the wind, as a kite lies on the air, and to one side.
    this.lean = new THREE.Group();
    this.lean.rotation.set(-0.08, 0, (tilt * Math.PI) / 180);
    this.lean.add(new THREE.Mesh(kitePaper(a, color), paper));
    this.ribbon = new THREE.Mesh(kiteRibbon(a * 0.34, color), paper);
    this.ribbon.position.set(0, -a * 1.2, 0.001);
    this.lean.add(this.ribbon);
    this.flying.add(this.lean);
    this.group.add(this.flying);
    // The string: one straight thin line from where it is made fast up to the kite, pulled tight.
    this.string = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 1, 5).translate(0, 0.5, 0), this.paint({ color: '#6b4a2e', roughness: 0.9 }));
    this.string.userData.castShadow = false;
    this.group.add(this.string);
    this.up = new THREE.Vector3(0, 1, 0);
    this.to = new THREE.Vector3();
    this.fly(0);
  },

  fly(t) {
    const { high } = this.data;
    // Up and down a little, side to side a little, and turning a little as it goes: slow, as a kite in a light wind.
    this.flying.position.set(Math.sin(t * 0.9) * 0.035, high + Math.sin(t * 1.5) * 0.03, 0);
    this.flying.rotation.z = Math.sin(t * 0.9 + 0.8) * 0.07;
    this.ribbon.rotation.z = Math.sin(t * 2.4) * 0.22 - this.flying.rotation.z;
    this.to.copy(this.flying.position);
    const long = this.to.length();
    this.string.scale.set(1, long, 1);
    this.string.quaternion.setFromUnitVectors(this.up, this.to.normalize());
  },

  /**
   * A round glass bowl of water, `size` metres across, standing on 0 0 0 on
   * a ring: a fish swims in the middle of it (the lesson puts the fish there).
   */
  bowl() {
    const r = this.data.size / 2;
    const open = 0.62; // radians from the top at which the glass ends: its mouth
    const glass = this.paint({ color: '#dff3ff', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    const water = this.paint({ color: '#3fb4ee', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false });
    const solid = this.paint({ vertexColors: true, roughness: 0.4, metalness: 0 });
    const centre = r * 0.98 + 0.03;
    const add = (geometry, material, order) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = centre;
      mesh.renderOrder = order;
      mesh.userData.castShadow = false;
      this.group.add(mesh);
      return mesh;
    };
    // The water fills it to a little under the mouth.
    const level = 0.95;
    add(new THREE.SphereGeometry(r * 0.965, 40, 20, 0, Math.PI * 2, level, Math.PI - level), water, 3);
    add(new THREE.CircleGeometry(Math.sin(level) * r * 0.965, 40).rotateX(-Math.PI / 2).translate(0, Math.cos(level) * r * 0.965, 0), water, 3);
    add(new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, open, Math.PI - open), glass, 4);
    // The lip of the mouth, the ring it stands on, and a few pebbles and a green weed at the bottom.
    const pieces = [
      { geometry: new THREE.TorusGeometry(Math.sin(open) * r, r * 0.035, 8, 40).rotateX(Math.PI / 2), matrix: move(0, Math.cos(open) * r, 0), color: '#bfe6fb' },
      { geometry: new THREE.TorusGeometry(r * 0.42, r * 0.06, 8, 32).rotateX(Math.PI / 2), matrix: move(0, -r * 0.95, 0), color: '#9fd3ee' },
    ];
    const pebbles = ['#f2c078', '#e8a35a', '#f7d9a3', '#d98e4a', '#f2c078', '#f7d9a3', '#e8a35a'];
    pebbles.forEach((color, i) => {
      const ang = (i / pebbles.length) * Math.PI * 2, d = r * (i % 2 ? 0.34 : 0.16);
      pieces.push({ geometry: new THREE.SphereGeometry(r * 0.09, 10, 8), matrix: move(Math.cos(ang) * d, -r * 0.84, Math.sin(ang) * d, { sy: 0.55 }), color });
    });
    for (const [x, tall, leanZ] of [[-0.3, 0.5, 0.2], [-0.2, 0.36, -0.15], [0.34, 0.42, -0.2]]) {
      pieces.push({ geometry: new THREE.SphereGeometry(1, 8, 8), matrix: move(x * r, -r * 0.82 + tall * r * 0.5, -r * 0.1, { rz: leanZ, sx: r * 0.045, sy: tall * r * 0.5, sz: r * 0.02 }), color: '#35a853' });
    }
    add(join(pieces), solid, 1);
  },

  tick() {
    if (this.flying) this.fly(lessonSeconds());
  },

  remove() {
    this.el.removeObject3D('mesh');
    for (const material of this.materials) material.dispose();
  },
});
