/**
 * The things of the last four words of "Three-letter words" (nauka.js): ducks, crocodile, honey, palace; and at the very end all six words with their things.
 * Lotus and salt are led by nauka.js itself. Each `show` gives everything as a sum of the second of the step. Registers nothing.
 */
import { iris } from './nauka-aankh.js';
import { Batakhen } from './nauka-batakh.js';
import { Bhavan } from './nauka-bhavan.js';
import { Magar } from './nauka-magar.js';
import { Heap, woody } from './nauka-naav.js';
import { Shahad } from './nauka-shahad.js';
import { after, blend, clamp01, during, mix, quiet, shady, smooth } from './nauka-stuff.js';
import { hold, swing } from './phulwari-touch.js';

const V = (...a) => new THREE.Vector3(...a);
/** Where the crocodile lies on the sand: the middle of his body, how he is turned. */
export const LIES = { x: 2.90, z: -6.10, yaw: -0.92, size: 1.95, y: 0.13 };
/** Where the ducks swim at first and where they come to: [x, z, yaw]. */
const FAR = [[4.95, -5.4, -1.3], [5.8, -5.2, -1.3], [6.4, -5.35, -1.3], [7.0, -5.15, -1.3]], NEAR = [[1.22, -3.80, -0.98], [2.35, -3.60, -1.0], [2.95, -4.15, -1.1], [2.40, -4.75, -0.9]];

export class Cheez {
  constructor(set, water) {
    this.set = set; this.iris = iris(); this.ducks = new Batakhen(set); this.magar = new Magar(set, { size: LIES.size, iris: this.iris }); this.magar.group.position.set(LIES.x, LIES.y, LIES.z); this.magar.group.rotation.y = LIES.yaw; this.shahad = new Shahad(set); this.bhavan = new Bhavan(set); for (const o of [this.ducks, this.magar, this.shahad, this.bhavan]) { o.mirror(water); o.group.visible = false; }
  }
  /** Which place is seen. */
  at(place) { this.ducks.group.visible = place === 2; this.magar.group.visible = place === 3; this.shahad.group.visible = place === 4; this.bhavan.group.visible = place === 5; }
  /** Ducks. `come`: 0 far by the reeds, 1 before the child, for each of the four; `shake`: seconds since she began to shake herself, or below nothing. */
  duck(clock, come, shake, touch, warm, water) {
    const { ma, young } = this.ducks, list = []; let wag = 0, rock = 0, nod = 0, turn = 0, lift = 0, call = 0; /* two quacks with an open bill */ const quack = (q) => { const o = during(q, 0, 0.42, 0.08, 0.16) + 0.85 * during(q, 0.50, 0.94, 0.08, 0.18); call = Math.max(call, o); nod -= 0.16 * o; }; const shaken = (q) => { const e = during(q, 0, 1.25, 0.12, 0.45); wag += e * Math.sin(q * 34); rock += 0.13 * e * Math.sin(q * 27); nod -= 0.16 * e; turn += 0.30 * e * Math.sin(q * 25); lift += 0.045 * e; }; if (shake > 0) { quack(shake - 0.2); shaken(shake * 0.86 - 0.1); if (shake < 3) list.push([shake - 0.1, 3]); }
    touch.of('duck', (n, q) => { if (n) { nod += 0.55 * during(q, 0, 1.6, 0.22, 0.4) * (0.6 + 0.4 * Math.cos(q * 9)); turn += 0.35 * during(q, 0.1, 1.8, 0.3); } else { quack(q); shaken(q - 0.15); if (q < 3) list.push([q - 0.05, 11]); } }); const place = (n, k) => { const a = FAR[n], b = NEAR[n], e = k, drift = 0.18 * (1 - k), x = mix(a[0], b[0], e) + drift * Math.sin(clock * 0.5) + 0.35 * Math.sin(Math.PI * e), z = mix(a[1], b[1], e ** 1.25); const yaw = mix(a[2], b[2], smooth(e)) + 0.35 * Math.sin(Math.PI * e); return [x, z, yaw]; };
    const [x, z, yaw] = place(0, come[0]), moving = Math.sin(Math.PI * clamp01(come[0])); ma.show(clock, { at: [x, z], yaw, wag: wag + 0.16 * Math.sin(clock * 2.1) * (1 - Math.abs(wag)), rock, nod: nod + 0.05 * Math.sin(clock * 3.4) * moving + 0.03 * Math.sin(clock * 0.9), turn: turn + 0.55 * smooth((come[0] - 0.7) / 0.3) * (0.6 + 0.4 * Math.sin(clock * 0.7)), lift, glow: warm, call }); this.head = ma.done ? ma.on(0, 0.66, 0.42) : V(x, 1.2, z); this.ducks.spray(list);
    young.forEach((d, i) => { const [a, b, c] = place(i + 1, come[i + 1]); d.show(clock + i * 1.3, { at: [a, b], yaw: c, wag: 0.3 * Math.sin(clock * 6 + i * 2), nod: 0.10 * Math.sin(clock * 2.6 + i), /* the young answer her */ call: shake > 0 ? during(shake - 1.25 - i * 0.22, 0, 0.8, 0.08, 0.16) * (0.5 + 0.5 * Math.cos((shake - i * 0.22) * 19)) : 0, turn: 0.4 * Math.sin(clock * 0.8 + i * 2) }); if (come[i + 1] > 0.02 && come[i + 1] < 0.98) water.ring(a, b, clock - ((clock + i * 0.3) % 0.9), 0.35); }); for (const q of [0, 0.7]) water.ring(x, z, clock - ((clock + q) % 1.4), moving > 0.05 || wag ? 0.9 : 0.3);
  }
  /** The crocodile: `near`: how far he has come along the sand, `wake`, `yawn`: 0 to 1. */
  croc(clock, near, wake, yawn, touch, warm) {
    /* on his belly he pushes himself along the bank, straight ahead */ const back = 0.46 + 4.4 * (1 - near) /* he waits far to the right, clear of the letters; he stops two metres from the boat */, g = this.magar.group; g.position.set(LIES.x + 1.9 * (1 - near) - Math.sin(LIES.yaw) * back, LIES.y, LIES.z - Math.cos(LIES.yaw) * back);
    let y = yawn, w = wake, sway = 0, nod = 0; touch.of('magar', (n, q) => { if (n) { sway += 0.30 * swing(q, 1.1, 1.0); w = Math.max(w, hold(q, 0.2, 1.8, 0.8)); nod += 0.08 * Math.sin(Math.PI * clamp01(q / 0.9)); } else { y = Math.max(y, hold(q, 0.55, 1.15, 0.9)); } }); const open = smooth(y); this.magar.show(clock, { lift: mix(mix(-0.10, 0.05, smooth(w)), 0.26, open) + nod, turn: -0.10 * smooth(w), open: 0.60 * open, shut: Math.max(1 - smooth(w), open), gaze: [-0.10, 0.10], glow: warm, sway: sway + 0.35 * Math.sin(near * 26) * Math.sin(Math.PI * near) });
  }
  /** Honey: `low` how far the branch has come, `run` seconds since honey runs, `finger`, `fed`. */
  honey(clock, o, touch, warm) { let more = -1, stir = 0, swings = 0; touch.of('shahad', (n, q) => { if (n) { stir += hold(q, 0.25, 1.6, 1.0); swings += swing(q, 0.8, 0.9); } else { more = q; swings += 0.5 * swing(q, 0.9, 1.4); } }); this.shahad.show(clock, { ...o, more, stir, glow: warm, swing: swings }); }
  /** The palace: `k` how many windows burn. Touched, all lamps go out and come back one by one, or flare. */
  palace(k, touch, warm) { let lit = k, bright = 1 + 0.2 * warm; touch.of('bhavan', (n, q) => { if (n) bright += 0.5 * during(q, 0, 1.6, 0.15, 0.8) * (0.7 + 0.3 * Math.sin(q * 14)); else lit = q < 0.25 ? mix(lit, 0, smooth(q / 0.25)) : Math.min(lit, smooth((q - 0.25) / 1.8)) || lit; if (!n && k < 0.05) lit = 0.9 * hold(q, 0.8, 1.6, 1.2); }); this.bhavan.show(lit, bright); }
  remove() { for (const o of [this.ducks, this.magar, this.shahad, this.bhavan]) o.remove(); this.iris.dispose?.(); }
}

/** Where the six words hang at the end: on a flat screen two rows of three, with a headset three rows of two; the foot of each word. */
const FLAT = { z: -4.05, em: 0.90, grow: 1.4, at: [[0.00, 3.16], [2.05, 3.16], [4.10, 3.16], [0.00, 1.28], [2.05, 1.28], [4.10, 1.28]] }, LENS = { z: -4.3, em: 0.82, grow: 1.1, at: [[0.38, 3.92], [2.44, 3.92], [0.38, 2.44], [2.44, 2.44], [0.38, 0.96], [2.44, 0.96]] };
/** The last picture: under each word a small swing with its thing, before one calm deep blue. */
export class Mela {
  constructor(set, { lotus, salt, cheez }) {
    this.group = new THREE.Group(); this.group.visible = false; set.add(this.group); const h = new Heap(), wood = new THREE.Color('#b9824a'), cord = new THREE.Color('#e6d3a8'); h.board([0, 0, 0], [1.28, 0.045, 0.40], wood, { r: 0.01 }); h.board([0, 0.022, 0.20], [1.32, 0.07, 0.03], new THREE.Color('#d9a05a'), { r: 0.008 }); for (const s of [-1, 1]) { h.bar([[s * 0.60, 0, 0], [s * 0.60, 0.70, 0]], 0.010, cord, { round: 6, rows: 1 }); h.bar([[s * 0.60, -0.03, 0], [s * 0.60, 0.05, 0]], 0.022, wood, { round: 6, rows: 1 }); } this.wood = woody('swing'); this.shape = h.made();
    this.veilStuff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { k: { value: 0 }, clock: { value: 0 } }, vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vAt; uniform float k, clock; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } void main() { vec2 q = vAt * vec2(22.0, 8.4); vec3 light = vec3(0.0); { /* stars, each with its own breath */ vec2 c = floor(q / 0.70), r = vec2(h(c), h(c + 7.0)); vec2 d = q - (c + 0.25 + 0.5 * r) * 0.70; float big = 0.036 + 0.044 * h(c + 3.0), l = length(d), rays = max(0.0, 1.0 - abs(d.x) * abs(d.y) * 1300.0) * smoothstep(big * 2.6, 0.0, l); light += step(0.52, h(c + 11.0)) * mix(vec3(1.0, 0.80, 0.45), vec3(0.62, 0.74, 1.0), h(c + 5.0)) * (exp(-l * l / (big * big * 0.16)) + 0.35 * rays) * (0.55 + 0.35 * sin(clock * (0.8 + h(c + 2.0)) + 6.3 * r.x)); } vec2 e = smoothstep(vec2(0.0), vec2(0.20, 0.10), vAt) * smoothstep(vec2(1.0), vec2(0.80, 0.72), vAt); float a = e.x * e.y * k; gl_FragColor = vec4(vec3(0.026, 0.034, 0.115) + 0.75 * light * smoothstep(0.2, 0.7, a), a * 0.89);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); this.veil = quiet(new THREE.Mesh(new THREE.PlaneGeometry(22, 8.4), this.veilStuff)); this.veil.position.set(1.9, 3.5, -6.4); this.veil.renderOrder = 6; this.veil.visible = false; set.add(this.veil);
    /* the small things are the great ones once more: the same nets, the same colours */ const small = (meshes, scale, at, turn = 0) => { const g = new THREE.Group(); g.scale.setScalar(scale); g.position.set(...at); g.rotation.y = turn; for (const m of meshes) { const c = m.isInstancedMesh ? null : new THREE.Mesh(m.geometry, m.material); if (!c) continue; c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); quiet(c); if (m.material.transparent) c.renderOrder = 8; g.add(c); } return g; };
    this.make = () => [() => small([lotus.mesh, lotus.heart], 0.50, [0, 0.03, 0]), () => { const g = small([salt.hill], 1, [0, 0.022, 0]); g.children[0].position.set(0, 0, 0); g.children[0].scale.set(0.52, 0.50, 0.20); return g; }, () => { const m = cheez.ducks.ma, g = small([{ geometry: cheez.ducks.shared.small, material: m.stuff, position: m.mesh.position, quaternion: m.mesh.quaternion, scale: m.mesh.scale }], 0.68, [0.05, 0.045, 0], -1.05); const e = m.head.clone(true); e.matrixAutoUpdate = false; g.add(e); return g; }, () => { const m = cheez.magar, g = small([{ geometry: m.small, material: m.stuff, position: m.mesh.position, quaternion: m.mesh.quaternion, scale: m.mesh.scale }], 0.33, [0.19, 0.022, 0], -1.25); const e = m.head.clone(true); e.matrixAutoUpdate = false; g.add(e); return g; }, () => { const { jar } = cheez.shahad; jar.show(1, 1, 0.35); return small([jar.gold, jar.top, jar.glass], 0.86, [0, 0.022, 0]); }, () => { const b = cheez.bhavan; return small([b.body, b.trim, b.panes], 0.135, [0, 0.022, -0.02]); }]; void shady; void blend;
  }
  get how() { return this.lens ? LENS : FLAT; }
  /** The foot of word `n`: [x, y, z], and its size. */
  spot(n) { const { how, fit } = this; return { x: how.at[n][0] * fit - 0.2 * (1 - fit), y: 1.5 + (how.at[n][1] - 1.5) * fit, z: how.z, em: how.em * fit }; }
  /** `k`: how much of the last picture is there, `up(n)`: how far word n has come, `lit(n)`: how brightly it is lit. */
  show(clock, k, up, lit, lens, aspect = 1.78) {
    this.lens = lens; /* a narrow window makes all of it smaller, so that the last column stays whole */ this.fit = lens ? 1 : clamp01((0.824 * aspect * 3.71 + 0.08) / 5.4); this.veil.visible = this.group.visible = k > 0.004; if (!this.group.visible) return; this.veilStuff.uniforms.k.value = smooth(k); this.veilStuff.uniforms.clock.value = clock; this.cells ??= this.make().map((make) => { const g = new THREE.Group(), board = quiet(new THREE.Mesh(this.shape, this.wood)), thing = make(); g.add(board, thing); this.group.add(g); return { g, thing, own: thing.scale.x }; });
    this.cells.forEach(({ g, thing, own }, n) => { const s = this.spot(n), u = up(n), l = lit(n); g.visible = u > 0.02; g.position.set(s.x, s.y - 0.74 * this.how.grow * this.fit - 3.6 * (1 - u), s.z); g.scale.setScalar(this.fit * this.how.grow); g.rotation.z = 0.02 * Math.sin(clock * 1.3 + n * 1.7); thing.scale.setScalar(own * (1 + 0.14 * l)); });
  }
  remove() { this.shape.dispose(); this.wood.dispose(); this.veil.geometry.dispose(); this.veilStuff.dispose(); this.group.removeFromParent(); this.veil.removeFromParent(); }
}
void after;
