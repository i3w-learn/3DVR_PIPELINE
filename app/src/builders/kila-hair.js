/**
 * The hair of the two children as it is seen from behind, when they go round in a ring: a fine, round shell over the hair they have
 * (jadu-face.js), dark brown, in strands, with the soft band of light that combed hair has, and a soft hairline at the nape.
 * It is there only while their backs are seen (the dance), so it costs nothing in all other steps. The same hair as in "Hickory Dickory
 * Dock" (ghadighar-hair.js); here the boy is the first of the two, and the girl the second.
 */
import { skinAlong } from './jadu-face.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };

function net(rows, cols, at) {
  const P = [], U = [], I = [], F = []; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const { p, u, v, side } = at(i / rows, j / cols); P.push(...p); U.push(u, v); F.push(side); }
  for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = i * (cols + 1) + j, b = a + cols + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('side', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Every triangle looks away from the middle of the head. */
function outward(g) {
  const p = g.getAttribute('position'), l = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(); let away = 0;
  for (let i = 0; i < l.length; i += 3) { a.fromBufferAttribute(p, l[i]); b.fromBufferAttribute(p, l[i + 1]); c.fromBufferAttribute(p, l[i + 2]); m.copy(a); b.sub(a); c.sub(a); away += b.cross(c).dot(m); }
  if (away < 0) { for (let i = 0; i < l.length; i += 3) { const q = l[i]; l[i] = l[i + 1]; l[i + 1] = q; } g.computeVertexNormals(); } return g;
}

/** Short hair, from the whorl at the crown down to the nape and round behind the ears. */
function short(f, R) {
  const top = new THREE.Vector3(0, 1, -0.25).normalize(), X = new THREE.Vector3(1, 0, 0), Zed = new THREE.Vector3().crossVectors(X, top).normalize(), D = new THREE.Vector3(), Q = new THREE.Vector3(), FROM = 0.3;
  return outward(net(16, 40, (t, s) => {
    const a = Math.PI + (s * 2 - 1) * Math.PI * (1 - FROM), k = 1 - Math.abs(s * 2 - 1) * (1 - FROM), go = (x, y) => smooth((k - x) / (y - x)), y1 = -0.12 + 0.22 * go(0.4, 0.48) - 0.77 * go(0.5, 0.68);
    D.copy(Zed).multiplyScalar(Math.cos(a)).addScaledVector(X, Math.sin(a)); let lo = 0, hi = 2.6; for (let n = 0; n < 16; n += 1) { const m = (lo + hi) / 2; if (Math.cos(m) * top.y + Math.sin(m) * D.y > y1) lo = m; else hi = m; }
    const m = lo * t; Q.copy(top).multiplyScalar(Math.cos(m)).addScaledVector(D, Math.sin(m)).normalize(); const behind = go(FROM, 0.56), up = mix(0.078, 0.121, Math.max(behind, 1 - smooth(t / 0.12))) * mix(0.42, 1, smooth((1 - t) / 0.24)); return { p: skinAlong(f, Q.x, Q.y, Q.z, true).map((v) => v * R * (1 + up)), u: a * 0.62, v: t, side: smooth((k - FROM) / 0.24) };
  }));
}
/** Long hair, combed from the parting to the two plaits. */
function long(f, R, side) {
  const pole = new THREE.Vector3(side, -0.27, -0.2).normalize(), D = new THREE.Vector3(), A = new THREE.Vector3(), FROM = 0.95, TO = 4.12;
  return outward(net(12, 27, (t, s) => {
    const phi = mix(FROM, TO, s); D.set(0, Math.sin(phi), Math.cos(phi)); const angle = Math.acos(clamp(D.dot(pole), -1, 1)) * 0.96 * t; A.crossVectors(D, pole).normalize(); D.applyAxisAngle(A, angle);
    const up = mix(0.078, 0.11, smooth((phi - FROM) / 0.6)) * mix(0.72, 1, smooth(t / 0.16)) * mix(0.8, 1, smooth((1 - t) / 0.12)) * mix(0.42, 1, smooth((TO - phi) / 0.34)); return { p: skinAlong(f, D.x, D.y, D.z, true).map((v) => v * R * (1 + up)), u: phi, v: t, side: smooth((phi - FROM) / 0.75) };
  }));
}

/** `edge`: which way the hairline at the nape lies: 'v' at the end of the hairs, 'u' beside them. */
function stuff(color, light, edge) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, envMapIntensity: 0.35, alphaTest: 0.5, transparent: true }), end = edge === 'v' ? '(1.0 - vHair.y) / 0.13' : '(4.12 - vHair.x) / 0.16';
  m.onBeforeCompile = (s) => {
    s.uniforms.shine = { value: new THREE.Color(light) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float side; varying float vSide; varying vec2 vHair; varying vec3 vOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSide = side; vHair = uv; vOut = normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vSide; varying vec2 vHair; varying vec3 vOut; uniform vec3 shine; float strand = 0.5, lockOf = 0.5;
float dice(float n) { return fract(sin(n * 127.1) * 43758.5453); }
/** Hairs side by side: soft noise across them, which fades out where they are finer than a pixel. */
float hairs(float x, float seed) { float w = fwidth(x), i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i + seed), dice(i + 1.0 + seed), f), 0.5, smoothstep(0.35, 1.1, w)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float x = vHair.x + 0.012 * sin(vHair.y * 7.0 + vHair.x * 5.0); strand = 0.5 * hairs(x * 120.0, 3.0) + 0.32 * hairs(x * 58.0, 17.0) + 0.18 * hairs(x * 210.0, 41.0); lockOf = hairs(x * 11.0, 71.0);
  diffuseColor.rgb *= (0.5 + 1.0 * strand) * (0.8 + 0.4 * lockOf); float e = ${end}; diffuseColor.a = clamp(0.5 + (e - 0.75 * hairs(x * 70.0, 5.0) - 0.05) * 3.0, 0.0, 1.0) * step(0.02 + 0.5 * hairs(x * 90.0, 9.0) * hairs(vHair.y * 9.0, 2.0), vSide + 0.01); diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 3.0, e)); }`)
      .replace('#include <opaque_fragment>', `{ // Combed hair throws the light back in a soft band round the crown, each hair a little higher or lower.
  float h = vOut.y + 0.16 * (strand - 0.5) + 0.05 * (lockOf - 0.5), band = exp(-pow((h - 0.62) / 0.17, 2.0)) + 0.35 * exp(-pow((h - 0.2) / 0.22, 2.0)); outgoingLight += shine * band * (0.35 + 1.1 * strand) * (0.25 + 0.75 * clamp(dot(normal, directionalLights[0].direction) * 1.3 + 0.2, 0.0, 1.0)) * directionalLights[0].color * 0.13 * smoothstep(0.1, 0.9, vSide); }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `kila-hair-${edge}`; return m;
}

/** It throws no shadow and takes none (the app asks `userData`): the coarse shadow of the head itself would draw rings on it. */
const still = (m) => { m.userData.castShadow = m.userData.receiveShadow = false; m.castShadow = m.receiveShadow = false; return m; };

export class BackHair {
  constructor(both) {
    this.all = [0, 1].map((i) => both[i]).map((who, i) => { const f = who.face.f, R = who.R, g = new THREE.Group(), m = stuff(i ? '#422515' : '#3a2012', '#96643a', i ? 'u' : 'v'); for (const geo of i ? [long(f, R, -1), long(f, R, 1)] : [short(f, R)]) { const o = new THREE.Mesh(geo, m); still(o); o.renderOrder = 5; // after the shafts of sun, whose sheets would draw lines over it
      g.add(o); } if (!i) for (const s of [-1, 1]) { // the backs of his ears, which stand off a little
        const e = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 7), new THREE.MeshStandardMaterial({ color: who.spec.skin, roughness: 0.6, envMapIntensity: 0.4 })); e.scale.set(0.085 * R, 0.2 * R, 0.075 * R); e.position.set(s * 1.075 * R * f.broad, -0.075 * R, -0.13 * R); e.rotation.set(0, s * 0.5, -s * 0.12); still(e); g.add(e); } g.visible = false; who.skull.add(g); return g; });
  }
  show(on) { for (const g of this.all) g.visible = on; }
}
