/**
 * The two traffic lights of "Safe on the road": the near one the child learns from, with a push button
 * on its pole, and its sister over the street. Both always show the same, and only ONE lamp at a time.
 *
 * A lamp is a round glass with small bosses, a hood over it, dark when it is off, and when it is lit bright in
 * the middle with a soft light round it; its light also lies on the wet road (sadak-wet.js mirrors it).
 * One net for all that is solid, one for the six glasses, one for the light round them.
 */
import { Forge } from './sadak-forge.js';
import { POST, SISTER, TAU, U, V, quiet, shape } from './sadak-stuff.js';
import { STANDS, WET } from './sadak-wet.js';

/** How the near light stands: turned a little to the cars it is there for. Its lamps: red above, yellow, green below. */
export const TURN = 0.2, HIGH = [2.22, 1.94, 1.66], GAP = 0.28, GLASS = 0.112;
/** The sister over the street is lower on its pole, so that its light lies long on the wet road. */
const FAR_HIGH = 1.98, FAR_TURN = -0.12, FAR_SIZE = 0.92;
export const HUES = [[1.0, 0.04, 0.02], [1.0, 0.5, 0.01], [0.02, 0.72, 0.14]];
/** The push button on the pole. */
export const PUSH = { y: 1.02, out: 0.115 };

/** Where the middle of lamp `k` is, `out` in front of its glass; `far`: of the sister. */
export function lampAt(k, out = 0, far = false) { const a = far ? FAR_TURN : TURN, p = far ? SISTER : POST, s = far ? FAR_SIZE : 1, d = (0.15 + out) * s; return [p.x + Math.sin(a) * d, (far ? FAR_HIGH : HIGH[0]) - k * GAP * s, p.z + Math.cos(a) * d]; }

export class Lights {
  constructor(set) {
    const f = new Forge(), L = { at: [], uv: [], who: [], index: [] }, G = { at: [], uv: [], who: [], index: [] }; this.uniforms = { glow: { value: V(1, 0, 0) }, beat: U.beat, press: { value: 0 }, calls: { value: 0 }, warm: { value: 0 } };
    for (const far of [false, true]) {
      const p = far ? SISTER : POST, s = far ? FAR_SIZE : 1, top = far ? FAR_HIGH : HIGH[0], m = new THREE.Matrix4().compose(V(p.x, 0, p.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), far ? FAR_TURN : TURN), V(1, 1, 1)), ink = '#1d2622', edge = '#d08c0c', how = (color, part = [1, 0, 0, 0]) => ({ color, part, matrix: m }), mid = top - GAP * s;
      // The pole: grey steel on a round foot, black and white rings low down, as poles at the kerb have.
      f.lathe([0, 0, 0], [0, 1, 0], [[0.0, 0.03], [0.075, 0.028], [0.09, 0.012], [0.09, 0]].reverse(), 14, how('#8d9392', [5, 0, 0, 0])); f.lathe([0, 0, 0], [0, 1, 0], [[0.04, 0.0], [0.04, mid - 0.5 * s], [0.034, mid - 0.48 * s], [0.034, top + 0.2 * s], [0.02, top + 0.235 * s], [0, top + 0.24 * s]], 12, how('#b9c0bd', [5, 0, 0, 0])); for (let k = 0; k < 4; k += 1) f.lathe([0, 0.06 + k * 0.13, 0], [0, 1, 0], [[0.0402, 0], [0.0425, 0.004], [0.0425, 0.126], [0.0402, 0.13]], 12, how(k % 2 ? '#f0ece2' : '#22252a'));
      // The box of the lamps, with a pale edge plate behind it, two arms that hold it.
      f.block(0, mid, 0.062 * s, 0.4 * s, 0.98 * s, 0.018, 0.0085, how(edge), 1); f.block(0, mid, 0.1 * s, 0.33 * s, 0.9 * s, 0.1 * s, 0.045 * s, how(ink), far ? 1 : 3); for (const y of [0.3, -0.3]) f.block(0, mid + y * s, 0.03 * s, 0.1 * s, 0.045, 0.09 * s, 0.01, how('#6b7270', [5, 0, 0, 0]), 1);
      for (let k = 0; k < 3; k += 1) {
        const y = top - k * GAP * s, R = GLASS * s, z = 0.15 * s, long = 0.125 * s, span = 2.25; // The hood: a bent sheet over each glass, open below.
        const fine = far ? 8 : 14, hood = (r, rows = 2) => (i, j) => { const u = j / fine, a = Math.PI / 2 + (u - 0.5) * 2 * span, cut = Math.sin(Math.PI * u) ** 0.55; return [Math.cos(a) * r, y + Math.sin(a) * r, z - 0.004 + (i / rows) * long * cut]; }; f.net(2, fine, hood(R + 0.012 * s), { ...how(ink), flip: false }); f.net(1, fine, hood(R + 0.004 * s, 1), { ...how('#0e1311'), flip: true });
        f.lathe([0, y, z - 0.004], [0, 0, 1], [[R - 0.004, 0.012], [R + 0.004, 0.012], [R + 0.013, 0.006], [R + 0.014, 0]].reverse(), far ? 10 : 20, how('#2a3430'));
        // The glass: a little domed. And the light round it, a card before the hood.
        const c = V(0, y, z).applyMatrix4(m), rx = V(1, 0, 0).transformDirection(m), out = V(0, 0, 1).transformDirection(m), up = V(0, 1, 0), first = L.at.length / 3, rings = far ? 2 : 3, seg = far ? 12 : 24; for (let i = 0; i <= rings; i += 1) for (let j = 0; j <= seg; j += 1) { const r = i / rings, a = (j / seg) * TAU, q = c.clone().addScaledVector(rx, Math.cos(a) * r * R).addScaledVector(up, Math.sin(a) * r * R).addScaledVector(out, 0.026 * s * (1 - r * r)); L.at.push(q.x, q.y, q.z); L.uv.push(Math.cos(a) * r, Math.sin(a) * r); L.who.push(k); } for (let i = 0; i < rings; i += 1) for (let j = 0; j < seg; j += 1) { const a = first + i * (seg + 1) + j, b = a + seg + 1; L.index.push(a, b, a + 1, a + 1, b, b + 1); }
        const g = G.at.length / 3, w = R * 4.6; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = c.clone().addScaledVector(rx, u * w).addScaledVector(up, v * w).addScaledVector(out, long + 0.02); G.at.push(q.x, q.y, q.z); G.uv.push(u, v); G.who.push(k); } G.index.push(g, g + 1, g + 2, g, g + 2, g + 3);
      }
      if (!far) { // The push button: a yellow box on the pole, a round button in a steel ring, over it a small arrowless plate.
        f.block(0, PUSH.y, 0.07, 0.17, 0.25, 0.075, 0.022, how('#d99712'), 2); f.block(0, PUSH.y + 0.0, 0.041, 0.115, 0.05, 0.06, 0.01, how('#7a817f', [5, 0, 0, 0]), 1); f.lathe([0, PUSH.y - 0.02, 0.1], [0, 0, 1], [[0.046, 0], [0.066, 0], [0.066, 0.012], [0.058, 0.018], [0.05, 0.016], [0.048, 0.004]], 22, how('#cfd4d2', [5, 0, 0, 0])); f.lathe([0, PUSH.y - 0.02, 0.1], [0, 0, 1], [[0.0475, 0.0], [0.0465, 0.02], [0.04, 0.03], [0.02, 0.0345], [0, 0.0355]], 20, how('#2f78d8', [2, 0, 0, 0]));
        for (const x of [-0.045, 0, 0.045]) f.ball(x, PUSH.y + 0.085, 0.108, 0.0115, 0.0115, 0.006, how('#ffffff', [3, 0, 0, 0]), 4, 8);
      }
    }
    const m = this.stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, envMapIntensity: 0.8 }); m.userData.leafFinished = true; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 part; varying float vKind; varying vec3 vPlace; uniform float press;').replace('#include <begin_vertex>', `#include <begin_vertex>\n  vKind = part.x; vPlace = position; if (abs(part.x - 2.0) < 0.5) transformed -= 0.019 * press * vec3(${Math.sin(TURN).toFixed(4)}, 0.0, ${Math.cos(TURN).toFixed(4)});`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKind; varying vec3 vPlace; uniform float press; uniform float calls; uniform float warm; uniform float beat; float is(float k) { return 1.0 - step(0.5, abs(vKind - k)); }').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 0.5, vPlace.y));').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.34, is(5.0)); roughnessFactor = mix(roughnessFactor, 0.18, is(2.0));').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.75 * is(5.0);')
        .replace('#include <emissivemap_fragment>', '{ float puls = 0.65 + 0.35 * sin(beat * 7.0); totalEmissiveRadiance += is(2.0) * (diffuseColor.rgb * (0.12 + 0.5 * warm) + vec3(1.0, 0.75, 0.3) * 0.5 * calls * puls); float dot_ = fract(beat * 1.2) * 3.0; totalEmissiveRadiance += is(3.0) * vec3(1.0, 0.6, 0.15) * calls * (0.6 + 1.4 * smoothstep(1.0, 0.0, abs(dot_ - (vPlace.x - 0.33) * 22.0 - 1.5))); diffuseColor.rgb *= 1.0 - 0.75 * is(3.0) * (1.0 - calls); }'); }; m.customProgramCacheKey = () => 'sadak-lamp-solid-1';
    this.solid = quiet(new THREE.Mesh(f.done(), m), true, false);
    // Only the foot of the pole throws a shadow: that of the head would lie on the roof of the auto-rickshaw like a stain.
    this.foot = quiet(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.92, 8, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), false, true); this.foot.position.set(POST.x, 0.46, POST.z); this.foot.userData.noMirror = true; set.add(this.foot);
    const glassy = (code, more) => new THREE.ShaderMaterial({ uniforms: this.uniforms, transparent: more, depthWrite: !more, ...(more ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : {}), toneMapped: false, vertexShader: 'attribute float who; varying vec2 vOn; varying float vWho; void main() { vOn = uv; vWho = who; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vOn; varying float vWho; uniform vec3 glow; uniform float beat; vec3 hue(float k) { return k < 0.5 ? vec3(0.95, 0.018, 0.012) : k < 1.5 ? vec3(1.0, 0.46, 0.0) : vec3(0.0, 0.58, 0.085); } void main() { float on = vWho < 0.5 ? glow.x : vWho < 1.5 ? glow.y : glow.z, r = length(vOn); vec3 h = hue(vWho); float more = -1.0; ${code}
      #include <colorspace_fragment>
      if (more >= 0.0) gl_FragColor = vec4(gl_FragColor.rgb * more * 1.25, more * 0.8);
    }` });
    this.glass = quiet(new THREE.Mesh(shape(L.at, L.at.map((_, i) => (i % 3 === 2 ? 1 : 0)), L.index, { uv: [L.uv, 2], who: [L.who, 1] }), glassy(`
      // Small round bosses in rows, brighter in their middles; off, the glass is deep and dark and still shows its colour.
      vec2 q = vOn * 6.5; q.x += 0.5 * mod(floor(q.y), 2.0); float boss = 1.0 - smoothstep(0.1, 0.62, length(fract(q) - 0.5)), sky = smoothstep(0.25, 0.0, length((vOn - vec2(-0.3, 0.42)) * vec2(0.8, 1.5))); vec3 off = h * (0.10 + 0.05 * boss) * (1.0 - 0.45 * r) + vec3(0.10, 0.12, 0.13) * sky * 0.7 + 0.012; vec3 lit = h * (0.95 + 0.35 * boss) + (h * 0.6 + vec3(0.32, 0.22, 0.10) * (0.35 + h.g)) * exp(-r * r * 4.0); lit *= 1.0 - 0.28 * smoothstep(0.72, 1.0, r); gl_FragColor = vec4(mix(off, lit, clamp(on, 0.0, 1.0)) * (1.0 + 0.35 * max(on - 1.0, 0.0)), 1.0);`, false)), false);
    this.halo = quiet(new THREE.Mesh(shape(G.at, G.at.map((_, i) => (i % 3 === 2 ? 1 : 0)), G.index, { uv: [G.uv, 2], who: [G.who, 1] }), glassy(`float s = exp(-r * r * 14.0) * 0.34 + exp(-r * 5.0) * 0.2; s *= smoothstep(1.0, 0.6, r) * smoothstep(0.1, 0.26, r); float k = s * on * (1.0 + 0.04 * sin(beat * 2.2)); gl_FragColor = vec4(h, 1.0); more = k;`, true)), false); this.halo.renderOrder = 6;
    this.halo.userData.noMirror = this.glass.userData.noMirror = true; for (const o of [this.solid, this.glass, this.halo]) { o.frustumCulled = false; set.add(o); } this.solid.layers.enable(STANDS);
  }
  /** `glow`: how bright red, yellow and green are (1 lit, a little more on its word); `push`: { press, calls, warm }. */
  show(glow, push) { this.uniforms.glow.value.set(...glow); for (const k of ['press', 'calls', 'warm']) this.uniforms[k].value = push[k] ?? 0; const k = glow.indexOf(Math.max(...glow)); [false, true].forEach((far, n) => { const p = lampAt(k, 0.01, far), a = WET.lampAt.value[n], c = WET.lampHue.value[n]; a.set(p[0], p[1], p[2], GLASS * (far ? FAR_SIZE : 1)); c.set(...HUES[k]).multiplyScalar(Math.min(1.35, glow[k])); if (!far) WET.shine.value.set(...HUES[k]).multiplyScalar(Math.min(1.5, glow[k])); }); }
  remove() { this.stuff.dispose(); }
}
