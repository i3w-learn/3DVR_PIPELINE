/**
 * Who else lives in the clearing of "The Lion and the Mouse" (vanraj.js): a mynah on the low bough, one palm squirrel who sits on a bough of his own
 * at the edge of the trunk and watches all that happens, and far off at the water two deer that graze (realdeer.glb with its own two movements, made much lighter:
 * they are never larger than a hand). Everything is a sum of the clock. When the lion wakes, laughs or roars, they notice it.
 */
import { seeded } from './random.js';
import { Locks, furSkin, furred, hairMesh, hairSkin } from './vanraj-fur.js';
import { egg, melt, sculpt } from './vanraj-form.js';
import { BASE, PERCH, SEAT } from './vanraj-place.js';
import { TAU, after, clamp01, during, mix, picture, ramp, shape, smooth, solid, underLeaves } from './vanraj-stuff.js';

const V = (...a) => new THREE.Vector3(...a), rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
/** How large the squirrel is. */
const BIG = 0.62;
/** Where the two deer graze [x, z, which way], how far to the right they go, and how far one goes with a full round of its four legs. */
const GRAZE = [[-7.3, -9.9, 1.9], [-5.9, -10.8, -1.1]], AWAY = [-0.2, 1.5], STRIDE = 1.15;
/** Several shapes as one, each with its colour in its corners. */
class Heap {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; }
  net(n, hue) { const at = this.P.length / 3; for (let i = 0; i < n.P.length / 3; i += 1) { const p = [n.P[i * 3], n.P[i * 3 + 1], n.P[i * 3 + 2]]; this.P.push(...p); this.N.push(n.N[i * 3], n.N[i * 3 + 1], n.N[i * 3 + 2]); this.C.push(...hue(p)); } for (const i of n.index) this.I.push(at + i); return this; }
  ball(c, r, hue, w = 8) { const g = new THREE.SphereGeometry(1, w, Math.round(w * 0.75)), p = g.getAttribute('position'), at = this.P.length / 3, [a, b, d] = Array.isArray(r) ? r : [r, r, r]; for (let i = 0; i < p.count; i += 1) { this.P.push(c[0] + p.getX(i) * a, c[1] + p.getY(i) * b, c[2] + p.getZ(i) * d); this.N.push(p.getX(i), p.getY(i), p.getZ(i)); this.C.push(...hue); } for (const i of g.index.array) this.I.push(at + i); g.dispose(); return this; }
  rod(a, b, ra, rb, hue, n = 5) { const at = this.P.length / 3, A = V(...a), T = V(...b).sub(A), S = V(0.3, 0.1, 0.9).cross(T).normalize(), W = T.clone().normalize().cross(S); for (const k of [0, 1]) for (let j = 0; j <= n; j += 1) { const q = (j / n) * TAU, r = k ? rb : ra, c = Math.cos(q), s = Math.sin(q), d = S.clone().multiplyScalar(c).addScaledVector(W, s); this.P.push(A.x + T.x * k + d.x * r, A.y + T.y * k + d.y * r, A.z + T.z * k + d.z * r); this.N.push(d.x, d.y, d.z); this.C.push(...hue); } for (let j = 0; j < n; j += 1) this.I.push(at + j, at + j + 1, at + j + n + 2, at + j, at + j + n + 2, at + j + n + 1); return this; }
  /** The same with short soft fur. */
  coat(skin, layers = 2) { const uv = []; for (let i = 0; i < this.P.length; i += 3) uv.push((Math.atan2(this.P[i], this.P[i + 2]) / TAU) * 1.5, this.P[i + 1] * 0.9); return furred(shape(this.P, this.N, this.I, { color: [this.C, 3], uv: [uv, 2] }), skin, layers, false); }
  mesh(m, casts = false) { return solid(new THREE.Mesh(shape(this.P, this.N, this.I, { color: [this.C, 3] }), m), casts); }
}

/** Which piece of the net each corner belongs to: corners that hang together by triangles are one piece. */
function isles(index, count) { const up = Uint32Array.from({ length: count }, (_, i) => i), root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }; for (let i = 0; i < index.count; i += 3) { const a = root(index.getX(i)); up[root(index.getX(i + 1))] = a; up[root(index.getX(i + 2))] = root(a); } return { get: root }; }

export class Friends {
  constructor(set, el) { this.set = set; const m = this.skin = underLeaves(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { name: 'friend', floor: 0.6, more: '#include <color_fragment>\n diffuseColor.rgb *= 0.92 + 0.16 * fract(sin(dot(floor(vRoom.xy * 260.0), vec2(12.9, 78.2))) * 43758.5);' }); this.makeMynah(set, m); this.makeSquirrel(set, m); this.deer = []; this.makeDeer(set, el); }
  /** In its own measure 1 is the length of the body; it looks along z. */
  makeMynah(on, m) {
    const body = new Heap(), brown = rgb('#cdae92'), dark = rgb('#7a665c'), gold = rgb('#ffc12c'), pale = rgb('#fff8ea').map((v) => v * 1.2), breast = rgb('#cfa27c'), net = sculpt({ shape: (p) => melt(egg(p, [0, 0, 0], [0.24, 0.27, 0.42]), egg(p, [0, 0.33, 0.33], [0.16, 0.16, 0.18]), 0.2), rows: 11, cols: 13, from: (t) => [0, mix(0.32, 0, smooth(t * 1.7)), mix(0.3, -0.05, smooth(t * 1.7))], wide: (t) => 0.03 + (Math.PI - 0.06) * t, far: 0.9 });
    body.net(net, ([x, y, z]) => mix3(mix3(mix3(brown, breast, ramp(0.05, -0.12, y)), pale, ramp(-0.12, -0.24, y) * ramp(0.1, -0.1, z)), dark, ramp(0.14, 0.24, y + 0.25 * z - 0.02 * Math.abs(x)))).rod([0, 0.33, 0.47], [0, 0.29, 0.7], 0.045, 0.006, gold, 6);
    for (const s of [-1, 1]) { body.ball([s * 0.115, 0.37, 0.4], [0.05, 0.045, 0.07], gold, 8).ball([s * 0.142, 0.385, 0.405], 0.03, rgb('#120c0a'), 8).ball([s * 0.165, 0.397, 0.415], 0.009, [1, 1, 1], 5).rod([s * 0.08, -0.2, -0.02], [s * 0.09, -0.42, 0.03], 0.022, 0.018, gold).rod([s * 0.09, -0.42, 0.03], [s * 0.09, -0.43, 0.14], 0.02, 0.012, gold); }
    const tail = []; for (const s of [-0.12, 0, 0.12]) tail.push([[s * 0.4, 0.0, -0.3], [s * 1.2, -0.12, -0.92]]); tail.forEach(([a, b], i) => { body.rod(a, b, 0.07, 0.05, i === 1 ? dark : mix3(dark, brown, 0.4), 6); body.ball(b, [0.05, 0.03, 0.05], pale, 6); });
    const wing = (s) => { const w = new Heap(), n = sculpt({ shape: (p) => egg(p, [s * 0.02, 0, -0.2], [0.05, 0.17, 0.42]), rows: 8, cols: 12, from: () => [s * 0.02, 0, -0.2], wide: (t) => 0.03 + (Math.PI - 0.06) * t, far: 0.6 }); w.net(n, ([, y, z]) => mix3(mix3(brown, dark, ramp(-0.15, -0.5, z)), pale, 0.9 * ramp(-0.03, -0.08, y) * ramp(-0.34, -0.26, z) * ramp(-0.05, -0.14, z))); const mesh = w.mesh(m); mesh.position.set(s * 0.2, 0.08, 0.08); return mesh; };
    const g = this.mynah = new THREE.Group(); this.wings = [wing(1), wing(-1)]; g.add(body.mesh(m), ...this.wings); g.scale.setScalar(0.31); g.rotation.order = 'YXZ'; on.add(g); this.perch = [...PERCH];
  }
  /**
   * One palm squirrel, low along his bough and seen from the side: a long body with pale stripes, a small pointed head, a dark eye with a thin pale ring, and a
   * tail like a brush that curves up over his back. In its own measure he is about 1 long and looks along z; y = 0 is the bough.
   */
  makeSquirrel(on, m) {
    const coat = rgb('#a4703f'), dark = rgb('#5e3a1e'), pale = rgb('#efd9b0'), rosy = rgb('#c98a62'), g = this.squirrel = new THREE.Group(), side = (p, c, r) => egg([Math.abs(p[0]), p[1], p[2]], c, r);
    const form = (p) => melt(melt(egg(p, [0, 0.19, -0.2], [0.15, 0.18, 0.23]), egg(p, [0, 0.2, 0.12], [0.115, 0.13, 0.25]), 0.12), melt(side(p, [0.1, 0.13, -0.2], [0.07, 0.12, 0.14]), melt(side(p, [0.1, 0.02, -0.12], [0.04, 0.025, 0.1]), egg(p, [0, 0.28, 0.31], [0.08, 0.09, 0.12]), 0.02), 0.05), 0.06);
    const eye = 'vec3(0.078, 0.022, 0.055)', fur = furSkin({ map: picture('vanraj_fur.webp', { repeat: true }), long: `0.036 * smoothstep(0.045, 0.075, length(vec3(abs(p.x), p.yz) - ${eye}))`, comb: 'vec3(0.0, -0.25, -1.0)', rim: 0.5 });
    const body = new Heap(), net = sculpt({ shape: form, rows: 14, cols: 16, from: (t) => [0, mix(0.27, 0.17, smooth(t * 1.6)), mix(0.3, -0.24, smooth(t))], wide: (t) => 0.03 + (Math.PI - 0.06) * t, far: 0.9 }); body.net(net, ([, y, z]) => mix3(mix3(coat, dark, 0.55 * ramp(0.2, 0.32, y - 0.12 * ramp(0.1, 0.3, z))), pale, ramp(0.13, 0.05, y - 0.16 * ramp(0.1, 0.32, z)))); g.add(body.coat(fur));
    const head = new Heap(), skull = new Heap(), face = sculpt({ shape: (p) => melt(egg(p, [0, 0, 0], [0.092, 0.088, 0.12]), egg(p, [0, -0.028, 0.125], [0.042, 0.04, 0.085]), 0.07), rows: 9, cols: 12, from: () => [0, 0, 0], wide: (t) => 0.03 + (Math.PI - 0.06) * t, far: 0.5 });
    for (const s of [-1, 1]) skull.ball([s * 0.058, 0.088, -0.035], [0.034, 0.046, 0.02], mix3(coat, dark, 0.3), 7); skull.net(face, ([, y, z]) => mix3(mix3(coat, dark, 0.45 * ramp(0.03, 0.09, y)), pale, ramp(-0.015, -0.055, y - 0.02 * ramp(0.05, 0.2, z))));
    for (const s of [-1, 1]) head.ball([s * 0.072, 0.022, 0.053], [0.026, 0.041, 0.043], pale, 9).ball([s * 0.08, 0.022, 0.056], [0.027, 0.032, 0.034], rgb('#120b08'), 9).ball([s * 0.102, 0.034, 0.066], 0.008, [1, 1, 1], 5); head.ball([0, -0.018, 0.208], 0.015, rgb('#5a342a'), 6); const h = this.nod = new THREE.Group(); h.position.set(0, 0.35, 0.37); h.add(skull.coat(fur), head.mesh(m)); g.add(h);
    const paw = new Heap().rod([0, 0.02, 0], [0, -0.1, -0.02], 0.042, 0.028, coat, 6).rod([0, -0.1, -0.02], [0, -0.185, 0.03], 0.027, 0.02, mix3(coat, pale, 0.4), 6).ball([0, -0.19, 0.045], [0.024, 0.018, 0.034], mix3(rosy, pale, 0.4), 7); this.handsUp = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.075, 0.2, 0.24); p.add(paw.coat(fur, 1)); g.add(p); return p; });
    // Three pale stripes run from his neck to his tail; they are hair that lies on the coat.
    const skin = (z, a) => { const c = Math.sin(a), d = Math.cos(a), y0 = 0.2; let r = 0.02; while (r < 0.4 && form([c * r, y0 + d * r, z]) < 0) r += 0.004; return { p: [c * (r + 0.016), y0 + d * (r + 0.016), z], out: [c, d, 0] }; }, lines = new Locks();
    [-1.2, -0.72, -0.24, 0.24, 0.72, 1.2].forEach((a, i) => { const at = [0.24, 0.12, 0, -0.12, -0.24, -0.35].map((z) => skin(z, a)); lines.add({ path: at.map((q) => q.p), out: at.map((q) => q.out), wide: (k) => 0.042 * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.15 + k))), across: 1, bow: 0, hue: () => pale, tile: i % 4, own: 0.5, loose: 0 }); }); const hair = hairSkin({ shine: 0.1, thin: 0.3, sway: 0.01, golden: false }); g.add(hairMesh(lines, hair));
    const locks = new Locks(), random = seeded(77), S = (k) => { const a = k * 3.75; return [0, 0.31 - 0.34 * Math.cos(a) + 0.22 * k, -0.31 - 0.29 * Math.sin(a) + 0.03 * k]; };
    for (let i = 0; i < 52; i += 1) { const k = i / 51, a = i * 2.4, c = Math.cos(a), q = S(k * 0.94), e = S(k * 0.94 + 0.05), run = [0, e[1] - q[1], e[2] - q[2]], l = Math.hypot(...run) || 1, up = [0, -run[2] / l, run[1] / l], s = Math.sin(a), out = [c, s * up[1], s * up[2]], fat = 0.15 * Math.sin(Math.PI * (0.1 + 0.76 * k)); locks.add({ path: [0, 0.45, 1].map((n) => [0, 1, 2].map((x) => q[x] + out[x] * fat * n ** 0.5 * (1 - 0.15 * n) + (run[x] / l) * 0.2 * n)), out, wide: () => 0.13, across: 1, /* darker than the trunk behind it, with pale tips: so the brush is seen from afar */ hue: (n) => mix3(mix3(dark, [0, 0, 0], 0.35), n > 0.7 ? mix3(dark, pale, 0.75) : dark, n ** 1.5), tile: i % 4, own: random(), loose: 0.5, puff: out }); }
    this.brush = new THREE.Group(); this.brush.position.set(0, 0, 0); this.brush.add(hairMesh(locks, hair)); g.add(this.brush); g.scale.setScalar(BIG); g.rotation.order = 'YXZ'; on.add(g); this.seat = [SEAT[0] + 0.02, SEAT[1] - 0.062, SEAT[2]];
  }
  /** They graze by the water, far off. Every corner that lies close to another is drawn as one with it. */
  makeDeer(on, el) {
    const loader = new THREE.GLTFLoader(), draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco); this.late = 2;
    [[...GRAZE[0], 0, 1.3], [...GRAZE[1], 3.1, 1.25]].forEach(([x, z, turn, off, tall], n) => loader.load('assets/models/realdeer.glb', ({ scene, animations }) => {
      this.late -= 1; if (this.gone) return; const g = new THREE.Group(), box = new THREE.Box3().setFromObject(scene), size = box.getSize(V()); g.add(scene); const s = tall / size.y; scene.scale.multiplyScalar(s); scene.position.y -= box.min.y * s; scene.position.x -= ((box.min.x + box.max.x) / 2) * s; scene.position.z -= ((box.min.z + box.max.z) / 2) * s; g.position.set(x, BASE - 0.02, z); g.rotation.y = turn;
      scene.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; solid(o, false); o.userData.receiveShadow = o.receiveShadow = false; const old = o.material; o.material = new THREE.MeshLambertMaterial({ map: old.map, color: '#ffffff', alphaTest: old.alphaTest, emissive: '#8a5a30', emissiveIntensity: 0.55, emissiveMap: old.map }); o.material.color.setRGB(3.2, 2.3, 1.5); old.dispose(); this.lighter(o.geometry); });
      const mixer = new THREE.AnimationMixer(scene), eat = mixer.clipAction(animations.find((a) => /Eat/.test(a.name)) ?? animations[0]); const walk = mixer.clipAction(animations.find((a) => /Walk/.test(a.name)) ?? animations[0]); eat.play(); walk.play(); walk.setEffectiveWeight(0); on.add(g); this.deer[n] = { g, mixer, eat, walk, off, on: 0, far: 0 }; eat.time = off; mixer.update(0);
    }, undefined, (e) => { this.late -= 1; console.error('[vanraj] no deer', e); }));
  }
  lighter(g) {
    const p = g.getAttribute('position'), skin = ['skinIndex', 'skinWeight'].map((n) => g.getAttribute(n)).filter(Boolean), box = new THREE.Box3().setFromBufferAttribute(p), cell = box.getSize(V()).length() / 40, spot = new Map(), first = new Map(), to = new Uint32Array(p.count), index = [], own = isles(g.index, p.count);
    for (let i = 0; i < p.count; i += 1) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v / cell)).join('|'), inside = `${key}|${/* the picture is never drawn across its seams */ own.get(i)}`; if (!spot.has(key)) spot.set(key, i); if (!first.has(inside)) first.set(inside, i); to[i] = first.get(inside);
    }
    // Both sides of a seam go to one place and hang on the same bones, so no seam can open.
    for (const [inside, i] of first) { const j = spot.get(inside.slice(0, inside.lastIndexOf('|'))); if (i === j) continue; p.setXYZ(i, p.getX(j), p.getY(j), p.getZ(j)); for (const a of skin) a.setXYZW(i, a.getX(j), a.getY(j), a.getZ(j), a.getW(j)); }
    for (let i = 0; i < g.index.count; i += 3) { const [a, b, c] = [0, 1, 2].map((q) => to[g.index.getX(i + q)]); if (a !== b && b !== c && a !== c) index.push(a, b, c); } g.setIndex(index); p.needsUpdate = true;
  }
  /** `stir`: 0 to 1, how much the lion startles them; `touch`: who was touched; `see`: a place in the clearing the squirrel looks at; `claps`: how much he claps. */
  show(clock, stir, touch, see = [0, 1, 0], claps = 0, home = 0) {
    const { mynah, wings, perch } = this; let hop = 0, flap = 0, turn, bow; { const q = (clock * 0.9) % 1, a = Math.sin(Math.floor(clock * 0.9) * 2.4), b = Math.sin((Math.floor(clock * 0.9) - 1) * 2.4); turn = 0.4 * mix(b, a, smooth(q / 0.16)); } bow = 0.16 * Math.max(0, Math.sin(clock * 1.1)) ** 8; const p = [...perch]; let fly = 0;
    touch.of('mynah', (n, l) => { if (n === 0) { const k = during(l, 0, 1.1, 0.12); flap = Math.max(flap, k); hop += 0.1 * Math.abs(Math.sin(l * 9)) * k; } else { fly = clamp01(l / 2.4); flap = Math.max(flap, during(l, 0, 2.4, 0.15)); } }); flap = Math.max(flap, stir); hop += 0.12 * stir; if (fly > 0 && fly < 1) { const a = TAU * smooth(fly); p[0] += -0.55 * Math.sin(a); p[1] += 0.28 * Math.sin(Math.PI * fly); p[2] += 0.55 * (1 - Math.cos(a)); turn = -Math.PI / 2 - a + (Math.PI / 2) * (1 - during(fly, 0, 1, 0.15)); }
    mynah.position.set(p[0], p[1] + hop, p[2]); mynah.rotation.set(0.1 + 2.2 * bow, -0.95 + turn, 0); wings.forEach((w, i) => { const s = i ? -1 : 1, f = flap * (0.9 + 0.7 * Math.sin(clock * 34)); w.rotation.set(0.12 - 0.1 * flap, s * 0.08, s * (0.12 + f * 1.1), 'ZYX'); });
    // He sits still. Only his head follows what happens; when he is startled he stands up with his tail on end; when it is good he claps his small hands.
    const { squirrel: q, nod, brush, handsUp, seat } = this; let up = stir, clap = claps, spin = 0; touch.of('squirrel', (n, l) => { if (n === 0) clap = Math.max(clap, during(l, 0, 1.5, 0.12)); else { spin = TAU * smooth(clamp01((l - 0.05) / 0.7)); up = Math.max(up, during(l, 0, 1.1, 0.15)); } });
    const yaw = -1.28, a = Math.atan2(see[0] - seat[0], see[2] - seat[2]), t = Math.max(-0.7, Math.min(0.9, Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)))), e = Math.atan2(see[1] - seat[1] - 0.3, Math.hypot(see[0] - seat[0], see[2] - seat[2])); const rears = Math.max(0.8 * clap, 0.32 * up); /* in the evening he goes round the trunk to his hole */ q.visible = home < 0.99; q.position.set(seat[0] + 0.5 * home, seat[1] + 0.12 * Math.sin(Math.PI * home) + 0.04 * up * Math.abs(Math.sin(clock * 11)) + 0.02 * clap * Math.abs(Math.sin(clock * 9)) + /* when he sits up his haunches stay on the bough */ BIG * 0.2 * Math.sin(rears), seat[2] - 0.55 * home); q.rotation.set(-rears, yaw + spin - 2.4 * smooth(home * 4), 0); q.scale.set(BIG, BIG * (1 + 0.07 * up + 0.008 * Math.sin(clock * 4)), BIG); nod.rotation.set(0.75 * rears - 0.7 * Math.max(-0.7, Math.min(0.4, e)), t, 0.08 * Math.sin(clock * 0.7), 'YXZ');
    const beat = 0.5 + 0.5 * Math.sin(clock * 19); handsUp.forEach((h, i) => { const s = i ? 1 : -1; h.rotation.set(rears - 1.2 * clap - 0.7 * up * (1 - clap), s * clap * (-0.2 - 0.5 * beat), 0, 'YXZ'); }); brush.rotation.x = 0.04 * Math.sin(clock * 1.7) + 0.5 * rears; brush.scale.setScalar(1 + 0.12 * up);
    for (const d of this.deer) if (d?.g.visible) { d.eat.time = (clock * 0.8 + d.off) % d.eat.getClip().duration; d.walk.time = ((d.far / STRIDE) % 1) * d.walk.getClip().duration; d.eat.setEffectiveWeight(1 - d.on); d.walk.setEffectiveWeight(d.on); d.mixer.update(0); }
  }
  /**
   * The deer graze at the left when he says hello; then they go, slowly, one behind the other, behind him and the great tree, and are gone before the first question.
   * `t`: seconds of the first step, also when the next one has begun too early (or null: they are gone); `long`: how long that step is.
   */
  roam(t, long) {
    this.deer.forEach((d, n) => {
      if (!d) return; const [x, z, turn] = GRAZE[n], from = 2.6 - 0.7 * n, k = t === null ? 1 : clamp01((t - from) / (long - 0.4 - from)), way = k < 0.12 ? (k * k) / 0.24 : k - 0.06; d.g.visible = k < 1; d.far = ((AWAY[n] - x) * way) / 0.94; d.on = smooth((t - from + 0.2) / 0.5);
      d.g.position.set(x + d.far, BASE - 0.02, z); d.g.rotation.y = mix(turn, Math.PI / 2 + 0.06, smooth((t - from + 0.1) / 0.9));
    });
  }
  /** Where the squirrel is. */
  get seen() { return this.squirrel.position; }
  dispose() { this.gone = true; for (const d of this.deer) d?.mixer.stopAllAction(); }
}
export { after };
