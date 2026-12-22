/**
 * The India land: a courtyard of plinths.
 *
 * Three topics stand here — States of India, National Symbols, and the
 * cultures of India — and all three are the same shape of lesson: a thing on
 * a stand, named, one at a time.
 *
 * ## Why a courtyard and not a map
 *
 * A literal outline of India would be the obvious answer and it is not one
 * this file can honestly give: a coastline is not a shape arithmetic can
 * produce, so it needs a texture or a mesh somebody draws. Until that exists,
 * a map plate here would be a rectangle pretending to be a country.
 *
 * A courtyard of plinths is the honest version of the same lesson. It is also
 * the better one for a five-year-old: a tiger on a stand at their own height
 * teaches "this is our national animal" more directly than a marker on a map
 * they cannot read.
 *
 * The plinths are built. What stands on them — a tiger, a peacock, a lotus —
 * is downloaded, and that is the part this land is still waiting for.
 */

import { loadOutlines } from './letter3d.js';
import { sheet, write } from './drawn.js';
import { layStone, roundOff, stoneMaterial } from './stone.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

/** Hang a stone mesh on a builder's entity, in place of the one before. */
function setStone(el, parts, kind) {
  el.getObject3D('mesh')?.geometry.dispose();
  el.setObject3D('mesh', new THREE.Mesh(layStone(mergeParts(parts)), stoneMaterial(kind)));
}

function dropStone(el) {
  el.getObject3D('mesh')?.geometry.dispose();
  el.removeObject3D('mesh');
}

const slab = (w, h, d, x, y, z, color) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z), color });

/**
 * A display pedestal of cut stone: two steps at the foot, a shaft with a
 * sunk panel on each face, and a moulded cap, so it reads as made, not
 * extruded. On the front is a small bronze plate, where a museum puts the
 * name of what stands on top.
 *
 * Its shape is what says "something is shown here". A plain block of this
 * size, nearly as wide as it was tall, was taken for a stone seat.
 *
 * The cap overhangs the shaft by only a few centimetres. A wide overhang
 * threw a shadow down the shaft whose edge showed as a row of saw teeth.
 *
 * Papered as flags, not as walling: a wall's courses on a thing this small
 * are a few heavy lines, and it should read as one or two dressed blocks.
 */
AFRAME.registerComponent('plinth', {
  schema: {
    height: { type: 'number', default: 0.85 },
    width: { type: 'number', default: 0.7 },
    stone: { type: 'color', default: '#e0d6c2' },
    trim: { type: 'color', default: '#c4b08a' },
    /** The name plate on the front. Empty for none. */
    plate: { type: 'string', default: '#7a5a2c' },
  },

  init() { this.build(); },
  update() { this.build(); },

  build() {
    const { height: h, width: w, stone, trim, plate } = this.data;
    const shaft = w * 0.8;
    // From the floor up: two steps, a moulding, the shaft, a moulding, the cap.
    const foot = 0.2, head = 0.15;
    const tall = h - foot - head;
    const middle = foot + tall / 2;

    const parts = [
      slab(w + 0.14, 0.08, w + 0.14, 0, 0.04, 0, trim),
      slab(w, 0.08, w, 0, 0.12, 0, trim),
      slab(shaft + 0.05, 0.04, shaft + 0.05, 0, 0.18, 0, trim),
      slab(shaft, tall, shaft, 0, middle, 0, stone),
      slab(shaft + 0.05, 0.04, shaft + 0.05, 0, h - head + 0.02, 0, trim),
      slab(w, 0.08, w, 0, h - 0.07, 0, trim),
      slab(w - 0.08, 0.03, w - 0.08, 0, h - 0.015, 0, stone),
    ];

    // A raised frame round each face: four thin rails, which is what makes
    // the middle of the face read as a sunk panel.
    const rail = 0.05, proud = 0.012;
    const fw = shaft - 0.09, fh = tall - 0.1;
    for (let face = 0; face < 4; face += 1) {
      const ry = (face * Math.PI) / 2;
      const on = (x, y, bw, bh, color, out = proud) => ({
        geometry: new THREE.BoxGeometry(bw, bh, out),
        matrix: new THREE.Matrix4().makeRotationY(ry).multiply(place(x, y, shaft / 2 + out / 2)),
        color,
      });
      parts.push(on(0, middle + fh / 2 - rail / 2, fw, rail, trim), on(0, middle - fh / 2 + rail / 2, fw, rail, trim));
      parts.push(on(-fw / 2 + rail / 2, middle, rail, fh - rail * 2, trim), on(fw / 2 - rail / 2, middle, rail, fh - rail * 2, trim));
      if (face === 0 && plate) parts.push(on(0, middle + fh * 0.1, fw * 0.62, fh * 0.24, plate, 0.01));
    }

    // The stone's joints are laid out from where a thing stands, and one of
    // them runs through that very spot: down the middle of every face, where
    // it made each pedestal a cupboard with two doors. Papered half a flag
    // along, the joints fall outside the shaft and each face is one stone.
    const HALF_FLAG = 0.45;
    const geometry = mergeParts(parts).translate(HALF_FLAG, 0, HALF_FLAG);
    layStone(geometry).translate(-HALF_FLAG, 0, -HALF_FLAG);
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.setObject3D('mesh', new THREE.Mesh(geometry, stoneMaterial('flags')));
  },

  remove() { dropStone(this.el); },
});

/**
 * The paved floor of the courtyard, with a step up onto it.
 *
 * A step matters more than it sounds: it is what tells a child the plinths are
 * on a platform rather than scattered on open ground, and it gives the land an
 * edge, which a flat plane does not have.
 *
 * The floor is stone flags, not one plain sheet: a floor with joints in it has
 * a size, and the lines running away to the gate show how far the gate is.
 */
AFRAME.registerComponent('courtyard', {
  schema: {
    width: { type: 'number', default: 16 },
    depth: { type: 'number', default: 12 },
    rise: { type: 'number', default: 0.18 },
    steps: { type: 'number', default: 2 },
    paving: { type: 'color', default: '#d6cab2' },
    edge: { type: 'color', default: '#b9a98c' },
  },

  init() { this.build(); },
  update() { this.build(); },

  build() {
    const { width, depth, rise, steps, paving, edge } = this.data;
    const parts = [];

    for (let i = 0; i < steps; i += 1) {
      const inset = i * 0.45;
      parts.push(slab(width - inset * 2, rise, depth - inset * 2, 0, i * rise + rise / 2, 0, i === steps - 1 ? paving : edge));
    }

    setStone(this.el, parts, 'flags');
  },

  remove() { dropStone(this.el); },
});

/**
 * The Ashoka Chakra: the wheel at the centre of the flag. A rim, a hub and
 * twenty-four spokes.
 *
 * It is here because it is the one national symbol that is pure geometry. The
 * tiger, the peacock and the banyan all need a model somebody sculpts; the
 * wheel is a torus and twenty-four rods, and a child has seen it on every
 * flag they have ever looked at. Twenty-four is not a style choice — it is
 * the number on the flag, so it is the number here.
 *
 * With `stand`, it is mounted the way a wheel is shown in a museum: a bronze
 * foot on the pedestal, a post behind the wheel, and an axle from the post
 * through the hub. The wheel turns on the axle; the stand stays still. With
 * no stand, a wheel hanging in the air over a block is a thing floating.
 */
AFRAME.registerComponent('chakra', {
  schema: {
    radius: { type: 'number', default: 0.55 },
    color: { type: 'color', default: '#0b2a6f' },
    /** Slow turn. A wheel that turns reads as a wheel. 0 to hold it still. */
    rpm: { type: 'number', default: 1.5 },
    /** How far below the hub the top of its pedestal is. 0 for a wheel with no stand. */
    stand: { type: 'number', default: 0 },
    bronze: { type: 'color', default: '#8a6a34' },
  },

  init() { this.build(); },
  update() { this.build(); },

  tick(_, delta) {
    if (!this.wheel || !this.data.rpm) return;
    // Only the wheel: the stand it is mounted on stays where it is.
    this.wheel.rotation.z -= (Math.min(delta, 100) / 60000) * this.data.rpm * Math.PI * 2;
  },

  build() {
    const { radius: r, color } = this.data;
    const parts = [
      { geometry: new THREE.TorusGeometry(r, r * 0.075, 6, 36), color },
      { geometry: new THREE.CylinderGeometry(r * 0.16, r * 0.16, r * 0.14, 12), matrix: place(0, 0, 0, { rx: Math.PI / 2 }), color },
    ];

    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2;
      parts.push(rod(
        [Math.cos(a) * r * 0.15, Math.sin(a) * r * 0.15, 0],
        [Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96, 0],
        r * 0.022, color, 4
      ));
      // The small bead between each pair of spokes, at the rim.
      const b = a + Math.PI / 24;
      parts.push({
        geometry: new THREE.IcosahedronGeometry(r * 0.035, 0),
        matrix: place(Math.cos(b) * r * 0.9, Math.sin(b) * r * 0.9, 0),
        color,
      });
    }

    const turned = this.wheel?.rotation.z ?? 0;
    this.drop();
    this.wheel = new THREE.Mesh(mergeParts(parts), flatMaterial());
    this.wheel.rotation.z = turned;
    this.el.setObject3D('mesh', this.wheel);

    const { stand, bronze } = this.data;
    // The room between the pedestal and the lowest point of the rim.
    const gap = stand - r * 1.075;
    if (stand <= 0 || gap < 0.03) return;

    const back = -r * 0.2;
    const foot = gap * 0.5, step = gap * 0.5 - 0.015;
    const post = stand - foot;
    const mount = [
      { geometry: new THREE.BoxGeometry(r * 1.5, foot, r * 0.62), matrix: place(0, -stand + foot / 2, back * 0.4), color: bronze },
      { geometry: new THREE.BoxGeometry(r * 1.1, step, r * 0.42), matrix: place(0, -stand + foot + step / 2, back * 0.4), color: bronze },
      // The post, behind the wheel, thicker at the foot.
      { geometry: new THREE.CylinderGeometry(r * 0.05, r * 0.09, post, 8), matrix: place(0, -stand + foot + post / 2, back), color: bronze },
      { geometry: new THREE.SphereGeometry(r * 0.075, 8, 6), matrix: place(0, 0, back), color: bronze },
      // The axle, from the post through the hub, and its cap in front.
      { geometry: new THREE.CylinderGeometry(r * 0.045, r * 0.045, r * 0.34, 8), matrix: place(0, 0, back / 2 + r * 0.03, { rx: Math.PI / 2 }), color: bronze },
      { geometry: new THREE.CylinderGeometry(r * 0.085, r * 0.085, r * 0.03, 10), matrix: place(0, 0, r * 0.085, { rx: Math.PI / 2 }), color: bronze },
    ];
    this.el.setObject3D('stand', new THREE.Mesh(mergeParts(mount), flatMaterial()));
  },

  drop() {
    for (const name of ['mesh', 'stand']) {
      this.el.getObject3D(name)?.geometry.dispose();
      this.el.removeObject3D(name);
    }
  },

  remove() { this.drop(); },
});

/**
 * India Gate: the war memorial arch at the end of Kartavya Path in New Delhi.
 *
 * Built by arithmetic, to the real one's proportions, because those are what
 * a child will know it by on a banknote or a Republic Day broadcast: half as
 * tall again as it is wide; one tall arch a third of its width; a heavy
 * cornice two thirds of the way up; above that the top stepping in three
 * times to a shallow bowl; and the word INDIA cut under the top, with the
 * years of the war either side of it in Roman numerals.
 *
 * What makes it read as a building and not a model of one is everything that
 * throws a small shadow: the band at the foot of each pier, the band where
 * the arch springs, the raised ring round the arch and its keystone, the row
 * of small blocks under the cornice, the lip on each step of the top. With a
 * low sun each is a dark line, and those lines are the drawing.
 *
 * About 4,500 triangles in one mesh, and one more draw for the lettering.
 */
AFRAME.registerComponent('gateway', {
  schema: {
    width: { type: 'number', default: 7.6 },
    /** To the top of the bowl. */
    height: { type: 'number', default: 11.4 },
    depth: { type: 'number', default: 3.2 },
    stone: { type: 'color', default: '#e2c79c' },
    trim: { type: 'color', default: '#d0b184' },
    /** The red stone it stands on. */
    base: { type: 'color', default: '#b9836a' },
    /** Cut into the band under the top, in capitals. Empty for a plain band. */
    name: { type: 'string', default: 'INDIA' },
    left: { type: 'string', default: 'MCMXIV' },
    right: { type: 'string', default: 'MCMXIX' },
  },

  init() { this.build(); },
  update() { this.build(); },

  build() {
    const { width: W, height: H, depth: D, stone, trim, base } = this.data;
    const parts = [];
    const box = (...args) => parts.push(slab(...args));

    // Levels, bottom to top.
    const foot = H * 0.035;     // the top of the two steps it stands on
    const spring = H * 0.435;   // where the arch starts to curve
    const R = W * 0.165;        // half the opening
    const eave = H * 0.655;     // the underside of the cornice
    const shelf = H * 0.7;      // the top of the cornice
    const pier = W / 2 - R;

    box(W + 1.0, foot / 2, D + 1.0, 0, foot * 0.25, 0, base);
    box(W + 0.5, foot / 2, D + 0.5, 0, foot * 0.75, 0, base);

    // The body: one wall with the arch cut out of it, pushed back to its depth.
    const wall = new THREE.Shape();
    wall.moveTo(-W / 2, foot);
    wall.lineTo(-R, foot);
    wall.lineTo(-R, spring);
    wall.absarc(0, spring, R, Math.PI, 0, true);
    wall.lineTo(R, foot);
    wall.lineTo(W / 2, foot);
    wall.lineTo(W / 2, eave);
    wall.lineTo(-W / 2, eave);
    wall.closePath();
    parts.push({
      geometry: roundOff(new THREE.ExtrudeGeometry(wall, { depth: D, bevelEnabled: false, curveSegments: 28 }), 0, spring, [R]),
      matrix: place(0, 0, -D / 2),
      color: stone,
    });

    // The raised ring round the arch, in two steps, standing a little proud
    // of both faces and lining the opening.
    const ring = (inner, outer, proud) => {
      const band = new THREE.Shape();
      band.moveTo(outer, 0);
      band.absarc(0, 0, outer, 0, Math.PI, false);
      band.lineTo(-inner, 0);
      band.absarc(0, 0, inner, Math.PI, 0, true);
      band.closePath();
      parts.push({
        geometry: roundOff(new THREE.ExtrudeGeometry(band, { depth: D + proud * 2, bevelEnabled: false, curveSegments: 28 }), 0, 0, [inner, outer]),
        matrix: place(0, spring, -D / 2 - proud),
        color: trim,
      });
    };
    ring(R - 0.03, R + W * 0.045, 0.05);
    ring(R + W * 0.045 - 0.01, R + W * 0.062, 0.09);

    // The keystone at the crown: wider at the top than the bottom.
    const kw = W * 0.034, kh = W * 0.09;
    const key = new THREE.Shape();
    key.moveTo(-kw * 0.62, 0);
    key.lineTo(kw * 0.62, 0);
    key.lineTo(kw, kh);
    key.lineTo(-kw, kh);
    key.closePath();
    parts.push({
      geometry: new THREE.ExtrudeGeometry(key, { depth: D + 0.26, bevelEnabled: false }),
      matrix: place(0, spring + R - 0.05, -D / 2 - 0.13),
      color: stone,
    });

    for (const side of [-1, 1]) {
      const x = side * (R + pier / 2);
      // The band at the foot of the pier…
      box(pier + 0.14, H * 0.05, D + 0.14, x, foot + H * 0.025, 0, trim);
      box(pier + 0.2, H * 0.008, D + 0.2, x, foot + H * 0.054, 0, trim);
      // …and the one the arch springs from.
      box(pier + 0.1, H * 0.011, D + 0.1, x, spring - H * 0.0165, 0, trim);
      box(pier + 0.2, H * 0.011, D + 0.2, x, spring - H * 0.0055, 0, trim);
      // A tall shallow panel up the face of the pier, front and back.
      for (const face of [-1, 1]) {
        box(pier * 0.56, (spring - foot) * 0.62, 0.05, x, foot + H * 0.075 + (spring - foot) * 0.36, face * (D / 2 + 0.01), stone);
      }
    }

    // A thin course above the keystone, right across.
    const course = spring + R + W * 0.062 + H * 0.012;
    box(W + 0.1, H * 0.009, D + 0.1, 0, course, 0, trim);

    // The suns on the band under the cornice: a row of small discs.
    const sunY = (course + eave) / 2 + H * 0.002;
    const sunR = Math.min(H * 0.011, (eave - course) * 0.32);
    for (let i = 0; i < 7; i += 1) {
      const x = (i - 3) * (W * 0.135);
      for (const face of [-1, 1]) {
        parts.push({
          geometry: new THREE.CylinderGeometry(sunR, sunR, 0.05, 12),
          matrix: place(x, sunY, face * (D / 2 + 0.012), { rx: Math.PI / 2 }),
          color: trim,
        });
      }
    }

    // The cornice: a bed, a row of small blocks, then two slabs each standing
    // further out than the one below.
    const bed = H * 0.008, tooth = H * 0.012, corona = H * 0.015, crown = H * 0.01;
    box(W + 0.14, bed, D + 0.14, 0, eave + bed / 2, 0, trim);
    box(W + 0.14, tooth, D + 0.14, 0, eave + bed + tooth / 2, 0, stone);
    const pitch = 0.2;
    const toothY = eave + bed + tooth / 2;
    const across = Math.floor((W + 0.14) / pitch);
    for (let i = 0; i < across; i += 1) {
      const x = (i - (across - 1) / 2) * pitch;
      for (const face of [-1, 1]) box(0.1, tooth, 0.1, x, toothY, face * (D / 2 + 0.07 + 0.05), trim);
    }
    const along = Math.floor((D + 0.14) / pitch);
    for (let i = 0; i < along; i += 1) {
      const z = (i - (along - 1) / 2) * pitch;
      for (const face of [-1, 1]) box(0.1, tooth, 0.1, face * (W / 2 + 0.07 + 0.05), toothY, z, trim);
    }
    box(W + 0.62, corona, D + 0.62, 0, eave + bed + tooth + corona / 2, 0, trim);
    box(W + 0.8, crown, D + 0.8, 0, shelf - crown / 2, 0, trim);

    // The top, stepping in three times, each step with a lip.
    const lip = H * 0.006;
    const tiers = [
      { to: H * 0.805, w: W * 0.9, d: D * 0.9 },
      { to: H * 0.872, w: W * 0.74, d: D * 0.8 },
      { to: H * 0.925, w: W * 0.56, d: D * 0.68 },
    ];
    let from = shelf;
    for (const tier of tiers) {
      box(tier.w, tier.to - from - lip, tier.d, 0, (from + tier.to - lip) / 2, 0, stone);
      box(tier.w + 0.1, lip, tier.d + 0.1, 0, tier.to - lip / 2, 0, trim);
      from = tier.to;
    }

    // And the shallow bowl on a low drum. It was made to hold burning oil.
    const r = Math.min(W * 0.15, tiers[2].d * 0.46);
    const profile = [
      [r * 0.86, 0], [r * 0.86, H * 0.022], [r, H * 0.034], [r * 1.03, H * 0.042],
      [r * 0.98, H * 0.049], [r * 0.7, H * 0.062], [r * 0.36, H * 0.071], [0.001, H * 0.075],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    parts.push({ geometry: new THREE.LatheGeometry(profile, 20), matrix: place(0, from, 0), color: stone });

    setStone(this.el, parts, 'ashlar');
    this.letter(W * 0.9, D * 0.9, (shelf + tiers[0].to - lip) / 2, tiers[0].to - lip - shelf);
  },

  /**
   * The words cut into the band under the top.
   *
   * Drawn from the app's own letter outlines, not a font of the device's, so
   * they are the same letters on every headset. Dark, with a pale line under
   * each stroke: a cut in stone is in shadow, and its lower edge catches the
   * light.
   */
  async letter(width, depth, y, tall) {
    const { name, left, right } = this.data;
    this.unletter();
    if (!name && !left && !right) return;

    const asked = `${name}|${left}|${right}|${width}|${y}`;
    this.asked = asked;
    // Without the outlines the band is left plain: the gate is still the gate.
    const font = await loadOutlines().catch(() => null);
    if (!font || this.asked !== asked || !this.el.parentNode) return;

    const { canvas, ctx } = sheet(1024, 128);
    const words = [[left, 0.17, 40], [name, 0.5, 66], [right, 0.83, 40]];
    for (const [shade, drop] of [['rgba(255, 244, 222, 0.55)', 2.5], ['rgba(74, 52, 34, 0.9)', 0]]) {
      ctx.fillStyle = shade;
      for (const [word, x, cap] of words) {
        if (word) write(ctx, font, word, 1024 * x, 64 + drop, cap);
      }
    }

    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;

    const band = tall * 0.62;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(band * 8, band),
      new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    );
    mesh.position.set(0, y, depth / 2 + 0.004);
    mesh.userData.castShadow = false;
    this.el.setObject3D('lettering', mesh);
  },

  unletter() {
    const mesh = this.el.getObject3D('lettering');
    if (!mesh) return;
    mesh.geometry.dispose();
    mesh.material.map.dispose();
    mesh.material.dispose();
    this.el.removeObject3D('lettering');
  },

  remove() {
    this.asked = null;
    this.unletter();
    dropStone(this.el);
  },
});
