/**
 * What flies over the hill of "Jack and Jill" when he falls: the water of the pail in
 * one great arc with the sun in it, the small rainbow that stands in its spray, straw
 * from the hay, and a butterfly.
 *
 * THE ARC is a band that always turns its broad side to the eye. It is drawn as round
 * water: it bends what is behind it and mirrors the sky (the same mirror as the well), and
 * it is torn at its head and its tail. It goes slowly, as great moments do; where it is,
 * is a sum of the seconds since the pail was let go.
 */
import { picture, sprites } from './finish-kit.js';
import { TAU, U, V, clamp01, mix, quiet, smooth, some } from './panghat-stuff.js';

/** From where to where the water flies, how high over the straight line, and how long one drop is on its way. */
export const ARC = { from: V(-0.05, 2.62, -5.1), to: V(-1.86, 0.95, -4.0), high: 1.28, long: 1.75, runs: 1.0 };

export class Arc {
  constructor(set, mirror) {
    const N = 90, at = [], index = []; for (let i = 0; i <= N; i += 1) for (const v of [-1, 1]) at.push(i / N, v, 0); for (let i = 0; i < N; i += 1) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); this.u = { ...U, ...mirror, a: { value: ARC.from }, b: { value: ARC.to }, high: { value: ARC.high }, head: { value: 0 }, tail: { value: 0 }, much: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `uniform vec3 a; uniform vec3 b; uniform float high; uniform float beat; varying vec2 vOn; varying vec3 vSide; varying vec3 vEye; varying vec3 vWay;
void main() { float k = position.x, v = position.y; vec3 p = mix(a, b, k); p.y += 4.0 * high * k * (1.0 - k); p += vec3(0.02 * sin(k * 17.0 + beat * 2.0), 0.03 * sin(k * 11.0 - beat * 2.6), 0.0); vec3 way = normalize(b - a + vec3(0.0, 4.0 * high * (1.0 - 2.0 * k), 0.0));
  vec4 w = modelMatrix * vec4(p, 1.0); vec3 e = normalize(cameraPosition - w.xyz), s = normalize(cross(way, e)); w.xyz += s * v * mix(0.075, 0.15, k); vOn = vec2(k, v); vSide = s; vWay = way; vEye = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp float; varying vec2 vOn; varying vec3 vSide; varying vec3 vEye; varying vec3 vWay; uniform samplerCube mirror0; uniform samplerCube mirror1; uniform float turnedTo; uniform float beat; uniform float head; uniform float tail; uniform float much; uniform vec3 sunHue; uniform vec3 skyHue; uniform vec3 sunTo;
vec3 seen(vec3 d, float soft) { return min(mix(textureLod(mirror0, d, soft).rgb, textureLod(mirror1, d, soft).rgb, turnedTo), vec3(3.0)); }
float wave(float k) { return 0.5 + 0.22 * sin(k * 31.0 - beat * 3.2) + 0.17 * sin(k * 57.0 + beat * 2.1) + 0.1 * sin(k * 93.0 - beat * 4.4); }
void main() {
  float k = vOn.x, v = vOn.y, torn = wave(k * 1.7 + 3.0), front = smoothstep(head, head - 0.16, k + 0.12 * (torn - 0.5)), back = smoothstep(tail, tail + 0.24, k + 0.14 * (torn - 0.5)), life = front * back; if (life < 0.01) discard;
  // The band is a few cords of water that part and meet again.
  float mid = 0.16 * sin(k * 21.0 - beat * 1.8), wide = mix(0.26, 0.86, wave(k)) * smoothstep(0.0, 0.7, life), x = (v - mid * (1.0 - wide)) / max(0.05, wide); float hole = smoothstep(0.62, 0.9, sin(k * 44.0 + v * 3.0 - beat * 2.4) * 0.5 + 0.5) * smoothstep(0.35, 0.05, abs(v - mid - 0.12)) * smoothstep(0.9, 0.5, life + 0.2 * k);
  float edge = 1.0 - smoothstep(0.86, 1.0, abs(x)); edge *= 1.0 - 0.85 * hole; if (edge < 0.01) discard;
  vec3 e = normalize(vEye), s = normalize(vSide), w = normalize(vWay); float bump = 0.5 * sin(k * 74.0 - beat * 5.0 + v * 4.0) + 0.35 * sin(k * 39.0 + beat * 3.0 - v * 7.0), across = clamp(x + 0.24 * sin(x * 7.0 + k * 40.0), -0.98, 0.98); vec3 n = normalize(s * across + e * sqrt(1.0 - across * across) + w * bump * 0.42);
  float F = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(n, e)), 3.0); vec3 through = seen(normalize(-e - n * 0.55), 2.2) * vec3(0.72, 0.9, 1.0), sky = seen(reflect(-e, n), 1.4) * vec3(0.8, 0.95, 1.1);
  float sun = pow(max(0.0, dot(n, normalize(e + normalize(sunTo)))), 48.0), glow = pow(max(0.0, dot(n, normalize(e + vec3(0.25, 0.8, -0.2)))), 16.0); vec3 c = through * 0.85 + sky * F * 1.3 + sunHue * (3.4 * sun + 0.5 * glow) + skyHue * 0.1; float alpha = (0.42 + 0.5 * F + 0.7 * sun + 0.3 * glow) * edge * smoothstep(0.0, 0.4, life) * much; alpha = min(alpha, 1.0);
  gl_FragColor = vec4(c * alpha, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; set.add(this.mesh);
    // The bow: seven colours, soft, brightest at its top. As numbers.
    const bow = picture(256, (x, y) => { const r = Math.hypot(x, y + 0.62) / 1.42, k = (r - 0.8) / 0.17, hue = [[0.62, 0.36, 0.95], [0.32, 0.5, 1], [0.24, 0.86, 0.95], [0.4, 0.95, 0.4], [1, 0.95, 0.3], [1, 0.62, 0.2], [1, 0.3, 0.26]], q = clamp01(k) * 6, i = Math.min(5, Math.floor(q)), f = smooth(q - i), c = hue[i].map((v, n) => mix(v, hue[i + 1][n], f)), a = smooth(k / 0.16) * smooth((1 - k) / 0.16) * smooth((y + 0.62) / 0.75) * (1 - smooth((Math.abs(x) - 0.72) / 0.26)); return [...c, a]; });
    this.bow = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: bow, transparent: true, depthWrite: false, fog: false, toneMapped: false }))); this.bow.material.map.colorSpace = THREE.SRGBColorSpace; this.bow.renderOrder = 4; set.add(this.bow);
  }
  /** `s` seconds after the pail was let go. `drops`: the drops and sparks of the spray, to fly with it. */
  show(s, spray, clock, way = ARC) {
    const { long, runs, from, to, high, bow = [-1.34, 1.98, -4.85, 2.35, 2.5] } = way; this.u.a.value = from; this.u.b.value = to; this.u.high.value = high; const on = s > 0 && s < long + runs + 0.4; this.mesh.visible = on; if (on) { this.u.head.value = s / long + 0.1; this.u.tail.value = (s - runs) / long - 0.1; }
    // What does not hold together flies along as beads.
    if (s > 0 && s < long + runs + 1.4) for (let i = 0; i < 230; i += 1) { const when = (runs + 0.5) * some(i, 71) ** 1.1 - 0.05, k = (s - when) / long; if (k <= 0) continue; const own = some(i, 72), o = 0.05 + 0.3 * k * some(i, 73) ** 2, a = some(i, 74) * TAU, x = mix(from.x, to.x, k) + Math.cos(a) * o, y = mix(from.y, to.y, k) + 4 * high * (1 + 0.16 * (own - 0.5)) * k * (1 - k) + Math.sin(a) * o * 0.8, z = mix(from.z, to.z, k) + Math.sin(a * 1.7) * o; if (k > 1.06) continue; const w = (0.007 + 0.017 * some(i, 75) ** 2.2), dy = mix(from.y, to.y, 1) - from.y + 4 * high * (1 - 2 * k), dx = to.x - from.x, v = Math.hypot(dx, dy); spray.drops.add(x, y, z, w, w * (1.1 + 0.22 * v), i % 3 ? '#f4faff' : '#d9ebfa', 0.95 * smooth((1.06 - k) / 0.08), Math.atan2(dy, dx) - Math.PI / 2); if (i % 5 === 0) { const f = Math.max(0, Math.sin(s * 9 + own * 40)) ** 3; if (f > 0.05) spray.sparks.add(x, y, z + 0.03, 0.2 * (0.5 + own), 0.2 * (0.5 + own), '#fff3cf', f, i); } }
    const l = smooth((s - 0.75) / 0.9) * (1 - smooth((s - 5.2) / 1.6)); this.bow.visible = l > 0.01; if (l > 0.01) { this.bow.position.set(bow[0], bow[1], bow[2]); this.bow.scale.set(bow[3], bow[4], 1); this.bow.material.opacity = 0.62 * l * (0.92 + 0.08 * Math.sin(clock * 1.7)); }
  }
  remove() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.bow.removeFromParent(); this.bow.geometry.dispose(); this.bow.material.map.dispose(); this.bow.material.dispose(); }
}

/** Straw that is thrown up and comes down as light things do. */
export class Straw {
  constructor(set) { this.all = sprites(260, picture(64, (x, y) => { const w = Math.abs(x - 0.18 * Math.sin(y * 1.6)), k = 1 - smooth((w - 0.42) / 0.3); return [1, 1, 1, k * (1 - smooth((Math.abs(y) - 0.9) / 0.09))]; }), { order: 6 }); set.add(this.all.mesh); }
  begin() { this.all.begin(); }
  end() { this.all.end(); }
  one(x, y, z, long, turn, i, alpha = 1) { this.all.add(x, y, z, long * 0.09, long, ['#e9cf86', '#cfa851', '#f3e3ae', '#dcbf72'][i % 4], alpha, turn); }
  /** `s` seconds ago `many` straws flew up at a place, `hard` how high. */
  burst(s, [x, y, z], many = 70, hard = 1, own = 1) {
    if (s <= 0 || s > 3.4) return; for (let i = 0; i < many; i += 1) { const e = own * 97 + i, a = some(e, 81) * TAU, out = hard * (0.5 + 1.5 * some(e, 82)), up = hard * (1.8 + 3.2 * some(e, 83)), k = 2.4 + 1.4 * some(e, 84), g = 4.6, f = (1 - Math.exp(-k * s)) / k, py = y + (up + g / k) * f - (g / k) * s; if (py < y - 0.5) continue; const px = x + Math.cos(a) * (0.16 + out * f) + 0.05 * Math.sin(s * 5 + e), pz = z + Math.sin(a) * (0.12 + out * f * 0.8) + 0.05; this.one(px, py, pz, 0.07 + 0.09 * some(e, 85), some(e, 86) * TAU + s * (some(e, 87) - 0.5) * 11, i, clamp01((3.4 - s) * 2) * clamp01((py - y + 0.5) * 6)); }
  }
  remove() { this.all.mesh.removeFromParent(); this.all.dispose(); }
}

/** One wing pair of a butterfly: orange with a dark rim and pale dots. As numbers. */
const wing = () => picture(128, (x, y) => { const u = (x + 1) / 2, fore = Math.hypot((u - 0.46) / 0.5, (y - 0.38 - 0.3 * u) / 0.4), hind = Math.hypot((u - 0.36) / 0.38, (y + 0.42) / 0.4), d = Math.min(fore, hind), rim = smooth((d - 0.7) / 0.14), vein = Math.max(0, Math.cos(Math.atan2(y, u + 0.05) * 13)) ** 14 * 0.7 * smooth((u - 0.12) / 0.2), dark = clamp01(Math.max(rim, vein)), dot = rim * Math.max(0, Math.cos(Math.atan2(y, u - 0.2) * 17)) ** 5 * (1 - smooth(Math.abs(d - 0.88) / 0.05)); return [mix(mix(1, 0.1, dark), 1, dot), mix(mix(0.5 + 0.16 * (1 - d), 0.05, dark), 0.95, dot), mix(mix(0.06, 0.04, dark), 0.85, dot), 1 - smooth((d - 0.96) / 0.04)]; });
export class Butterfly {
  constructor(set) {
    const map = wing(); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.45, emissive: '#5a2a08', emissiveIntensity: 0.5 }); this.group = new THREE.Group(); this.wings = [1, -1].map((s) => { const g = new THREE.PlaneGeometry(1, 1.15); g.translate(0.5, 0, 0); const w = quiet(new THREE.Mesh(g, m)); w.scale.x = s; const h = new THREE.Group(); h.add(w); this.group.add(h); return h; });
    const body = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshLambertMaterial({ color: '#24160c' }))); body.scale.set(1, 6, 1); this.group.add(body); this.group.scale.setScalar(0.115); set.add(this.group);
  }
  /** `at` { x, y, z, on }; it beats its wings, and glides now and then. */
  show(at, clock) { const g = this.group; g.visible = at.on > 0.02; if (!g.visible) return; const glide = smooth((Math.sin(clock * 1.1) - 0.55) / 0.25), a = mix(0.15 + 1.05 * Math.abs(Math.sin(clock * 11)), 0.35, glide); g.position.set(at.x, at.y, at.z); g.rotation.set(-0.75, 0.5 * Math.sin(clock * 0.8), 0.5 * Math.sin(clock * 1.3), 'YXZ'); g.scale.setScalar(0.115 * at.on); this.wings[0].rotation.y = -a; this.wings[1].rotation.y = a; }
}
