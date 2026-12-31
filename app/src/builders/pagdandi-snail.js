/**
 * THE SNAIL that starts the race of "The Hare and the Tortoise" (pagdandi.js): a small,
 * friendly judge on a stone, a leaf for a flag. The two lower feelers hold the stalk like arms.
 *
 * A POSE: `flag` how the leaf is held (-1 down, 0 aslant beside his face, 1 swung up), `side` on which side (1 his right), `lean`, `head`
 * [yaw, pitch, roll], `in` how far he has drawn into his house (0 to 1), eyes as the others have them. Registers nothing.
 */
import { Body, Eye, hideStuff, readShell } from './pagdandi-body.js';
import { SNAIL } from './pagdandi-snail-shape.js';
import { gaze } from './pagdandi-rig.js';
import { clamp01, crisp, quiet } from './pagdandi-stuff.js';

export const CALM = { x: 0, y: 0, z: 0, yaw: 0, flag: 0, side: 1, wave: 0, lean: 0, head: [0, 0, 0], in: 0, jaw: 0, stalk: [0, 0], eyes: { lid: 0, happy: 1, wide: 0, soft: 0 }, look: [0, 1.2, 3] };
export const small = (more) => { const p = { ...CALM, ...more }; if (more.eyes) p.eyes = { ...CALM.eyes, ...more.eyes }; return p; };

/** A leaf on a stalk, its stem at 0, 0.2 high; veins and a wavy edge. */
function leafFlag() {
  const at = [], col = [], idx = [], N = 9, M = 6, c = new THREE.Color(), put = (x, y, z, h, s, l) => { at.push(x, y, z); c.setHSL(h, s, l); col.push(c.r, c.g, c.b); };
  for (let i = 0; i <= N; i += 1) { const k = i / N, w = 0.062 * Math.sin(Math.PI * k ** 0.72) ** 0.85 + 0.0006; for (let j = -M / 2; j <= M / 2; j += 1) { const u = j / (M / 2), vein = Math.abs(u) < 0.01 ? 1 : 0; put(u * w, 0.1 + k * 0.17, 0.014 * Math.abs(u) - 0.03 * k * k + 0.004 * Math.sin(k * 24 + u * 5) * Math.abs(u), 0.28 + 0.02 * u, 0.72, vein ? 0.34 : 0.17 + 0.03 * ((i + Math.abs(j)) % 2)); } }
  const W = M + 1; for (let i = 0; i < N; i += 1) for (let j = 0; j < M; j += 1) { const a = i * W + j; idx.push(a, a + 1, a + W, a + W, a + 1, a + W + 1); }
  const n = at.length / 3; for (let i = 0; i <= 4; i += 1) for (let j = 0; j < 5; j += 1) { const a = (j / 5) * Math.PI * 2, k = i / 4; put(0.0042 * Math.cos(a), -0.05 + k * 0.165, 0.0042 * Math.sin(a), 0.24, 0.45, 0.32); } for (let i = 0; i < 4; i += 1) for (let j = 0; j < 5; j += 1) { const a = n + i * 5 + j, b = n + i * 5 + ((j + 1) % 5); idx.push(a, a + 5, b, b, a + 5, b + 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export class Snail {
  constructor(set) {
    const b = this.body = new Body(SNAIL, hideStuff({ size: 21, deep: 0.3, shine: 0.36, key: 'snail' })), s = this.space = new THREE.Group(); s.add(b.group); set.add(s); this.skin = b.mesh.material.userData.u;
    this.shell = b.fix('foot', quiet(new THREE.Mesh(readShell(SNAIL.shell), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide })), true, true), [0, 0, 0]);
    this.eyes = SNAIL.marks.eyes.map((e, i) => { const eye = new Eye(SNAIL.marks.eye, { iris: '#7a4a20', skin: '#9c764c', big: 0.86 }); b.fix(i ? 'stalkR' : 'stalkL', eye.mesh, e); eye.mesh.quaternion.setFromEuler(new THREE.Euler(-0.05, 0.16 * (i ? -1 : 1), 0, 'YXZ')); return { eye }; });
    this.flag = b.fix('head', quiet(new THREE.Mesh(leafFlag(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })), false, true), [0, 0.128, 0.268]); this.leaf = this.flag.material;
  }
  show(p, { lid = 0, clock = 0, spot = null } = {}) {
    const b = this.body, j = b.joint; b.rest(); b.group.position.set(p.x, p.y, p.z); b.group.rotation.set(0, p.yaw, 0); const w = Math.sin(clock * 1.3), i = p.in;
    j.neck.rotation.x = p.lean + 0.03 * w; j.neck.position.z -= 0.05 * i; j.neck.scale.setScalar(1 - 0.35 * i); j.head.rotation.set(p.head[1] - 0.6 * p.lean, p.head[0], p.head[2], 'YXZ'); j.jaw.rotation.x = 0.7 * p.jaw; j.tail.rotation.y = 0.12 * Math.sin(clock * 0.7); j.tail.scale.z = 1 - 0.4 * i;
    j.stalkL.rotation.set(0.05 * Math.sin(clock * 1.9) + p.stalk[1], 0, 0.08 * Math.sin(clock * 1.4) - p.stalk[0]); j.stalkR.rotation.set(0.05 * Math.sin(clock * 1.7 + 1) + p.stalk[1], 0, 0.08 * Math.sin(clock * 1.2 + 2) + p.stalk[0]);
    const f = p.flag, tilt = f < 0 ? -f : 0; this.flag.rotation.set(0.12 + 0.5 * tilt, 0, p.side * (0.8 + 0.95 * tilt - 0.35 * Math.max(0, f)) + 0.22 * p.wave, 'ZXY'); for (const n of ['armL', 'armR']) j[n].rotation.set(0.15 * tilt, 0, 0);
    b.group.updateMatrixWorld(true); if (spot) gaze(this.eyes, spot, 0.5); const { eyes: e } = p; for (const { eye } of this.eyes) { const { u } = eye, own = crisp(e.lid), shut = Math.max(own, lid * (1 - own)); u.lid.value = shut; eye.mesh.scale.z = 1 - 0.15 * shut; u.happy.value = e.happy * clamp01(e.lid * 4); u.wide.value = e.wide; u.soft.value = e.soft; }
  }
  spot(name, out, x = 0, y = 0, z = 0) { out.set(x, y, z); this.body.joint[name].localToWorld(out); return this.space.worldToLocal(out); }
  remove() { for (const o of [this.shell, this.flag]) { o.geometry.dispose(); o.material.dispose(); } this.body.remove(); for (const { eye } of this.eyes) { eye.mesh.geometry.dispose(); eye.mesh.material.dispose(); } }
}
