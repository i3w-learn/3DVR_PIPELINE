/**
 * The puppy of "Sunny day and rainy day" (barkha.js): he sits by them on the wall, is not sure about the dark cloud, runs after the boy to the
 * puddle, and shakes himself so that all are wet. He is the one of the farm yard (mamta-janwar.js), and stands in this weather. Registers nothing.
 */
import { Janwar } from './mamta-janwar.js';
import { as, sit, trot } from './mamta-chaal.js';
import { floorAt } from './barkha-chaal.js';
import { SEAT } from './barkha-ghar.js';
import { STORM, SUNWARD } from './barkha-kahani.js';
import { V, clamp, clamp01, joined, mix, smooth } from './barkha-stuff.js';

const PUP = 0.86, SAT = [0.155, -2.075], wayOf = (list) => new THREE.CatmullRomCurve3(list.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
/** From the wall down and through the dry hollow to the others: he sits beside the boy, under the large leaves. */
const HOMEWAY = wayOf([SAT, [0.34, -2.02], [0.60, -2.02], [0.84, -2.36], [1.22, -2.52], [1.50, -2.76], [1.57, -2.93]]), FAR = HOMEWAY.getLengths(280), LONG = FAR.at(-1), LEAP = [0.12, 0.46];
const heightAt = (s, x, z) => { const k = clamp01((s - LEAP[0]) / (LEAP[1] - LEAP[0])); return k <= 0 ? SEAT + 0.001 : k < 1 ? mix(SEAT, floorAt(z, x), k * k) + 0.10 * Math.sin(Math.PI * k) : floorAt(z, x); };
export class Pup {
  constructor(set) { this.space = new THREE.Group(); set.add(this.space); this.one = new Janwar(this.space, 'pilla'); this.one.ready.then((a) => { if (a.built) { joined(a.body.mesh.material, 'fur', { wet: 0.5, dark: 0.75, shine: 0.6 }); this.done = true; } }).catch((e) => { this.done = true; console.error('[barkha] no puppy', e); }); this.at = V(0.16, 0.4, -2.07); }
  get ready() { return Boolean(this.done); }
  /** `how`: { sit, look, ears (0 to 1: laid back), doze, run: [from, to] the way home }; `seen(name)`: where a face is. */
  show(clock, t, how, seen) {
    this.space.visible = Boolean(how); const a = this.one; if (!how || !a.built) return; const { run } = how, k = run ? clamp01((t - run[0]) / (run[1] - run[0])) : how.home ? 1 : 0, q = mix(k, smooth(k), 0.5), p0 = HOMEWAY.getPointAt(q), g = HOMEWAY.getTangentAt(q), long = HOMEWAY.getLength(), moving = run ? smooth((t - run[0]) / 0.3) * smooth((run[1] - t) / 0.3) : 0, rest = q > 0.5 ? -0.25 : -0.12, turn = Math.atan2(g.x, g.z), yaw = rest + Math.atan2(Math.sin(turn - rest), Math.cos(turn - rest)) * smooth(moving), hopping = how.hop === undefined ? 0 : Math.max(0, t - how.hop) , y = heightAt(q * LONG, p0.x, p0.z) + (hopping ? 0.07 * Math.abs(Math.sin(hopping * 5.4)) : 0); this.space.position.set(p0.x, y, p0.z); /* he shakes himself: from the nose to the tail, quickly */ const sh = how.shake === undefined ? 0 : smooth((t - how.shake) / 0.16) * (1 - smooth((t - how.shake - 0.95) / 0.4)), wag = Math.sin((t - (how.shake ?? 0)) * 47); this.shakes = sh; this.space.rotation.set(0, 0, 0.17 * sh * wag);  this.space.scale.setScalar(PUP); this.at.set(p0.x, y + 0.15, p0.z);
    const to = how.look === 'child' ? V(0, 0.9, 0) : how.look === 'sun' ? V(...SUNWARD) : Array.isArray(how.look) ? V(...how.look) : how.look === 'STORM' ? V(...STORM) : how.look === 'BOW' ? V(0.2, 1.7, -2.2) : seen(how.look) ?? V(0, 0.9, 0), d = to.clone().sub(this.at), side = clamp(Math.atan2(Math.sin(Math.atan2(d.x, d.z) - yaw), Math.cos(Math.atan2(d.x, d.z) - yaw)), -1.1, 1.1), up = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.3, 0.75), ears = how.ears ?? 0, s = (how.sit ?? 0) * (1 - moving), doze = how.doze ?? 0; let p = as(a.STAND, { yaw, neck: [side * 0.45, -up * 0.42 * (1 - doze)], head: [side * 0.55, -up * 0.5 + 0.1 * doze, 0.10 * Math.sin(clock * 0.6) + 0.30 * (how.tilt ?? 0) + 0.62 * sh * Math.sin((t - (how.shake ?? 0)) * 47 + 0.9)], wag: how.glad ? 0.55 : 0.2, flick: how.glad ?? 0.5 * (1 - ears), smile: 0.6 * (1 - ears), jaw: 0.34 * (1 - ears) * (0.7 + 0.3 * Math.sin(clock * 7)), tongue: 0.5 * (1 - ears), curl: -0.35, brow: 0.8 * ears, earL: [-0.25 * ears, -0.5 * ears + 0.9 * sh * wag, 0], earR: [-0.25 * ears, -0.5 * ears - 0.9 * sh * wag, 0], tail: [0.9 - 1.3 * ears, 0], eyes: { ...a.STAND.eyes, happy: doze > 0.6 ? 1 : 0, lid: 0, wide: 0.5 * ears, sad: 0.35 * ears } }); if (s > 0) p = sit(p, a.home, s, 0.070); if (moving > 0.01) p = trot(p, a.home, long * q / PUP, { long: 0.36, high: 0.05, fold: 1.1, spring: 0.02 }); a.show(p, { clock, far: 2 });
  }
  glow(k) { if (this.one.built) this.one.glow(k); }
  remove() { this.one.remove(); this.space.removeFromParent(); }
}
