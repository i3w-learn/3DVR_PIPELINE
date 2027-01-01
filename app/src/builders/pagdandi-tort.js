/**
 * THE TORTOISE of "The Hare and the Tortoise" (pagdandi.js), its hero: how he stands,
 * walks and looks. His shape is in pagdandi-tortoise-shape.js; the picture of his
 * star shell comes from tools/build/pagdandi-pictures.js.
 *
 * A POSE is a record of numbers (see REST). `up` is how high he carries his shell above its
 * height at rest, `neck` how far he stretches it: [forward, up]. A foot is [aside, high, ahead, tip].
 *
 * WALKING (`stroll`) is a sum of the way gone: one foot after another leaves the ground, the
 * weight goes over to the other side first, the shell sways after it. A foot that stands does not slide.
 */
import { Body, Eye, hideStuff, readShell } from './pagdandi-body.js';
import { TORTOISE } from './pagdandi-tortoise-shape.js';
import { Limb, gaze, headTo } from './pagdandi-rig.js';
import { TAU, clamp01, crisp, mix, quiet, smooth } from './pagdandi-stuff.js';

export const REST = {
  x: 0, y: 0, z: 0, yaw: 0, up: 0, pitch: 0, roll: 0, sway: 0, surge: 0, neck: [0, 0], bend: 0, head: [0, 0, 0], jaw: 0, smile: 0.25, breath: 0,
  armL: [0, 0, 0, 0], armR: [0, 0, 0, 0], legL: [0, 0, 0, 0], legR: [0, 0, 0, 0], eyes: { lid: 0, happy: 1, wide: 0, soft: 0.12 }, tail: 0, look: [0, 1.2, 3], sweat: 0,
};
export const being = (more) => { const p = { ...REST, ...more }; if (more.eyes) p.eyes = { ...REST.eyes, ...more.eyes }; return p; };

export const PACE = 0.3;
/** One foot at phase `f`: on the ground for three quarters of a pace, then up and forward. */
function foot(f, start) { const p = (((f - start) % 1) + 1) % 1; if (p < 0.75) return [0, 0, (0.375 - p) * PACE, 0.35 * smooth((p - 0.6) / 0.15)]; const k = (p - 0.75) / 0.25; return [0.022 * Math.sin(k * Math.PI), 0.062 * Math.sin(Math.PI * k ** 0.85), mix(-0.375, 0.375, smooth(k)) * PACE, mix(0.5, -0.22, smooth(k * 1.4)) * (1 - smooth((k - 0.8) / 0.2))]; }
/** On his way: `s` the way gone, metres; `k` how much his shell sways. */
export function stroll(s, k = 1) {
  const f = s / PACE, w = Math.sin((f + 0.12) * TAU);
  return being({ legL: foot(f, 0), armL: foot(f, 0.75), legR: foot(f, 0.5), armR: foot(f, 0.25), sway: -0.02 * k * w, roll: 0.045 * k * w, up: 0.014 + 0.007 * Math.cos(f * TAU * 2), pitch: 0.012 * Math.sin(f * TAU * 2), neck: [0.35 + 0.18 * Math.sin(f * TAU * 2 + 0.7), 0.1], head: [0.03 * w, 0.03 * Math.sin(f * TAU * 2 + 0.4), -0.03 * w], tail: 0.25 * w });
}
/** Where on the way a fore foot comes down: [metres, side]. A little dust and a print stay there. */
export const treads = (s0, s1) => { const list = []; for (let n = Math.floor(s0 / PACE) - 1; n <= Math.ceil(s1 / PACE); n += 1) for (const [f, side] of [[0.75, 1], [0.25, -1]]) { const s = (n + f) * PACE; if (s > s0 && s <= s1) list.push([s, side]); } return list; };

/** Horn: the star picture, polished by the years; the alpha of the picture says how high it stands. */
function hornStuff(map) {
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.52, metalness: 0, envMapIntensity: 0.75, clearcoat: 0.28, clearcoatRoughness: 0.42 }), u = m.userData.u = { warm: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float warm; float gUp = 0.0;').replace('#include <map_fragment>', 'vec4 horn = texture2D(map, vMapUv); gUp = horn.a; diffuseColor.rgb *= horn.rgb * 1.12;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.85, roughness, smoothstep(0.35, 0.7, gUp));')
      .replace('#include <normal_fragment_maps>', '{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), r1 = cross(q1, normal), r2 = cross(normal, q0); float det = dot(q0, r1) * faceDirection, a = texture2D(map, vMapUv + dFdx(vMapUv)).a - gUp, b = texture2D(map, vMapUv + dFdy(vMapUv)).a - gUp; normal = normalize(abs(det) * normal - sign(det) * (a * r1 + b * r2) * 0.011); }')
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * warm * vec3(0.7, 0.55, 0.3) * (0.3 + pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.0));\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'pagdandi-horn'; return m;
}

const P = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
export class Tort {
  constructor(set, map) {
    const b = this.body = new Body(TORTOISE, hideStuff({ size: 4.6, deep: 0.9, shine: 0.66, key: 'tort' })), s = this.space = new THREE.Group(); s.add(b.group); set.add(s); this.skin = b.mesh.material.userData.u; const horn = hornStuff(map); this.horn = horn.userData.u;
    this.shell = b.fix('body', quiet(new THREE.Mesh(readShell(TORTOISE.shell), horn), true, true), [0, 0, 0]);
    this.limbs = [['armL', 'foreL', 'handL', [0.4, 0.1, 1]], ['armR', 'foreR', 'handR', [-0.4, 0.1, 1]], ['thighL', 'shankL', 'footL', [0.5, 0.1, 1]], ['thighR', 'shankR', 'footR', [-0.5, 0.1, 1]]].map(([a, c, d, pole]) => ({ limb: new Limb(b, a, c, d, null, pole), pole: new THREE.Vector3(...pole), at: b.at[d] }));
    this.eyes = TORTOISE.marks.eyes.map((e, i) => { const side = i ? -1 : 1, eye = new Eye(TORTOISE.marks.eye, { iris: '#a86a22', skin: '#8c6d3c', white: '#cdb88c', big: 0.9 }); b.fix('head', eye.mesh, e); eye.mesh.quaternion.setFromEuler(new THREE.Euler(-0.06, 0.72 * side, 0, 'YXZ')); return { eye }; });
  }
  show(p, { lid = 0, clock = 0, spot = null } = {}) {
    const b = this.body, j = b.joint; b.rest(); b.group.position.set(p.x, p.y, p.z); b.group.rotation.set(0, p.yaw, 0); const air = 0.006 * Math.sin(clock * 1.5) + 0.016 * p.breath;
    j.body.position.x += p.sway; j.body.position.y += p.up + air * 0.4; j.body.position.z += p.surge; j.body.rotation.set(p.pitch, 0, p.roll, 'YXZ');
    const [out, up] = p.neck; j.neck1.position.z += 0.03 * out; j.neck2.position.z += 0.05 * out; j.neck2.position.y += 0.03 * up; j.neck3.position.z += 0.04 * out - 0.01 * up; j.neck3.position.y += 0.04 * up - 0.02 * out; j.neck1.rotation.set(0.12 * out - 0.12 * up - 0.4 * p.pitch, p.head[0] * 0.18, 0); j.neck2.rotation.set(0.12 * out - 0.1 * up + p.bend * 0.5, p.head[0] * 0.22, 0); j.neck1.scale.setScalar(1 + 0.5 * air);
    b.group.updateMatrixWorld(true); headTo(b, 'neck3', 'head', p.head, 0.4); [p.armL, p.armR, p.legL, p.legR].forEach(([x, y, z, tip], i) => { const { limb, pole, at } = this.limbs[i], s = i % 2 ? -1 : 1; P.set(at[0] + x * s, at[1] + y, at[2] + z); W.copy(pole).normalize(); Q.setFromEuler(E.set(tip, 0, 0)); P.y += 0.05 * Math.abs(Math.sin(tip)); limb.reach(P, W, Q); });
    j.jaw.rotation.x = p.jaw * 0.56 - 0.035; j.jaw.position.y += 0.0035 - 0.006 * p.jaw; j.tail.rotation.set(0, p.tail, 0); b.group.updateMatrixWorld(true); if (spot) gaze(this.eyes, spot, 0.3); const { eyes: e } = p; for (const { eye } of this.eyes) { const { u } = eye, own = crisp(e.lid), shut = Math.max(own, lid * (1 - own)); u.lid.value = shut; eye.mesh.scale.z = 1 - 0.2 * shut; u.happy.value = e.happy * clamp01(e.lid * 4); u.wide.value = e.wide; u.soft.value = e.soft; }
  }
  spot(name, out, x = 0, y = 0, z = 0) { out.set(x, y, z); this.body.joint[name].localToWorld(out); return this.space.worldToLocal(out); }
  remove() { this.shell.geometry.dispose(); this.shell.material.dispose(); this.body.remove(); for (const { eye } of this.eyes) { eye.mesh.geometry.dispose(); eye.mesh.material.dispose(); } }
}
