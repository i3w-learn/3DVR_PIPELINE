/**
 * What is seen when two become a pair in "Count and match" (jodi.js; dor: the tie between them): a soft warm glow under both, and for a second a few grains of
 * gold that rise beside them. No line and no ring. The empty place of a missing saucer is the same soft round (`Dor.round`). Registers nothing.
 */
import { clamp01, quiet, smooth } from './jodi-stuff.js';

const ROUND = 'varying vec2 at; uniform float much; uniform vec3 hue; void main() { float r = length(at), k = smoothstep(1.0, 0.25, r) * much; if (k < 0.008) discard; gl_FragColor = vec4(hue, k); }';
/* seven grains, each on its own way up beside the pair, never before it and never as high as the figure */
const GRAINS = `varying vec2 at; uniform float age; float some(float n) { return fract(sin(n * 91.7) * 4375.5); }
void main() { float k = 0.0; for (int i = 0; i < 8; i += 1) { float n = float(i) + 1.0, s = mod(n, 2.0) * 2.0 - 1.0, a = clamp(age * 1.25 - 0.35 * some(n + 3.0), 0.0, 1.0); vec2 p = vec2(s * (0.52 + 0.30 * some(n) + 0.10 * a), -0.80 + 1.25 * some(n + 7.0) * (1.0 - (1.0 - a) * (1.0 - a)) + 0.25 * a), d = at - p; float r = length(d) / (0.050 + 0.035 * some(n + 5.0)), here = smoothstep(0.0, 0.12, a) * smoothstep(1.0, 0.55, a); k += here * (smoothstep(1.0, 0.0, r) + 0.6 * smoothstep(0.35, 0.0, r)); } if (k < 0.02) discard; gl_FragColor = vec4(mix(vec3(0.96, 0.68, 0.24), vec3(1.0, 0.90, 0.62), clamp(k - 0.6, 0.0, 1.0)), min(k, 0.92)); }`;
const FLAT = 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
/** Always turned to the eye. */
const FACING = 'varying vec2 at; uniform vec2 size; void main() { at = uv * 2.0 - 1.0; vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelMatrix[1].xyz); p.xy += at * size * s; gl_Position = projectionMatrix * p; }';
const stuff = (vertexShader, fragmentShader, uniforms) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms, vertexShader, fragmentShader });

export class Dor {
  constructor(on, most = 5) {
    const lies = this.lies = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), stands = this.stands = new THREE.PlaneGeometry(2, 2), put = (m, order) => { quiet(m); m.visible = false; m.frustumCulled = false; m.renderOrder = order; on.add(m); return m; };
    this.all = Array.from({ length: most }, () => ({ glow: put(new THREE.Mesh(lies, stuff(FLAT, ROUND, { much: { value: 0 }, hue: { value: new THREE.Color(1.0, 0.80, 0.42) } })), 2), back: put(new THREE.Mesh(stands, stuff(FACING, ROUND, { much: { value: 0 }, hue: { value: new THREE.Color(1.0, 0.83, 0.46) }, size: { value: new THREE.Vector2(1, 1) } })), 1), dust: put(new THREE.Mesh(stands, stuff(FACING, GRAINS, { age: { value: 0 }, size: { value: new THREE.Vector2(1, 1) } })), 5) }));
  }
  /** `list`: [{ at: the ground under the pair, r: [across, how high the pair is, ahead], run: seconds since they met / 0.55, much, up: the glow stands behind instead of lying under }]. */
  show(list) {
    this.all.forEach(({ glow, back, dust }, i) => { const l = list[i], on = Boolean(l) && l.run > 0 && l.much > 0.01, k = on ? smooth(l.run) * l.much : 0, age = on ? l.run * 0.42 : 9;
      glow.visible = on && !l.up; back.visible = on && !!l.up; dust.visible = on && age < 1.1; if (!on) return; const beat = 1 + 0.35 * (1 - smooth((l.run - 0.6) / 2.2));
      if (l.up) { back.position.set(l.at[0], l.at[1] + l.r[1] * 0.45, l.at[2] - 0.10); back.material.uniforms.size.value.set(l.r[0] * 1.5, l.r[1] * 0.95); back.material.uniforms.much.value = clamp01(0.42 * k * beat); } else { glow.position.set(...l.at); glow.scale.set(l.r[0] * 1.55, 1, l.r[2] * 1.55); glow.material.uniforms.much.value = clamp01(0.62 * k * beat); }
      dust.position.set(l.at[0], l.at[1] + l.r[1] * 0.5, l.at[2] + 0.02); dust.material.uniforms.size.value.set(l.r[0] * 1.45, l.r[1] * 0.75); dust.material.uniforms.age.value = age; });
  }
  /** One more soft round that lies on the table: here something is missing. */
  static round(on, r) { const m = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2), stuff(FLAT, ROUND, { much: { value: 0 }, hue: { value: new THREE.Color(1.0, 0.86, 0.56) } }))); m.renderOrder = 2; on.add(m); return m; }
  remove() { this.lies.dispose(); this.stands.dispose(); for (const o of this.all) for (const m of [o.glow, o.back, o.dust]) m.material.dispose(); }
}
