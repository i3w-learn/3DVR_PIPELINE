/**
 * The rain of "Rain Rain Go Away".
 *
 * STREAKS. Some eight hundred drops, each worked out in the shader from the
 * clock alone: one falls, and when it is down the next begins somewhere else.
 * A streak is as long as a fast drop is in the time an eye needs; it is soft
 * at its sides, bright in its lower half, and lets most of what is behind it
 * through. None falls under the roof, and none is ever between the child and a
 * face (`heads`): such a column stays empty from top to bottom.
 *
 * ROPES. From each hollow of the roof the water runs down as it does in life:
 * a drop that left the edge at one moment is lower and faster at the next, so a
 * whole rope thins, stretches and breaks into beads by itself (`left` in the
 * shader is the moment a piece of it left the roof). Before the two faces no
 * hollow runs. A hand held under a rope stops it.
 *
 * STRIKES. Where ropes and drops land: a crown of water that stands up and
 * falls, beads that fly, a ring that runs out on the water.
 */
import { picture, softDot, sprites } from './finish-kit.js';
import { EAVE, G, HOUSE, POOLS, STEP, TAU, TREAD, U, VALLEYS, clamp01, into, mix, outOf, smooth, some } from './sawan-stuff.js';
import { POT, POT_HIGH } from './sawan-place.js';

const C = Math.cos(HOUSE.turn), S = Math.sin(HOUSE.turn);
/** Which hollows run, and how strongly: some hard, some only drip. */
export const ROPES = VALLEYS.map((x, i) => ({ x, i, strong: [0.85, 1.0, 0.45, 0.9, 0.3, 0.7, 0.95, 0.5, 0.8, 0.35][i % 10] * (0.85 + 0.3 * some(i, 41)) }));

/** A drop's crown when it strikes: a low thin wall of water with a wavy rim that catches the light. As numbers. */
export const crown = () => picture(96, (x, y) => {
  const h = (y + 1) / 2, wide = 0.6 + 0.3 * h, e = Math.abs(x) / wide, rim = 0.4 + 0.07 * Math.sin(x * 7.3 + 1) * Math.sin(x * 4.1 + 0.6) + 0.16 * e * e + 0.05 * x, inside = 1 - smooth((e - 0.9) / 0.1);
  const film = 0.24 * smooth((h - 0.05) / 0.1) * (1 - smooth((h - rim) / 0.05)), edge = 0.8 * Math.exp(-(((h - rim) / 0.04) ** 2)) * (0.6 + 0.4 * Math.sin(x * 9)), side = 0.5 * Math.exp(-(((e - 0.93) / 0.08) ** 2)) * (1 - smooth((h - rim) / 0.06)) * smooth(h / 0.1);
  return [1, 1, 1, clamp01((film + edge * 0.7) * inside + side * 0.7)];
});
export const ringlet = () => picture(64, (x, y) => { const r = Math.hypot(x, y), line = (at, w) => 1 - smooth(Math.abs(r - at) / w); return [1, 1, 1, clamp01(line(0.86, 0.12) + 0.45 * line(0.5, 0.12))]; });
const GLASSY = { transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

function streaks(count) {
  const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1), n = new Float32Array(count); for (let i = 0; i < count; i += 1) n[i] = i;
  g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv')); g.setAttribute('own', new THREE.InstancedBufferAttribute(n, 1)); g.instanceCount = count;
  const u = { ...U, eye: { value: new THREE.Vector3() }, heads: { value: [new THREE.Vector4(), new THREE.Vector4()] }, brolly: { value: new THREE.Vector4(0, 0, 0, -9) }, tone: { value: new THREE.Color() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, ...GLASSY,
    vertexShader: `attribute float own; varying vec2 vUv; varying float vSee; uniform float beat; uniform float rain; uniform float wind; uniform vec3 eye; uniform vec4 heads[2]; uniform vec4 brolly;
float pick(float a, float b) { return fract(sin(a * 127.1 + b * 311.7) * 43758.5453); }
void main() {
  vUv = uv; vSee = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (pick(own, 9.0) > rain) return;
  float quick = 1.45 + 0.25 * pick(own, 1.0), k = beat * quick + pick(own, 2.0), n = floor(k); k -= n; n = mod(n, 977.0);
  // Near ones are few, far ones many.
  float deep = pick(own + n * 0.37, 3.0), z = mix(-1.45, -11.5, pow(deep, 0.85)), x = mix(-0.62, 0.95, pick(own + n * 0.71, 4.0)) * (1.6 - z);
  vec3 way = normalize(vec3(-0.1 - 0.13 * wind, -1.0, 0.03)), low = vec3(x, ${G.toFixed(2)}, z);
  // Under the roof none falls.
  vec2 o = low.xz - vec2(${HOUSE.x.toFixed(3)}, ${HOUSE.z.toFixed(3)}); float hx = o.x * ${C.toFixed(4)} - o.y * ${S.toFixed(4)}, hz = o.x * ${S.toFixed(4)} + o.y * ${C.toFixed(4)}; if (hx < ${(EAVE.x1 + 0.35).toFixed(2)} && hz < ${(EAVE.z + 0.16).toFixed(2)} && hz > ${(EAVE.ridge * 2).toFixed(2)}) return;
  // None is between the child and a face.
  for (int i = 0; i < 2; i += 1) { vec2 a = heads[i].xz - eye.xz, b = low.xz - eye.xz; float far = dot(b, normalize(a)); if (far < length(a) + 0.1 && abs(b.x * a.y - b.y * a.x) / length(a) < heads[i].w * max(0.35, far / length(a)) + 0.05) return; }
  float dist = length(low - eye), tall = 5.6, len = 0.3 + 0.1 * pick(own, 6.0), wide = max(0.0042, 0.00175 * dist) * (0.8 + 0.5 * pick(own, 5.0));
  vec3 at = low - way * tall * (1.0 - k), side = normalize(cross(way, at - eye));
  vec3 p = at + side * position.x * wide * 2.4 + way * position.y * len; if (p.y < ${G.toFixed(2)}) p.y = ${G.toFixed(2)};
  vSee = (0.35 + 0.65 * pick(own, 7.0)) * smoothstep(1.2, 2.6, dist) * mix(1.0, 0.62, smoothstep(5.0, 12.0, dist)) * smoothstep(1.0, 0.97, k);
  // Nor under the open umbrella.
  if (length(p.xz - brolly.xy) < brolly.z && p.y < brolly.w) vSee = 0.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `varying vec2 vUv; varying float vSee; uniform vec3 tone; uniform float sunny;
void main() { float x = vUv.x * 2.0 - 1.0, y = vUv.y; float body = exp(-x * x * 3.6) * smoothstep(0.0, 0.55, y) * smoothstep(1.0, 0.9, y), a = body * vSee * (0.62 + 0.2 * sunny); if (a < 0.004) discard;
  gl_FragColor = vec4(tone * (0.85 + 0.4 * y), a);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= 0.42; }`,
  })); m.frustumCulled = false; m.renderOrder = 3; m.userData.castShadow = false; m.userData.receiveShadow = false; return { mesh: m, u };
}

/** The ropes: one upright strip for each hollow, and six more for what runs from a hand. */
function ropes() {
  const N = ROPES.length + 6, base = new THREE.PlaneGeometry(1, 1, 1, 10), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
  const root = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const a of [root, how]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('root', root); g.setAttribute('how', how); g.instanceCount = N;
  const u = { ...U, eye: { value: new THREE.Vector3() }, tone: { value: new THREE.Color() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, ...GLASSY,
    // root: where it begins; how: how strong, where it ends (height), how wide, its own number
    vertexShader: `attribute vec4 root; attribute vec4 how; varying vec2 vUv; varying float vFall; varying vec4 vHow; uniform vec3 eye; uniform float beat; uniform float wind;
void main() { vUv = uv; vHow = how; float down = (1.0 - uv.y) * max(0.0, root.y - how.y); vFall = down; vec3 p = vec3(root.x, root.y - down, root.z); p.x -= down * down * 0.03 * wind * (0.7 + 0.5 * sin(beat * 1.3 + root.w));
  vec2 to = normalize(eye.xz - root.xz); vec3 side = vec3(to.y, 0.0, -to.x); p += side * (uv.x - 0.5) * how.z * 2.6; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); if (how.x < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vFall; varying vec4 vHow; uniform float beat; uniform sampler2D spots; uniform vec3 tone; uniform vec3 high;
void main() {
  // When did this bit of water leave the roof? Then what it is like goes down with it, faster and faster.
  float t = sqrt(vFall * 2.0 / 9.8 + 0.0016) - 0.04, left = beat - t, own = vHow.w; vec2 n = texture2D(spots, vec2(left * 0.9 + own * 0.31, own * 0.173)).rg; float quick = texture2D(spots, vec2(left * 3.1 + own * 0.7, own * 0.37 + 0.1)).b;
  float full = vHow.x * (0.55 + 0.9 * n.x), solid = full * 1.5 - vFall * 0.78 - 0.55 * (1.0 - quick), bead = smoothstep(0.0, 0.22, solid + 0.28 * sin(left * 58.0 + own * 9.0 + n.y * 6.0));
  float thin = mix(1.0, 0.42, smoothstep(0.0, 0.75, vFall)) * (0.7 + 0.5 * quick) * (0.55 + 0.5 * full), bend = 0.2 * sin(left * 21.0 + own * 5.0) * smoothstep(0.1, 0.9, vFall), x = ((vUv.x - 0.5) * 2.6 - bend) / thin;
  if (own > 50.0) { bead = smoothstep(0.72, 0.9, 0.5 + 0.5 * sin(left * 30.0 + own * 2.4 + 2.5 * n.x)); x = (vUv.x - 0.5) * 2.6 * 1.3; }
  float body = smoothstep(1.0, 0.78, abs(x)) * bead; if (body < 0.01) discard;
  // Clear water: bright along one side where it bends the sky, dark along the other, see-through in the middle.
  float play = 0.35 + 0.65 * smoothstep(0.3, 0.7, texture2D(spots, vec2(left * 5.3 + own, own * 0.61)).r), light = play * exp(-pow((x - 0.25) / 0.3, 2.0)), side = exp(-pow((x + 0.62) / 0.2, 2.0)); vec3 c = mix(high * 0.6, tone * 1.12, clamp(light + 0.4 * side, 0.0, 1.0)); float a = body * clamp(0.2 + 0.72 * light + 0.26 * side, 0.0, 1.0);
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= 0.8;
}`,
  })); m.frustumCulled = false; m.renderOrder = 3; m.userData.castShadow = false; m.userData.receiveShadow = false;
  return { mesh: m, u, set(i, x, y, z, strong, end, wide, own) { root.setXYZW(i, x, y, z, own); how.setXYZW(i, strong, end, wide, own); }, done() { root.needsUpdate = true; how.needsUpdate = true; } };
}

export class Rain {
  constructor(set) {
    this.set = set; this.fall = streaks(820); this.ropes = ropes(); this.crowns = sprites(76, crown(), { order: 2 }); this.beads = sprites(150, softDot(32), { order: 3 }); this.rings = sprites(70, ringlet(), { flat: true, order: -5 }); this.mist = sprites(30, softDot(), { order: 2 });
    set.add(this.fall.mesh, this.ropes.mesh, this.crowns.mesh, this.beads.mesh, this.rings.mesh, this.mist.mesh);
  }

  /**
   * `heads`: [x, y, z, r] of the two faces; `hand`: where a palm is held under the roof's water, [x, y, z] or null;
   * `cover`: the umbrella (sawan-props.js), when there is one; `roof`: how much the ropes run, 0 to 1 (they run on when the rain is over).
   */
  show(beat, w, h, { heads, hand, roof, cover = null }) {
    const eye = this.fall.u.eye.value.set(-this.set.position.x, 1.26, 0.22 - this.set.position.z); this.ropes.u.eye.value.copy(eye); const b = beat % 1000, tone = this.fall.u.tone.value.copy(h.low).multiplyScalar(1.05); this.ropes.u.tone.value.copy(h.low).lerp(h.sun, 0.35 * h.sunny).multiplyScalar(1.15); tone.lerp(h.sun, 0.5 * h.sunny);
    heads.forEach((p, i) => this.fall.u.heads.value[i].set(...p)); this.fall.mesh.visible = w.rain > 0.01;
    const { crowns, beads, rings, mist } = this; crowns.begin(); beads.begin(); rings.begin(); mist.begin(); const pale = '#dfe9f4', clear = '#f3f8ff';
    /** Something lands at x, y, z: `k` 0 to 1 how far the strike has gone, `big` how hard; `ring` on water. */
    const strike = (x, y, z, k, big, seed, ring) => {
      if (k < 0.34) { const e = k / 0.34, high = Math.sin(Math.PI * (0.16 + 0.8 * e)); crowns.add(x, y + 0.042 * big * high, z + 0.01, (0.05 + 0.075 * e) * big, 0.075 * big * high, pale, 0.5 * (1 - e ** 2)); }
      const c = clamp01(k / 0.8); if (c < 1) for (let q = 0; q < 3; q += 1) { const way = some(seed, 30 + q) * TAU, far = (0.035 + 0.07 * some(seed, 33 + q)) * big * c, s = 0.0125 * (1 - 0.35 * c) * (0.7 + 0.5 * some(seed, 39 + q)); beads.add(x + Math.cos(way) * far, y + 0.01 + (0.26 + 0.3 * some(seed, 36 + q)) * big * c * (1 - c), z + 0.02 + Math.sin(way) * far, s, s * 1.3, clear, 0.85); }
      if (ring) rings.add(x, y + 0.006, z, (0.07 + 0.5 * k * ring) * big, (0.07 + 0.5 * k * ring) * big, '#eaf2ff', 0.55 * (1 - k) ** 1.3);
    };
    // The ropes from the roof. A face looks out between them.
    ROPES.forEach(({ x, i, strong }) => {
      const y = EAVE.y + 0.005, z = EAVE.z + 0.045, [rx, rz] = outOf(x, z); let much = roof * strong;
      for (const [hx, , hz, r] of heads) { const ax = hx - eye.x, az = hz - eye.z, l = Math.hypot(ax, az), bx = rx - eye.x, bz = rz - eye.z, off = Math.abs(bx * az - bz * ax) / l, far = (bx * ax + bz * az) / l; if (far < l + 0.05 && off < (r + 0.05) * (far / l) + 0.02) much = 0; }
      let end = x < TREAD.x && x > -1.95 ? STEP + 0.008 : G + 0.01, held = false; const pot = Math.hypot(rx - POT[0], rz - POT[1]) < 0.09; if (pot) { much = Math.max(much, roof * 0.95); end = G + POT_HIGH + 0.05; }
      const top = cover?.over(rx, rz) ?? null; if (top !== null && top < y) end = top + 0.006;
      if (hand && Math.hypot(rx - hand[0], rz - hand[2]) < 0.105 && hand[1] < y - 0.2) { end = hand[1] + 0.012; held = true; much = Math.max(much, roof * 0.8); }
      this.ropes.set(i, rx, y, rz, held ? 1.6 : much, end, 0.034 + 0.018 * strong, i + 1); if (much < 0.06) return;
      const hits = much > 0.55 ? 2 : 1; for (let n = 0; n < hits; n += 1) { const own = (0.24 + 0.16 * some(i, 5 + n)) * (much > 0.4 ? 1 : 2.2), q = b / own + some(i, 7 + n), k = q % 1, seed = i * 13 + n * 5 + Math.floor(q) * 0.37; strike(rx + 0.05 * (some(seed, 2) - 0.5), end, rz + 0.05 * (some(seed, 3) - 0.5), k, (held ? 0.55 : pot ? 0.7 : 0.75 + 0.5 * much), seed, held || top !== null ? 0 : pot ? 0.2 : end > G + 0.1 ? 0.22 : 1); }
      if (!held && !pot && top === null) mist.add(rx, G + 0.05, rz + 0.03, 0.34, 0.16, pale, 0.1 * much);
    });
    // From the fingers of the hand it runs on in thin threads.
    for (let q = 0; q < 6; q += 1) { const n = ROPES.length + q; if (!hand) { this.ropes.set(n, 0, 0, 0, 0, 0, 0.01, n); continue; } const a = (q / 6) * TAU, x = hand[0] + Math.cos(a) * 0.05, z = hand[2] + Math.sin(a) * 0.045, [hx, hz] = into(x, z), end = hz < TREAD.z && hx < TREAD.x ? STEP + 0.006 : G; this.ropes.set(n, x, hand[1] - 0.012, z, q % 2 ? 0 : roof, end, 0.013, n + 60); const own = 0.4 + 0.3 * some(q, 52), g = b / own + some(q, 53); if (q % 2 === 0) strike(x, end, z, g % 1, 0.42, q * 7 + Math.floor(g) * 0.37, end < 0.2 ? 1 : 0.4); }
    this.ropes.done();
    // The brim of the pot runs over.
    if (roof > 0.1) for (let q = 0; q < 5; q += 1) { const g = b / (0.5 + 0.3 * some(q, 61)) + some(q, 62), k = g % 1, a = -0.5 + 0.42 * q; strike(POT[0] + Math.sin(a) * 0.3, G + 0.05, POT[1] + Math.cos(a) * 0.25, k, 0.4 * roof, q * 11 + Math.floor(g) * 0.31, 0.5); }
    // Drops of the open rain: on the pools a ring and a crown, on the earth a small splash.
    if (w.rain > 0.05) for (let i = 0; i < 46; i += 1) {
      if (some(i, 21) > w.rain) continue; const own = 0.5 + 0.35 * some(i, 22), g = b / own + some(i, 23), n = Math.floor(g), k = g - n, r1 = some(i + n * 0.31, 24), r2 = some(i + n * 0.57, 25);
      if (i < 32) { const [px, pz, wide, deep] = POOLS[[0, 0, 0, 0, 1, 1, 1, 2, 5, 5][i % 10]], a = r1 * TAU, r = Math.sqrt(r2) * 0.55; strike(px + Math.cos(a) * r * wide, G, pz + Math.sin(a) * r * wide * deep, k, 0.75 + 0.45 * some(i, 26), i + n, 1); }
      else strike(mix(0.4, 4.6, r1), G, mix(-2.5, -5.4, r2), k, 0.5, i + n, 0);
    }
    // On the umbrella: small strikes, and drops that run off at the ends of its ribs.
    const cap = this.fall.u.brolly.value.set(0, 0, 0, -9); if (cover?.open > 0.7) { const [ax, ay, az] = cover.axis, p = cover.root.position, cx = p.x + ax * 0.8, cz = p.z + az * 0.8, cy = p.y + ay * 0.8; cap.set(cx, cz, 0.5, cy);
      if (w.rain > 0.05) for (let i = 0; i < 14; i += 1) { if (some(i, 71) > w.rain * 1.3) continue; const g = b / (0.42 + 0.3 * some(i, 72)) + some(i, 73), n = Math.floor(g), a = some(i + n * 0.37, 74) * TAU, r = Math.sqrt(some(i + n * 0.61, 75)) * 0.42, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = cover.over(x, z); if (y !== null) strike(x, y + 0.004, z, g - n, 0.5, i * 3 + n, 0); }
      if (Math.max(w.rain, 0.6 * roof) > 0.1) for (let i = 0; i < 8; i += 1) { const g = b / (0.7 + 0.5 * some(i, 76)) + some(i, 77), s = (g % 1) * (0.7 + 0.5 * some(i, 76)), a = (i / 8) * TAU, x = cx + Math.cos(a) * 0.49, z = cz + Math.sin(a) * 0.49, y = cy - 0.22 - 4.9 * s * s; if (y > G + 0.02) beads.add(x, y, z, 0.014, 0.018 + 0.07 * s, clear, 0.9); } }
    for (const s of [crowns, beads, rings, mist]) s.end();
  }

  remove() { for (const s of [this.crowns, this.beads, this.rings, this.mist]) { s.mesh.removeFromParent(); s.dispose(); } }
}
