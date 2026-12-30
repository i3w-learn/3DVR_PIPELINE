/**
 * What is far and soft in the flower garden of "तितली रानी" (phulwari.js): the round
 * picture of green and gold that lies behind everything, out of focus as in a near
 * photograph, with the low sun in its mist; large soft shapes before it; shafts of
 * light; slow golden dust; and the dew.
 *
 * The far picture is a file (textures/phulwari_far.webp, made by
 * tools/build/phulwari-pictures.js): the half round before the child, and the same turned
 * round behind. A DROP OF DEW is a card that turns to the eye and is drawn as a ball
 * of water: the garden stands in it upside down (it reads the far picture), the sun
 * lies on one side as a point and comes out on the other as a small glow.
 */
import { softDot, sprites } from './finish-kit.js';
import { U, clamp01, numbers, quiet, smooth, some } from './phulwari-stuff.js';
import { picture } from './phulwari-meadow.js';

/** How the far picture is read in a direction `d`. */
const READ = 'vec3 farIn(vec3 d) { float a = atan(d.x, -d.z) / 3.14159265; float u = abs(a) > 0.5 ? (a > 0.0 ? 1.5 - a : -0.5 - a) : a + 0.5; return texture2D(far, vec2(clamp(u, 0.001, 0.999), clamp((asin(clamp(d.y, -0.999, 0.999)) * 57.29578 + 40.0) / 110.0, 0.002, 0.998))).rgb; }';
/** Dew: `spots` that stay, and room for some that fly. */
class Dew {
  constructor(on, far, count) {
    const base = new THREE.PlaneGeometry(2, 2), g = this.g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.getAttribute('position')); this.spot = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage); this.more = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', this.spot); g.setAttribute('more', this.more); g.instanceCount = 0; this.count = count; this.kept = 0; this.used = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { ...U, far: { value: far } },
      vertexShader: `attribute vec4 spot; attribute vec2 more; varying vec2 vAt; varying vec3 vR; varying vec3 vUp; varying vec3 vE; varying vec2 vMore;
void main() { vAt = position.xy; vMore = more; vec4 w = modelMatrix * vec4(spot.xyz, 1.0); vec3 e = normalize(cameraPosition - w.xyz), r = normalize(cross(vec3(0.0, 1.0, 0.0), e)), u = cross(e, r); vR = r; vUp = u; vE = e; vec2 q = position.xy * vec2(1.0, 1.0 + more.x); w.xyz += (r * q.x + u * q.y) * spot.w * 1.12 + e * spot.w * 0.8; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp float; uniform sampler2D far; uniform vec3 sunTo; uniform vec3 sunHue; varying vec2 vAt; varying vec3 vR; varying vec3 vUp; varying vec3 vE; varying vec2 vMore; ${READ}
void main() { vec2 p = vAt * 1.12; p.x *= 1.0 + vMore.x * max(0.0, p.y); float r = length(p), w = fwidth(r), solid = 1.0 - smoothstep(1.0 - w, 1.0 + w, r); if (solid < 0.01) discard; float h = sqrt(max(0.0, 1.0 - min(1.0, r * r))); vec3 n = normalize(vR * p.x + vUp * p.y + vE * (h + 0.02));
  // Upside down through the ball; at the rim the light is lost.
  vec3 through = farIn(normalize(-vE - n * 1.15 * (0.35 + r))), mirror = farIn(reflect(-vE, n)); float F = 0.04 + 0.96 * pow(1.0 - h, 3.2); vec3 c = through * mix(1.02, 0.42, smoothstep(0.55, 1.0, r)) + mirror * F * 0.7; float glow = max(0.0, dot(n, -normalize(sunTo - vE * dot(sunTo, vE) + 1e-4))); c += sunHue * 0.75 * pow(glow, 5.0) * smoothstep(0.35, 0.85, r) * smoothstep(1.0, 0.88, r); c += vec3(1.0, 0.98, 0.92) * (smoothstep(0.26, 0.12, length(p - vec2(-0.3, 0.42))) + 1.4 * pow(max(0.0, dot(n, normalize(vE + sunTo))), 70.0)); c *= 1.0 + vMore.y;
  gl_FragColor = vec4(min(c, vec3(1.0)), solid * 0.94);
  #include <colorspace_fragment>
}` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; on.add(this.mesh); base.dispose();
  }
  put(x, y, z, r, long = 0, bright = 0) { if (this.used >= this.count || r < 0.0006) return; this.spot.setXYZW(this.used, x, y, z, r); this.more.setXY(this.used, long, bright); this.used += 1; }
  keep() { this.kept = this.used; this.home = this.spot.array.slice(0, this.kept * 4); }
  /** `sway(x, y, z, i)` moves the ones that stay with what they lie on. */
  begin() { this.used = this.kept; }
  end() { this.g.instanceCount = this.used; this.spot.needsUpdate = true; this.more.needsUpdate = true; }
}

export class Air {
  constructor(far, set) {
    this.map = picture('phulwari_far.webp'); const dome = this.dome = quiet(new THREE.Mesh(new THREE.SphereGeometry(42, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { far: { value: this.map }, warm: { value: 0 }, dim: { value: 0 } }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp float; varying vec3 vD; uniform sampler2D far; uniform float warm; uniform float dim; ${READ}
void main() { vec3 c = farIn(normalize(vD)); c = mix(c, c * vec3(1.08, 0.94, 0.74), warm) * (1.0 - 0.2 * dim); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += n / 200.0; }` }))); dome.position.y = 1.26; dome.renderOrder = -9; dome.frustumCulled = false; far.add(dome);
    // Large soft shapes between the garden and what is far: other flowers and leaves, long out of focus.
    this.soft = sprites(46, numbers(96, 96, (u, v) => { const r = Math.hypot(u * 2 - 1, v * 2 - 1); return [1, 1, 1, (1 - smooth((r - 0.3) / 0.68)) ** 1.2]; }), { order: -5 }); set.add(this.soft.mesh); this.soft.begin();
    const HUES = ['#6f9040', '#87a64f', '#5f8238', '#9db760', '#f2ead0', '#f4e2a8']; for (let i = 0; i < 26; i += 1) { const bloom = i % 4 === 3, x = (some(i, 51) - 0.5) * 15, z = -6.4 - 4.2 * some(i, 52), y = bloom ? 0.9 + 1.0 * some(i, 53) : 0.25 + 0.9 * some(i, 53), w = bloom ? 0.5 + 0.35 * some(i, 54) : 1.2 + 1.5 * some(i, 54); this.soft.add(x, y, z, w, bloom ? w : w * (1.0 + 1.1 * some(i, 55)), bloom ? HUES[4 + (i % 8 > 3 ? 1 : 0)] : HUES[i % 4], bloom ? 0.3 : 0.2, some(i, 56)); } this.soft.end();
    // Shafts of light that come down through the mist from where the sun stands.
    this.rays = [[0.2, 1.3, 0.34], [0.95, 0.9, 0.42], [-0.75, 0.8, 0.26], [1.9, 1.1, 0.3]].map(([x, w, much], i) => ({ x, w, much, i })); this.shaft = sprites(6, numbers(64, 128, (u, v) => { const k = Math.abs(u * 2 - 1); return [1, 1, 1, (1 - smooth(k)) ** 1.5 * smooth(v / 0.35) * smooth((1 - v) / 0.12)]; }), { order: 4, glow: 0.8 }); set.add(this.shaft.mesh);
    this.dust = sprites(300, softDot(), { order: 5, glow: 0.7 }); set.add(this.dust.mesh);
    // Gold that is to be seen before the bright haze too: the ribbon she draws, the feather, the drop in her tongue.
    this.gold = sprites(560, softDot(), { order: 6, glow: 0.12 }); set.add(this.gold.mesh); this.dew = new Dew(set, this.map, 260);
  }
  /** `light`: how strong the shafts are. */
  show(clock, light) {
    const { shaft, dust } = this; shaft.begin(); for (const { x, w, much, i } of this.rays) shaft.add(x + 0.25 * Math.sin(clock * 0.11 + i), 1.9, -3.0 - 0.5 * i, w * (0.9 + 0.1 * Math.sin(clock * 0.3 + i * 2)), 5.2, '#ffeebb', much * 0.26 * light * (0.75 + 0.25 * Math.sin(clock * 0.23 + i * 1.9)), 0.36); shaft.end();
    this.gold.begin(); dust.begin(); for (let i = 0; i < 64; i += 1) { const up = (some(i, 61) + clock * (0.006 + 0.01 * some(i, 62))) % 1, x = (some(i, 63) - 0.5) * 6.4 + 0.3 * Math.sin(clock * 0.21 + i), z = -1.5 - 4 * some(i, 64), y = 0.35 + 2.7 * up, k = smooth(up / 0.15) * smooth((1 - up) / 0.2) * (0.45 + 0.55 * Math.sin(clock * (0.6 + 0.5 * some(i, 65)) + i * 2.3)), s = 0.016 + 0.024 * some(i, 66); if (k > 0.05) dust.add(x, y, z, s, s, '#ffe08a', 0.62 * clamp01(k)); }
  }
  /** A soft breath of light on a thing a pointer rests on. */
  breath(x, y, z, size, warm, clock) { if (warm > 0.02) this.dust.add(x, y, z, size, size, '#ffe7a0', warm * (0.3 + 0.07 * Math.sin(clock * 3))); }
  /** Pollen out of a flower at (x, y, z), `t` seconds after it was touched: a small golden cloud that rises and thins. */
  pollen(x, y, z, size, t, own) { for (let i = 0; i < 32; i += 1) { const l = t - 0.05 - 0.35 * some(i + own, 81); if (l <= 0 || l > 2.6) continue; const a = i * 2.4, v = size * (0.5 + 1.1 * some(i, 82)), slow = (1 - Math.exp(-l * 1.8)) / 1.8, k = smooth(clamp01(l / 0.12)) * (1 - smooth(clamp01((l - 0.9) / 1.7))), s = 0.034 + 0.036 * some(i, 83); this.dust.add(x + Math.cos(a) * v * slow * 1.5 + 0.04 * Math.sin(l * 3 + i), y + (0.35 + 0.75 * some(i, 84)) * slow * 1.3 - 0.03 * l, z + 0.08 + Math.sin(a) * v * slow, s, s, i % 3 ? '#ffb21e' : '#fff0a8', k); } }
  end() { this.dust.end(); this.gold.end(); }
  remove() { this.map.dispose(); for (const s of [this.soft, this.shaft, this.dust, this.gold]) { s.mesh.removeFromParent(); s.dispose(); } }
}
