/**
 * Sky, clouds and far hills of "Air around us" (purvai.js), after "Things that fly" (tekri-aasman.js). The sky is a photograph;
 *  the hills are cut by rain (worked out by tools/build/chhaon-pahad.js, copied) and
 * sink where the bay opens to the sea. Registers nothing.
 */
import { U, lists, picture, quiet } from './purvai-stuff.js';

const map4 = (d, w, h, x = true) => { const m = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); m.wrapS = THREE.RepeatWrapping; m.wrapT = x ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; m.magFilter = THREE.LinearFilter; m.minFilter = x ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; m.generateMipmaps = x; m.anisotropy = 4; m.needsUpdate = true; return m; };
/** What sky, hills, ground and water all know of the hour. */
export const AIR = { sun: { value: new THREE.Vector3(0, 1, 0) }, sunAt: { value: new THREE.Vector3(0, 1, 0) }, cover: { value: 0.6 }, glow: { value: 0 }, air: { value: new THREE.Color('#e8dcc4') }, blue: { value: new THREE.Color('#a9bfe0') }, thick: { value: 0.5 }, hot: { value: new THREE.Color() }, cool: { value: new THREE.Color() }, clouds: { value: null }, dome0: { value: null }, turn0: { value: 0 } };
/**
 * The sky is a photograph (textures/purvai_akash.webp: the half over the horizon, all round). `skyAt(d, 1.0)`: sharp, for the dome; `skyAt(d, 0.0)`: soft, for what
 * is mirrored in the bay. The picture is turned so that its sun stands where the light comes from, and it drifts a very little.
 */
export const SKY = `uniform vec3 sun; uniform float glow; uniform vec3 air; uniform float beat; uniform sampler2D dome0; uniform float turn0;
vec3 skyAt(vec3 d, float fine0) { d.y = clamp(abs(d.y), 0.0, 1.0); vec2 q = vec2(atan(d.x, -d.z) / 6.2831853 + turn0 + beat * 0.00003, 0.004 + 0.992 * asin(d.y) / 1.5707963); vec2 dx = dFdx(q), dy = dFdy(q); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5); q.x = fract(q.x);
  vec3 c = fine0 > 0.5 ? textureGrad(dome0, q, dx, dy).rgb : textureLod(dome0, q, 4.0).rgb; c = pow(c, vec3(0.90)) * vec3(1.10, 1.08, 1.05); c *= mix(vec3(1.0), vec3(1.08, 0.97, 0.86), glow); c = mix(c, air * vec3(0.98, 0.97, 0.95), 0.55 * exp(-d.y * 13.0)); return min(c, vec3(0.88)); }`;
/** Air between the eye and a far thing: near the horizon it is warm, higher blue. `c`: the colour so far, `d`: from the eye to the thing. */
export const HAZE = `uniform vec3 air; uniform vec3 blue; uniform float thick; vec3 hazed(vec3 c, vec3 d) { float far0 = length(d), k = (1.0 - exp(-max(0.0, far0 - 45.0) * mix(0.0012, 0.0034, thick))) * 0.9; return mix(c, mix(air, blue, smoothstep(60.0, 420.0, far0) * 0.75) * 0.94, k); }`;
export const hazy = () => ({ air: AIR.air, blue: AIR.blue, thick: AIR.thick });
/** After the tones are mapped, before the colours are written: the place in a program where the air comes in. */
export const AIRED = ['#include <tonemapping_fragment>', '#include <tonemapping_fragment>\ngl_FragColor.rgb = hazed(gl_FragColor.rgb, vFrom);'];
/** The hills sink where the sea is (degrees to the right of ahead). */
const SINK = 'float a0 = degrees(atan(position.x, -position.z)), low = smoothstep(26.0, 42.0, a0) * (1.0 - smoothstep(112.0, 126.0, a0)); vec3 at0 = vec3(position.x, mix(position.y, -0.6, low), position.z);';
export class Aasman {
  constructor(root, world) {
    this.dispose = []; this.ready = false; const one = map4(new Uint8Array([128, 128, 128, 255]), 1, 1); AIR.clouds.value = one; this.dispose.push(one);
    const g = new THREE.SphereGeometry(1100, 28, 18), m = new THREE.ShaderMaterial({ uniforms: { ...AIR, beat: U.beat }, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp float; varying vec3 vAt;\n${SKY}\nvoid main() { gl_FragColor = vec4(min(skyAt(normalize(vAt), 1.0), vec3(1.0)), 1.0);\n#include <colorspace_fragment>\n}` }); this.dome = quiet(new THREE.Mesh(g, m)); this.dome.renderOrder = -20; this.dome.frustumCulled = false; root.add(this.dome); this.dispose.push(g, m);
    this.akash = picture('purvai_akash.webp', { repeat: true }); this.akash.wrapT = THREE.ClampToEdgeWrapping; AIR.dome0.value = this.akash; this.dispose.push(this.akash);
    lists('purvai_pahad.bin').then(({ head, lists: l }) => { if (this.gone) return; const clouds = map4(l.clouds, head.C, head.C), woods = map4(l.woods, head.Wd, head.Wd), map = map4(l.map, head.W, head.H, false), h = new THREE.BufferGeometry(); AIR.clouds.value = clouds; h.setAttribute('position', new THREE.BufferAttribute(l.at, 3)); h.setAttribute('uv', new THREE.BufferAttribute(l.uv, 2)); h.setIndex(new THREE.BufferAttribute(l.index, 1));
      const k = new THREE.ShaderMaterial({ uniforms: { ...AIR, map: { value: map }, woods: { value: woods } }, side: THREE.DoubleSide, fog: false, toneMapped: false, vertexShader: `varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; ${SINK} vAt = at0; gl_Position = projectionMatrix * modelViewMatrix * vec4(at0, 1.0); }`, fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vAt; uniform sampler2D map; uniform sampler2D woods; uniform vec3 hot; uniform vec3 cool; uniform vec3 air; uniform vec3 blue; uniform vec3 sunAt; uniform float thick;
void main() { vec4 f = texture2D(map, vUv); vec2 r = normalize(vAt.xz), l = (f.rg - 0.5) * vec2(15.0, 8.0); vec3 n = normalize(vec3(l.x * r.y - l.y * r.x, 1.0, -l.x * r.x - l.y * r.y)); vec4 b = texture2D(woods, vUv * vec2(34.0, 4.0)); float wide = texture2D(woods, vUv * vec2(6.0, 0.9) + 0.31).b, wood = smoothstep(0.04, 0.42, b.b) * smoothstep(0.18, 0.5, 0.9 - 0.045 * vAt.y + 0.5 * f.b + 0.3 * wide - 0.45 * b.a);
  n = normalize(n * vec3(0.8, 1.0, 0.8) + wood * 0.95 * (vec3(-r.y, 0.0, r.x) * (b.r - 0.5) + vec3(r.x, 0.9, r.y) * (b.g - 0.5))); float s = clamp(dot(n, normalize(vec3(sunAt.x, max(0.3, sunAt.y * 0.7), sunAt.z))) * 1.4, 0.0, 1.0), steep = clamp((1.0 - n.y) * 1.1, 0.0, 1.0), high = clamp(vAt.y / 10.0, 0.0, 1.0);
  vec3 c = mix(vec3(0.17, 0.28, 0.06), vec3(0.33, 0.29, 0.12), smoothstep(0.35, 0.95, high)); c = mix(c, vec3(0.38, 0.24, 0.13), steep * 0.25); c = mix(c, vec3(0.06, 0.13, 0.035), smoothstep(0.15, 0.7, f.b) * 0.75); c = mix(c, mix(vec3(0.07, 0.14, 0.03), vec3(0.2, 0.25, 0.06), b.a), wood * 0.92) * mix(1.0, 0.36 + 0.78 * b.b, wood); c *= hot * s * 1.6 + cool * 0.6;
  float k = clamp(0.36 + 0.75 * vUv.y * vUv.y * (0.7 + thick) - 0.012 * vAt.y, 0.0, 0.93); gl_FragColor = vec4(mix(c, mix(air, blue, smoothstep(0.05, 0.7, vUv.y) * 0.85), k), 1.0);\n#include <colorspace_fragment>\n}` }); this.hills = quiet(new THREE.Mesh(h, k)); this.hills.scale.set(9, 4.6, 9); this.hills.position.y = -14; this.hills.renderOrder = -10; this.hills.frustumCulled = false; world.add(this.hills); this.dispose.push(clouds, woods, map, h, k); this.ready = true; }).catch((e) => console.error('[purvai] no hills', e));
  }
  /** `n`: the hour; `yaw`: how far the village is turned. */
  show(n, yaw) { AIR.sun.value.copy(n.to); AIR.sunAt.value.copy(n.to).applyAxisAngle(new THREE.Vector3(0, 1, 0), -yaw); AIR.turn0.value = 0.639 - Math.atan2(n.to.x, -n.to.z) / (Math.PI * 2); AIR.cover.value = n.cover; AIR.glow.value = n.glow; AIR.air.value.copy(n.air); AIR.blue.value.copy(n.blue); AIR.thick.value = n.thick; AIR.hot.value.copy(n.hue).multiplyScalar(0.16 * n.sun + 0.30); AIR.cool.value.copy(n.sky).multiplyScalar(0.62); }
  remove() { this.gone = true; for (const d of this.dispose) d.dispose(); this.dome.removeFromParent(); this.hills?.removeFromParent(); }
}
