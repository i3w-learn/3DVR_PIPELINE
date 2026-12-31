/**
 * The one tree on the hill of "Things that fly" (tekri.js), a peepal: wood, branch ends and leaves as they were grown for "Trees around us" (tekri-trees.js).
 *
 * Leaves let the sun through from behind; each lies in its own light and shade (`look`). The wind moves the boughs slowly, the twigs quicker, the leaves
 * quickest; `stir` shakes the tree when it is touched. All is a sum of the lesson's clock (`U.beat`). Registers nothing.
 */
import { U, lists, patch, picture, shady } from './tekri-stuff.js';

const TONE = 0.72, SWELL = 0.03, HUE = [0.80, 0.92, 0.72]; let store = null;
export function store0() { if (store) return store; store = { bark: picture('tekri_chhaal.webp', { repeat: true }), barkShape: picture('tekri_chhaalroop.webp', { raw: true, repeat: true }), leaves: picture('tekri_patte.webp'), shape: picture('tekri_patteroop.webp', { raw: true }) }; return store; }
export const skinsReady = () => Boolean(store) && Object.values(store).every((m) => m.userData.ready);

/** How the wind bends a tree at a place of its own space: more the higher it is. */
const WIND = `uniform float beat; uniform float wind; uniform vec4 stir;
vec3 bough(vec3 p) { float up = clamp(p.y / 6.0, 0.0, 1.6), k = up * up * 0.045 * wind, own = instanceOwn(); vec3 d = vec3(sin(beat * 0.73 + own + p.x * 0.35) + 0.5 * sin(beat * 1.31 + p.z * 0.6 + own * 2.0), 0.0, 0.6 * sin(beat * 0.61 + p.z * 0.4 + own * 1.7)) * k; d.y -= 0.25 * k * sin(beat * 1.1 + p.x + p.z); float s = stir.w * clamp(p.y * 0.35, 0.0, 1.0); d.x += 0.055 * s * sin(beat * 13.0 + p.y * 2.0); d.y += 0.03 * s * sin(beat * 17.0 + p.x * 3.0); return d; }
`;
const LIT = (through) => [
  /* only where the sun stands behind it, seen from the child, does light come through a leaf, yellow-green */
  ['#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>
uniform vec3 through; varying float vShade;
void RE_Direct_Leaf(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
  float d = dot(geometryNormal, directLight.direction), f = clamp(d * 0.85 + 0.15, 0.0, 1.0), b = clamp(-d * 0.8 + 0.2, 0.0, 1.0) * mix(0.1, 1.0, smoothstep(0.1, 0.9, -dot(geometryViewDir, directLight.direction))); reflectedLight.directDiffuse += directLight.color * mix(0.6, 1.0, vShade) * (f * BRDF_Lambert(material.diffuseColor) + b * BRDF_Lambert(material.diffuseColor * through) * ${through});
  vec3 h = normalize(directLight.direction + geometryViewDir); reflectedLight.directSpecular += directLight.color * vShade * 0.055 * pow(clamp(dot(geometryNormal, h), 0.0, 1.0), 22.0) * step(0.0, d); }
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf`],
];
const SHEETS = `uniform sampler2D leafMap; uniform sampler2D leafShape; varying vec2 vLeaf; varying float vWarm; varying vec3 vSide; varying vec3 vAlong; varying vec3 vOut; uniform float tone; uniform float swell; uniform vec3 hue;`;
const TINT = `vec3 leafCol = texture2D(leafMap, vLeaf).rgb; vec3 shp = texture2D(leafShape, vLeaf).rgb; { vec2 px = fwidth(vLeaf) * vec2(1024.0, 512.0); float far0 = clamp(log2(max(max(px.x, px.y), 1.0)), 0.0, 5.0); float a = shp.b * (1.0 + far0 * swell), w = max(fwidth(a), 0.02); diffuseColor.a = clamp((a - 0.5) / w + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.5) discard; }
leafCol *= mix(vec3(0.86, 0.97, 0.98), vec3(1.13, 1.07, 0.74), vWarm); { float dry = smoothstep(0.965, 0.995, vWarm), l = dot(leafCol, vec3(0.3, 0.55, 0.15)); leafCol = mix(leafCol, vec3(1.0, 0.66, 0.36) * l * 1.15, dry); } diffuseColor.rgb *= leafCol * hue * tone * mix(0.74, 1.2, vShade);`;

function leafStuff(kind) {
  const s0 = store0(), m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), own = { stir: { value: new THREE.Vector4() }, own: { value: 0 }, grow: { value: 1 }, soft: { value: 0.55 }, tone: { value: 1 }, hue: { value: new THREE.Vector3(1, 1, 1) }, swell: { value: 0.13 } }; m.userData.own = own; const cards = kind !== 'blade';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { beat: U.beat, wind: U.wind, leafMap: { value: s0.leaves }, leafShape: { value: s0.shape }, through: { value: new THREE.Vector3(1.7, 1.75, 0.55) }, ...own });
    const head = `#include <common>\nuniform float own; uniform float grow; float instanceOwn() { return own; }\n${WIND}\nvarying float vShade; varying vec2 vLeaf; varying float vWarm; varying vec3 vSide; varying vec3 vAlong; varying vec3 vOut;\nvec3 spun(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`;
    s.vertexShader = patch(s.vertexShader, cards ? [
      ['#include <common>', `${head}\nattribute vec3 cAt; attribute vec4 cTurn; attribute vec4 cLook; attribute vec3 cOut; attribute vec4 cCell;`],
      ['#include <beginnormal_vertex>', `vec4 cq = normalize(cTurn); float size = cLook.y * 2.55 * grow, wide = cCell.z / cCell.w; vec2 c = vec2(position.x, position.y);
  float fold0 = position.z, beatOwn = fract(dot(cAt, vec3(12.9, 78.2, 37.7))) * 6.28; ${kind === 'leaf' ? 'float drop = -0.34 * c.y * c.y, up0 = 0.32 * abs(c.x) * wide;' : 'float drop = -0.2 * c.y * c.y, up0 = -0.16 * c.x * c.x * 4.0 * 0.25;'}
  float quick = wind * (0.075 * sin(beat * 2.1 + beatOwn) + 0.035 * sin(beat * 4.7 + beatOwn * 3.0)) + stir.w * 0.12 * sin(beat * 15.0 + beatOwn), flick = wind * 0.05 * sin(beat * 8.3 + beatOwn * 5.0 + c.x * 5.0) * c.y;
  vec3 q0 = vec3(c.x * wide, c.y, drop + up0 + flick) * size; { float a = quick * c.y; q0.xz += vec2(a, 0.6 * a) * size * c.y; } vec3 side0 = spun(cq, vec3(1.0, 0.0, ${kind === 'leaf' ? '0.32 * sign(c.x)' : '-0.08 * c.x'})), along0 = spun(cq, normalize(vec3(quick, 1.0, ${kind === 'leaf' ? '-0.68' : '-0.4'} * c.y))); vec3 objectNormal = normalize(cross(side0, along0)); vShade = cLook.z; vWarm = cLook.w; vSide = normalMatrix * side0; vAlong = normalMatrix * along0; vOut = normalMatrix * normalize(cOut + vec3(0.0, 0.25, 0.0)); vLeaf = vec2((cCell.x + (c.x + 0.5) * cCell.z) / 1024.0, 1.0 - (cCell.y + (1.0 - c.y * 0.985) * cCell.w) / 512.0);`],
      ['#include <begin_vertex>', 'vec3 transformed = cAt + spun(cq, q0) + bough(cAt);'],
    ] : [
      ['#include <common>', `${head}\nattribute vec4 look;`],
      ['#include <beginnormal_vertex>', 'vec3 objectNormal = normal; vShade = look.x; vWarm = look.y; vLeaf = uv; vOut = normalMatrix * normal; vAlong = normalMatrix * normalize(vec3(normal.y, -normal.x, 0.001)); vSide = cross(vAlong, vOut);'],
      ['#include <begin_vertex>', 'float b0 = look.w * 6.2831853 * 3.0; vec3 transformed = position + bough(position); { float a = look.z * (wind * 0.5 + stir.w * 2.0); transformed += vec3(0.05 * sin(beat * 1.5 + b0), 0.075 * sin(beat * 1.9 + b0 * 1.3) + 0.018 * sin(beat * 6.3 + b0 * 7.0), 0.045 * sin(beat * 1.7 + b0 * 0.7)) * a; }'],
    ]);
    if (cards) s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '');
    s.fragmentShader = patch(s.fragmentShader, [...LIT(cards ? '0.85' : '0.8'), ['#include <common>', `#include <common>\n${SHEETS} uniform float soft;`], ['#include <map_fragment>', TINT],
      ['#include <normal_fragment_maps>', cards ? `{ vec2 g = shp.rg * 2.0 - 1.0; vec3 flatN = normalize(cross(vSide, vAlong)); vec3 base = flatN * (dot(flatN, vOut) < 0.0 ? -1.0 : 1.0); base = normalize(mix(base, normalize(vOut), soft)); { float face0 = abs(dot(flatN, normalize(vViewPosition))); if (face0 < 0.2) discard; } normal = normalize(base * sqrt(max(0.06, 1.0 - dot(g, g))) + normalize(vSide) * g.x * 1.1 + normalize(vAlong) * g.y * 1.1); }` : `{ vec2 g = shp.rg * 2.0 - 1.0; normal = normalize(normal + normalize(vSide) * g.x * 0.5 + normalize(vAlong) * g.y * 0.5); }`],
    ]);
  }; m.customProgramCacheKey = () => `tekri-leaf-${kind}`; return m;
}
/** What the leaves are when the shadow is made. */
function shadeStuff(kind, own) {
  const s0 = store0(), cards = kind !== 'blade', m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { beat: U.beat, wind: U.wind, leafShape: { value: s0.shape }, ...own });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\nuniform float own; uniform float grow; float instanceOwn() { return own; }\n${WIND}\nvarying vec2 vLeaf; vec3 spun(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); } ${cards ? 'attribute vec3 cAt; attribute vec4 cTurn; attribute vec4 cLook; attribute vec4 cCell;' : 'attribute vec4 look;'}`], ['#include <begin_vertex>', cards ? 'vec4 cq = normalize(cTurn); float size = cLook.y * 2.55 * grow, wide = cCell.z / cCell.w; vec3 transformed = cAt + spun(cq, vec3(position.x * wide, position.y, -0.2 * position.y * position.y) * size) + bough(cAt); vLeaf = vec2((cCell.x + (position.x + 0.5) * cCell.z) / 1024.0, 1.0 - (cCell.y + (1.0 - position.y * 0.985) * cCell.w) / 512.0);' : 'vec3 transformed = position + bough(position); vLeaf = uv;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nuniform sampler2D leafShape; varying vec2 vLeaf;'], ['#include <map_fragment>', 'if (texture2D(leafShape, vLeaf).b < 0.42) discard;']]); }; m.customProgramCacheKey = () => `tekri-shade-${kind}`; return m;
}
/** Bark, thatch, wall and fruit. `sway`: it stands on a tree and goes with the wind. */
export function barkStuff({ sway = false } = {}) {
  store0(); const m = new THREE.MeshLambertMaterial({ vertexColors: true }), own = { stir: { value: new THREE.Vector4() }, own: { value: 0 } }; m.userData.own = own;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { beat: U.beat, wind: U.wind, pile: { value: store.bark }, pileShape: { value: store.barkShape }, ...own });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\nvarying vec2 vSkin; uniform float own; float instanceOwn() { return own; }\n${WIND}`], ['#include <begin_vertex>', `vec3 transformed = position${sway ? ' + bough(position)' : ''}; vSkin = uv;`]]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nuniform sampler2D pile; uniform sampler2D pileShape; varying vec2 vSkin;'], ['#include <map_fragment>', 'diffuseColor.rgb *= texture2D(pile, vSkin).rgb;'],
      ['#include <color_fragment>', 'diffuseColor.rgb *= max(vColor, vec3(0.0)) * 1.25;'],
      ['#include <normal_fragment_maps>', '{ vec2 g = texture2D(pileShape, vSkin).rg * 2.0 - 1.0; vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); vec2 ux = dFdx(vSkin), uy = dFdy(vSkin); vec3 px = cross(dy, normal), py = cross(normal, dx), T = px * ux.x + py * uy.x, B = px * ux.y + py * uy.y; float k = max(dot(T, T), dot(B, B)); if (k > 0.0) { k = inversesqrt(k); normal = normalize(normal - (T * g.x + B * g.y) * k * 1.05); } }'],
    ]); }; m.customProgramCacheKey = () => `tekri-bark-${sway}`; return m;
}
/** The small sheet of a branch end, how fine. */
function sheet(across, along) { const g = new THREE.PlaneGeometry(1, 1, across, along); g.translate(0, 0.5, 0); return g; }
export class Ped {
  constructor(on) { this.kind = 'peepal'; this.hue = new THREE.Vector3(...HUE); this.group = new THREE.Group(); this.group.name = `tekri-ped`; on.add(this.group); this.level = ''; this.ready = lists('tekri_ped.bin').then((l) => { if (!this.gone) this.make(l); }).catch((e) => console.error('[tekri] no tree', e)); }
  make({ head, lists: l }) {
    this.head = head; this.marks = head.marks; const far = head.far / 32767, own = this.own = { stir: { value: new THREE.Vector4() }, own: { value: this.kind.length * 1.7 }, grow: { value: 1 } }, near = this.near = new THREE.Group(), away = this.away = new THREE.Group(); this.group.add(near, away); this.dispose = [];
    const f = (a, k) => Float32Array.from(a, (v) => v * k), root = (a) => { const o = new Float32Array(a.length), t = Array.from({ length: 256 }, (_, i) => { const v = (i / 255) * 1.25; return (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) / 1.25; }); for (let i = 0; i < a.length; i += 1) o[i] = t[a[i]]; return o; };
    const wood = this.wood = barkStuff({ sway: true }); Object.assign(wood.userData.own, { stir: own.stir, own: own.own }); this.dispose.push(wood); const sphere = new THREE.Sphere(new THREE.Vector3(0, head.tall / 2, 0), head.tall);
    for (const [k, on, casts] of [['w', near, true], ['f', away, true]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f(l[`${k}:at`], far), 3)); g.setAttribute('normal', new THREE.BufferAttribute(f(l[`${k}:n`], 1 / 127), 3)); g.setAttribute('uv', new THREE.BufferAttribute(f(l[`${k}:uv`], head.wraps / 32767), 2)); g.setAttribute('color', new THREE.BufferAttribute(root(l[`${k}:col`]), 3)); g.setIndex(new THREE.BufferAttribute(l[`${k}:index`], 1)); g.boundingSphere = sphere; on.add(shady(new THREE.Mesh(g, wood), casts)); this.dispose.push(g); }
    /* the shadow of the wood needs only its simple net */ near.children[0].castShadow = near.children[0].userData.castShadow = false; const plain = new THREE.Mesh(away.children[0].geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); this.dispose.push(plain.material); this.onlyShade(plain); near.add(plain);
    if (l['c:at']) { const n = l['c:at'].length / 3, cells = new Float32Array(n * 4); for (let i = 0; i < n; i += 1) cells.set(head.sheet[l['c:look'][i * 4]], i * 4); const set = (g) => { g.setAttribute('cAt', at); g.setAttribute('cTurn', turn); g.setAttribute('cLook', look); g.setAttribute('cOut', out); g.setAttribute('cCell', cell); g.boundingSphere = sphere; return g; }, at = new THREE.InstancedBufferAttribute(f(l['c:at'], far), 3), turn = new THREE.InstancedBufferAttribute(f(l['c:turn'], 1 / 127), 4), look = new THREE.InstancedBufferAttribute(l['c:look'], 4, true), out = new THREE.InstancedBufferAttribute(f(Int8Array.from(l['c:out'].filter((_, i) => i % 4 < 3)), 1 / 127), 3), cell = new THREE.InstancedBufferAttribute(cells, 4);
      const make = (base, many, grow, shade, dim = 1) => { const g = set(new THREE.InstancedBufferGeometry()); g.index = base.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, base.getAttribute(k)); g.instanceCount = many; const m = leafStuff('card'), o = m.userData.own; o.stir = own.stir; o.own = own.own; o.grow = { value: grow }; o.tone = { value: TONE * dim }; o.hue = { value: this.hue }; o.swell = { value: SWELL }; const mesh = shady(new THREE.Mesh(g, m), shade); if (shade) mesh.customDepthMaterial = shadeStuff('card', o); this.dispose.push(g, m); return mesh; };
      near.add(make(sheet(1, 1), n, 1, false)); { const s = make(sheet(1, 1), Math.round(n * 0.6), 1.15, true); s.material.colorWrite = false; s.material.depthWrite = false; this.onlyShade(s, true); near.add(s); } away.add(make(sheet(1, 1), Math.round(n * 0.42), 1.42, true, 0.76)); }
    this.done = true; this.detail(this.level || 'near');
  }
  /** It is not in the picture, only in the shadow. */
  onlyShade(mesh, many = false) { shady(mesh, true, false); const g = mesh.geometry, all = g.instanceCount; if (many) { g.instanceCount = 0; mesh.onBeforeShadow = () => { g.instanceCount = all; }; mesh.onAfterShadow = () => { g.instanceCount = 0; }; } else { mesh.onBeforeRender = () => {}; const g2 = mesh.geometry = g.clone(); g2.setDrawRange(0, 0); mesh.onBeforeShadow = () => g2.setDrawRange(0, Infinity); mesh.onAfterShadow = () => g2.setDrawRange(0, 0); this.dispose.push(g2); } }
  detail(level) { this.level = level; if (!this.done) return; this.near.visible = level === 'near'; this.away.visible = level !== 'near'; }
  casts(on) { if (this.done) this.group.traverse((m) => { if (m.isMesh && m.userData.castShadow !== undefined) m.castShadow = on && m.userData.castShadow; }); }
  stirred(k) { this.own?.stir.value.set(0, 0, 0, k); }
  remove() { this.gone = true; for (const d of this.dispose ?? []) d.dispose(); this.group.removeFromParent(); }
}
export function letGo() { if (!store) return; for (const m of Object.values(store)) m.dispose(); store = null; }
