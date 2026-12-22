/**
 * The things the second three Hindi poems need that no model gives: written
 * for tools/build/kavitabandar.js, kavitaaloo.js and kavitatitli.js.
 *
 *   shamiana     a wedding tent of striped cloth on bamboo poles, open at the
 *                front, a dhurrie on the floor (बंदर मामा's दावत)
 *   bandarkapde  बंदर मामा's clothes: a loose kurta, striped pyjama, a little
 *                cap and red juttis, each tied to the bone it moves with, on
 *                the monkey object it names
 *   rasgullabowl a katori of rasgullas in syrup; one flies up into a mouth
 *   ouchpuffs    "उई-उई": little puffs of steam and a red flush over a head
 *   kavitakid    a child of the place, and what they do on each step
 *   aloolife     आलू कचालू: the basket of brinjals, Beta Aloo asleep in it,
 *                the brinjal that kicks, and Mummy Aloo; what each does on
 *                each step
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every
 * headset shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { clap, lookAt, namaste, reach, stand, strike, usher, wave } from './people-moves.js';
import { grasp } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/** Showing: the object and everything it hangs from. */
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** One mesh of plain colours. */
function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* -------------------------------------------------------- the shamiana -- */

/**
 * A shamiana: a flat roof of wide red, yellow and green stripes on bamboo
 * poles, a scalloped valance all round its edge, striped walls at the back
 * and sides, the front open; a red dhurrie on the floor. The entity's place
 * is the middle of the floor; the open front faces +z.
 */
AFRAME.registerComponent('shamiana', {
  schema: {
    width: { type: 'number', default: 9 },
    depth: { type: 'number', default: 6 },
    height: { type: 'number', default: 3.3 },
    stripes: { type: 'string', default: '#c8202f #f2b51c #c8202f #1f7a3a' },
  },

  init() {
    const { width: W, depth: D, height: H } = this.data;
    const colours = this.data.stripes.split(/\s+/);
    const parts = [];
    const roof = [];
    // The roof: stripes running front to back, seen from under it.
    const n = Math.round(W / 0.75);
    for (let i = 0; i < n; i += 1) {
      const x = -W / 2 + (i + 0.5) * (W / n);
      roof.push({ geometry: new THREE.BoxGeometry(W / n, 0.03, D), matrix: place(x, H, 0), color: colours[i % colours.length], shade: [0.85, 1] });
    }
    // The valance: a band all round the roof's edge, with scallops hanging from it.
    const band = (x, z, long, ry) => {
      roof.push({ geometry: new THREE.BoxGeometry(long, 0.32, 0.03), matrix: place(x, H - 0.16, z, { ry }), color: '#f2b51c' });
      const k = Math.round(long / 0.45);
      for (let i = 0; i < k; i += 1) {
        const u = -long / 2 + (i + 0.5) * (long / k);
        const cx = x + Math.cos(ry) * u, cz = z - Math.sin(ry) * u;
        roof.push({ geometry: new THREE.CircleGeometry(0.2, 10, Math.PI, Math.PI), matrix: place(cx, H - 0.32, cz, { ry }), color: i % 2 ? '#c8202f' : '#1f7a3a' });
      }
    };
    band(0, D / 2, W, 0);
    band(0, -D / 2, W, 0);
    band(-W / 2, 0, D, Math.PI / 2);
    band(W / 2, 0, D, Math.PI / 2);
    // The walls: upright stripes at the back and down both sides, the front open.
    const wall = (x, z, long, ry) => {
      const k = Math.round(long / 0.6);
      for (let i = 0; i < k; i += 1) {
        const u = -long / 2 + (i + 0.5) * (long / k);
        roof.push({ geometry: new THREE.BoxGeometry(long / k, H, 0.02), matrix: place(x + Math.cos(ry) * u, H / 2, z - Math.sin(ry) * u, { ry }), color: i % 2 ? '#f6e7c8' : '#c8202f', shade: [0.8, 1] });
      }
    };
    wall(0, -D / 2, W, 0);
    wall(-W / 2, 0, D, Math.PI / 2);
    wall(W / 2, 0, D, Math.PI / 2);
    // Bamboo poles at the corners and along the front.
    const poles = [[-W / 2, D / 2], [W / 2, D / 2], [-W / 6, D / 2], [W / 6, D / 2], [-W / 2, -D / 2], [W / 2, -D / 2]];
    for (const [x, z] of poles) parts.push({ geometry: new THREE.CylinderGeometry(0.05, 0.06, H, 8), matrix: place(x, H / 2, z), color: '#b99760' });
    // The dhurrie: deep red with a blue border.
    parts.push({ geometry: new THREE.BoxGeometry(W - 0.4, 0.012, D - 0.4), matrix: place(0, 0.006, 0), color: '#2f4f8f' });
    parts.push({ geometry: new THREE.BoxGeometry(W - 0.9, 0.014, D - 0.9), matrix: place(0, 0.008, 0), color: '#9c2430' });
    const cloth = solid(roof, true);
    const rest = solid(parts, true);
    rest.userData.receiveShadow = true;
    this.el.setObject3D('mesh', cloth);
    this.el.setObject3D('poles', rest);
  },

  remove() { this.el.removeObject3D('mesh'); this.el.removeObject3D('poles'); },
});

/* ---------------------------------------------------- the monkey's clothes -- */

/**
 * बंदर मामा's clothes, each piece tied to a bone of the monkey object `on`
 * (realbandar), so they move as he walks, hops and turns. Every bone of that
 * model runs along its own x, its y points backwards (for the body) and its
 * z to his right; each piece is made standing along y with its front to +z,
 * and turned onto the bone. Sizes and `along` (how far down the bone its
 * middle is) are in the model's own metres (it stands 0.95 m), found by
 * looking; the bone's centimetre scale is undone, the monkey object's size kept.
 */
const KAPDE = {
  // The kurta: a loose cream tube from the chest to below the hips, a gold collar and hem, buttons down the front.
  kurta: { bone: 'b_Spine01_018', along: 0.1, make: () => [
    { geometry: new THREE.CylinderGeometry(0.1, 0.135, 0.36, 18, 1, true), matrix: place(0, 0, 0, { sz: 0.85 }), color: '#f4e3b5', shade: [0.8, 1.05] },
    { geometry: new THREE.TorusGeometry(0.1, 0.012, 6, 18), matrix: place(0, 0.18, 0, { rx: Math.PI / 2, sz: 0.85 }), color: '#c58a1e' },
    { geometry: new THREE.CylinderGeometry(0.137, 0.137, 0.025, 18, 1, true), matrix: place(0, -0.168, 0, { sz: 0.85 }), color: '#c58a1e' },
    ...[0.12, 0.07, 0.02].map((y) => ({ geometry: new THREE.SphereGeometry(0.011, 6, 4), matrix: place(0, y, 0.095), color: '#8a5a12' })),
  ] },
  sleeveR: { bone: 'b_Right_UpperArm_025', along: 0.05, make: () => [{ geometry: new THREE.CylinderGeometry(0.042, 0.05, 0.11, 10, 1, true), color: '#f4e3b5' }] },
  sleeveL: { bone: 'b_Left_UpperArm_030', along: 0.05, make: () => [{ geometry: new THREE.CylinderGeometry(0.042, 0.05, 0.11, 10, 1, true), color: '#f4e3b5' }] },
  // The pyjama: wide white legs with thin blue stripes.
  legR: { bone: 'b_Right_Leg01_07', along: 0.07, make: () => pyjamaLeg(0.16, 0.055) },
  legL: { bone: 'b_Left_Leg01_03', along: 0.07, make: () => pyjamaLeg(0.16, 0.055) },
  shinR: { bone: 'b_Right_Leg02_08', along: 0.08, make: () => pyjamaLeg(0.17, 0.047) },
  shinL: { bone: 'b_Left_Leg02_04', along: 0.08, make: () => pyjamaLeg(0.17, 0.047) },
  // A little round cap, red with a gold band.
  topi: { bone: 'b_Head_022', along: 0.2, make: () => [
    { geometry: new THREE.CylinderGeometry(0.07, 0.08, 0.07, 18), color: '#c41f3a' },
    { geometry: new THREE.CylinderGeometry(0.082, 0.082, 0.018, 18, 1, true), matrix: place(0, -0.028, 0), color: '#f0c537' },
    { geometry: new THREE.SphereGeometry(0.014, 8, 6), matrix: place(0, 0.042, 0), color: '#f0c537' },
  ] },
  // Red juttis with turned-up toes, lying along the foot.
  footR: { bone: 'b_Right_Foot01_09', along: 0.05, make: () => jutti() },
  footL: { bone: 'b_Left_Foot01_05', along: 0.05, make: () => jutti() },
};

function pyjamaLeg(long, r) {
  const parts = [{ geometry: new THREE.CylinderGeometry(r, r * 1.08, long, 12, 1, true), color: '#f7f7f2', shade: [0.85, 1] }];
  for (let i = 0; i < 3; i += 1) parts.push({ geometry: new THREE.CylinderGeometry(r * 1.04, r * 1.04, 0.008, 12, 1, true), matrix: place(0, -long / 2 + (i + 0.5) * (long / 3), 0), color: '#3a62b0' });
  return parts;
}
function jutti() {
  return [
    { geometry: new THREE.SphereGeometry(0.04, 12, 8), matrix: place(0, 0, 0, { sx: 0.8, sy: 1.8, sz: 0.55 }), color: '#b8162a' },
    { geometry: new THREE.ConeGeometry(0.015, 0.04, 8), matrix: place(0, 0.08, 0.012, { rx: 0.9 }), color: '#f0c537' },
  ];
}

/** Turns a piece made along y, front +z, onto a bone that runs along x with its back +y. */
const ONTO_BONE = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0));

AFRAME.registerComponent('bandarkapde', {
  schema: { on: { type: 'string', default: '' } },

  init() {
    this.pieces = [];
    this.attach = this.attach.bind(this);
    this.attach();
  },

  attach() {
    if (this.left) return;
    const target = this.data.on && document.getElementById(this.data.on);
    const bones = {};
    target?.object3D.traverse((o) => { if (o.isBone) bones[o.name] = o; });
    if (!bones.b_Head_022) { setTimeout(this.attach, 250); return; }
    const s = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(), own = new THREE.Vector3();
    target.object3D.updateWorldMatrix(true, true);
    target.object3D.matrixWorld.decompose(p, q, own);
    for (const piece of Object.values(KAPDE)) {
      const bone = bones[piece.bone];
      if (!bone) continue;
      const mesh = solid(piece.make(), true);
      mesh.applyMatrix4(ONTO_BONE);
      mesh.position.set(piece.along, 0, 0);
      // Undo the bone's own scale (the model's centimetres), keep the monkey object's size.
      bone.matrixWorld.decompose(p, q, s);
      const holder = new THREE.Group();
      holder.scale.setScalar(own.x / s.x);
      holder.add(mesh);
      bone.add(holder);
      this.pieces.push(holder);
    }
  },

  remove() {
    this.left = true;
    this.pieces.forEach((h) => h.parent?.remove(h));
  },
});

/* ------------------------------------------------------ the rasgullas -- */

/**
 * A steel katori of rasgullas in syrup. At `flyAt` seconds into the step one
 * rasgulla jumps out and flies in an arc to `to` (a place on the land: his
 * mouth) and is gone. `eaten` leaves that one out from the start.
 */
AFRAME.registerComponent('rasgullabowl', {
  schema: {
    flyAt: { type: 'number', default: -1 },
    to: { type: 'vec3', default: { x: 0, y: 1, z: 0 } },
    eaten: { type: 'boolean', default: false },
  },

  init() {
    const root = new THREE.Group();
    root.add(solid([
      { geometry: new THREE.CylinderGeometry(0.13, 0.09, 0.08, 28, 1, true), matrix: place(0, 0.04, 0), color: '#c9ccd0', shade: [0.8, 1.1] },
      { geometry: new THREE.CylinderGeometry(0.09, 0.09, 0.01, 28), matrix: place(0, 0.005, 0), color: '#b8bcc2' },
      { geometry: new THREE.TorusGeometry(0.13, 0.006, 6, 28), matrix: place(0, 0.08, 0, { rx: Math.PI / 2 }), color: '#e2e5e9' },
      // The syrup.
      { geometry: new THREE.CircleGeometry(0.118, 28), matrix: place(0, 0.062, 0, { rx: -Math.PI / 2 }), color: '#f1dca0' },
    ]));
    const ball = () => solid([{ geometry: new THREE.SphereGeometry(0.036, 14, 10), color: '#fbf5e6', shade: [0.85, 1.02] }]);
    [[-0.045, -0.03], [0.045, -0.035], [0, 0.045], [0.06, 0.04]].forEach(([x, z]) => {
      const b = ball(); b.position.set(x, 0.075, z); root.add(b);
    });
    this.flier = ball();
    this.flier.position.set(-0.05, 0.08, 0.04);
    root.add(this.flier);
    this.el.setObject3D('mesh', root);
  },

  tick() {
    if (!showing(this.el)) return;
    const { flyAt, to, eaten } = this.data;
    const f = this.flier;
    if (eaten) { f.visible = false; return; }
    const t = stepSeconds();
    if (flyAt < 0 || t < flyAt) { f.visible = true; f.position.set(-0.05, 0.08, 0.04); return; }
    const k = (t - flyAt) / 0.9;
    f.visible = k < 1;
    if (!f.visible) return;
    const here = this.el.object3D.position;
    const tx = to.x - here.x, ty = to.y - here.y, tz = to.z - here.z;
    const u = smooth(k);
    f.position.set(-0.05 + (tx + 0.05) * u, 0.08 + (ty - 0.08) * u + 0.45 * Math.sin(Math.PI * u), 0.04 + (tz - 0.04) * u);
    f.scale.setScalar(1.6 * (1 - 0.6 * smooth((k - 0.75) / 0.25)));
  },

  remove() { this.el.removeObject3D('mesh'); },
});

/* ---------------------------------------------------------- उई-उई -- */

/**
 * Puffs of steam over a hot mouth, from `from` seconds into the step: they
 * rise over the bone `bone` of the object `on` and fade.
 */
AFRAME.registerComponent('ouchpuffs', {
  schema: {
    on: { type: 'string', default: '' },
    bone: { type: 'string', default: 'b_Head_022' },
    from: { type: 'number', default: 0 },
    to: { type: 'number', default: 99 },
  },

  init() {
    this.puffs = [];
    const group = new THREE.Group();
    for (let i = 0; i < 6; i += 1) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
      puff.userData.castShadow = false;
      group.add(puff);
      this.puffs.push(puff);
    }
    this.el.setObject3D('mesh', group);
    this.head = new THREE.Vector3();
  },

  tick() {
    if (!showing(this.el)) return;
    if (!this.bone) {
      const target = this.data.on && document.getElementById(this.data.on);
      target?.object3D.traverse((o) => { if (o.name === this.data.bone) this.bone = o; });
      if (!this.bone) return;
    }
    const t = stepSeconds();
    const on = during(t, this.data.from, this.data.to, 0.3);
    this.bone.getWorldPosition(this.head);
    this.el.object3D.parent.worldToLocal(this.head);
    const here = this.el.object3D.position;
    this.puffs.forEach((puff, i) => {
      const k = (t * 0.9 + i / this.puffs.length) % 1;
      const side = i % 2 ? 1 : -1;
      puff.position.set(this.head.x - here.x + side * (0.06 + 0.1 * k), this.head.y - here.y + 0.12 + 0.5 * k, this.head.z - here.z + 0.03 * Math.sin(i));
      puff.scale.setScalar(0.5 + 1.6 * k);
      puff.material.opacity = on * 0.55 * Math.sin(Math.PI * k);
    });
  },

  remove() { this.el.removeObject3D('mesh'); },
});

/* ---------------------------------------------------- a child of the place -- */

/**
 * A child of the place, and what they do on each step: `acts` in step order
 * (hello, wave, clap, namaste, usher, offer, laugh, point, reach, look,
 * cheeks); `looks` is where they look on each step, "x z" on the land, `;`
 * between.
 */
AFRAME.registerComponent('kavitakid', {
  schema: {
    acts: { type: 'string', default: '' },
    looks: { type: 'string', default: '' },
    facing: { type: 'number', default: 0 },
    kind: { type: 'string', default: 'girl' },
    height: { type: 'number', default: 1.08 },
    top: { type: 'color', default: '#f07ab0' },
    bottom: { type: 'color', default: '#6b3fa0' },
    tone: { type: 'int', default: 2 },
    seed: { type: 'int', default: 3 },
  },

  init() {
    this.root = new THREE.Group();
    this.el.setObject3D('people', this.root);
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.looks = this.data.looks.split(';').map((s) => s.trim().split(/\s+/).map(Number));
    const { kind, height, tone, top, bottom } = this.data;
    fetchModels(this.el.sceneEl, [kind]).then((models) => {
      if (this.left) return;
      this.kid = person(models, { kind, height, tone, own: { top, bottom } }, true);
      this.kid.mesh.rotation.y = this.data.facing * Math.PI / 180;
      this.root.add(this.kid.mesh);
    });
  },

  tick() {
    if (!this.kid || !showing(this.el)) return;
    const n = Math.max(0, stepNumber() - 1);
    const act = this.acts[n] ?? 'wave';
    const [lx, lz] = this.looks[n] ?? [0, 3];
    const t = stepSeconds(), T = lessonSeconds();
    const g = this.kid, p = g.pose, { h } = g.size;
    const here = this.el.object3D.position, f = g.mesh.rotation.y;

    stand(g, p, T, this.data.seed);
    const dx = lx - here.x, dz = lz - here.z;
    switch (act) {
      case 'hello': case 'wave': wave(g, p, T, during(t, 0.5, 99)); break;
      case 'clap': clap(g, p, T, during(t, 0.6, 99)); break;
      case 'namaste': namaste(g, p, during(t, 0.4, 99)); break;
      case 'usher': usher(g, p, during(t, 0.4, 99)); break;
      case 'reach': reach(g, p, T, during(t, 0.4, 99)); break;
      case 'point': reach(g, p, T, during(t, 0.4, 99), -1); break;
      case 'offer':
        // Both hands out in front, palms up: "have some!"
        for (const s of [1, -1]) grasp(g, p, s, s * h * 0.09, -h * 0.17, h * 0.27, during(t, 0.4, 99), 0.5);
        break;
      case 'laugh': {
        // Hands to her cheeks, then a clap.
        const k = during(t, 0.3, 2.4);
        for (const s of [1, -1]) grasp(g, p, s, s * h * 0.07, h * 0.18, h * 0.1, k, 0.9);
        clap(g, p, T, during(t, 2.6, 99));
        break;
      }
      case 'cheeks':
        for (const s of [1, -1]) grasp(g, p, s, s * h * 0.07, h * 0.18, h * 0.1, during(t, 0.3, 99), 0.9);
        break;
      default: break;
    }
    lookAt(p, dx * Math.cos(f) - dz * Math.sin(f), dx * Math.sin(f) + dz * Math.cos(f), 1.2, 1);
    strike(g, p);
  },

  remove() {
    this.left = true;
    this.kid?.free();
    this.el.removeObject3D('people');
  },
});

/* --------------------------------------------------------- आलू कचालू -- */

/** A face's pieces, each its own mesh so it can be shown or hidden: open eyes, shut eyes, and three mouths. */
function face(r, { bindi = false } = {}) {
  const f = {};
  const z = r * 0.93;
  const eyeY = r * 0.22, eyeX = r * 0.3;
  f.open = solid([
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.SphereGeometry(r * 0.17, 14, 10), matrix: place(s * eyeX, eyeY, z - r * 0.05, { sz: 0.6 }), color: '#ffffff' },
      { geometry: new THREE.SphereGeometry(r * 0.09, 12, 8), matrix: place(s * eyeX, eyeY - r * 0.02, z + r * 0.04, { sz: 0.6 }), color: '#1c1410' },
      { geometry: new THREE.SphereGeometry(r * 0.03, 8, 6), matrix: place(s * eyeX + r * 0.03, eyeY + r * 0.02, z + r * 0.08), color: '#ffffff' },
    ]),
  ], false);
  f.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(r * 0.12, r * 0.022, 6, 14, Math.PI), matrix: place(s * eyeX, eyeY + r * 0.02, z, { rz: Math.PI }), color: '#3a2414' })), false);
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.22, r * 0.03, 6, 18, Math.PI), matrix: place(0, -r * 0.12, z, { rz: Math.PI }), color: '#6a2a1a' }], false);
  f.cry = solid([
    { geometry: new THREE.SphereGeometry(r * 0.14, 14, 10), matrix: place(0, -r * 0.28, z - r * 0.06, { sx: 1.2, sy: 0.8, sz: 0.4 }), color: '#4a1410' },
    ...[-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(r * 0.1, r * 0.02, 6, 12, Math.PI * 0.7), matrix: place(s * eyeX, eyeY + r * 0.2, z - r * 0.02, { rz: s > 0 ? 0.3 : 0.6 }), color: '#3a2414' })),
  ], false);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.26, 18, Math.PI, Math.PI), matrix: place(0, -r * 0.1, z + r * 0.02), color: '#4a1410' },
    { geometry: new THREE.CircleGeometry(r * 0.14, 14, Math.PI, Math.PI), matrix: place(0, -r * 0.27, z + r * 0.03, { sy: 0.5 }), color: '#e0606a' },
  ], false);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.09, 10, 8), matrix: place(s * r * 0.5, -r * 0.08, z - r * 0.12, { sz: 0.4 }), color: '#e8907a' })), false);
  if (bindi) f.bindi = solid([{ geometry: new THREE.SphereGeometry(r * 0.05, 10, 8), matrix: place(0, r * 0.5, z - r * 0.1, { sz: 0.5 }), color: '#d0102a' }], false);
  return f;
}

/** A potato person: a lumpy brown body with a face, little arms and feet. `r` is its half-width. */
function potato(r, seed, { bindi = false, cloth } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  let k = seed;
  const random = () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
  const parts = [{ geometry: new THREE.SphereGeometry(r, 28, 20), matrix: place(0, 0, 0, { sx: 1, sy: 1.22, sz: 0.88 }), color: '#c79a5c', shade: [0.72, 1.08], lumpy: 0.09 }];
  // The little dark eyes a potato has.
  for (let i = 0; i < 9; i += 1) {
    const a = random() * Math.PI * 2, b = (random() - 0.5) * 2.2;
    const x = Math.cos(a) * Math.cos(b) * r, y = Math.sin(b) * r * 1.2, z = Math.sin(a) * Math.cos(b) * r * 0.86;
    if (z > r * 0.35 && Math.abs(y) < r * 0.6) continue; // not on the face
    parts.push({ geometry: new THREE.SphereGeometry(r * 0.05, 6, 4), matrix: place(x, y, z), color: '#7a5530' });
  }
  if (cloth) {
    // Mummy's sari: a band across her middle and one over her shoulder.
    parts.push({ geometry: new THREE.CylinderGeometry(r * 1.0, r * 1.02, r * 0.4, 24, 1, true), matrix: place(0, -r * 0.55, 0, { sz: 0.9 }), color: cloth });
    parts.push({ geometry: new THREE.TorusGeometry(r * 0.98, r * 0.08, 6, 24, Math.PI * 0.9), matrix: place(0, 0, 0, { rz: -0.9, sy: 1.2, sz: 0.9 }), color: cloth });
  }
  const skin = solid(parts, true);
  body.add(skin);
  const f = face(r, { bindi });
  Object.values(f).forEach((m) => body.add(m));
  // Arms: one at each side, turning at the shoulder.
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * r * 0.95, -r * 0.05, 0);
    const arm = solid([
      { geometry: new THREE.CapsuleGeometry(r * 0.08, r * 0.45, 4, 8), matrix: place(0, -r * 0.3, 0), color: '#b8884c' },
      { geometry: new THREE.SphereGeometry(r * 0.12, 10, 8), matrix: place(0, -r * 0.6, 0), color: '#c79a5c' },
    ]);
    shoulder.add(arm);
    shoulder.rotation.z = s * 0.35;
    body.add(shoulder);
    return shoulder;
  });
  const feet = solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.16, 12, 8), matrix: place(s * r * 0.4, -r * 1.2, r * 0.12, { sy: 0.6, sz: 1.3 }), color: '#a87840' })));
  body.add(feet);
  body.position.y = r * 1.28;
  return { group: g, body, face: f, arms, feet, r };
}

/** A brinjal lying down: a long purple shape and its green cap, its length along x. */
function brinjal(long) {
  return solid([
    { geometry: new THREE.SphereGeometry(long * 0.28, 18, 12), matrix: place(0, 0, 0, { sx: 1.75, sy: 1, sz: 1 }), color: '#4b1d5e', shade: [0.6, 1.15] },
    { geometry: new THREE.SphereGeometry(long * 0.24, 14, 10), matrix: place(long * 0.18, long * 0.02, 0, { sx: 1.2 }), color: '#4b1d5e', shade: [0.6, 1.15] },
    { geometry: new THREE.ConeGeometry(long * 0.17, long * 0.16, 7), matrix: place(-long * 0.46, 0, 0, { rz: Math.PI / 2 }), color: '#4f7f2a' },
    { geometry: new THREE.CylinderGeometry(long * 0.03, long * 0.04, long * 0.16, 6), matrix: place(-long * 0.6, 0, 0, { rz: Math.PI / 2 }), color: '#5d8a32' },
  ]);
}

/** A big wicker basket, open at the top, `r` across its mouth. */
function basket(r, h) {
  const parts = [
    { geometry: new THREE.CylinderGeometry(r, r * 0.78, h, 28, 1, true), matrix: place(0, h / 2, 0), color: '#b88a4a', shade: [0.6, 1.05] },
    { geometry: new THREE.CylinderGeometry(r * 0.78, r * 0.78, 0.02, 28), matrix: place(0, 0.01, 0), color: '#8a6232' },
    { geometry: new THREE.TorusGeometry(r, r * 0.05, 8, 28), matrix: place(0, h, 0, { rx: Math.PI / 2 }), color: '#8a6232' },
  ];
  for (let i = 1; i < 4; i += 1) {
    const y = (h * i) / 4, rr = r * 0.78 + (r - r * 0.78) * (i / 4);
    parts.push({ geometry: new THREE.TorusGeometry(rr + 0.004, r * 0.018, 5, 28), matrix: place(0, y, 0, { rx: Math.PI / 2 }), color: '#9a7038' });
  }
  return solid(parts);
}

/** "Z" letters, for sleep. */
function zzz() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 6; ctx.strokeStyle = '#1f3a7a'; ctx.strokeText('Z', 32, 34);
  ctx.fillStyle = '#ffffff'; ctx.fillText('Z', 32, 34);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/**
 * आलू कचालू, on the top of a crate (the entity's place): the basket of
 * brinjals on the left with Beta Aloo in it, Mummy Aloo on the right. `acts`
 * in step order:
 *   hello    Mummy waves; Beta sleeps
 *   search   Mummy looks this way and that, a hand over her eyes; Beta sleeps
 *   sleep    Beta sleeps, breathing, the Zs rising over him
 *   kick     the brinjal beside him kicks; he flies out onto the crate and cries
 *   love     Mummy comes and hugs him; he stops crying and laughs
 *   happy    both bounce and laugh
 *   bye      both wave
 */
AFRAME.registerComponent('aloolife', {
  schema: { acts: { type: 'string', default: '' }, crate: { type: 'number', default: 0.55 } },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    // Where things are on the crate top, in metres from its middle.
    this.BASKET = { x: -0.42, z: 0 };
    this.OUT = { x: 0.12, z: 0.12 };
    this.MUM = { x: 0.68, z: 0 };
    this.HUG = { x: 0.42, z: 0.12 };

    // The crate they are on: wooden slats, as tall as `crate`, its top the entity's place.
    const H = this.data.crate, crate = [];
    for (let i = 0; i < 5; i += 1) crate.push({ geometry: new THREE.BoxGeometry(2.0, H / 5 - 0.02, 0.03), matrix: place(0, -H + (i + 0.5) * (H / 5), 0.55), color: i % 2 ? '#a77a48' : '#b98a54', shade: [0.8, 1] });
    crate.push({ geometry: new THREE.BoxGeometry(2.0, 0.04, 1.12), matrix: place(0, -0.02, 0), color: '#c49a62' });
    crate.push({ geometry: new THREE.BoxGeometry(1.96, H - 0.04, 1.08), matrix: place(0, -H / 2 - 0.02, 0), color: '#8e6638' });
    for (const x of [-0.98, 0.98]) crate.push({ geometry: new THREE.BoxGeometry(0.06, H, 0.06), matrix: place(x, -H / 2, 0.56), color: '#6e4a24' });
    const box = solid(crate, true);
    box.userData.receiveShadow = true;
    root.add(box);

    const b = basket(0.5, 0.3);
    b.position.set(this.BASKET.x, 0, this.BASKET.z);
    root.add(b);
    // The brinjals heaped in it, and the one that kicks.
    [[-0.2, 0.22, -0.18, 0.4, 0.2], [0.18, 0.24, -0.2, -0.5, -0.1], [-0.25, 0.2, 0.14, 2.6, 0.1], [0.05, 0.3, -0.05, 1.4, 0.3]].forEach(([x, y, z, ry, rz]) => {
      const e = brinjal(0.42);
      e.position.set(this.BASKET.x + x, y, this.BASKET.z + z);
      e.rotation.set(0, ry, rz);
      root.add(e);
    });
    this.kicker = new THREE.Group();
    const kick = brinjal(0.45);
    kick.position.x = 0.2; // turns about its cap end
    this.kicker.add(kick);
    this.kicker.position.set(this.BASKET.x - 0.3, 0.27, this.BASKET.z + 0.12);
    this.kicker.rotation.y = 0.3;
    root.add(this.kicker);

    this.beta = potato(0.16, 11);
    this.mummy = potato(0.24, 29, { bindi: true, cloth: '#d6336c' });
    root.add(this.beta.group, this.mummy.group);

    const map = zzz();
    this.zs = [0, 1, 2].map(() => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
      s.userData.castShadow = false;
      root.add(s);
      return s;
    });
    this.tears = [0, 1, 2, 3].map(() => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshStandardMaterial({ color: '#7fc8ff', transparent: true, opacity: 0.9 }));
      d.scale.set(1, 1.5, 1);
      d.userData.castShadow = false;
      root.add(d);
      return d;
    });
    this.hearts = [0, 1, 2].map(() => {
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.04); shape.bezierCurveTo(-0.06, 0.01, -0.035, 0.06, 0, 0.03); shape.bezierCurveTo(0.035, 0.06, 0.06, 0.01, 0, -0.04);
      const h = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: '#ff4f7a', transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      h.userData.castShadow = false;
      root.add(h);
      return h;
    });
  },

  /** Show one face: eyes open or shut, and which mouth. */
  look(who, eyes, mouth) {
    const f = who.face;
    f.open.visible = eyes === 'open';
    f.shut.visible = eyes === 'shut';
    for (const m of ['smile', 'cry', 'laugh']) f[m].visible = m === mouth;
    f.cheeks.visible = mouth !== 'cry';
  },

  tick() {
    if (!showing(this.el)) return;
    const act = this.acts[Math.max(0, stepNumber() - 1)] ?? 'hello';
    const t = stepSeconds(), T = lessonSeconds();
    const { beta, mummy, BASKET, OUT, MUM, HUG } = this;
    const inBasket = (y = 0.12) => { beta.group.position.set(BASKET.x + 0.05, y, BASKET.z + 0.08); beta.group.rotation.set(0, 0, 0); };
    const rest = (who) => { who.body.rotation.set(0, 0, 0); who.body.scale.set(1, 1, 1); who.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.35); }); };
    rest(beta); rest(mummy);
    mummy.group.position.set(MUM.x, 0, MUM.z); mummy.group.rotation.set(0, -0.2, 0);
    this.kicker.rotation.z = 0;
    this.zs.forEach((z) => { z.visible = false; });
    this.tears.forEach((d) => { d.visible = false; });
    this.hearts.forEach((h) => { h.visible = false; });
    const sleeping = () => {
      inBasket();
      beta.group.rotation.z = 0.5; // lying back against the brinjals
      beta.body.scale.set(1 + 0.03 * Math.sin(T * 2.2), 1 + 0.04 * Math.sin(T * 2.2), 1);
      this.look(beta, 'shut', 'smile');
      this.zs.forEach((z, i) => {
        const k = (T * 0.35 + i / 3) % 1;
        z.visible = true;
        z.position.set(BASKET.x - 0.05 - 0.3 * k, 0.45 + 0.4 * k, BASKET.z + 0.1);
        z.scale.setScalar(0.07 + 0.12 * k);
        z.material.opacity = Math.sin(Math.PI * k);
      });
    };
    const waveArm = (who, s, much) => { const a = who.arms[s > 0 ? 1 : 0]; a.rotation.z = s * (0.35 + much * (2.2 + 0.35 * Math.sin(T * 7))); };
    const bounce = (who, phase = 0, high = 0.06) => { who.group.position.y += high * Math.abs(Math.sin(T * 4 + phase)); };

    switch (act) {
      case 'hello':
        sleeping();
        this.look(mummy, 'open', 'smile');
        waveArm(mummy, 1, during(t, 0.4, 99));
        break;
      case 'search': {
        sleeping();
        this.look(mummy, 'open', 'smile');
        // A hand over her eyes, turning this way and that.
        mummy.arms[1].rotation.set(-0.6, 0, 2.3);
        mummy.group.rotation.y = -0.2 + 0.7 * Math.sin(t * 1.3);
        break;
      }
      case 'sleep':
        sleeping();
        this.look(mummy, 'open', 'smile');
        mummy.group.rotation.y = -0.55;
        mummy.arms[0].rotation.z = -1.4; // pointing at the basket
        break;
      case 'kick': {
        const at = 1.6;
        // The brinjal swings out and bumps him.
        const swing = during(t, at - 0.5, at + 0.4, 0.3);
        this.kicker.rotation.y = 0.3 - 0.9 * swing;
        this.kicker.rotation.z = 0.25 * swing;
        const fly = clamp01((t - at) / 0.8);
        if (t < at) { sleeping(); }
        else {
          const u = smooth(fly);
          const x = BASKET.x + 0.05 + (OUT.x - BASKET.x - 0.05) * u;
          const z = BASKET.z + 0.08 + (OUT.z - BASKET.z - 0.08) * u;
          beta.group.position.set(x, 0.12 * (1 - u) + 0.45 * Math.sin(Math.PI * u), z);
          beta.group.rotation.set(0, 0, 0.5 * (1 - u) - Math.PI * 2 * u);
          this.look(beta, fly < 1 ? 'open' : 'shut', 'cry');
          if (fly >= 1) {
            // Crying: shaking, tears dropping.
            beta.body.rotation.z = 0.06 * Math.sin(T * 14);
            this.tears.forEach((d, i) => {
              const k = (T * 0.9 + i / 4) % 1;
              d.visible = true;
              d.position.set(OUT.x + (i % 2 ? 0.07 : -0.07), 0.25 - 0.25 * k, OUT.z + 0.14);
            });
          }
        }
        this.look(mummy, 'open', t > at + 1 ? 'cry' : 'smile');
        mummy.group.rotation.y = -0.5;
        break;
      }
      case 'love': {
        // Beta still crying at first; Mummy comes to him and hugs him; he laughs.
        beta.group.position.set(OUT.x, 0, OUT.z);
        const come = smooth(t / 1.6);
        mummy.group.position.set(MUM.x + (HUG.x - MUM.x) * come, 0, MUM.z + (HUG.z - MUM.z) * come);
        mummy.group.rotation.y = -0.9 * come;
        bounce(mummy, 0, 0.03 * (1 - come));
        const hug = during(t, 1.6, 4.4, 0.4);
        mummy.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.35 + 1.1 * hug); a.rotation.x = -0.9 * hug; });
        mummy.body.rotation.z = 0.2 * hug;
        const happy = t > 3.2;
        this.look(beta, happy ? 'shut' : 'open', happy ? 'laugh' : 'cry');
        this.look(mummy, hug > 0.5 ? 'shut' : 'open', 'smile');
        if (!happy) {
          beta.body.rotation.z = 0.06 * Math.sin(T * 14);
          this.tears.forEach((d, i) => { const k = (T * 0.9 + i / 4) % 1; d.visible = t < 2.4; d.position.set(OUT.x + (i % 2 ? 0.07 : -0.07), 0.25 - 0.25 * k, OUT.z + 0.14); });
        } else {
          bounce(beta, 0, 0.08);
          beta.body.rotation.z = 0.12 * Math.sin(T * 8);
        }
        this.hearts.forEach((h, i) => {
          const k = ((t - 1.8) * 0.5 + i / 3) % 1;
          h.visible = t > 1.8;
          h.position.set((OUT.x + HUG.x) / 2 + 0.1 * Math.sin(i * 2 + t), 0.5 + 0.5 * k, OUT.z + 0.1);
          h.scale.setScalar(0.8 + 0.8 * k);
          h.material.opacity = Math.sin(Math.PI * k);
        });
        break;
      }
      case 'happy':
        beta.group.position.set(OUT.x, 0, OUT.z);
        mummy.group.position.set(HUG.x + 0.12, 0, HUG.z); mummy.group.rotation.y = -0.3;
        this.look(beta, 'shut', 'laugh'); this.look(mummy, 'open', 'laugh');
        bounce(beta, 0, 0.08); bounce(mummy, 1.2, 0.05);
        waveArm(beta, -1, 0.6); waveArm(mummy, 1, 0.6);
        break;
      case 'bye':
      default:
        beta.group.position.set(OUT.x, 0, OUT.z);
        mummy.group.position.set(HUG.x + 0.12, 0, HUG.z); mummy.group.rotation.y = -0.2;
        this.look(beta, 'open', 'smile'); this.look(mummy, 'open', 'smile');
        waveArm(beta, -1, during(t, 0.3, 99)); waveArm(mummy, 1, during(t, 0.6, 99));
        break;
    }
    if (act === 'hello' || act === 'search' || act === 'sleep') this.look(mummy, 'open', 'smile');
  },

  remove() { this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------- the mandi -- */

/**
 * A mandi shed: a roof of corrugated tin on steel posts, open all round, a
 * concrete floor under it. The entity's place is the middle of the floor.
 */
AFRAME.registerComponent('mandished', {
  schema: {
    width: { type: 'number', default: 14 },
    depth: { type: 'number', default: 9 },
    height: { type: 'number', default: 4.2 },
    bays: { type: 'int', default: 4 },
  },

  init() {
    const { width: W, depth: D, height: H, bays } = this.data;
    const roof = [], frame = [];
    // The roof: ridges of tin across it, a little higher at the back.
    const n = Math.round(W / 0.13);
    for (let i = 0; i < n; i += 1) {
      const x = -W / 2 + (i + 0.5) * (W / n);
      roof.push({ geometry: new THREE.CylinderGeometry(0.07, 0.07, D + 0.6, 6, 1, true, 0, Math.PI), matrix: place(x, H + 0.15, 0, { rx: Math.PI / 2 - 0.06 }), color: i % 9 === 4 ? '#8c6f5a' : '#a9b0b3', shade: [0.75, 1.05] });
    }
    // Posts, and the beams under the roof.
    for (let i = 0; i <= bays; i += 1) {
      const x = -W / 2 + (i * W) / bays;
      for (const z of [-D / 2, D / 2]) frame.push({ geometry: new THREE.BoxGeometry(0.16, H, 0.16), matrix: place(x, H / 2 + (z < 0 ? 0.2 : 0), z), color: '#4f6b7a' });
      frame.push({ geometry: new THREE.BoxGeometry(0.1, 0.22, D + 0.2), matrix: place(x, H + 0.02, 0, { rx: -0.06 }), color: '#4f6b7a' });
    }
    frame.push({ geometry: new THREE.BoxGeometry(W, 0.22, 0.1), matrix: place(0, H - 0.1, D / 2), color: '#4f6b7a' });
    frame.push({ geometry: new THREE.BoxGeometry(W, 0.22, 0.1), matrix: place(0, H + 0.4, -D / 2), color: '#4f6b7a' });
    // The floor: a raised slab of grey concrete.
    frame.push({ geometry: new THREE.BoxGeometry(W + 0.4, 0.03, D + 0.4), matrix: place(0, 0.015, 0), color: '#a49f96', shade: [0.85, 1] });
    const top = solid(roof, true), rest = solid(frame, true);
    rest.userData.receiveShadow = true;
    this.el.setObject3D('mesh', top);
    this.el.setObject3D('frame', rest);
  },

  remove() { this.el.removeObject3D('mesh'); this.el.removeObject3D('frame'); },
});

/**
 * A heap of one vegetable on a jute sack, as a mandi piles them: `kind`
 * potato | onion | tomato | brinjal | carrot; `size` across, in metres.
 */
const HEAPS = {
  potato: { r: 0.045, colors: ['#c79a5c', '#b88a4c', '#d2a868'], stretch: [1.2, 0.9, 1] },
  onion: { r: 0.04, colors: ['#a8445a', '#b85068', '#9a3c50'], stretch: [1, 0.9, 1] },
  tomato: { r: 0.035, colors: ['#d02a1c', '#e03a20', '#c42418'], stretch: [1, 0.85, 1] },
  brinjal: { r: 0.04, colors: ['#4b1d5e', '#5a2470', '#43185a'], stretch: [2.2, 0.9, 0.9] },
  carrot: { r: 0.025, colors: ['#ec7a1c', '#f08a2a', '#e06a14'], stretch: [4, 0.8, 0.8] },
};
AFRAME.registerComponent('sabziheap', {
  schema: { kind: { type: 'string', default: 'potato' }, size: { type: 'number', default: 1.2 }, seed: { type: 'int', default: 1 } },

  init() {
    const { kind, size, seed } = this.data;
    const h = HEAPS[kind] ?? HEAPS.potato;
    let k = seed * 7919;
    const random = () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
    const group = new THREE.Group();
    // The sack under it.
    const sack = solid([{ geometry: new THREE.CircleGeometry(size * 0.62, 20), matrix: place(0, 0.012, 0, { rx: -Math.PI / 2 }), color: '#b59a6a' }], false);
    sack.userData.receiveShadow = true;
    group.add(sack);
    const count = Math.round((size / (h.r * 2)) ** 2 * 0.5);
    const geometry = new THREE.IcosahedronGeometry(h.r, 0);
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.8 }), count);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      const a = random() * Math.PI * 2, d = Math.sqrt(random()) * size * 0.5;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const top = size * 0.32 * Math.cos((d / (size * 0.5)) * Math.PI / 2);
      const y = h.r + random() * top;
      e.set(random() * 0.6, random() * Math.PI * 2, random() * 0.6);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(...h.stretch.map((v) => v * (0.85 + random() * 0.3))));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.set(h.colors[i % h.colors.length]));
    }
    mesh.userData.castShadow = true;
    group.add(mesh);
    this.el.setObject3D('mesh', group);
  },

  remove() { this.el.removeObject3D('mesh'); },
});
