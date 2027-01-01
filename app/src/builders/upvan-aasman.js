/**
 * Sky and clouds of "Picture talk: the park" (upvan.js). The colour of the air is a short sum from how high the sun stands; the clouds are noise that has a
 * bright side towards the sun; the land is flat, so there are no hills.js). After the sky of "Feelings" (manghar-sky.js), in colours of
 * the screen. Registers nothing.
 */
import { U, lists, quiet } from './upvan-vstuff.js';

const map4 = (d, w, h, x = true) => { const m = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); m.wrapS = THREE.RepeatWrapping; m.wrapT = x ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; m.magFilter = THREE.LinearFilter; m.minFilter = x ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; m.generateMipmaps = x; m.anisotropy = 4; m.needsUpdate = true; return m; };
/** What sky, hills, ground and water all know of the hour. */
export const AIR = { sun: { value: new THREE.Vector3(0, 1, 0) }, sunAt: { value: new THREE.Vector3(0, 1, 0) }, cover: { value: 0.6 }, glow: { value: 0 }, air: { value: new THREE.Color('#e8dcc4') }, blue: { value: new THREE.Color('#a9bfe0') }, thick: { value: 0.5 }, hot: { value: new THREE.Color() }, cool: { value: new THREE.Color() }, clouds: { value: null } };
/** The colours of the sky in a direction; the pond looks into it as well. */
export const SKY = `uniform vec3 sun; uniform float cover; uniform float glow; uniform vec3 air; uniform float beat; uniform sampler2D clouds;
vec3 skyAt(vec3 d, float fine0) { d.y = max(abs(d.y), 0.0); const vec3 B = vec3(0.16, 0.38, 1.0); float path = 1.0 / (d.y + 0.085), deep = 1.0 / (max(sun.y, 0.0) + 0.085), near = max(0.0, dot(d, sun)); vec3 light = exp(-B * 0.085 * deep);
  vec3 sky = light * (1.0 - exp(-B * 0.36 * path)) * vec3(0.98, 0.99, 1.02); sky += vec3(0.028, 0.045, 0.14) * (1.0 + 0.9 * (1.0 - d.y)); sky += light * (0.34 * pow(near, 7.0) + 0.5 * pow(near, 60.0));
  /* late in the day the blue is soft and pale, and gold lies along the foot of the sky, most of all on the side of the sun */ { float low = pow(1.0 - d.y, 3.2), side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(sun.xz + 1e-4)); vec3 late = mix(vec3(0.36, 0.52, 0.72), mix(vec3(0.86, 0.68, 0.48), vec3(1.0, 0.74, 0.36), side), min(1.0, low * 1.15)); sky = mix(sky, late, 0.85); }
  vec3 band = mix(vec3(0.93, 0.5, 0.33), vec3(1.0, 0.72, 0.34), smoothstep(0.24, 0.07, d.y)); sky = mix(sky, band, glow * 0.75 * smoothstep(0.42, 0.08, d.y));
  vec2 p = d.xz / (d.y + 0.24) * 0.17, to = normalize(sun.xz + 1e-4) * 0.022, w = vec2(beat * 0.004, beat * 0.0011); vec4 far = texture2D(clouds, p + w), nearer = texture2D(clouds, p * 1.9 + vec2(beat * 0.007, 0.37)); float n = far.r * 0.72 + nearer.g * 0.2 + nearer.b * 0.08;
  if (fine0 > 0.5) { vec4 fine = texture2D(clouds, p * 5.1 + vec2(beat * 0.009, 0.11)), hair = texture2D(clouds, p * 12.3 + vec2(beat * 0.012, 0.6)); n += 0.13 * (fine.r - 0.5) + 0.055 * (hair.r - 0.5); }
  float lean = texture2D(clouds, p + to + w).r * 0.72 + texture2D(clouds, p * 1.9 + to * 1.9 + vec2(beat * 0.007, 0.37)).g * 0.2, edge = mix(0.82, 0.12, cover), body = smoothstep(edge, edge + 0.24, n) * smoothstep(0.02, 0.2, d.y), lit = clamp(0.62 + (n - 0.03 - lean) * 3.4, 0.0, 1.0);
  /* white and soft, hardly grey below, a rim of gold where a cloud is thin */ vec3 shade = mix(vec3(0.80, 0.84, 0.92), vec3(0.86, 0.72, 0.72), glow * 0.6), top = mix(vec3(1.0, 0.99, 0.97), vec3(1.02, 0.9, 0.76), glow * 0.6); float thin = 4.0 * body * (1.0 - body); vec3 heap0 = mix(shade, top, lit); heap0 = mix(heap0, vec3(1.0, 0.86, 0.58), thin * (0.3 + 0.35 * near) * (0.55 + 0.45 * lit)); sky = mix(sky, heap0, body * 0.92); return mix(sky, air, 0.8 * pow(1.0 - d.y, 6.5)); }`;
export class Aasman {
  constructor(root) {
    this.dispose = []; this.ready = false; const one = map4(new Uint8Array([128, 128, 128, 255]), 1, 1); AIR.clouds.value = one; this.dispose.push(one);
    const g = new THREE.SphereGeometry(230, 20, 12), m = new THREE.ShaderMaterial({ uniforms: { ...AIR, beat: U.beat }, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp float; varying vec3 vAt;\n${SKY}\nvoid main() { vec3 c = min(skyAt(normalize(vAt), 1.0), vec3(1.0)); /* no cloud is burnt white */ c *= min(1.0, 0.86 / max(0.01, min(c.r, min(c.g, c.b)))); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}` }); this.dome = quiet(new THREE.Mesh(g, m)); this.dome.renderOrder = -20; this.dome.frustumCulled = false; root.add(this.dome); this.dispose.push(g, m);
    lists('upvan_badal.bin').then(({ head, lists: l }) => { if (this.gone) return; const clouds = map4(l.clouds, head.C, head.C); AIR.clouds.value = clouds; this.dispose.push(clouds); this.ready = true; }).catch((e) => { this.ready = true; console.error('[upvan] no clouds', e); });
  }
  /** `n`: the hour; `yaw`: how far the village is turned. */
  show(n, yaw) { AIR.sun.value.copy(n.to); AIR.sunAt.value.copy(n.to).applyAxisAngle(new THREE.Vector3(0, 1, 0), -yaw); AIR.cover.value = n.cover; AIR.glow.value = n.glow; AIR.air.value.copy(n.air); AIR.blue.value.copy(n.blue); AIR.thick.value = n.thick; AIR.hot.value.copy(n.hue).multiplyScalar(0.12 * n.sun + 0.35); AIR.cool.value.copy(n.sky).multiplyScalar(0.62); }
  remove() { this.gone = true; for (const d of this.dispose) d.dispose(); this.dome.removeFromParent(); }
}
