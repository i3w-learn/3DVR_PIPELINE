/**
 * The glass of "Blends" (kaanch.js): thick letters, one by one or two that melt into one piece.
 *
 * Nothing here is drawn as half see-through. Each letter is a solid to the renderer, and its material works out for each point what a ray does in real glass: it bends as it
 * goes in, runs through the letter (the outline is known as a picture of distances, so the way to the other side can be measured), bends or is thrown back at the far
 * side, and brings the colour of the room from there; the longer its way in the glass, the deeper the colour. So letters never have to be sorted, and one behind another stays right.
 * What the room looks like is one small picture all round (`Kamra`), taken once in the dark before the lesson begins.
 *
 * Shapes: tools/build/kaanch-letters.js. All lengths of a letter are in its own height. Registers nothing.
 */
import { lists, quiet } from './kaanch-log.js';

/** One colour to each letter that melts, wherever it is met; the rest of a word is clear glass with a breath of ice blue. */
export const HUE = { B: '#1463f0', L: '#ffb010', C: '#f23a22', R: '#17a84c', F: '#8a3fe6', G: '#ec2f86', P: '#08aab4', S: '#2b78f5', N: '#8ed21c', T: '#f4482f' };
export const CLEAR = '#a9d6ea';

const VERT = `
attribute vec3 was; attribute vec3 wasN; uniform float melt; uniform vec3 press; varying vec3 vP; varying vec3 vN; varying vec3 vEye; varying vec3 vWorld;
void main() { vec3 p = mix(was, position, melt), n = normalize(mix(wasN, normal, melt)); vP = p; float k = press.x * exp(-pow((p.x - press.y) / 0.16, 2.0)); p.z *= 1.0 + 0.22 * k; p.x = press.y + (p.x - press.y) * (1.0 - 0.06 * k); vN = n; vec4 w = modelMatrix * vec4(p, 1.0); vWorld = w.xyz; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `
uniform sampler2D farA; uniform sampler2D farB; uniform vec4 boxA; uniform vec4 boxB; uniform float two; uniform float melt; uniform vec3 hueA; uniform vec3 hueB; uniform float own;
uniform samplerCube room; uniform mat3 turn; uniform float glow; uniform float glowB; uniform vec4 beam; uniform float beat; uniform float small; uniform float dim; uniform vec3 heart; uniform float shift;
varying vec3 vP; varying vec3 vN; varying vec3 vEye; varying vec3 vWorld;
const float PITCH = 1.0 / 96.0, EDGE = 20.0, DEEP = 0.128, ROUND = 0.088, GROW = 0.075;
/** Bends a ray; nothing (0) where it cannot leave. Written out: at the very edge of that the built-in one may give no number at all. */
vec3 bend(vec3 i, vec3 n, float e) { float d = dot(n, i), k = 1.0 - e * e * (1.0 - d * d); return k <= 0.0005 ? vec3(0.0) : e * i - (e * d + sqrt(k)) * n; }
float outline(sampler2D map, vec4 box, vec2 p) { vec2 q = ((p - box.xy) / PITCH + EDGE) / box.zw, c = clamp(q, 0.004, 0.996); return texture2D(map, c).r + length((q - c) * box.zw) * PITCH; }
float solid(float d, float z) { float a = d + ROUND, b = abs(z) - DEEP + ROUND; return min(max(a, b), 0.0) + length(max(vec2(a, b), 0.0)) - ROUND; }
float field(vec3 p) { float a = solid(outline(farA, boxA, p.xy), p.z); if (two < 0.5) return a; float b = solid(outline(farB, boxB, p.xy), p.z), k = max(0.004, GROW * melt), h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * h * k / 6.0; }
vec3 slope(vec3 p) { const vec2 e = vec2(1.0, -1.0) * 0.019; return normalize(e.xyy * field(p + e.xyy) + e.yyx * field(p + e.yyx) + e.yxy * field(p + e.yxy) + e.xxx * field(p + e.xxx) + vec3(0.0, 0.0, 1e-6)); }
/** The room as it is seen from point p of the letter: the way is followed to the wall it meets, so what stands behind the glass is seen where it stands. */
vec3 around(vec3 p, vec3 d, float soft) { vec3 w = normalize(turn * d); w += vec3(lessThan(abs(w), vec3(1e-4))) * 1e-4; vec3 at = turn * (p - vP) + vWorld - vec3(0.0, 0.0, shift), a = (vec3(-4.3, 0.0, -4.75) - at) / w, b = (vec3(4.3, 4.6, 2.9) - at) / w, m = max(a, b); w = at + w * min(m.x, min(m.y, m.z)) - heart; vec3 c = textureLod(room, w, soft + small).rgb; return (c.r < 90.0 && c.g < 90.0 && c.b < 90.0) ? max(c, vec3(0.0)) : vec3(0.3); }
/** Whose glass is it here? 0 the first letter, 1 the second; when they have melted the colours run into each other in soft tongues. */
float whose(vec3 p) { if (two < 0.5) return 0.0; float d = outline(farA, boxA, p.xy) - outline(farB, boxB, p.xy), m = smoothstep(0.0, 1.0, melt), w = mix(0.004, 0.19, m); d += m * (0.050 * sin(p.y * 13.0 + beat * 0.9 + 2.0 * sin(p.y * 5.0 - beat * 0.5)) + 0.030 * sin(p.y * 29.0 - beat * 1.3 + p.z * 9.0)); return smoothstep(-w, w, d); }
void main() {
  vec3 v = normalize(vP - vEye), n = normalize(vN); if (two > 0.5 && melt > 0.6) n = normalize(mix(n, slope(vP), smoothstep(0.6, 1.0, melt))); if (dot(n, v) > -0.02) n = normalize(n - v * (dot(n, v) + 0.02)); float face = clamp(-dot(n, v), 0.0, 1.0);
  /* the way through the glass */
  vec3 r = bend(v, n, 1.0 / 1.46), p = vP - n * 0.006; float far = 0.0, turned = 0.0; vec3 light = vec3(0.0), o = r, ne = n;
  for (int hop = 0; hop < 2; hop++) { float s = 0.0; for (int i = 0; i < 11; i++) { s = -field(p); if (s < 0.0012) break; s = min(s * 1.12 + 0.0006, 0.12); p += r * s; far += s; } ne = slope(p); o = bend(r, -ne, 1.46); if (dot(o, o) > 0.01) break; r = reflect(r, -ne); o = r; turned += 1.0; p += r * 0.010; }
  vec3 mid = mix(vP, p, 0.5); float k = whose(mid), k2 = whose(p); vec3 hue = mix(hueA, hueB, mix(k, k2, 0.35)); float lit = mix(glow, glowB, k);
  /* what is seen through it: the three colours bend a little differently */
  float soft = 0.0 + 1.6 * turned; vec3 off = (o - v) * 0.05; vec3 seen = vec3(around(p, o - off, soft).r, around(p, o, soft).g, around(p, o + off, soft).b); float bit = dot(seen, vec3(0.3, 0.5, 0.2)); seen = mix(seen, vec3(bit) * vec3(1.05, 1.0, 0.93), 0.45); far = min(far, 0.46);
  vec3 stain = pow(max(hue, vec3(0.004)), vec3(own * (0.24 + 2.2 * far)));
  light = (seen * (1.9 + 2.6 * lit) + 0.05 * lit) * stain * (1.0 - 0.25 * turned);
  /* where the two have grown together the crease is narrow and would sparkle in crumbs: there the glass shows only its soft colour */
  float da = outline(farA, boxA, vP.xy), db = two > 0.5 ? outline(farB, boxB, vP.xy) : 9.0, seam = two > 0.5 ? melt * exp(-pow((da - db) / 0.050, 2.0)) * smoothstep(-0.085, -0.030, min(da, db)) : 0.0; if (seam > 0.01) { vec3 calm = around(vP, v, 3.5); calm = mix(calm, vec3(dot(calm, vec3(0.3, 0.5, 0.2))) * vec3(1.05, 1.0, 0.93), 0.45); light = mix(light, calm * (1.9 + 2.6 * lit) * pow(max(hue, vec3(0.004)), vec3(own * 0.62)) + hue * 0.05, seam * 0.94); }
  /* light that lives in the glass: at its name a letter glows from inside, most where the glass is thick, and along its rims, where light gathers */
  float rim = pow(1.0 - face, 2.2), thick = 1.0 - exp(-far * 5.5); vec3 deep = hue * hue * (0.55 + 0.45 * hue);
  float gather = smoothstep(-0.055, -0.004, field(vec3(p.xy, 0.0) + vec3(0.0, 0.0, 0.02))) * 0.6 + rim * 0.8; gather *= 1.0 - 0.8 * seam;
  light += hue * (0.012 + 0.07 * gather) * own + vec3(0.62, 0.74, 0.80) * (1.0 - own) * (0.9 * rim + 0.02); if (own < 0.9) { light *= 0.80; light += vec3(0.66, 0.78, 0.82) * 0.62 * smoothstep(-0.034, -0.008, da) * smoothstep(0.0, 0.5, vN.z + 0.35); } light += mix(hue, deep, 0.35) * lit * (0.05 * thick + 0.42 * gather) * (0.50 + 1.3 * min(bit, 1.0));
  /* the one light that runs through both */
  if (beam.w > 0.001) { float a = (mid.x + 0.16 * (vP.y - 0.5) + 0.05 * n.x + 0.03 * ne.x - beam.x) / beam.y, b = exp(-a * a), c = exp(-a * a * 7.0); float g_ = (0.12 + 1.15 * gather + 0.40 * thick) * (0.45 + 1.1 * min(bit, 1.0)); light += (mix(hue, vec3(1.0, 0.95, 0.82), 0.12) * b * 0.9 + vec3(1.0, 0.93, 0.76) * c * 0.42) * g_ * beam.w; }
  /* its skin throws the room back */
  float bright = 0.035 + 0.965 * pow(1.0 - face, 5.0); vec3 back = around(vP, reflect(v, n), 0.6); light = mix(light, back, bright * 0.85 * (1.0 - 0.93 * seam)) + back * 0.012;
  light *= dim; float m = max(light.r, max(light.g, light.b)), t = m < 0.52 ? m : 0.52 + 0.30 * (1.0 - exp(-(m - 0.52) / 0.30)); light *= t / max(m, 1e-4); light = mix(light, vec3(t), 0.42 * smoothstep(0.9, 3.0, m));
  gl_FragColor = vec4(light, 1.0);
  #include <colorspace_fragment>
}`;

const NONE = new THREE.Vector4(0, 1, 0, 0), colour = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
export class Sheesha {
  constructor() { this.shapes = {}; this.maps = {}; this.stuffs = []; this.room = { value: null }; this.heart = { value: new THREE.Vector3() }; this.shift = { value: 0 }; this.beat = { value: 0 }; lists('kaanch_letters.bin').then(({ head, lists: l }) => { if (!this.gone) this.make(head, l); }).catch((e) => console.error('[kaanch] no letters', e)); }
  make(head, l) {
    this.head = head; const half = THREE.DataUtils.toHalfFloat; for (const [ch, { W, H }] of Object.entries(head.letters)) { const d = l[`${ch}:far`], o = new Uint16Array(d.length); for (let i = 0; i < o.length; i += 1) o[i] = half(d[i] / 32767); const m = new THREE.DataTexture(o, W, H, THREE.RedFormat, THREE.HalfFloatType); m.magFilter = m.minFilter = THREE.LinearFilter; m.needsUpdate = true; this.maps[ch] = m; /* how far in from the left and from the right each row of it begins: for even room between letters */ const from = [], to = []; for (let y = 2; y < 96; y += 4) { let a = null, b = null; for (let x = 0; x < W; x += 1) if (d[(20 + y) * W + x] < 0) { a ??= (x - 20) / 96; b = (x - 20) / 96; } from.push(a); to.push(b); } (this.sides ??= {})[ch] = { from, to }; }
    const net = (n) => { const g = new THREE.BufferGeometry(), at = Float32Array.from(l[`${n}:at`], (v) => (v / 32767) * 4), no = Float32Array.from(l[`${n}:normal`], (v) => v / 127), w = l[`${n}:was`], b = (a) => new THREE.BufferAttribute(a, 3); g.setAttribute('position', b(at)); g.setAttribute('normal', b(no)); g.setAttribute('was', w ? b(Float32Array.from(w, (v) => (v / 32767) * 4)) : g.attributes.position); g.setAttribute('wasN', w ? b(Float32Array.from(l[`${n}:wasN`], (v) => v / 127)) : g.attributes.normal); g.setIndex(new THREE.BufferAttribute(l[`${n}:index`], 1)); g.computeBoundingSphere(); return g; };
    for (const ch of Object.keys(head.letters)) { this.shapes[`${ch}:fine`] = net(`${ch}:fine`); this.shapes[`${ch}:light`] = net(`${ch}:light`); } for (const p of Object.keys(head.pairs)) { this.shapes[p] = net(p); this.shapes[`${p}:light`] = net(`${p}:light`); } this.done = true;
  }
  /** A mesh of one letter, or of a pair. `kind`: 'fine' or 'light'. */
  piece(what, kind = 'fine', clear = false) {
    const pair = what.length > 1, [a, b = a] = what, L = this.head.letters, box = (c, x) => new THREE.Vector4(x, 0, L[c].W, L[c].H), x = pair ? this.head.pairs[what].x : 0, s = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, toneMapped: false, uniforms: { farA: { value: this.maps[a] }, farB: { value: this.maps[b] }, boxA: { value: box(a, 0) }, boxB: { value: box(b, x) }, two: { value: pair ? 1 : 0 }, melt: { value: pair ? 1 : 0 }, press: { value: new THREE.Vector3() }, hueA: { value: colour(clear ? CLEAR : HUE[a]) }, hueB: { value: colour(clear ? CLEAR : HUE[b] ?? CLEAR) }, own: { value: clear ? 0.62 : 1 }, room: this.room, turn: { value: new THREE.Matrix3() }, glow: { value: 0 }, glowB: { value: 0 }, beam: { value: NONE.clone() }, beat: this.beat, heart: this.heart, shift: this.shift, small: { value: kind === 'light' ? 1.1 : 0 }, dim: { value: 1 } } });
    const m = quiet(new THREE.Mesh(this.shapes[pair && kind === 'fine' ? what : `${what}:${kind}`], s)); m.wide = pair ? this.head.pairs[what].wide : L[what].wide; m.what = what; m.onBeforeRender = () => { s.uniforms.turn.value.setFromMatrix4(m.matrixWorld); }; this.stuffs.push(s); return m;
  }
  remove() { this.gone = true; for (const g of Object.values(this.shapes)) g.dispose(); for (const m of Object.values(this.maps)) m.dispose(); for (const s of this.stuffs) s.dispose(); }
}

/** The coloured light that glass lets fall on the bench: the letter's own outline, soft, bright in its middle; and the soft dark at its foot. One sheet for two letters. */
export class Chamak {
  constructor(on, sheesha) { this.of = sheesha; this.sheets = {}; this.on = on; }
  sheet(ch) {
    if (this.sheets[ch]) return this.sheets[ch]; const L = this.of.head.letters[ch], c = colour(HUE[ch]), s = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { far: { value: this.of.maps[ch] }, size: { value: new THREE.Vector2(L.W, L.H) }, hue: { value: c }, k: { value: 0 }, beat: this.of.beat },
      vertexShader: 'varying vec2 vOn; void main() { vOn = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D far; uniform vec2 size; uniform vec3 hue; uniform float k; uniform float beat; varying vec2 vOn;
float d(vec2 p) { return texture2D(far, clamp((p * 96.0 + 20.0) / size, 0.01, 0.99)).r; }
void main() { vec2 p = vOn * (size / 96.0) - 20.0 / 96.0; float away = clamp(p.y, 0.0, 1.0), soft = 0.03 + 0.10 * away, a = 0.0; for (int i = 0; i < 6; i++) { float t = float(i) * 1.047 + 0.3; a += smoothstep(soft, -soft, d(p + vec2(cos(t), sin(t)) * soft * 0.6)); } a /= 6.0; float e = d(p), line = exp(-pow((e + 0.045) / (0.018 + 0.03 * away), 2.0)); vec2 q = smoothstep(vec2(0.0), vec2(0.12), vOn) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - vOn); float w = 0.9 + 0.1 * sin(p.x * 21.0 + beat) * sin(p.y * 17.0 - beat * 0.7);
  gl_FragColor = vec4((hue * a * 0.55 + mix(hue, vec3(1.0), 0.25) * line * 0.42) * k * w * q.x * q.y * (1.0 - 0.55 * away), 1.0); }` });
    const w = L.W / 96, h = L.H / 96, g = new THREE.PlaneGeometry(1, 1); g.translate(0.5, 0.5, 0); const m = quiet(new THREE.Mesh(g, s)); m.renderOrder = 3; m.w = w; m.h = h; m.frustumCulled = false; this.on.add(m); this.sheets[ch] = m; return m;
  }
  /** `list`: { ch, x (left side), y, z (the foot of the letter), size, k, long: how far the light falls to the child, lean }. */
  show(list) { for (const m of Object.values(this.sheets)) m.visible = false; for (const { ch, x, y, z, size, k, long = 0.6, lean = 0.12 } of list) { if (k < 0.004) continue; const m = this.sheet(ch), e = 20 / 96; m.visible = true; m.material.uniforms.k.value = k; m.matrixAutoUpdate = false; /* the letter lies on the bench: its foot at the letter, its head to the child */ m.matrix.set(m.w * size, lean * m.h * size, 0, x - e * size - lean * e * size, 0, 0, 1, y + 0.004, 0, m.h * size * long, 0, z - e * size * long, 0, 0, 0, 1); m.matrixWorldNeedsUpdate = true; } }
  remove() { for (const m of Object.values(this.sheets)) { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } }
}

/** A round pool of light, bright in its middle and nothing at its rim. */
function pool() { const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i += 1) { const x = ((i % n) + 0.5) / n * 2 - 1, y = (Math.floor(i / n) + 0.5) / n * 2 - 1, r = Math.min(1, Math.hypot(x, y)), k = 255 * (1 - r * r) ** 2; d.set([k, k, k, 255], i * 4); } const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

/** The picture of the room all round that the glass shows: taken once, with a few broad lights that only the glass ever sees (as a photographer sets them round a bottle). */
export function kamra(renderer, scene, at, hide) {
  const box = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(0.3, 40, box), lights = new THREE.Group(), stuffs = [], card = (x, y, z, w, h, c, soft) => { const s = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }); if (soft) { s.map = pool(); s.blending = THREE.AdditiveBlending; s.transparent = true; s.depthWrite = s.depthTest = false; } s.color.setRGB(...c); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), s); m.position.set(x, y, z); m.lookAt(at.x, at.y, at.z); lights.add(m); stuffs.push(m); };
  cam.position.copy(at); const A = at; card(A.x - 2.6, A.y + 1.3, A.z - 1.2, 0.9, 2.0, [2.6, 2.2, 1.7]); card(A.x + 2.7, A.y + 0.6, A.z - 1.4, 0.8, 2.2, [1.5, 1.8, 2.3]); card(A.x, A.y + 0.25, A.z - 2.4, 4.2, 3.0, [0.22, 0.20, 0.17], true); card(A.x - 0.6, A.y + 2.6, A.z + 0.9, 2.2, 0.7, [3.4, 3.0, 2.4]); card(A.x + 1.9, A.y + 1.5, A.z + 2.4, 0.5, 1.5, [2.4, 2.1, 1.7]); card(A.x - 2.2, A.y + 0.4, A.z + 2.6, 0.34, 1.7, [1.4, 1.6, 1.9]);
  cam.coordinateSystem = renderer.coordinateSystem; cam.updateCoordinateSystem?.(); let side = 0;
  /* one side of the six in a frame, so that no frame has to draw the whole room at once */
  return { box, next() {
    const was = hide.map((o) => o.visible), xr = renderer.xr.enabled, shadows = renderer.shadowMap.autoUpdate, target = renderer.getRenderTarget(); for (const o of hide) o.visible = false; scene.add(lights, cam); cam.updateMatrixWorld(true); renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; box.texture.generateMipmaps = side === 5; renderer.setRenderTarget(box, side); renderer.render(scene, cam.children[side]); renderer.setRenderTarget(target); renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = shadows; scene.remove(lights, cam); hide.forEach((o, i) => { o.visible = was[i]; }); side += 1; if (side < 6) return false;
    for (const m of stuffs) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } return true;
  } };
}
