/**
 * The tin car of "My toys" (pitara.js): pressed in one piece (its shape: tools/build/pitara-car.js), printed with windows, doors and lines, with bright
 * bumpers, rubber tyres and a brass key in its back that turns as it runs. 0 is the ground under its middle, +z is where it drives to. True metres.
 */
import { level, threefold } from './pitara-halka.js';
import { CLOTH, Form, METAL, PLAIN, lac, turned } from './pitara-maal.js';
import { TAU, U, lists, patch, shady, sunlit, tint } from './pitara-stuff.js';

const CHROME = { kind: METAL, trait: [0.12, 1, 0], color: tint('#dfe3e8') }, BRASS = { kind: METAL, trait: [0.22, 1, 0], color: tint('#e2ad48') };
/** Its wheels: ahead, behind; to the side; how large. How long and high it is. */
export const CAR = { z: [0.100, -0.102], x: 0.0700, r: 0.0365, long: 0.352, tall: 0.152 };

/** Printed tin: everything on it is drawn by numbers for each point, so its lines are sharp from near. */
function tin() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0, envMapIntensity: 1.1 }); m.onBeforeCompile = (s) => {
    s.uniforms.grainMap = U.grain; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float shade; varying float vShade; varying vec3 vAt; varying vec3 vOut;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvAt = position * 10.0; vOut = normal; vShade = shade;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>
varying float vShade; varying vec3 vAt; varying vec3 vOut; uniform sampler2D grainMap;
float pane(vec2 p, vec2 a, vec2 b, float r) { vec2 q = abs(p - 0.5 * (a + b)) - 0.5 * (b - a) + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float ink(float d) { float w = fwidth(d) + 1e-4; return 1.0 - smoothstep(-w, w, d); } float stroke(float d, float w) { return ink(abs(d) - w); }`], ['#include <color_fragment>', `#include <color_fragment>
vec3 n = normalize(vOut), q = vAt; float side = smoothstep(0.50, 0.60, abs(n.x)), sideIs = step(0.55, abs(n.x)), x = abs(q.x); vec3 blue = vec3(0.010, 0.205, 0.560), cream = vec3(0.86, 0.75, 0.52), glass = vec3(0.020, 0.050, 0.085), line = vec3(0.90, 0.55, 0.05);
float roofLine = q.y - (1.335 + 0.05 * cos(q.z * 1.3)); vec3 c = mix(blue, cream, ink(-roofLine)); /* a cream band along its side, with a gold line above and below */ float belt = q.y - (0.700 + 0.055 * sin((q.z + 0.4) * 1.1)); c = mix(c, cream, side * ink(abs(belt) - 0.055)); c = mix(c, line, side * stroke(abs(belt) - 0.080, 0.011));
float lean = (q.y - 1.12) * 0.62, w1 = pane(vec2(q.z + lean * 0.62, q.y), vec2(-0.045, 0.945), vec2(0.505, 1.285), 0.075), w2 = pane(vec2(q.z - lean * 0.40, q.y), vec2(-0.690, 0.945), vec2(-0.125, 1.285), 0.085), f1 = pane(vec2(x, q.y), vec2(-0.6, 0.955), vec2(0.440 - 0.10 * (q.y - 0.95), 1.270), 0.085), ws = min(w1, w2), front = (1.0 - side) * smoothstep(0.26, 0.34, abs(n.z)) * smoothstep(0.86, 0.90, q.y), inside = ink(ws) * side + ink(f1) * front;
c = mix(c, cream * 1.05, ink(ws - 0.030) * side + ink(f1 - 0.030) * front); float sky = smoothstep(0.96, 1.28, q.y); c = mix(c, mix(glass, vec3(0.10, 0.19, 0.27), sky), inside); /* two printed gleams on each pane */ float slant = (sideIs > 0.5 ? q.z : q.x) + q.y * 0.55, f = fract(slant * 1.55); c = mix(c, vec3(0.32, 0.45, 0.52), inside * (smoothstep(0.065, 0.045, abs(f - 0.36)) + smoothstep(0.028, 0.012, abs(f - 0.50))));
/* doors, their handles, the slits of the bonnet */ float d1 = pane(vec2(q.z, q.y), vec2(-0.055, 0.40), vec2(0.515, 0.915), 0.07), d2 = pane(vec2(q.z, q.y), vec2(-0.655, 0.40), vec2(-0.085, 0.915), 0.07); c *= 1.0 - 0.62 * side * step(0.42, q.y) * max(stroke(d1, 0.007), stroke(d2, 0.007)); c = mix(c, vec3(0.75), side * max(ink(pane(q.zy, vec2(0.02, 0.815), vec2(0.115, 0.840), 0.012)), ink(pane(q.zy, vec2(-0.585, 0.815), vec2(-0.49, 0.840), 0.012))));
if (n.z > 0.45 && q.y < 0.86) { float g = pane(vec2(x, q.y), vec2(-0.34, 0.50), vec2(0.30, 0.70), 0.05); c = mix(c, vec3(0.03), ink(g)); c = mix(c, vec3(0.82, 0.84, 0.86), ink(g) * ink(abs(fract(q.y * 21.0) - 0.5) - 0.25)); c = mix(c, vec3(0.85), stroke(g, 0.014)); }
if (n.z < -0.45 && q.y < 0.95) { float p = pane(vec2(x, q.y), vec2(-0.3, 0.50), vec2(0.22, 0.61), 0.02); c = mix(c, cream, ink(p)); c = mix(c, vec3(0.05), stroke(p, 0.008)); }
c = mix(c, vec3(0.015), ink(q.y - 0.335)); diffuseColor.rgb = c * (0.93 + 0.10 * texture2D(grainMap, q.zy * vec2(0.21, 0.33)).g); float rough = 0.13 + 0.16 * texture2D(grainMap, q.zy * 0.4 + 0.2).g - 0.06 * inside;`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = rough;'], ['#include <opaque_fragment>', '{ float up = max(0.0, (vRoom.y - roomAt.y) * roomAt.w); vec3 wn = inverseTransformDirection(normal, viewMatrix); outgoingLight *= mix(0.30, 1.0, vShade) * (1.0 - 0.55 * exp(-up * 20.0) * clamp(0.62 - 0.62 * wn.y, 0.0, 1.0)); }\n#include <opaque_fragment>']]); sunlit(s);
  }; m.customProgramCacheKey = () => 'pitara-tin'; return m;
}

export class Motor {
  constructor(on, stuff) {
    this.group = new THREE.Group(); on.add(this.group); this.body = new THREE.Group(); this.group.add(this.body); this.tin = tin(); this.done = false;
    lists('pitara_car.bin').then(({ head, lists: l }) => { if (this.gone) return; const g = this.shape = new THREE.BufferGeometry(), k = head.far / 32767; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(l.at, (v) => v * k), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(l.normal, (v) => v / 127), 3)); g.setAttribute('shade', new THREE.BufferAttribute(l.shade, 1, true)); g.setIndex(new THREE.BufferAttribute(l.index, 1)); g.computeBoundingSphere(); this.body.add(threefold(shady(new THREE.Mesh(g, this.tin)), 0.0105, 0.030)); { const far = this.group.userData.isFar; this.group.userData.isFar = undefined; level(this.group, !!far); } this.done = true; }).catch((e) => { this.done = true; console.error('[pitara] no car', e); });
    const f = new Form(0.6), Q = Math.PI / 2, red = tint('#c51f26');
    // Bumpers bent round the corners, lamps in bright rings, red lamps behind, a dark floor.
    for (const s of [1, -1]) { const z = s * 0.170; f.bar([[-0.0720, 0.0400, z - s * 0.030], [-0.0680, 0.0400, z - s * 0.006], [-0.0420, 0.0400, z + s * 0.007], [0, 0.0400, z + s * 0.0100], [0.0420, 0.0400, z + s * 0.007], [0.0680, 0.0400, z - s * 0.006], [0.0720, 0.0400, z - s * 0.030]], 0.0058, { rows: 26, across: 8, ...CHROME }); for (const x of [-0.026, 0.026]) f.egg([x, 0.0415, z + s * 0.0125], [0.0052, 0.0110, 0.0048], { rows: 6, across: 8, ...CHROME }); }
    for (const x of [-0.0545, 0.0545]) { f.at(f.put(x, 0.0720, 0.1500, [Q, 0, 0]), () => { f.lathe(turned([[0.0125, -0.040], [0.0160, -0.018], [0.0180, -0.004], [0.0185, 0.003], [0.0150, 0.0060], [0.0138, 0.0030]], 2), { across: 20, ...CHROME }); f.lathe(turned([[0.0140, 0.0030], [0.0095, 0.0066], [0, 0.0082]], 2), { across: 18, kind: PLAIN, trait: [0.06, 0, 0], color: tint('#fff3cf') }); }); f.egg([x * 1.06, 0.0690, -0.1615], [0.0085, 0.0120, 0.0065], { rows: 7, across: 10, kind: PLAIN, trait: [0.12, 0, 0], color: tint('#d2161a') }); }
    f.box([0, 0.0345, 0], [0.108, 0.010, 0.300], 0.003, { kind: PLAIN, trait: [0.7, 0, 0], color: tint('#1c1a1c') }); this.trim = f.mesh(stuff); this.body.add(this.trim);
    // The key: two round wings on a stem.
    const k = new Form(0.6); k.at(k.put(0, 0, 0, [-Q, 0, 0]), () => k.lathe(turned([[0.0036, -0.006], [0.0036, 0.022], [0.0060, 0.024], [0.0060, 0.030], [0, 0.031]], 1), { across: 10, ...BRASS })); for (const s of [-1, 1]) k.bar(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return [s * 0.0135 + Math.cos(a) * 0.0100, Math.sin(a) * 0.0125, -0.0275]; }), 0.0031, { ring: true, rows: 18, across: 6, ...BRASS }); this.key = k.mesh(stuff); this.key.position.set(0, 0.0900, -0.1600); this.key.scale.setScalar(1.25); this.body.add(this.key);
    // Rubber tyres with a tread, a red disc, a bright cap.
    const w = new Form(0.6), r = CAR.r, b = 0.0150, rub = tint('#26221f'); w.at(w.put(0, 0, 0, [0, 0, -Q]), () => { w.lathe(turned([[r * 0.62, -b * 0.80], [r * 0.80, -b], [r * 0.95, -b * 0.82], [r, -b * 0.35], [r, b * 0.35], [r * 0.95, b * 0.82], [r * 0.80, b], [r * 0.62, b * 0.80]], 2), { across: 28, kind: PLAIN, trait: [0.72, 0, 0], color: (u, v, p) => { const q = Math.hypot(p[0], p[2]) / r; return rub.map((c) => c * (q > 0.97 ? 1.15 : q > 0.82 && q < 0.88 ? 9 : 1)); } }); w.lathe(turned([[r * 0.66, b * 0.60], [r * 0.58, b * 0.86], [r * 0.36, b * 0.70]], 2), { across: 24, kind: PLAIN, trait: [0.18, 0, 0], color: red }); w.lathe(turned([[r * 0.38, b * 0.66], [r * 0.32, b * 1.02], [r * 0.16, b * 1.18], [0, b * 1.22]], 2), { across: 18, ...CHROME }); }); this.wheels = shady(new THREE.InstancedMesh(w.geometry(), stuff, 4)); this.wheels.frustumCulled = false; this.group.add(this.wheels); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler();
    for (const m of [this.trim, this.key]) threefold(m, 0.010, 0.020);
  }
  /** `at` [x, y, z], `way`: where to it looks; `roll`: how far its wheels have run (metres); `steer`; `lean` [nose down, to its right]; `spin`: the turning of its key. */
  show(at, way, { roll = 0, steer = 0, lean = [0, 0], spin = 0, tip = 0 } = {}) {
    this.group.position.set(...at); this.group.rotation.set(tip, way, 0, 'YXZ'); this.body.rotation.set(lean[0], 0, lean[1]); this.body.position.y = 0.001 * Math.sin(roll * 170); this.key.rotation.z = spin; let k = 0; for (const [i, z] of CAR.z.entries()) for (const s of [1, -1]) { this.q.setFromEuler(this.e.set(0, i ? 0 : steer, 0)); const a = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), roll / CAR.r); this.q.multiply(a); if (s < 0) this.q.multiply(a.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)); this.m.compose(new THREE.Vector3(s * CAR.x, CAR.r, z), this.q, new THREE.Vector3(1, 1, 1)); this.wheels.setMatrixAt(k, this.m); k += 1; } this.wheels.instanceMatrix.needsUpdate = true;
  }
  remove() { this.gone = true; this.shape?.dispose(); this.tin.dispose(); }
}
void CLOTH; void lac;
