/**
 * The long blue evening over "Sounds around me" (goonj.js): deep blue above, a last band of gold and rose at the foot of the sky on the side of the fields, thin slow
 * clouds lit from below, a young moon. A short sum for each direction, the clouds from the one picture of clouds of "Sight words". (aasman: sky.) Registers nothing.
 */
import { U, lists, quiet } from './goonj-stuff.js';

export const AIR = { clouds: { value: null }, duskTo: { value: new THREE.Vector3(0.3, 0, 1).normalize() }, late: { value: 0 }, moonTo: { value: new THREE.Vector3(-0.34, 0.36, -0.87).normalize() } };
/** The colour of the sky in a direction of the place, as light (not yet as on the screen); wet ground looks into it as well. */
export const SKY = /* glsl */ `uniform sampler2D clouds; uniform vec3 duskTo, moonTo; uniform float beat, late;
vec3 skyAt(vec3 d, float fine0) { float h = max(d.y, 0.0), side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), duskTo.xz); vec3 top = vec3(0.020, 0.045, 0.150), mid = vec3(0.060, 0.135, 0.350), low = mix(vec3(0.130, 0.210, 0.400), vec3(0.46, 0.30, 0.30), smoothstep(0.35, 1.0, side)), foot = mix(vec3(0.150, 0.200, 0.340), vec3(0.95, 0.46, 0.16), smoothstep(0.35, 1.0, side));
  vec3 c = mix(mid, top, smoothstep(0.18, 0.85, h)); c = mix(low, c, smoothstep(0.02, 0.30, h)); c = mix(foot, c, smoothstep(0.0, 0.16, h));
  vec2 p = d.xz / (h + 0.22) * 0.15; vec4 a = texture2D(clouds, p + vec2(beat * 0.0022, 0.0)), b = texture2D(clouds, p * vec2(1.3, 2.9) + vec2(beat * 0.0034, 0.37)); float n = a.r * 0.62 + b.g * 0.38, body = smoothstep(0.50, 0.80, n) * smoothstep(0.03, 0.22, h) * (1.0 - 0.45 * smoothstep(0.5, 0.95, h)); vec3 lit = mix(vec3(0.16, 0.22, 0.42), vec3(0.80, 0.38, 0.28), smoothstep(0.25, 1.0, side) * (1.0 - smoothstep(0.10, 0.75, h))); c = mix(c, lit, body * 0.62);
  if (fine0 > 0.5) { vec3 X = normalize(cross(moonTo, vec3(0.0, 1.0, 0.0))), Y = cross(X, moonTo); vec2 m = vec2(dot(d, X), dot(d, Y)) / 0.030; float front = step(0.0, dot(d, moonTo)), r = length(m), disc = 1.0 - smoothstep(0.94, 1.04, r), bite = smoothstep(0.90, 1.06, length(m - vec2(-0.46, 0.20))); c += front * (vec3(0.80, 0.74, 0.58) * disc * bite + vec3(0.10, 0.12, 0.17) * exp(-r * 0.42)); } float deep = 1.0 - late * mix(0.34, 0.60, smoothstep(0.02, 0.40, h)); return c * mix(vec3(1.0), vec3(0.80, 0.86, 1.0), late) * deep; }`;
export class Aasman {
  constructor(set) {
    this.dispose = []; const one = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255]), 1, 1); one.needsUpdate = true; AIR.clouds.value = one; this.dispose.push(one);
    const g = new THREE.SphereGeometry(200, 20, 12), m = new THREE.ShaderMaterial({ uniforms: { ...AIR, beat: U.beat }, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp float; varying vec3 vAt;\n${SKY}\nvoid main() { vec3 d = normalize(vAt), c = skyAt(d, 1.0); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n/* a breath of unrest, or the long slopes of blue show their steps */ gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 180.0; }` });
    this.dome = quiet(new THREE.Mesh(g, m)); this.dome.renderOrder = -20; this.dome.frustumCulled = false; set.add(this.dome); this.dispose.push(g, m);
    lists('savera_badal.bin').then(({ head, lists: l }) => { if (this.gone) return; const t = new THREE.DataTexture(l.clouds, head.C, head.C, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; AIR.clouds.value = t; this.dispose.push(t); this.ready = true; }).catch((e) => { this.ready = true; console.error('[goonj] no clouds', e); });
  }
  remove() { this.gone = true; for (const d of this.dispose) d.dispose(); this.dome.removeFromParent(); }
}
