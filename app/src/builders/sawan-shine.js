/**
 * What the sun does after the rain in "Rain Rain Go Away": a rainbow over the
 * hills, sunbeams that come through the trees, glitter on everything wet, a
 * soft steam; and the water that flies when somebody jumps into a puddle.
 *
 * THE RAINBOW is a part of a ring, as in life (only that the sun, which the
 * children must see too, stands in the same sky):
 * red outside, violet within, soft at both edges. Its colours come one by one
 * (`lit`, from red inwards): each is won in the game, and after the rain it
 * stands whole.
 *
 * SPLASHES are sums of the seconds since the feet came down: every drop goes
 * its own way up and falls as things fall, a wall of water stands up round the
 * feet, rings run out.
 */
import { glowStar, picture, softDot, sprites } from './finish-kit.js';
import { cloudNoise } from './manghar-sky.js';
import { ringlet } from './sawan-rain.js';
import { G, POOLS, TAU, clamp01, mix, smooth, some } from './sawan-stuff.js';

const after = (t, from, over = 0.3) => smooth((t - from) / over);
/** The middle of the bow (radians round, up) and from where to where its colours go. */
const BOW = { round: 0.03, up: -0.318, inside: 0.632, outside: 0.758, far: 33, soft: 0.02 };

function rainbow() {
  const N = 72, at = [], uv = [], index = [], C = new THREE.Vector3(Math.sin(BOW.round) * Math.cos(BOW.up), Math.sin(BOW.up), -Math.cos(BOW.round) * Math.cos(BOW.up)), S = new THREE.Vector3(Math.cos(BOW.round), 0, Math.sin(BOW.round)), T = new THREE.Vector3().crossVectors(S, C).normalize(), d = new THREE.Vector3();
  for (let i = 0; i <= N; i += 1) for (const [j, r] of [[0, BOW.inside - BOW.soft], [1, BOW.outside + BOW.soft]]) { const a = mix(-1.75, 1.75, i / N); d.copy(C).multiplyScalar(Math.cos(r)).addScaledVector(T, Math.sin(r) * Math.cos(a)).addScaledVector(S, Math.sin(r) * Math.sin(a)); at.push(d.x * BOW.far, 1.26 + d.y * BOW.far, 0.22 + d.z * BOW.far); uv.push(i / N, j); }
  for (let i = 0; i < N; i += 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const u = { lit: { value: new Float32Array(5) }, faint: { value: 0 }, strong: { value: 1 }, sunny: { value: 0 }, beat: { value: 0 }, spots: { value: cloudNoise() } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vUv; varying float vHigh; void main() { vUv = uv; vHigh = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vHigh; uniform float lit[5]; uniform float faint; uniform float strong; uniform float sunny; uniform float beat; uniform sampler2D spots;
vec3 hue(float k) { vec3 c = mix(vec3(0.42, 0.12, 0.72), vec3(0.16, 0.22, 0.86), smoothstep(0.0, 0.17, k)); c = mix(c, vec3(0.05, 0.46, 0.95), smoothstep(0.17, 0.33, k)); c = mix(c, vec3(0.1, 0.72, 0.24), smoothstep(0.33, 0.5, k)); c = mix(c, vec3(0.98, 0.86, 0.12), smoothstep(0.5, 0.67, k)); c = mix(c, vec3(1.0, 0.42, 0.06), smoothstep(0.67, 0.82, k)); return mix(c, vec3(0.92, 0.07, 0.06), smoothstep(0.82, 0.97, k)); }
/** How far a colour is drawn, from the left foot over to the right. */
float drawn(float k) { return smoothstep(vUv.x - 0.04, vUv.x + 0.06, k * 1.1 - 0.04); }
void main() {
  float w = ${(BOW.outside - BOW.inside).toFixed(4)}, k = (vUv.y * (w + ${(BOW.soft * 2).toFixed(4)}) - ${BOW.soft.toFixed(4)}) / w, edge = smoothstep(-0.14, 0.12, k) * smoothstep(1.14, 0.9, k); vec3 c = hue(clamp(k, 0.0, 1.0));
  // Red, orange and yellow, green, blue, and the two darkest together.
  float a = drawn(lit[0]) * smoothstep(0.8, 0.9, k) + drawn(lit[1]) * smoothstep(0.55, 0.62, k) * smoothstep(0.9, 0.8, k) + drawn(lit[2]) * smoothstep(0.4, 0.46, k) * smoothstep(0.62, 0.55, k) + drawn(lit[3]) * smoothstep(0.21, 0.29, k) * smoothstep(0.46, 0.4, k) + drawn(lit[4]) * smoothstep(0.29, 0.21, k);
  float mist = 0.72 + 0.5 * texture2D(spots, vec2(vUv.x * 1.3 - beat * 0.004, vUv.y * 0.1)).r, foot = smoothstep(3.6, 8.0, vHigh), much = max(clamp(a, 0.0, 1.0), faint * 0.16) * edge * mist * foot * strong;
  vec3 light = mix(vec3(0.75), c, clamp(a * 1.4 + 0.2, 0.0, 1.0)); gl_FragColor = vec4(light, much);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a * mix(0.8, 0.78, sunny); gl_FragColor.a *= mix(0.5, 0.72, sunny);
}`,
  })); mesh.renderOrder = -10; mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return { mesh, u };
}

/** Where the sunbeams come from and fall: the top, the foot, how wide there. */
const BEAMS = [[[3.4, 7.4, -9.5], [0.7, 0.1, -5.2], 0.9], [[4.3, 7.6, -9.4], [1.9, 0.1, -4.9], 0.6], [[5.1, 7.6, -9.2], [2.8, 0.1, -4.4], 1.15], [[2.4, 7.4, -9.7], [-0.1, 0.4, -5.8], 0.55], [[6.4, 7.6, -9.0], [4.3, 0.1, -4.3], 0.8]];
function beams() {
  const at = [], uv = [], own = [], index = [], a = new THREE.Vector3(), b = new THREE.Vector3(), way = new THREE.Vector3(), side = new THREE.Vector3(), eye = new THREE.Vector3(0, 1.26, 0.22);
  BEAMS.forEach(([from, to, wide], n) => { a.set(...from); b.set(...to); way.subVectors(b, a); side.crossVectors(way, eye.clone().sub(b)).normalize(); [[a, 0.45, 1], [b, 1, 0]].forEach(([p, w, v]) => { for (const s of [-1, 1]) { at.push(p.x + side.x * s * wide * w, p.y + side.y * s * wide * w, p.z + side.z * s * wide * w); uv.push(s, v); own.push(n); } }); index.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 2, n * 4 + 1, n * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 1)); g.setIndex(index); const u = { much: { value: 0 }, first: { value: 0 }, beat: { value: 0 }, tone: { value: new THREE.Color() }, spots: { value: cloudNoise() } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'attribute float own; varying vec2 vUv; varying float vOwn; varying float vHigh; uniform float beat; void main() { vUv = uv; vOwn = own; vec3 p = position; vHigh = p.y; p.x += 0.28 * sin(beat * 0.16 + own * 1.9) * (1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vOwn; varying float vHigh; uniform float much; uniform float first; uniform float beat; uniform vec3 tone; uniform sampler2D spots;
void main() { float x = vUv.x, dust = texture2D(spots, vec2(x * 0.22 + vOwn * 0.3, vUv.y * 0.35 + beat * 0.012)).r, own = vOwn < 0.5 ? max(much, first) : much, a = pow(max(0.0, 1.0 - x * x), 2.0) * smoothstep(0.0, 0.3, vUv.y) * smoothstep(3.7, 1.5, vHigh) * (0.45 + 0.9 * dust) * own * (0.75 + 0.25 * sin(beat * 0.5 + vOwn * 2.3)); gl_FragColor = vec4(tone * a * 0.15, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.a = 0.0; }`,
  })); mesh.renderOrder = 1; mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return { mesh, u };
}

/** The water that stands up round two feet: a torn sheet with fingers, clear below and white where it breaks; soft at its sides. As numbers. */
const torn = () => picture(128, (x, y) => {
  const h = (y + 1) / 2, top = 0.55 + 0.15 * Math.sin(x * 5.1 + 1) + 0.09 * Math.sin(x * 9.4 + 0.4) + 0.04 * Math.sin(x * 17 + 2), below = 1 - smooth((h - top + 0.03) / 0.1), side = 1 - smooth((Math.abs(x) - 0.3) / 0.62), threads = (0.5 + 0.5 * Math.sin(x * 19 + 2.8 * Math.sin(x * 4 + h * 5))) ** 2;
  let bead = 0; for (const [bx, by, br] of [[-0.42, 0.86, 0.05], [-0.1, 0.8, 0.04], [0.16, 0.92, 0.045], [0.4, 0.78, 0.05]]) bead = Math.max(bead, 1 - smooth((Math.hypot(x - bx, (h - by) * 1.3) - br * 0.6) / (br * 0.7)));
  return [1, 1, 1, clamp01(((0.16 + 0.2 * threads + 0.42 * Math.exp(-(((h - top + 0.08) / 0.1) ** 2))) * below * smooth(h / 0.2) + 0.7 * bead) * side)];
});

/** Where it glitters: on the pools, in the grass, and on the lowest leaves. */
const SPARKS = Array.from({ length: 54 }, (_, i) => {
  if (i < 28) { const [x, z, wide, deep] = POOLS[[0, 0, 0, 1, 1, 2, 5, 3][i % 8]], a = some(i, 11) * TAU, r = Math.sqrt(some(i, 12)) * 0.55; return [x + Math.cos(a) * r * wide, G + 0.055, z + Math.sin(a) * r * wide * deep, 0.085]; }
  if (i < 44) return [mix(1.6, 5.6, some(i, 13)), G + 0.08 + 0.08 * some(i, 14), mix(-3.0, -6.4, some(i, 15)), 0.055];
  return [mix(4.4, 7.4, some(i, 16)), mix(3.6, 4.9, some(i, 17)), -4.7, 0.09];
});

export class Shine {
  constructor(root, set) {
    this.bow = rainbow(); root.add(this.bow.mesh); this.beams = beams(); this.sparks = sprites(150, glowStar(64), { order: 4, glow: 0.8 }); this.steam = sprites(22, softDot(), { order: 2 });
    this.drops = sprites(560, picture(48, (x, y) => { const r = Math.hypot(x, y), rim = Math.exp(-(((r - 0.72) / 0.16) ** 2)), spark = Math.exp(-((x + 0.25) ** 2 + (y - 0.3) ** 2) * 14); return [1, 1, 1, clamp01((0.62 + 0.16 * rim + 0.7 * spark) * (1 - smooth((r - 0.8) / 0.2)))]; }), { order: 4 }); this.walls = sprites(56, torn(), { order: 3 }); this.rings = sprites(44, ringlet(), { flat: true, order: -4 }); set.add(this.beams.mesh, this.sparks.mesh, this.steam.mesh, this.drops.mesh, this.walls.mesh, this.rings.mesh);
  }

  /** `splashes`: [{ s (seconds since), x, y, z, big, own }]; `lit`: how far each of the five colours is drawn; `leaves`: 0 to 1, golden drops from the tree. */
  show(clock, w, h, { splashes, lit, leaves }) {
    const b = clock % 1000, { u } = this.bow, sunny = h.sunny, wetGlow = sunny * (1 - 0.45 * w.gold); lit.forEach((v, i) => { u.lit.value[i] = v; }); u.beat.value = b; u.sunny.value = sunny; u.faint.value = w.ghost ?? 0; u.strong.value = (w.bow ?? 1) * mix(1.0, 0.92, sunny); this.bow.mesh.visible = u.strong.value > 0.01 && (lit.some((v) => v > 0.001) || u.faint.value > 0.01);
    const B = this.beams.u; B.beat.value = b; B.much.value = w.beams ?? 0; B.first.value = w.ray ?? 0; B.tone.value.copy(h.sun).multiplyScalar(1.15); this.beams.mesh.visible = B.much.value > 0.01 || B.first.value > 0.01;
    const { sparks, steam, drops, walls, rings } = this; sparks.begin(); steam.begin(); drops.begin(); walls.begin(); rings.begin(); const gold = w.gold > 0.5;
    if (wetGlow > 0.05) SPARKS.forEach(([x, y, z, size], i) => { const k = Math.max(0, Math.sin(b * (0.9 + 0.8 * some(i, 18)) + some(i, 19) * TAU)) ** 10 * wetGlow; if (k > 0.03) sparks.add(x, y, z, size * (0.6 + 0.7 * k), size * (0.6 + 0.7 * k), gold || i % 3 ? '#ffe9b8' : '#ffffff', k, 0.3 * Math.sin(b * 0.7 + i)); });
    const damp = (w.steam ?? 0); if (damp > 0.01) for (let i = 0; i < 20; i += 1) { const own = 5 + 3 * some(i, 21), q = b / own + some(i, 22), k = q % 1, x = mix(0.4, 5.4, some(i, 23)) + 0.25 * Math.sin(q * 3), z = mix(-3.1, -6.8, some(i, 24)); steam.add(x + 0.3 * k, G + 0.08 + 0.75 * k, z, 1.1 + 0.9 * k, 0.4 + 0.65 * k, '#fff4e2', 0.17 * damp * Math.sin(Math.PI * k) ** 1.2); }
    // Drops that the leaves let go, each lit once on its way.
    if (leaves > 0.01) for (let i = 0; i < 26; i += 1) { const own = 1.5 + 1.6 * some(i, 25), q = b / own + some(i, 26), n = Math.floor(q), s = (q - n) * own, x = mix(4.0, 7.2, some(i + n, 27)), y0 = mix(3.5, 4.3, some(i, 28)), z = mix(-4.7, -5.8, some(i + n, 29)), y = y0 - 4.9 * s * s; if (y < G) continue; drops.add(x, y, z, 0.022, 0.03 + 0.012 * s * 9, '#ffe3a6', 0.9 * leaves); if (some(i + n, 30) > 0.55) { const f = Math.exp(-(((s - 0.4) / 0.09) ** 2)); if (f > 0.05) sparks.add(x, y, z + 0.02, 0.13, 0.13, '#fff0c0', f * leaves); } }
    for (const { s, x, y = G, z, big, own = 1 } of splashes) this.splash(s, x, y, z, big, own, sunny);
    for (const l of [sparks, steam, drops, walls, rings]) l.end();
  }

  /** One splash, `s` seconds old: `big` is 1 for two feet that jump in, 0.4 for a stamp. */
  splash(s, x, y, z, big, own, sunny) {
    // The drops on our side of the child stay low: none passes before a face.
    if (s < 0 || s > 1.9) return; const { drops, walls, rings, sparks } = this, pale = '#f4f8ff', warm = sunny > 0.4 ? '#ffedc4' : '#dfe9f6', q = Math.sqrt(big), many = Math.round(18 + 126 * big);
    for (let i = 0; i < many; i += 1) {
      const e = own * 53 + i, away = some(e, 41) * TAU, late = 0.05 * some(e, 42), t = s - late; if (t <= 0) continue; const out = mix(0.3, 1.9, some(e, 43) ** 1.2) * q, up = mix(1.3, 4.3, some(e, 44) ** 1.1) * q * (Math.sin(away) > -0.2 ? 0.66 : 1), r0 = 0.09 * q, vy = up - 9.8 * t, py = y + 0.02 + up * t - 4.9 * t * t; if (py < y - 0.01) continue;
      const vx = Math.cos(away) * out, vz = Math.sin(away) * out * 0.8, size = mix(0.009, 0.031, some(e, 45) ** 2.4) * (0.7 + 0.5 * q), speed = Math.hypot(vx, vy), long = size * (1.1 + 0.5 * speed);
      drops.add(x + Math.cos(away) * r0 + vx * t, py, z + Math.sin(away) * r0 * 0.8 + vz * t, size, long, i % 3 ? pale : warm, 0.92, Math.atan2(vy, vx) - Math.PI / 2);
      if (i % 9 === 0) { const f = Math.max(0, Math.sin(t * 13 + some(e, 46) * TAU)) ** 6 * (0.35 + 0.65 * sunny); if (f > 0.05) sparks.add(x + Math.cos(away) * r0 + vx * t, py, z + vz * t + 0.03, 0.09 * q, 0.09 * q, '#fff2c8', f, i); }
    }
    // The wall of water round the feet.
    const k = s / 0.42; if (k < 1) { const high = Math.sin(Math.PI * (0.12 + 0.86 * k)) * 0.44 * q; for (let i = 0; i < 7; i += 1) { const a = (i / 7) * TAU + own, r = (0.12 + 0.3 * k) * q; walls.add(x + Math.cos(a) * r, y + high * 0.5, z + Math.sin(a) * r * 0.75, (0.42 + 0.34 * k) * q, high * (0.8 + 0.4 * some(i, own)), '#ffffff', 0.95 * (1 - k ** 2.4), 0.16 * Math.cos(a)); } }
    for (let i = 0; i < 3; i += 1) { const t = s - i * 0.16; if (t > 0) { const f = clamp01(t / 1.4); rings.add(x, y + 0.009 + i * 0.001, z, (0.22 + 1.5 * f ** 0.7) * q, (0.22 + 1.5 * f ** 0.7) * q, '#f0f6ff', 0.6 * (1 - f) ** 1.4); } }
  }

  remove() { for (const s of [this.sparks, this.steam, this.drops, this.walls, this.rings]) { s.mesh.removeFromParent(); s.dispose(); } }
}
export { after };
