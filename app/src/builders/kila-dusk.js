/**
 * What the evening brings: six brass lamps, one after another lit by the child in
 * the game, a velvet cushion on the lowest step, a hen that sits down beside
 * Humpty, and the light that goes from morning gold to the red of the evening.
 *
 * The lamps stand in the blind arches of the walls, and the last one hangs in the
 * gate. Each is dark brass until it is won; then it has a flame, and warm light
 * lies in its niche.
 */
import { as, finished, softDot, sprites, turned } from './finish-kit.js';
import { atGate, G } from './kila-fort.js';
import { CUSHION } from './kila-egg.js';
import { STEPS, WALL } from './kila-court.js';
import { thin, thinned } from './kila-thin.js';
import { clamp01, mix, smooth } from './sawan-stuff.js';


/** Where the lamps are, in the set, in the order in which they are won: [x, y, z]. */
const FAR = atGate(-2.7, -0.2)[1] + 0.05, NICHE = G + 0.62;
export const LAMPS = [[-1.47, NICHE, FAR - 0.02], [-3.52, NICHE, FAR - 0.02], [6.08, NICHE, FAR + 0.42], [-5.57, NICHE, FAR - 0.02], [...(([x, z]) => [x, G + 2.05, z])(atGate(0, -0.35))], [-6.52, NICHE, -8.55]];
const FLAME = 0.98;

export class Dusk {
  constructor(set, el) {
    // A standing lamp of brass: foot, stem with rings, bowl; the one in the gate hangs on a rod.
    this.set = set; const line = [[0.0005, 0], [0.19, 0], [0.19, 0.035], [0.12, 0.07], [0.045, 0.12], [0.035, 0.3], [0.075, 0.34], [0.035, 0.38], [0.03, 0.62], [0.07, 0.67], [0.03, 0.72], [0.05, 0.78], [0.24, 0.86], [0.25, 0.9], [0.17, 0.89], [0.0005, 0.87]], lamp = finished(as('brass', { geometry: turned(line, { across: 8, rows: 15 }), color: '#c98f35', shade: [0.7, 1.12] }), { casts: false, takes: false });
    thinned(lamp, 0.4); this.lamps = new THREE.InstancedMesh(lamp.geometry, lamp.material, LAMPS.length); this.lamps.userData = { castShadow: false, receiveShadow: false }; this.lamps.frustumCulled = false; const M = new THREE.Matrix4(); LAMPS.forEach(([x, y, z], i) => this.lamps.setMatrixAt(i, M.makeScale(1.15, i === 4 ? 0.62 : 1, 1.15).setPosition(x, y + (i === 4 ? 0.34 : 0), z))); set.add(this.lamps);
    const flame = softDot(48); this.glow = sprites(40, softDot(), { glow: 0.55, order: 4 }); this.fire = sprites(20, flame, { glow: 0.25, order: 5 }); set.add(this.glow.mesh, this.fire.mesh);
    // The cushion: plump, a cord round its seam, a tassel at each corner.
    const g = new THREE.SphereGeometry(1, 22, 14), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = (Math.abs(x) ** 5 + Math.abs(z) ** 5) ** (1 / 5) || 1, r = Math.hypot(x, z), k = r > 0.001 ? r / q : 1, dent = Math.max(0, y) * 0.26 * Math.exp(-(r * r) * 3); p.setXYZ(i, x * k * 0.205, Math.sign(y) * Math.abs(y) ** 0.85 * 0.066 - dent * 0.066, z * k * 0.2); } g.computeVertexNormals();
    const cord = []; for (let i = 0; i <= 40; i += 1) { const a = (i / 40) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** (1 / 5); cord.push(new THREE.Vector3((c / q) * 0.207, 0, (s / q) * 0.202)); } const parts = [{ geometry: g, color: '#7b2146', kind: 'velvet', print: { of: 'kilaButi', w: 0.09, h: 0.09 } }, { geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cord, true), 48, 0.006, 4, true), color: '#e6ad48', kind: 'silk' }];
    for (const [a, b] of [[-1, 1], [1, 1]]) parts.push({ geometry: new THREE.ConeGeometry(0.014, 0.06, 7), matrix: new THREE.Matrix4().setPosition(a * 0.183, -0.035, b * 0.182), color: '#e6ad48', kind: 'silk' }, { geometry: new THREE.SphereGeometry(0.0125, 8, 6), matrix: new THREE.Matrix4().setPosition(a * 0.183, -0.002, b * 0.18), color: '#f0c566', kind: 'silk' });
    this.cushion = thinned(finished(parts, { casts: false }), 0.5); this.cushion.position.set(CUSHION[0], CUSHION[1] + 0.06, CUSHION[2] + 0.03); this.cushion.rotation.y = 0.06; this.cushion.visible = false; set.add(this.cushion); this.hen = this.bird(set, el);
  }
  /** The hen: a real one. It hops up the steps and sits, looks about, and pecks a grain. */
  bird(set, el) {
    const h = { group: new THREE.Group() }; h.group.visible = false; set.add(h.group); const loader = new THREE.GLTFLoader(), draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    loader.load('assets/models/realhen.glb', ({ scene, animations }) => {
      if (this.gone) return; const box = new THREE.Box3().setFromObject(scene), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), k = 0.36 / size.y; scene.position.set(-mid.x * k, -box.min.y * k, -mid.z * k); scene.scale.multiplyScalar(k); scene.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; o.userData.castShadow = false; o.userData.receiveShadow = false; if (o.geometry.index && o.geometry.index.count > 1500) o.geometry.setIndex(thin(o.geometry, 0.55)); for (const m of [o.material].flat()) if (m.metalness !== undefined) m.metalness = 0; });
      h.group.add(scene); h.mixer = new THREE.AnimationMixer(scene); const clip = animations.find((a) => /peck/i.test(a.name)) ?? animations[0]; if (clip) { h.act = h.mixer.clipAction(clip); h.act.play(); h.long = clip.duration; }
    }, undefined, (e) => console.error('[kila] could not load the hen', e)); return h;
  }

  /** `lit`: how far each lamp burns; `gold`: 0 morning, 1 evening; `home`: 0 to 1, how far the last places are taken (cushion, hen). */
  show(clock, { lit, gold, home, rim, touched = [] }) {
    const { glow, fire, hen } = this; glow.begin(); fire.begin(); const dim = mix(0.75, 1, gold);
    LAMPS.forEach(([x, y, z], i) => { const e = lit[i]; if (e <= 0.01) return; const own = touched[i] ?? 0, f = 1 + 0.08 * Math.sin(clock * 9 + i * 2) + 0.05 * Math.sin(clock * 23 + i), top = y + (i === 4 ? 0.34 + FLAME * 0.62 : FLAME) + 0.02, big = (1 + 0.55 * own) * e; glow.add(x, top + 0.1, z + 0.06, 2.5 * big * f, 2.7 * big * f, '#ff9a2e', 0.62 * dim); glow.add(x, top + 0.04, z + 0.08, 1.05 * big, 1.2 * big, '#ffd073', 0.8 * dim); fire.add(x, top + 0.13 * e, z + 0.1, 0.24 * big, 0.5 * big * f, '#ffe9a8', 1); fire.add(x, top + 0.08 * e, z + 0.11, 0.15 * big, 0.28 * big * f, '#ffffff', 1); }); glow.end(); fire.end();
    this.cushion.visible = home > 0;
    if (hen.group) { hen.group.visible = home > 0.02 && Boolean(hen.mixer); if (hen.group.visible) { const k = clamp01((home - 0.3) / 0.7), hop = Math.min(1, k * 1.25), from = [-0.6, WALL.top, WALL.z - 0.1]; hen.group.position.set(mix(from[0], STEPS[2].x - 0.02, smooth(hop)), mix(from[1], STEPS[2].y, smooth(hop)) + 0.1 * Math.sin(Math.PI * hop), mix(from[2], WALL.z + 0.06, smooth(hop))); hen.group.rotation.y = -0.5 + 0.25 * Math.sin(clock * 0.6); hen.group.scale.setScalar(smooth(home / 0.12)); if (hen.act) { hen.act.time = (clock * 0.8) % hen.long; hen.mixer.update(0); } } }
    this.light(gold, rim);
  }
  /** The sun sinks to the left and turns red; the sky's own light grows violet. All goes back when the lesson is left. */
  light(gold, rim) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const w = this.was ??= { sun, fill, rim, s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor?.clone(), r: rim.intensity, rc: rim.color.clone() }, C = this.C ??= { sun: new THREE.Color('#ff9a4e'), sky: new THREE.Color('#c39fb4'), ground: new THREE.Color('#a8593a'), rim: new THREE.Color('#ffb060') };
    sun.color.copy(w.c).lerp(C.sun, gold * 0.85); sun.intensity = w.s * mix(1, 0.86, gold); fill.color.copy(w.a).lerp(C.sky, gold * 0.8); if (w.g) fill.groundColor.copy(w.g).lerp(C.ground, gold); fill.intensity = w.f * mix(1, 1.25, gold); rim.intensity = w.r * mix(1, 1.5, gold); rim.color.copy(w.rc).lerp(C.rim, gold);
  }
  remove() { this.gone = true; const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.intensity = w.s; w.fill.color.copy(w.a); w.fill.intensity = w.f; if (w.g) w.fill.groundColor.copy(w.g); } for (const s of [this.glow, this.fire]) { s.mesh.removeFromParent(); s.dispose(); } this.hen.mixer?.stopAllAction(); }
}

