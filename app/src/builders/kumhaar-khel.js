/**
 * The small round after each group of "व्यंजन" (kumhaar.js): a photograph of a thing hangs on the big tile, under it stand three letters of the group, each solid on a small
 * tile of its own: with which does its name begin? (khel: game.)
 *
 * A wrong one shakes its head kindly and grows a little pale; the right one hops into the light. Nobody has to touch: after a while the right one hops by itself. What was
 * touched is kept with its second in the step, so a pause changes nothing and a step begun anew is a new question. The photographs were taken of the lesson's own things
 * (textures/kumhaar_cards.webp, by tools/build/kumhaar-cards.js). No words are spoken here. Registers nothing.
 */
import { Thos } from './kumhaar-akshar.js';
import { ASK, LETTERS, hueOf } from './kumhaar-jagah.js';
import { Pile, at, beam } from './kumhaar-karigar.js';
import { TAU, clamp01, mix, picture, quiet, shady, smooth } from './kumhaar-stuff.js';

const after = (t, from, over = 0.3) => smooth((t - from) / over), hump = (t, from, over) => { const k = (t - from) / over; return k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k); }, pop = (t, over = 0.4) => { const k = clamp01(t / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** Seconds of a round: the picture comes, the tiles come, it is solved by itself, all goes again. */
export const ROUND = { photo: 0.75, tiles: 1.25, self: 5.0, ends: 8.4 };
const CELLS = [3, 3];

export class Khel {
  constructor(on, stuff) {
    this.group = new THREE.Group(); on.add(this.group); this.picks = []; this.map = picture('kumhaar_cards.webp'); this.photo = new THREE.Group(); this.group.add(this.photo); const P = new Pile({ wood: 0.8 }), w = 1, h = 0.75; for (const s of [1, -1]) { P.add('wood', beam(w + 0.09, 0.05, 0.045, 0.010), at(0, s * (h / 2 + 0.018), 0.008), '#8b5a34', { along: 'x' }); P.add('wood', beam(0.05, h + 0.05, 0.045, 0.010), at(s * (w / 2 + 0.018), 0, 0.008), '#8b5a34', { along: 'y' }); } P.build(this.photo, stuff, { whole: ['wood'] });
    this.u = { map: { value: this.map }, cell: { value: new THREE.Vector2() }, dim: { value: 1 } }; this.picture = quiet(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D map; uniform vec2 cell; uniform float dim; varying vec2 v; void main() { vec2 q = clamp(v, 0.004, 0.996); gl_FragColor = vec4(texture2D(map, vec2((cell.x + q.x) / ${CELLS[0]}.0, 1.0 - (cell.y + 1.0 - q.y) / ${CELLS[1]}.0)).rgb * dim, 1.0);\n#include <colorspace_fragment>\n}` }))); this.photo.add(this.picture);
    const s = new THREE.Shape(), a = 0.5, r = 0.07; s.moveTo(-a + r, -a); for (const [x, y, from] of [[a - r, -a + r, -90], [a - r, a - r, 0], [-a + r, a - r, 90], [-a + r, -a + r, 180]]) for (let i = 0; i <= 5; i += 1) { const t = ((from + i * 18) * Math.PI) / 180; s.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } this.slab = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2, curveSegments: 2 }); this.slab.translate(0, 0, -0.085); { const k = new Float32Array(this.slab.attributes.position.count * 3), c = new THREE.Color('#d9b283'); for (let i = 0; i < k.length; i += 3) k.set([c.r, c.g, c.b], i); this.slab.setAttribute('color', new THREE.BufferAttribute(k, 3)); }
    this.tiles = [0, 1, 2].map(() => { const g = new THREE.Group(), clay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.6, emissive: '#ffcf70', emissiveIntensity: 0 }), m = shady(new THREE.Mesh(this.slab, clay), true); g.add(m); this.group.add(g); return { g, m, clay, letter: new Thos(g) }; }); this.group.visible = false;
  }
  get done() { return Boolean(this.map.userData.ready); }
  /** Somebody touched tile `k` in second `t` of step `i`. */
  pick(i, t, k) { if (this.right === k ? this.wonAt < 90 && t > this.wonAt : t > this.wonAt) return; if (this.picks.some((p) => p.i === i && p.k === k && t - p.t < 0.8 && t >= p.t)) return; this.picks.push({ i, t, k }); }
  /** One moment: `r` seconds since the round began. `spark(x, y, z, size, hue, strength)`. Gives back how long ago it was solved, or -1. */
  show(i, step, t, L, spark, clock) {
    const on = step.round && t > step.round.from; this.group.visible = Boolean(on); this.places = []; if (!on) { if (this.picks.length && this.picks[0].i !== i) this.picks = []; this.wonAt = 1e9; return -1; } const r = t - step.round.from, row = ASK[step.round.n], ns = [...row[1]].map((c) => LETTERS.indexOf(c)), right = this.right = step.round.right; /* a step begun anew forgets what was touched later than now */ this.picks = this.picks.filter((p) => p.i === i && p.t <= t + 0.001);
    const hit = this.picks.find((p) => p.k === right), wonAt = this.wonAt = Math.min(hit?.t ?? 1e9, step.round.from + ROUND.self), won = t - wonAt, end = after(r, ROUND.ends - 0.35, 0.35), P = L.photo, grow = pop(r - ROUND.photo, 0.45) * (1 - end); this.photo.visible = grow > 0.01; this.photo.position.set(P[0], P[1] + 0.03 * hump(won, 0.1, 0.4), P[2]); this.photo.scale.setScalar(Math.max(0.001, P[3] * grow)); this.photo.rotation.z = 0.012 * Math.sin(clock * 1.7); this.u.cell.value.set(step.round.n % CELLS[0], Math.floor(step.round.n / CELLS[0]));
    this.tiles.forEach((q, k) => { const from = ROUND.tiles + 0.18 * k, a = pop(r - from, 0.42) * (1 - end), mine = k === right, w = won > 0, x = L.three.x + (k - 1) * L.three.gap; let shake = 0, pale = 0; for (const p of this.picks) if (p.k === k && !mine) { const g = t - p.t; shake += Math.sin(g * 13) * Math.exp(-g * 2.6) * 0.42; pale = Math.max(pale, after(g, 0.1, 0.4)); } if (w && !mine) pale = Math.max(pale, 0.8 * after(won, 0, 0.4)); const hop = mine && w ? 0.20 * hump(won, 0.05, 0.44) + 0.10 * hump(won, 0.52, 0.36) + 0.07 * hump(won, 1.3, 0.36) : 0, sq = mine && won > 0.49 ? 0.12 * Math.exp(-(won - 0.49) * 7) * Math.cos((won - 0.49) * 18) : 0; void sq;
      q.g.visible = a > 0.01; q.g.position.set(x, L.three.y + (mine && w ? 0.035 * after(won, 0, 0.3) : 0) - 0.03 * pale + 0.012 * Math.sin(clock * 1.6 + k), L.three.z + (mine && w ? 0.03 * after(won, 0, 0.3) : -0.05 * pale)); q.g.rotation.set(0, shake - x * 0.10, 0.02 * Math.sin(clock * 1.2 + k * 2)); q.g.scale.setScalar(Math.max(0.001, L.three.em * a * (1 + 0.08 * (mine && w ? after(won, 0, 0.3) : 0) - 0.10 * pale))); q.clay.emissiveIntensity = mine && w ? 0.42 * after(won, 0, 0.3) : 0; q.clay.color.setScalar(1 - 0.35 * pale);
      const n = ns[k], near = mine && w; q.letter.show(n, { at: [0, (near ? hop / L.three.em : 0) - 0.01, 0.07 + (near ? 0.42 * Math.sin(Math.PI * after(won, 0.05, 0.5)) : 0)], size: 0.86, thick: 0.75, wide: 1 + sq * 0.5, tall: 1 - sq, turn: [0, near ? TAU * after(won, 0.05, 0.5) : 0.10 * Math.sin(clock * 1.9 + k), 0], glow: near ? 0.35 * after(won, 0, 0.3) : r > 2.6 && !w ? 0.18 * hump((r - 2.6) % 1.5, 0.2 * k, 0.45) : 0 }); q.letter.stuff.color.setScalar(1 - 0.30 * pale); if (a > 0.5) this.places.push([k, x, L.three.y, L.three.z, 0.5 * L.three.em]);
      if (near) for (let c = 0; c < 22; c += 1) { const g = (won - 0.05 - 0.03 * (c % 5)) / 1.1; if (g <= 0 || g >= 1) continue; const b = (c / 22) * TAU, far = 0.28 + 0.30 * g + 0.05 * (c % 3); spark(x + Math.sin(b) * far, L.three.y + Math.cos(b) * far * 0.9, L.three.z + 0.05, 0.05 + 0.03 * (c % 3), c % 2 ? '#ffd873' : hueOf(n)[0], 0.9 * (1 - g)); } });
    return Math.max(-1, won > 0 ? won : -1);
  }
  remove() { for (const q of this.tiles) { q.letter.remove(); q.clay.dispose(); } this.slab.dispose(); this.picture.geometry.dispose(); this.picture.material.dispose(); this.map.dispose(); this.group.removeFromParent(); }
}
void mix;
