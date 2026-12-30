/**
 * Clouds, near and far, and steam: soft balls that face the child, each a little
 * different, white where the moon is on it and blue below. The edge of every one is
 * eaten by the same soft noise, so that together they are one cloud and not a heap.
 *
 *   const c = new Puffs(40, { order: 3 }); c.begin(); c.add(x, y, z, w, h, light, dark, strong, seed); c.end();
 */
import { U } from './angna-stuff.js';

const base = () => new THREE.PlaneGeometry(2, 2), LIGHT = new THREE.Color(), DARK = new THREE.Color();
export class Puffs {
  /** `from`: which way the light comes (x, y, towards the child); `soft`: how far the edge runs out. */
  constructor(count, { order = 3, from = [0.35, 0.86, 0.2], soft = 0.42, warm = [1, 0.62, 0.3] } = {}) {
    const g = new THREE.InstancedBufferGeometry(), b = base(); g.index = b.index; g.setAttribute('position', b.getAttribute('position'));
    for (const [n, s] of [['spot', 4], ['size', 4], ['light', 4], ['dark', 4]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(count * s), s).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { spots: U.spots, beat: U.beat, from: { value: new THREE.Vector3(...from).normalize() }, soft: { value: soft }, warm: { value: new THREE.Color().setRGB(...warm) } }, transparent: true, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: 'attribute vec4 spot; attribute vec4 size; attribute vec4 light; attribute vec4 dark; varying vec2 vAt; varying vec4 vLight; varying vec4 vDark; varying vec2 vOwn;\nvoid main() { vAt = position.xy; vLight = light; vDark = dark; vOwn = vec2(spot.w, size.z); vec4 p = modelViewMatrix * vec4(spot.xyz, 1.0); p.xy += position.xy * size.xy; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform sampler2D spots; uniform float beat; uniform vec3 from; uniform float soft; uniform vec3 warm; varying vec2 vAt; varying vec4 vLight; varying vec4 vDark; varying vec2 vOwn;
void main() { float r2 = dot(vAt, vAt); if (r2 > 1.0) discard; vec2 q = vAt * 0.17 + vec2(fract(vOwn.x * 0.37), fract(vOwn.x * 0.71)); q += vec2(0.0, -beat * 0.012 * vOwn.y); vec4 a = texture2D(spots, q), b = texture2D(spots, q * 2.3 + 0.4);
  float lump = 0.85 * (a.r - 0.5) + 0.5 * (b.g - 0.5) + 0.22 * (b.b - 0.5), k = 1.0 - r2 + lump * 1.25 * smoothstep(0.0, 0.5, r2) - 0.2, alpha = smoothstep(0.0, soft, k) * smoothstep(1.0, 0.8, r2);
  vec3 n = normalize(vec3(vAt * 1.05 + 1.5 * vec2(a.g - 0.5, b.r - 0.5), sqrt(max(0.05, 1.0 - r2)))); float l = smoothstep(-0.75, 0.95, dot(n, from) + 0.5 * lump);
  vec3 c = mix(vDark.rgb, vLight.rgb, l); c += warm * vDark.a * smoothstep(0.1, 1.0, dot(n, normalize(vec3(0.7, -0.5, 0.4)))); gl_FragColor = vec4(c, alpha * vLight.a);
  #include <colorspace_fragment>
}`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.userData.castShadow = false; this.mesh.userData.receiveShadow = false; this.g = g; this.most = count; this.n = 0;
  }
  begin() { this.n = 0; }
  /** `strong`: how thick; `warm`: how much of the fire it has; `rise`: how fast it is eaten upwards (steam). */
  add(x, y, z, w, h, light, dark, strong = 1, seed = 0, { warm = 0, rise = 0 } = {}) {
    if (this.n >= this.most || strong <= 0.004) return; const i = this.n * 4, { spot, size, light: L, dark: D } = this.g.attributes; this.n += 1; LIGHT.set(light); DARK.set(dark);
    spot.array.set([x, y, z, seed], i); size.array.set([w / 2, h / 2, rise, 0], i); L.array.set([LIGHT.r, LIGHT.g, LIGHT.b, strong], i); D.array.set([DARK.r, DARK.g, DARK.b, warm], i);
  }
  end() { this.g.instanceCount = this.n; for (const n of ['spot', 'size', 'light', 'dark']) this.g.attributes[n].needsUpdate = true; this.mesh.visible = this.n > 0; }
  dispose() { this.mesh.removeFromParent(); this.g.dispose(); this.mesh.material.dispose(); }
}
