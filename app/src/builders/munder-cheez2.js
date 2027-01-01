/**
 * More of the things the words of "Anusvar and Chandrabindu" name (munder.js): the conch, the palm leaf fan, the full moon, the camel and the bamboo flute (the snake: munder-saanp.js). As in
 * munder-cheez.js each sleeps with little colour until the mark has settled on its word. What a person holds (`held`) is told where it is by a matrix, the others stand by themselves.
 * Registers nothing.
 */
import { C, V, joined, sleeper, tube } from './munder-cheez.js';
import { as, kneel } from './munder-oont-chaal.js';
import { Janwar } from './munder-oont-janwar.js';
import { Chunai, PLASTER, STONE, of } from './munder-raaj.js';
import { TAU, U, after, clamp01, during, mix, patch, picture, quiet, shady, smooth } from './munder-stuff.js';

const CAP = (m) => `outgoingLight *= min(1.0, ${m} / max(max(outgoingLight.r, outgoingLight.g), max(outgoingLight.b, 0.001)));`;
const net = (rows, cols, at, flip = false) => { const p = [], uv = [], id = []; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { p.push(...at(i / rows, j / cols)); uv.push(j / cols, i / rows); if (i < rows && j < cols) { const a = i * (cols + 1) + j, b = a + cols + 1; id.push(...(flip ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g; };

/* ------------------------------------------------------------------------------- conch -- */
/** The shell of a conch: one tube that goes round its axis and grows by the same part in every turn; the last turn runs out into the long canal. 1 is its length; the end one blows into is at +y, its open lip looks along +z. */
export class Shankh {
  constructor(on) {
    this.group = new THREE.Group(); on.add(this.group); this.held = true; this.wake = { value: 0 }; const TURNS = 5.15, g = Math.log(1.62) / TAU, LONG = 2.86;
    const shape = net(112, 20, (u, v) => { const q = -TURNS * TAU * (1 - u ** 0.72), R = Math.exp(g * q), s = v * TAU + 0.5, cs = Math.cos(s), sn = Math.sin(s), last = smooth((q + TAU * 0.95) / (TAU * 0.9)), lip = smooth((q + 0.55) / 0.55), knob = 1 + 0.045 * Math.cos(q * 9) * Math.exp(-(((s - 0.95) / 0.5) ** 2)); let r = 0.36 + (0.40 + 0.09 * lip) * cs, y = sn > 0 ? 0.44 * sn : (0.52 + 1.12 * last) * sn; const low = Math.max(0, -sn) * last; r = mix(r, 0.13 + 0.10 * cs, low ** 1.6 * 0.92); r *= knob; return [Math.cos(q) * r * R, (y - 1.16) * R, Math.sin(q) * r * R].map((c, i) => (i === 1 ? c / LONG + 0.5 : c / LONG)); });
    const m = sleeper(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.30, clearcoat: 0.6, clearcoatRoughness: 0.18, side: THREE.DoubleSide, envMapIntensity: 0.5, toneMapped: false }), this.wake, [-0.5, 0.5], (s) => { s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec2 vS;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvS = uv;']]); s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec2 vS;'],
      ['#include <color_fragment>', '{ float bands = 0.5 + 0.5 * sin(vS.x * 75.0), grow = 0.5 + 0.5 * sin(pow(vS.y, 1.6) * 330.0), warm = smoothstep(0.35, 0.95, sin(vS.y * 47.0 + vS.x * 6.0) * 0.5 + 0.5); vec3 c = mix(vec3(0.84, 0.79, 0.70), vec3(0.60, 0.36, 0.20), 0.62 * warm * (0.35 + 0.65 * bands)); c *= 0.93 + 0.05 * bands + 0.04 * grow; diffuseColor.rgb = gl_FrontFacing ? c : vec3(0.80, 0.42, 0.33); }'],
      ['#include <opaque_fragment>', `{ float f = clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0); vec3 sheen = 0.5 + 0.5 * cos(7.0 * (1.0 - f) + vS.y * 9.0 + vec3(0.0, 2.0, 4.0)); { float lum = dot(outgoingLight, vec3(0.3, 0.55, 0.15)) / max(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)), 0.02); /* pearl keeps its white in the red evening */ outgoingLight = mix(outgoingLight, diffuseColor.rgb * lum * vec3(1.03, 1.0, 0.94), 0.62); } outgoingLight = outgoingLight * mix(vec3(1.0), 0.72 + 0.52 * sheen, 0.60 * (1.0 - f)) + diffuseColor.rgb * 0.20; ${CAP('0.84')} }\n#include <opaque_fragment>`]]); }, 'shankh');
    this.mesh = shady(new THREE.Mesh(shape, m)); this.group.add(this.mesh);
  }
  show({ wake }) { this.wake.value = wake; }
  at(out) { return out.set(0, 0, 0); }
}

/* --------------------------------------------------------------------------------- fan -- */
/** A hand fan of palm leaf: ribs that run out from the stalk, a border of red cloth, a bamboo handle. 1 is half the width of the leaf; the hand holds it at the origin. */
export class Pankha {
  constructor(on) {
    this.group = new THREE.Group(); on.add(this.group); this.held = true; this.wake = { value: 0 }; const leaf = net(12, 84, (u, v) => { const a = v * TAU, r = u * (1 + 0.012 * Math.cos(a * 42)), x = Math.sin(a) * r, y = Math.cos(a) * r * 0.92, ray = Math.atan2(x, y + 1.25); return [x, y + 1.62, 0.026 * Math.cos(ray * 62) * smooth(u * 3) * (1 - 0.8 * smooth((u - 0.86) / 0.06)) - 0.10 * x * x]; });
    const m = sleeper(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.3, toneMapped: false }), this.wake, [0.6, 2.6], (s) => { s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec2 vL;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvL = vec2(position.x, (position.y - 1.62) / 0.92);']]); s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec2 vL;'],
      ['#include <color_fragment>', '{ float r = length(vL), a = atan(vL.x, vL.y), ray = atan(vL.x, vL.y * 0.92 + 1.25), e = fwidth(r) + 0.004, rib = 0.5 + 0.5 * cos(ray * 62.0); vec3 c = mix(vec3(0.42, 0.26, 0.075), vec3(0.74, 0.55, 0.22), rib); c = mix(c, vec3(0.35, 0.42, 0.10), 0.30 * (1.0 - smoothstep(0.1, 0.8, r))); float ring = smoothstep(0.045 + e, 0.045 - e, abs(r - 0.56)); c = mix(c, vec3(0.62, 0.06, 0.05), ring); vec3 cloth = vec3(0.60, 0.035, 0.055); float leafs = abs(fract(a * 7.0) - 0.5) * 2.0, dots = 1.0 - smoothstep(0.30 - 0.1, 0.30 + 0.1, length(vec2(leafs * 0.9, (r - 0.93) * 15.0))); cloth = mix(cloth, vec3(0.86, 0.55, 0.10), dots); cloth = mix(cloth, vec3(0.86, 0.55, 0.10), smoothstep(0.018 + e, 0.018 - e, abs(r - 0.865))); c = mix(c, cloth, smoothstep(0.85 - e, 0.85 + e, r)); diffuseColor.rgb = c; }'],
      ['#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * vec3(1.0, 0.9, 0.72) * 0.34; ${CAP('0.78')}\n#include <opaque_fragment>`]]); }, 'pankha'); this.leaf = shady(new THREE.Mesh(leaf, m)); this.group.add(this.leaf);
    const wood = sleeper(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, envMapIntensity: 0.3 }), this.wake, [-0.8, 1.6], null, 'dandi'); this.stick = shady(new THREE.Mesh(joined([[tube([[0, -0.72, 0], [0, 0.2, 0], [0, 1.0, 0], [0, 2.1, 0.03]], 0.055, 10, 9), '#b98442'], ...[-0.55, -0.1, 0.42].map((y) => [new THREE.CylinderGeometry(0.062, 0.062, 0.035, 10).translate(0, y, 0), '#7d4f24']), [new THREE.CylinderGeometry(0.075, 0.075, 0.20, 10).translate(0, 0.72, 0), '#9c1f2c']]), wood)); this.group.add(this.stick);
  }
  show({ wake }) { this.wake.value = wake; }
  at(out) { return out.set(0, 1.62, 0); }
}

/* -------------------------------------------------------------------------------- moon -- */
/** The full moon with its seas, from NASA's own picture of it (antriksh_moon.webp, public domain). It comes up from behind the fort. 1 is its radius. */
export class Chaand {
  constructor(on) {
    this.group = new THREE.Group(); on.add(this.group); this.map = picture('antriksh_moon.webp'); this.u = { map: { value: this.map }, wake: { value: 0 }, low: { value: 0 } };
    this.ball = quiet(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 26), new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: this.u, vertexShader: 'varying vec2 vS; varying vec3 vN; void main() { vS = uv; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp float; uniform sampler2D map; uniform float wake, low; varying vec2 vS; varying vec3 vN; void main() { vec3 t = texture2D(map, vS).rgb; float g = dot(t, vec3(0.333)); g = pow(clamp((g - 0.06) * 1.7, 0.0, 1.0), 0.80); vec3 pale = vec3(0.84, 0.76, 0.58), gold = vec3(0.82, 0.56, 0.26), c = mix(vec3(0.27, 0.245, 0.27), mix(pale, gold, low), g); c *= 0.80 + 0.20 * smoothstep(0.0, 0.55, vN.z); vec3 dull = vec3(0.17, 0.19, 0.26) * (0.6 + 0.6 * g); gl_FragColor = vec4(min(mix(dull, c, wake), vec3(0.82)), 1.0);\n#include <colorspace_fragment>\n}` }))); this.ball.rotation.y = -Math.PI / 2; this.group.add(this.ball);
  }
  show({ wake, t, clock, much = 0 }) { const up = smooth((t - 0.1) / 3.4); this.u.wake.value = smooth(wake); this.u.low.value = 1 - up; this.up = up; this.ball.position.set(0, mix(-1.55, 0, up) + 0.06 * much * Math.sin(clock * 6), 0); this.ball.rotation.z = 0.05 * much * Math.sin(clock * 5); }
  at(out) { return out.copy(this.ball.position); }
}

/* ------------------------------------------------------------------------------- camel -- */
/** The camel kneels asleep in the lane that goes up behind the wall; it wakes and stands up, hind legs first, as camels do. */
export class Oont {
  constructor(on, stuff) {
    this.group = new THREE.Group(); on.add(this.group); this.wake = { value: 0 }; this.beast = new Janwar(this.group, 'oont'); this.beast.ready.then((b) => { if (this.gone || !b.built) return; const seen = new Set(); this.group.traverse((o) => { for (const m of [o.material].flat()) if (m && m !== stuff && !seen.has(m) && m.isMeshStandardMaterial) { seen.add(m); const old = m.onBeforeCompile, was = (s) => { old?.call(m, s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vec3(0.46, 0.35, 0.25); /* lamps from the lane: it is seen at night too */\n#include <opaque_fragment>'); }, key = m.customProgramCacheKey?.() ?? ''; sleeper(m, this.wake, [0.2, 2.6], was, `oont-${key.length > 60 ? seen.size : key}-${seen.size}`); m.needsUpdate = true; } }); });
    /* the lane itself, of sand */ const b = new Chunai(); b.box(0.1, -0.5, -0.9, 4.6, 0.5, 3.2, of('#c9924f', PLASTER, 1, { m: 2 }), { skip: 'd' }); this.lane = quiet(b.mesh(stuff, 'munder-gali'), true); this.lane.children.forEach((c) => c.removeFromParent()); this.group.add(this.lane);
  }
  get ready() { return this.beast.ready; }
  show({ wake, t, clock, much = 0, n = 0, eye, worn }) {
    const b = this.beast; if (!b.built) return; this.wake.value = wake; const S = b.STAND, down = 1 - smooth((t - 0.55) / 2.3), asleep = 1 - smooth((t - 0.05) / 0.6), looks = V(...eye); this.group.worldToLocal(looks); let p = as(S, { yaw: worn ? -0.62 : 0.95, neck: [-0.10 + 0.10 * Math.sin(clock * 0.6) * wake + (n ? 0.35 : 0) * much, 0.10 * asleep - 0.16 * during(t, 2.8, 4.4, 0.4) - 0.12 * much], head: [-0.14 + 0.08 * Math.sin(clock * 0.8) * wake, 0.20 * asleep - 0.10 * during(t, 2.8, 4.4, 0.4), 0.10 * Math.sin(clock * 5) * much * (n ? 0 : 1)], jaw: 0.22 * during(t, 3.0, 4.2, 0.3) + 0.5 * much * (n ? 1 : 0), chew: wake * (1 - during(t, 2.8, 4.4, 0.3)) * 0.8, smile: 1, earL: [0.15 * much, 0, 0], spot: wake > 0.5 ? looks : null, eyes: { ...S.eyes, lid: asleep, happy: 1 } });
    p = kneel(p, b.home, down, 0.98); b.show(p, { clock, far: 1 });
  }
  at(out) { return out.set(-0.2, 1.75, 0.3); }
  remove() { this.gone = true; this.beast.remove(); }
}

/* ------------------------------------------------------------------------------- flute -- */
/** A bamboo flute: 1 metre is a metre; it lies along x, the hole for the lips at 0, the six for the fingers along +x, looking up and to the front. */
export class Baansuri {
  constructor(on) {
    this.group = new THREE.Group(); on.add(this.group); this.held = true; this.wake = { value: 0 }; const r = 0.0205, hole = (x, k = 1) => [new THREE.CylinderGeometry(0.0078 * k, 0.0078 * k, 0.003, 12).rotateX(Math.PI * 0.30).translate(x, r * Math.cos(Math.PI * 0.30), r * Math.sin(Math.PI * 0.30)), '#1c0e06'], band = (x, w, c) => [new THREE.CylinderGeometry(r * 1.10, r * 1.10, w, 14).rotateZ(Math.PI / 2).translate(x, 0, 0), c];
    const long = new THREE.CylinderGeometry(r, r, 0.80, 16, 8).rotateZ(Math.PI / 2).translate(0.27, 0, 0); this.mesh = shady(new THREE.Mesh(joined([[long, '#d09a4c'], [new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.002, 12).rotateZ(Math.PI / 2).translate(0.6712, 0, 0), '#24130a'], ...[[-0.115, 0.03, '#a3202c'], [-0.09, 0.008, '#e0a832'], [0.085, 0.022, '#a3202c'], [0.103, 0.007, '#e0a832'], [0.60, 0.03, '#a3202c'], [0.578, 0.008, '#e0a832'], [0.34, 0.012, '#9a6428']].map((q) => band(...q)), hole(0, 1.35), ...[0.17, 0.21, 0.25, 0.40, 0.44, 0.48].map((x) => hole(x))]), sleeper(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, envMapIntensity: 0.4 }), this.wake, [-0.03, 0.03], null, 'baans'))); this.group.add(this.mesh);
    /* a small tassel at its end */ this.tassel = shady(new THREE.Mesh(joined([[tube([[0, 0, 0], [0.004, -0.04, 0], [0, -0.08, 0]], 0.0035, 6, 5), '#a3202c'], [new THREE.ConeGeometry(0.018, 0.075, 10).translate(0, -0.115, 0), '#c8324a'], [new THREE.SphereGeometry(0.012, 10, 8).translate(0, -0.08, 0), '#e0a832']]), this.mesh.material)); this.tassel.position.set(0.63, -0.018, 0); this.group.add(this.tassel);
  }
  show({ wake, clock }) { this.wake.value = wake; this.tassel.rotation.z = 0.25 * Math.sin(clock * 2.4) * mix(0.2, 1, wake); }
  at(out) { return out.set(0.27, 0, 0); }
}

/* ------------------------------------------------------------------------- rings of air -- */
/** Soft rings that go out from the mouth of the conch and the end of the flute, and tremble at the nose: `add(place, way, size, how much)`. */
export class Chhalle {
  constructor(on, most = 14) {
    const g = this.g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(2, 2); g.index = base.index; g.setAttribute('position', base.getAttribute('position')); for (const [n, k] of [['spot', 4], ['way', 4]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(most * k), k).setUsage(THREE.DynamicDrawUsage)); this.base = base; this.most = most;
    this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 spot, way; varying vec2 vP; varying float vK; void main() { vP = position.xy; vK = way.w; vec3 z = normalize(way.xyz), x = normalize(cross(vec3(0.02, 1.0, 0.0), z)), y = cross(z, x); gl_Position = projectionMatrix * modelViewMatrix * vec4(spot.xyz + (x * position.x + y * position.y) * spot.w, 1.0); }', fragmentShader: 'precision highp float; varying vec2 vP; varying float vK; void main() { float r = length(vP), a = exp(-pow((r - 0.76) / 0.085, 2.0)) * vK; vec3 c = vec3(0.86, 0.72, 0.48) * a; gl_FragColor = vec4(c, a * 0.55); }' }))); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; on.add(this.mesh); this.n = 0;
  }
  begin() { this.n = 0; }
  add(p, way, size, k) { if (this.n >= this.most || k < 0.004) return; this.g.getAttribute('spot').setXYZW(this.n, ...p, size); this.g.getAttribute('way').setXYZW(this.n, ...way, k); this.n += 1; }
  /** A row of rings on their way from `p` along `way`: each grows and fades. */
  row(p, way, clock, k, { n = 4, far = 0.8, from = 0.05, to = 0.26, fast = 0.62, eye = null } = {}) { const flow = way; if (eye) { /* half turned to the child: a ring seen from its edge would be a scratch */ const e = eye.map((v, j) => v - p[j]), l = Math.hypot(...e) || 1; way = way.map((v, j) => v * 0.55 + (e[j] / l) * 0.85); } for (let i = 0; i < n; i += 1) { const w = (clock * fast + i / n) % 1; this.add(p.map((v, j) => v + flow[j] * far * w), way, mix(from, to, w), k * Math.sin(Math.PI * Math.min(1, w * 1.05)) ** 1.2); } }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; this.g.getAttribute('spot').needsUpdate = this.g.getAttribute('way').needsUpdate = true; }
  remove() { this.g.dispose(); this.base.dispose(); this.mesh.material.dispose(); }
}
void C; void U; void after;
