/**
 * The two small friends of Titli Rani (phulwari.js): a honey bee that is always a little
 * too late and very polite, and a snail on the old stone that is never in a hurry and
 * looks round at us. What they are made of is here; what they
 * do in each step is in phulwari-play.js.
 *
 * BEE. A furry golden breast (the same tufts Titli wears), a ringed hind body, a basket of
 * pollen on each hind leg; clear wings that beat so fast that one sees only their breath.
 * It flies nose first, +z.
 * SNAIL. A foot that goes in waves, a shell that winds, and two eyes on stalks, each of
 * which goes in and out by itself. It creeps along +z.
 */
import { TAU, U, clamp01, joined, mix, net, numbers, quiet, smooth, some, turnedOut } from './phulwari-stuff.js';
import { EYE, eyeSkin, furSkin, hue, lidShape, onBall, tufts } from './phulwari-titli.js';

const V = new THREE.Vector3(), N = new THREE.Vector3(), W = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion();
const list = (c, k = 1) => [c.r * k, c.g * k, c.b * k];
/** A thin tube through places. */
function tube(line, wide, tint, steps = 5, round = 5) { const c = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))); return net(steps, round, (i, j) => { c.getPoint(i, V); c.getTangent(i, W); N.set(0.3, 0.2, 1).addScaledVector(W, -W.dot(N.set(0.3, 0.2, 1))).normalize(); B.crossVectors(W, N); const a = -j * TAU, r = wide(i); return [V.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * r, V.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * r, V.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * r]; }, { tint: (i) => tint(i) }); }
/** An eye of `r` with its lid, at a place of `on`. */
function eyeAt(on, r, skin, lid, material) { const g = new THREE.Group(), k = r / EYE.r, eye = quiet(new THREE.Mesh(eyeAt.ball ??= new THREE.SphereGeometry(EYE.r, 12, 8), material)); g.add(eye); let up = null; if (lid) { up = quiet(new THREE.Mesh(lid, skin)); g.add(up); } g.scale.setScalar(k); on.add(g); return { g, eye, up, look: material.uniforms.look.value }; }

/** Titli's own lid with its lashes, the skin of it in another colour. */
function lidOf(skin) { const g = lidShape(true), c = g.getAttribute('color'), to = hue(skin); for (let i = 0; i < c.count; i += 1) { const l = c.getY(i); if (l > 0.3) c.setXYZ(i, to.r * (0.7 + 0.3 * l), to.g * (0.7 + 0.3 * l), to.b * (0.7 + 0.3 * l)); } return g; }

/* ------------------------------------------------------------------ bee -- */

const DARK = hue('#54321a'), AMBER = hue('#c98432'), FUR = hue('#d9a24e'), PALEHAIR = hue('#f3d9a2');
/** Along its hind body: honey rings and brown rings, each with a seam of pale hair. `u`: 0 at the waist to 1 at the tip. */
const ring = (u) => { const k = 0.5 + 0.5 * Math.cos(u * TAU * 4.1 + 0.6), c = DARK.clone().lerp(AMBER, smooth((k - 0.3) / 0.4)); return c.lerp(DARK, 0.75 * smooth((u - 0.82) / 0.16)); };
/** Clear wings. In flight each is drawn three times, a little turned: so one sees the breath of the beat and not a card. */
const wingSkin = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: { ...U, fast: { value: 1 } }, vertexShader: 'attribute vec3 color; varying vec2 vAt; varying float vGhost; uniform float fast; void main() { vAt = uv; vGhost = color.r; float a = (color.r - 0.5) * 1.15 * fast, c = cos(a), s = sin(a); vec3 p = vec3(position.x * c - position.y * s, position.x * s + position.y * c, position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: `precision highp float; varying vec2 vAt; varying float vGhost; uniform float fast; uniform vec3 airHue; void main() { float a = abs(vAt.x * 2.0 - 1.0), rim = smoothstep(0.8, 0.96, a), rib = smoothstep(0.045, 0.02, abs(fract(vAt.x * 4.0 + 0.35 * vAt.y) - 0.5)), mid = 1.0 - abs(vGhost - 0.5) * 2.0; vec3 c = mix(vec3(0.97, 0.99, 1.0), vec3(0.46, 0.33, 0.2), max(0.7 * rib, 0.6 * rim) * (1.0 - 0.75 * fast)); float still = (0.3 + 0.35 * rim + 0.3 * rib) * mid, moving = 0.17 + 0.1 * mid + 0.12 * rim; gl_FragColor = vec4(c, mix(still, moving, fast) * smoothstep(1.0, 0.93, a) * smoothstep(0.0, 0.12, vAt.y));
  #include <colorspace_fragment>
}` });

export class Bee {
  constructor(set, skins) {
    // Head, breast, waist, hind body: as a real honey bee is made; the breast in thick golden fur, the hind body ringed, on each hind leg a small basket of pollen.
    this.group = new THREE.Group(); this.group.rotation.order = 'YXZ'; set.add(this.group); const n = new THREE.Vector3(), breast = { r: [0.06, 0.057, 0.058], y: 0.004, z: 0.03 }, head = { r: [0.054, 0.048, 0.042], y: 0.0, z: 0.105 }, tail = (u) => ({ z: -0.018 - 0.158 * u, y: 0.0 - 0.034 * u * u, r: 0.0535 * Math.sin(Math.PI * (0.13 + 0.85 * u) ** 0.86) ** 0.72 }), dark = list(DARK, 0.7), parts = [];
    const ball = ({ r, y, z }, tint, rows = 9, across = 12) => parts.push({ g: turnedOut(net(rows, across, (i, j) => { const u = i * Math.PI, v = j * TAU; return [Math.sin(u) * Math.sin(v) * r[0], Math.cos(u) * r[1] + y, Math.sin(u) * Math.cos(v) * r[2] + z]; }, { tint })) });
    ball(breast, () => list(FUR, 0.72)); ball(head, (i, j) => list(DARK.clone().lerp(PALEHAIR, 0.62 * smooth((Math.cos(j * TAU) - 0.35) / 0.5) * smooth((Math.sin(i * Math.PI) - 0.2) / 0.5)), 0.95));
    parts.push({ g: turnedOut(net(16, 12, (i, j) => { const q = tail(i), v = j * TAU; return [Math.sin(v) * q.r, Math.cos(v) * q.r * 0.93 + q.y, -q.z]; }, { tint: (i) => list(ring(i), 0.9) })).scale(1, 1, -1) });
    for (const s of [-1, 1]) { parts.push({ g: tube([[s * 0.016, 0.03, 0.137], [s * 0.026, 0.058, 0.152], [s * 0.034, 0.066, 0.17], [s * 0.044, 0.056, 0.196]], (i) => 0.0034 - 0.0008 * i, () => dark, 7, 5) }); for (const [z, back, low] of [[0.056, 0.3, 0.078], [0.03, 0, 0.082], [0.004, -0.5, 0.096]]) parts.push({ g: tube([[s * 0.034, -0.038, z], [s * 0.057, -0.05, z + back * 0.03], [s * 0.05, -low, z + back * 0.07]], (i) => 0.0048 * (1 - 0.55 * i), () => dark, 5, 4) }); const load = new THREE.IcosahedronGeometry(0.0135, 1); load.setIndex(Array.from({ length: load.getAttribute('position').count }, (_, i) => i)); const c = new Float32Array(load.getAttribute('position').count * 3), gold = hue('#f2a81e'); for (let i = 0; i < c.length; i += 3) c.set([gold.r, gold.g, gold.b], i); load.setAttribute('color', new THREE.BufferAttribute(c, 3)); load.translate(s * 0.058, -0.066, -0.018); parts.push({ g: load }); }
    parts.push({ g: tube([[-0.017, -0.017, 0.1385], [-0.008, -0.0235, 0.1435], [0.008, -0.0235, 0.1435], [0.017, -0.017, 0.1385]], () => 0.0021, () => [0.13, 0.045, 0.025], 7, 4) }); const solid = new THREE.Mesh(joined(parts), skins.bare); solid.userData = { castShadow: true, receiveShadow: false };
    const A = 430, C = 330, D = 130, on = (o, k, many, p, m) => { onBall(k, many, m); p.set(m.x * o.r[0], m.y * o.r[1] + o.y, m.z * o.r[2] + o.z); }, fur = tufts(A + C + D, (k, p, m) => { if (k < A) on(breast, k, A, p, m); else if (k < A + D) on(head, k - A, D, p, m); else { const u = ((k - A - D + 0.5) / C) * 0.94, v = k * 2.399963, q = tail(u); m.set(Math.sin(v), Math.cos(v), 0); p.set(m.x * q.r, m.y * q.r * 0.93 + q.y, q.z); m.z = -0.5 * (u - 0.35); m.normalize(); } }, (p, m, k) => {
      if (k < A) return m.z > 0.72 ? null : { long: 0.03, wide: 0.013, flat: 0.42, soft: 0.6, comb: [m.x * 0.4, 0.2, -1], hue: FUR.clone().lerp(PALEHAIR, 0.45 * some(k, 9) + 0.3 * smooth(m.y)) }; if (k < A + D) { const face = smooth((m.z - 0.05) / 0.5); return face > 0.5 ? null : { long: mix(0.02, 0.01, face), wide: 0.012, flat: 0.5, soft: 0.6, comb: [m.x, 0.7, -0.5], hue: FUR.clone().lerp(DARK, 0.25) }; } const u = (-0.018 - p.z) / 0.158, seam = Math.exp(-(((((u * 4.1 + 0.32) % 1) - 0.5) / 0.16) ** 2)); return { long: 0.0095, wide: 0.0085, flat: 0.72, soft: 1, comb: [0, -0.1, -1], hue: ring(u + 0.02).lerp(PALEHAIR, 0.4 * seam) }; });
    this.group.add(solid, quiet(new THREE.Mesh(fur, skins.fur))); const eyes = this.eyeSkin = eyeSkin(), lid = this.lid = lidOf('#dca552'); this.eyes = [-1, 1].map((s) => { const e = eyeAt(this.group, 0.0235, skins.bare, lid, eyes); e.g.position.set(s * 0.0285, 0.008, 0.1275); e.g.rotation.set(-0.02, s * 0.42, 0); return e; });
    const blade = (long, wide, back, rows) => [0, 0.5, 1].map((own) => ({ g: net(rows, 5, (i, j) => { const x = j * 2 - 1, w = wide * Math.sin(Math.PI * Math.min(1, 0.12 + 0.82 * i)) ** 0.7; return [0.004 + long * i, 0.012 * i * (1 - i), x * w - back[0] - back[1] * i]; }, { tint: () => [own, 0, 0] }) })), wing = this.wing = joined([...blade(0.158, 0.034, [0, 0.03], 4), ...blade(0.104, 0.023, [0.036, 0.04], 3)]); this.film = wingSkin(); this.wings = [-1, 1].map((s) => { const g = new THREE.Group(), m = quiet(new THREE.Mesh(wing, this.film)); g.position.set(s * 0.022, 0.05, 0.036); g.rotation.order = 'YZX'; m.scale.x = s; m.renderOrder = 4; g.add(m); this.group.add(g); return { g, s }; });
  }
  /** `s`: { at, turn: [pitch, yaw, roll], size, fly: 0 sits with folded wings to 1, lid, gaze: [x, y] }. */
  show(s, clock) { const { group } = this; group.position.set(...s.at); group.rotation.set(...s.turn); group.scale.setScalar(s.size); this.film.uniforms.fast.value = s.fly; for (const { g, s: side } of this.wings) { const beat = Math.sin(clock * 71) * 0.3 * s.fly; g.rotation.set(0, side * mix(1.18, 0.16, s.fly), side * (mix(0.12, 0.4, s.fly) + beat)); } this.eyeSkin.uniforms.look.value.set(...s.gaze); for (const e of this.eyes) { /* the lid is only seen when it shuts: no brow over a round eye */ e.up.visible = s.lid > 0.42; e.up.rotation.x = mix(-1.5, 0.12, smooth((s.lid - 0.42) / 0.4)); } }
  remove() { this.group.removeFromParent(); for (const g of [this.wing, this.lid]) g.dispose(); this.film.dispose(); this.eyeSkin.dispose(); }
}

/* ---------------------------------------------------------------- snail -- */

const SLUG = hue('#a67c50'), PALE = hue('#d3a873'), FOOT = hue('#7d5a3a');
/** Where its shell opens: into there all of it goes. */
const DOOR = [0, 0.05, 0.02], STALK = [0.03, 0.142, 0.158];
/** The picture on the shell: along it (v) fine lines of growth, round it (u) two brown bands on honey; dark in the groove where it touches the turn before. */
const shellPicture = () => { const A = [0.42, 0.22, 0.09], C = [0.93, 0.76, 0.48], D = [0.78, 0.5, 0.24]; return numbers(64, 512, (u, v) => { const b = Math.sin(u * TAU), grow = 0.9 + 0.1 * Math.sin(v * 460) * (0.6 + 0.4 * Math.sin(v * 71)), band = Math.exp(-(((b - 0.5) / 0.14) ** 2)) + 0.7 * Math.exp(-(((b + 0.05) / 0.09) ** 2)), groove = smooth((-b - 0.62) / 0.3), base = [0, 1, 2].map((q) => mix(C[q], D[q], 0.5 + 0.5 * Math.sin(v * 33 + 1.2 * b))); return [0, 1, 2].map((q) => mix(base[q], A[q], Math.min(0.8, 0.72 * band)) * grow * mix(1, 0.42, groove)).concat(1); }, { srgb: true, repeat: true }); };
/** Wet skin: small wrinkles, the sky in it at the edges, and the sun as bright points. The shell is dry and smooth, with a soft shine. */
function snailSkin(wet) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: wet ? 0.36 : 0.34, ...(!wet && { map: shellPicture() }) }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHere;').replace('#include <fog_vertex>', '#include <fog_vertex>\n  vHere = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHere; uniform vec3 sunHue; uniform vec3 airHue; uniform vec3 sunTo;').replace('#include <opaque_fragment>', `{ vec3 q = vHere * 210.0, wrinkle = ${wet ? 'vec3(sin(q.x + 2.0 * sin(q.z * 0.7)), sin(q.y * 1.1 + 2.0 * sin(q.x * 0.6)), sin(q.z + 1.7 * sin(q.y * 0.8)))' : 'vec3(0.0)'}, n = normalize(normal + 0.2 * wrinkle), v = normalize(vViewPosition), r = reflect(-v, n); float F = pow(1.0 - max(0.0, dot(n, v)), 3.0), up = smoothstep(-0.1, 0.9, r.y); outgoingLight *= 1.0 - 0.12 * dot(wrinkle, vec3(0.33)); outgoingLight += airHue * up * (${wet ? '0.06 + 0.6' : '0.02 + 0.3'} * F); outgoingLight += vec3(1.0, 0.98, 0.9) * (${wet ? '0.75' : '0.4'} * pow(max(0.0, dot(r, normalize(vec3(-0.35, 0.8, 0.5)))), ${wet ? '38.0' : '26.0'})); }
#include <opaque_fragment>`); }; m.customProgramCacheKey = () => `phulwari-snail-${wet}`; return m;
}
/** The shell: one tube that winds in and grows, its beginning standing out on the side we see; bands go along it. */
function shell() {
  const turns = 3.6; return turnedOut(net(84, 12, (i, j) => { const a = -i * turns * TAU + 3.32, grow = Math.exp(0.53 * (i - 1) * turns), R = 0.088 * grow, r = 0.064 * grow * (1 + 0.08 * smooth((i - 0.97) / 0.03)), b = j * TAU; return [-Math.cos(b) * r * 1.12 - 0.052 * (1 - grow), 0.142 + Math.sin(a) * (R + Math.sin(b) * r), -0.035 + Math.cos(a) * (R + Math.sin(b) * r)]; }));
}
/** How far its neck is turned to us, and where it turns. */
const NECK = 0.045;
export class Snail {
  constructor(set) {
    this.group = new THREE.Group(); set.add(this.group); this.wet = snailSkin(true); this.dry = snailSkin(false); this.house = new THREE.Mesh(shell(), this.dry); this.house.userData = { castShadow: true, receiveShadow: true }; this.group.add(this.house);
    // The body: a flat foot from the tail to the front, then the neck goes up into a round head. Its corners know where along it they are.
    const line = new THREE.CatmullRomCurve3([[0, 0.004, -0.19], [0, 0.012, -0.1], [0, 0.022, 0], [0, 0.026, 0.075], [0, 0.058, 0.125], [0, 0.106, 0.15], [0, 0.132, 0.17]].map((p) => new THREE.Vector3(...p))), wide = (i) => mix(0.004, 0.047, smooth(i / 0.3)) * (1 - 0.22 * smooth((i - 0.55) / 0.2)) * (1 - 0.94 * smooth((i - 0.93) / 0.07) ** 2) * (1 + 0.12 * Math.exp(-(((i - 0.88) / 0.07) ** 2)));
    const body = turnedOut(net(24, 12, (i, j) => { line.getPoint(Math.min(0.999, i), V); line.getTangent(Math.min(0.999, i), W); N.set(1, 0, 0); B.crossVectors(W, N).normalize(); const a = j * TAU, r = wide(i), low = 1 - smooth((i - 0.5) / 0.2), up = Math.sin(a), y = up * r * (up < 0 ? mix(1, 0.3, low) : 0.86), x = Math.cos(a) * r * (1 + 0.32 * low * smooth((-up + 0.2) / 0.8)); return [V.x - x, V.y + B.y * -y * (B.y < 0 ? 1 : -1), V.z + B.z * -y * (B.y < 0 ? 1 : -1)]; }, { tint: (i, j) => { const up = Math.sin(j * TAU), spot = 0.5 + 0.5 * Math.sin(i * 57 + Math.cos(j * TAU) * 5) * Math.cos(j * TAU * 5 + i * 21); return list(FOOT.clone().lerp(SLUG, smooth((up + 0.9) / 0.9)).lerp(PALE, 0.65 * smooth((i - 0.6) / 0.35) + 0.2 * spot)); } }));
    const mouth = tube([[-0.02, 0.1185, 0.2105], [-0.009, 0.1115, 0.2145], [0.009, 0.1115, 0.2145], [0.02, 0.1185, 0.2105]], () => 0.0026, () => [0.16, 0.05, 0.03], 7, 4), feel = [-1, 1].map((s) => tube([[s * 0.02, 0.112, 0.2], [s * 0.026, 0.104, 0.217], [s * 0.031, 0.102, 0.23]], (i) => (i > 0.8 ? 0.0052 : 0.0038), () => list(PALE), 4, 5)); this.body = new THREE.Mesh(joined([{ g: body }, { g: mouth }, ...feel.map((g) => ({ g }))]), this.wet); this.body.userData = { castShadow: true, receiveShadow: true }; this.home = this.body.geometry.getAttribute('position').array.slice(); this.group.add(this.body);
    this.lid = lidOf('#b98654'); const stalk = this.stalk = net(6, 6, (i, j) => { const a = -j * TAU, r = mix(0.0115, 0.0072, i); return [Math.cos(a) * r, i, Math.sin(a) * r]; }, { tint: (i) => list(PALE.clone().lerp(SLUG, 1 - i)) }); this.eyeSkins = [eyeSkin(), eyeSkin()]; this.eyes = [-1, 1].map((s, k) => { const stem = quiet(new THREE.Mesh(stalk, this.wet)); this.group.add(stem); return { s, stem, ...eyeAt(this.group, 0.025, this.wet, this.lid, this.eyeSkins[k]) }; }); this.was = null;
  }
  /** `s`: { at, turn, out: 0 all in its shell to 1, up: [left, right] eyes in or out, lid: [2], gaze: [x, y], lean: [side, forward], roll, wave }. */
  show(s, clock) {
    const { group } = this; group.position.set(...s.at); group.rotation.set(0, s.turn, 0); group.scale.setScalar(s.size ?? 1); this.house.rotation.set(0.05 * (1 - s.out), 0, s.roll); this.house.position.y = -0.02 * (1 - s.out); const out = mix(0.12, 1, s.out), [lx, lz] = s.lean, neck = s.neck ?? 0, bow = (v) => { const k = smooth((v.z - 0.05) / 0.12) * smooth((v.y - 0.03) / 0.1), a = neck * smooth((v.z - NECK) / 0.075), c = Math.cos(a), n = Math.sin(a), z = v.z - NECK; v.x += lx * k; if (z > 0) { const x = v.x; v.x = x * c + z * n; v.z = NECK + z * c - x * n; } v.z += lz * k; return v; };
    const key = `${s.out.toFixed(3)} ${lx.toFixed(3)} ${lz.toFixed(3)} ${neck.toFixed(3)} ${s.wave.toFixed(2)}`; if (key !== this.was) { this.was = key; const p = this.body.geometry.getAttribute('position'), h = this.home; for (let i = 0; i < p.count; i += 1) { V.set(h[i * 3], h[i * 3 + 1], h[i * 3 + 2]); V.y += 0.0035 * Math.sin(V.z * 70 - s.wave * 6) * (1 - smooth((V.y - 0.01) / 0.03)); bow(V); p.setXYZ(i, mix(DOOR[0], V.x, mix(out, 1, 0.5)), mix(DOOR[1] * 0.6, V.y, mix(out, 1, 0.35)), mix(DOOR[2], V.z, out)); } p.needsUpdate = true; this.body.geometry.computeVertexNormals(); }
    for (const [k, e] of this.eyes.entries()) { const up = s.up[k] * s.out, long = 0.018 + 0.1 * up; V.set(e.s * STALK[0] * 0.75, STALK[1], STALK[2]); bow(V); V.set(mix(DOOR[0], V.x, out), mix(DOOR[1], V.y, out), mix(DOOR[2], V.z, out)); W.set(e.s * (0.3 + 0.05 * Math.sin(clock * 0.9 + k * 2)) + s.gaze[0] * 0.28 + lx * 2, 1, 0.24 + 0.06 * Math.sin(clock * 1.2 + k) - 0.2 * s.gaze[1]).normalize().applyAxisAngle(UP, neck); e.stem.position.copy(V); e.stem.quaternion.copy(Q.setFromUnitVectors(UP, W)); e.stem.scale.set(1, long, 1); e.g.position.copy(V).addScaledVector(W, long + 0.012); e.g.rotation.set(-0.1, neck + e.s * 0.12 + 0.5 * s.gaze[0], 0); e.look.set(s.gaze[0] * 0.6, s.gaze[1]); e.up.rotation.x = mix(-0.95, 0.12, s.lid[k]); const seen = clamp01(s.out * 6 - 1) * mix(0.55, 1, up); e.g.scale.setScalar(Math.max(0.0001, (seen * 0.025) / EYE.r)); e.g.visible = e.stem.visible = seen > 0.02; }
  }
  remove() { this.group.removeFromParent(); this.stalk.dispose(); this.lid.dispose(); this.wet.dispose(); this.dry.map.dispose(); this.dry.dispose(); this.eyeSkins.forEach((m) => m.dispose()); }
}
/** The two coats, shared by all that is furry here. */
export const coats = () => ({ bare: furSkin(false), fur: furSkin(true) });
