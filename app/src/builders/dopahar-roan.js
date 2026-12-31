/**
 * Short soft fur, for the squirrel of "The Thirsty Crow".
 *
 * The skin is drawn once, and over it a few thin coats (`LAYERS`), each a little further out and
 * further along the way the hair lies. In every coat only the hairs are left that are still that
 * long, cut out of one small picture of hair tips (`tips`, made of numbers). So there is no smooth
 * edge anywhere: light catches the tips, and against the sky the outline is soft. How long the hair
 * is differs from place to place: a breath of down round eye and nose, long on breast and tail.
 *
 * It goes on the joints of a figure that is made already (dopahar-plume.js). Registers nothing.
 */
import { U, V, clamp01, mix, some } from './dopahar-stuff.js';

const LAYERS = 3;
let picture = null;
/** The tips of hairs from above: red how long the hair is that covers this spot, green its own tone. It repeats. */
function tips(N = 256, C = 36) {
  if (picture) return picture; const data = new Uint8Array(N * N * 4), wrap = (v) => ((v % C) + C) % C;
  for (let j = 0, at = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, at += 4) { const x = (i / N) * C, y = (j / N) * C, a = Math.floor(x), b = Math.floor(y); let near = 9, who = 0; for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) { const n = wrap(b + q) * C + wrap(a + p), d = Math.hypot(a + p + 0.1 + 0.8 * some(n, 61) - x, b + q + 0.1 + 0.8 * some(n, 62) - y); if (d < near) { near = d; who = n; } } data[at] = 255 * clamp01((1.14 - near * 1.3) * (0.5 + 0.5 * some(who, 63))); data[at + 1] = 255 * some(who, 64); data[at + 2] = 255 * some(who, 65); data[at + 3] = 255; }
  picture = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); picture.wrapS = picture.wrapT = THREE.RepeatWrapping; picture.magFilter = THREE.LinearFilter; picture.minFilter = THREE.LinearMipmapLinearFilter; picture.generateMipmaps = true; picture.anisotropy = 4; picture.needsUpdate = true; return picture;
}
export const forgetFur = () => { picture?.dispose(); picture = null; };

const C_ = new THREE.Color();
export class Pelt {
  constructor() { for (const k of ['at', 'normal', 'paint', 'lie', 'hair', 'spot', 'which', 'weight', 'index']) this[k] = []; }
  get size() { return this.at.length / 3; }
  corner(p, n, lie, color, long, u, v, bones) { this.at.push(p.x, p.y, p.z); this.normal.push(n.x, n.y, n.z); this.lie.push(lie.x, lie.y, lie.z); C_.set(color); this.paint.push(C_.r, C_.g, C_.b); this.hair.push(long); this.spot.push(u, v); for (let i = 0; i < 4; i += 1) { this.which.push(bones[i]?.[0] ?? 0); this.weight.push(bones[i]?.[1] ?? 0); } }
  net(first, rows, across) { for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.index.push(a, a + 1, b, b, a + 1, b + 1); } }
  /** Fur on a round body along a spine (`spine`, dopahar-plume.js). `color(s, a)`, `hair(s, a)` in metres, `bones(s)`; `tiles`: how often the picture goes round. The hair lies backwards. */
  loft(body, { from = 0, to = body.list.length - 1, rows, across, color, hair, bones, tiles }) {
    const first = this.size; let far = 0, was = null; for (let i = 0; i <= rows; i += 1) { const s = mix(from, to, i / rows), c = body.mid(s); if (was) far += (Math.hypot(c[0] - was[0], c[1] - was[1]) * tiles) / Math.max(0.05, body.girth(s)); was = c; for (let j = 0; j <= across; j += 1) { const a = (j / across) * Math.PI * 2, { p, n, t } = body.at(s, a); this.corner(p, n, t.clone().negate().add(V(0, -0.25, 0)), color(s, a), hair(s, a), (j / across) * tiles, far, bones(s)); } } this.net(first, rows, across);
  }
  /** Fur on a limb or a tail through points [x, y, z, radius], from its root to its end; `k` goes from 0 to 1. */
  limb(list, { across, color, hair, bones, tiles }) {
    const pts = list.map(([x, y, z]) => V(x, y, z)), first = this.size, last = pts.length - 1, t = V(), side = V(), up = V(), q = V(), lead = V(1, 0, 0.01); let far = 0;
    pts.forEach((p, i) => { t.copy(pts[Math.min(last, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); side.copy(lead).addScaledVector(t, -lead.dot(t)).normalize(); lead.copy(side); up.crossVectors(t, side); if (i) far += (p.distanceTo(pts[i - 1]) * tiles) / (Math.PI * 2 * Math.max(0.01, 0.5 * (list[i][3] + list[i - 1][3]))); for (let j = 0; j <= across; j += 1) { const a = (j / across) * Math.PI * 2; q.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); this.corner(p.clone().addScaledVector(q, list[i][3]), q, t, color(i / last, a), hair(i / last, a), (j / across) * tiles, far, bones(i / last)); } }); this.net(first, last, across);
  }
  /** Skin and coats as one mesh on the joints of `skin`. Only the skin itself throws the shadow. */
  finish(skin) {
    const n = this.size, L = LAYERS + 1, g = new THREE.BufferGeometry(), many = (list) => { const all = []; for (let l = 0; l < L; l += 1) for (const v of list) all.push(v); return all; }, one = this.index.length; for (const [name, list, w] of [['position', this.at, 3], ['normal', this.normal, 3], ['color', this.paint, 3], ['lie', this.lie, 3], ['hair', this.hair, 1], ['spot', this.spot, 2], ['skinWeight', this.weight, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(many(list), w));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(many(this.which), 4)); g.setAttribute('lay', new THREE.Float32BufferAttribute(Array.from({ length: n * L }, (_, i) => Math.floor(i / n) / LAYERS), 1)); const index = []; for (let l = 0; l < L; l += 1) for (const v of this.index) index.push(v + l * n); g.setIndex(index);
    const m = this.mesh = new THREE.SkinnedMesh(g, this.material = fur()); m.frustumCulled = false; m.userData.castShadow = m.userData.receiveShadow = true; m.onBeforeShadow = () => g.setDrawRange(0, one); m.onAfterShadow = () => g.setDrawRange(0, Infinity); skin.group.add(m); m.bind(skin.skeleton, new THREE.Matrix4()); this.triangles = index.length / 3; for (const k of ['at', 'normal', 'paint', 'lie', 'hair', 'spot', 'which', 'weight', 'index']) this[k] = null; return m;
  }
  remove() { this.mesh.geometry.dispose(); this.material.dispose(); }
}

function fur() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, alphaToCoverage: true }), u = m.userData.uniforms = { tips: { value: tips() }, beat: U.beat, ruffle: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lay; attribute float hair; attribute vec3 lie; attribute vec2 spot; uniform float beat; uniform float ruffle; varying float vLay; varying float vHair; varying vec2 vSpot;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vLay = lay; vHair = hair; vSpot = spot; { float w = sin(beat * 2.3 + position.y * 17.0 + position.x * 13.0) + 0.6 * sin(beat * 3.9 - position.y * 23.0 + position.z * 19.0); transformed += normal * hair * (0.08 + (0.74 + 0.5 * ruffle) * lay) + (lie * (0.72 - 0.5 * ruffle) + cross(lie, normal) * 0.10 * w) * hair * lay * lay; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tips; varying float vLay; varying float vHair; varying vec2 vSpot; vec3 h_; float on_;')
      .replace('#include <color_fragment>', `#include <color_fragment>
h_ = texture2D(tips, vSpot * vec2(1.0, 0.62)).rgb; vec3 wide_ = texture2D(tips, vSpot * 0.19).rgb; on_ = smoothstep(0.0015, 0.006, vHair);
if (vLay > 0.001) { float over = h_.r - 0.06 - vLay * 0.80, held = clamp(over / max(fwidth(over) * 1.4, 0.1) + 0.5, 0.0, 1.0) * smoothstep(0.001, 0.003, vHair); if (held < 0.06) discard; diffuseColor.a = held; }
{ // Deep down it is dark, its tips have been in the sun; each hair has a tone of its own.
  float up = vLay > 0.001 ? vLay : 0.30 * h_.r; vec3 c = diffuseColor.rgb; c *= mix(vec3(0.60, 0.55, 0.50), vec3(1.16, 1.13, 1.08), smoothstep(0.0, 0.9, up)) * mix(0.80, 1.20, h_.g) * mix(0.90, 1.08, wide_.r); diffuseColor.rgb = mix(diffuseColor.rgb, c, on_); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal - vec3(dFdx(h_.r), dFdy(h_.r), 0.0) * 0.7 * on_);')
      .replace('#include <opaque_fragment>', `{ // Light from behind comes through the outer hairs, and it goes round in a soft coat: no fold becomes a dark spot.
  outgoingLight -= (reflectedLight.directSpecular + reflectedLight.indirectSpecular) * 0.7; float round_ = pow(1.0 - clamp(dot(nonPerturbedNormal, normalize(vViewPosition)), 0.0, 1.0), 2.4); outgoingLight += round_ * on_ * (0.14 + 0.46 * vLay) * (reflectedLight.directDiffuse * 1.3 + reflectedLight.indirectDiffuse * 0.8) * vec3(1.12, 1.0, 0.84);
  float lum = dot(outgoingLight, vec3(0.3, 0.55, 0.15)) / max(0.02, dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15))); outgoingLight += diffuseColor.rgb * 0.55 * smoothstep(0.7, 0.1, lum); }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'dopahar-fur'; return m;
}
