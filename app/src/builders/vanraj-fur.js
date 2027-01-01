/**
 * Fur for the animals of "The Lion and the Mouse" (vanraj.js).
 *
 * SHORT FUR (`fur`). The skin wears a picture of real, single hairs (tools/build/vanraj-pictures.js), and is drawn a few times
 * over, each time a little further out (`lay`, 0 to 1) and only where a hair is that high: so it has depth, its edge is soft, and the
 * light shines through its rim. All layers are one draw call. The shadow is thrown by the skin alone.
 *
 * LONG HAIR (`locks`): bent cards with a picture of a lock, for the mane, the brows, the tuft of the tail, the ears. Their tips come
 * later than their roots: the shader is given where the head was a moment ago (`lag`), so a mane swings by itself.
 */
import { PULLS } from './vanraj-form.js';
import { DAPPLE, U, lightUp, picture, quiet, solid, throughLeaves } from './vanraj-stuff.js';

/** How light the shade of the leaves is on the two heroes: their faces are always read. */
const SHADE = 0.62;
const f = (n) => n.toFixed(4);
/** The pushes of the face for a shader: `push(p)` with `pull[i]` = [his right side, his left]. */
export const PUSH = `uniform vec2 pull[${PULLS.length}];
vec3 push(vec3 p) { float x = abs(p.x), left = smoothstep(-0.12, 0.12, p.x), side = p.x < 0.0 ? -1.0 : 1.0; vec3 to = vec3(0.0), d;
${PULLS.map(({ at, r, to }, i) => `  d = (vec3(x, p.yz) - vec3(${at.map(f)})) / vec3(${r.map(f)}); to += vec3(${to.map(f)}) * mix(pull[${i}].x, pull[${i}].y, left) * exp(-dot(d, d));`).join('\n')}
  return p + vec3(side * to.x * smoothstep(0.0, 0.16, x), to.yz); }`;
/** Three soft folds over the bridge when he wrinkles his nose: dark below, light on their backs. */
const FOLDS = ` { float k = 0.5 * (pull[${PULLS.findIndex((p) => p.name === 'snarl')}].x + pull[${PULLS.findIndex((p) => p.name === 'snarl')}].y); if (k > 0.01) { float x = abs(vSpot.x), on = smoothstep(0.30, 0.14, x) * smoothstep(0.78, 0.92, vSpot.z), y = vSpot.y + 0.9 * x * x; for (int i = 0; i < 3; i += 1) { float d = y - (0.03 + 0.125 * float(i)); diffuseColor.rgb *= 1.0 + k * on * (0.32 * exp(-pow((d - 0.055) / 0.032, 2.0)) - 0.62 * exp(-pow(d / 0.026, 2.0))); } } }`;
/** The bright rim of a low warm sun behind him, on the left: `n` and `e` in the eye's own space. */
const RIM = (n, much) => `{ vec3 from = normalize((viewMatrix * vec4(-0.8, 0.45, -0.5, 0.0)).xyz); float edge = pow(1.0 - clamp(abs(dot(${n}, e)), 0.0, 1.0), 2.2) * smoothstep(-0.05, 0.75, dot(${n}, from)); outgoingLight += vec3(1.0, 0.66, 0.26) * edge * ${much} * glow; }`;
export const pulls = () => ({ value: PULLS.map(() => new THREE.Vector2()) });

/**
 * The material of short fur. `map`: its picture; `own`: is it already coloured (the face), or only light and dark (then the corners'
 * colour is used)? `long`: how long the hairs are, `comb`: GLSL for the way they lie (a direction from `p` and `n`, or 'flow': each corner has its own), `face`: the pushes of the face.
 */
export function furSkin({ map, own = false, long = '0.03', comb = 'vec3(0.0, -1.0, 0.0)', face = null, tint = '#ffffff', rim = 0.5 }) {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: !own, color: tint, alphaToCoverage: true }); lightUp();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, face ? { pull: face } : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float lay; ${comb === 'flow' ? 'attribute vec3 flow;' : ''} varying float vLay; varying vec3 vRoom; varying vec3 vSpot; varying vec3 vRim;\n${face ? PUSH : ''}`)
      .replace('#include <beginnormal_vertex>', face ? `vec3 at0 = push(position); vec3 objectNormal; { vec3 a = normalize(abs(normal.y) < 0.9 ? cross(normal, vec3(0.0, 1.0, 0.0)) : cross(normal, vec3(1.0, 0.0, 0.0))), b = cross(normal, a); objectNormal = normalize(cross(push(position + a * 0.03) - at0, push(position + b * 0.03) - at0)); }` : 'vec3 objectNormal = normal;')
      .replace('#include <begin_vertex>', `vec3 transformed = ${face ? 'at0' : 'position'}; vLay = lay; vSpot = position; if (lay > 0.0) { vec3 p = position, n = objectNormal; vec3 to = ${comb}; to -= n * dot(to, n); float l = ${long}; transformed += n * l * lay * (1.0 - 0.35 * lay) + normalize(to + 1e-5) * l * lay * lay * 0.75; }`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vRoom = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vLay; varying vec3 vRoom; varying vec3 vSpot;\n${face ? `uniform vec2 pull[${PULLS.length}];` : ''}\n${DAPPLE}`)
      .replace('#include <map_fragment>', `vec4 hair = texture2D(map, vMapUv); vec3 wide = texture2D(map, vMapUv, 4.0).rgb; float high = clamp(0.5 + (dot(hair.rgb, vec3(0.34, 0.5, 0.16)) / max(0.02, dot(wide, vec3(0.34, 0.5, 0.16))) - 1.0) * 1.5, 0.0, 1.0), held = 1.0;
  if (vLay > 0.0) { float over = high - vLay * 0.8 - 0.08; held = clamp(over / max(fwidth(over) * 1.4, 0.1) + 0.5, 0.0, 1.0); if (held < 0.05) discard; }
  ${own ? 'diffuseColor.rgb *= hair.rgb;' : 'diffuseColor.rgb *= 0.32 + 0.95 * hair.r;'} diffuseColor.rgb *= mix(0.8, 1.16, vLay);${face ? FOLDS : ''}`)
      .replace('#include <opaque_fragment>', `{ // At the edge the light comes through the outer hairs.
  vec3 e = normalize(vViewPosition); float away = pow(1.0 - clamp(abs(dot(normal, e)), 0.0, 1.0), 2.6), up = 0.35 + 0.65 * clamp(dot(normal, normalize((viewMatrix * vec4(sunTo, 0.0)).xyz + vec3(0.0, 0.3, -0.5))) * 0.6 + 0.5, 0.0, 1.0); outgoingLight += diffuseColor.rgb * warm * away * up * (0.5 + vLay) * ${f(rim)} * glow; ${RIM('normal', `(0.35 + 0.65 * vLay) * ${f(rim * 0.85)}`)} outgoingLight = max(outgoingLight, diffuseColor.rgb * 0.36 * glow); diffuseColor.a = held; }\n#include <opaque_fragment>`)
      .replace('#include <lights_fragment_end>', throughLeaves(SHADE));
  };
  const key = `vanraj-fur|${own}|${long}|${comb}|${Boolean(face)}|${rim}`; m.customProgramCacheKey = () => key; return m;
}

/** `g`, worn in `layers` layers of hair on top of the skin. `shadow`: how many triangles of it throw a shadow (all). */
export function furred(g, material, layers, casts = true) {
  const w = new THREE.InstancedBufferGeometry(); w.index = g.index; for (const [name, a] of Object.entries(g.attributes)) w.setAttribute(name, a);
  w.setAttribute('lay', new THREE.InstancedBufferAttribute(Float32Array.from({ length: layers + 1 }, (_, i) => i / Math.max(1, layers)), 1)); w.instanceCount = layers + 1; w.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 99);
  const mesh = solid(new THREE.Mesh(w, material), casts); mesh.frustumCulled = false;
  // Only the skin itself throws the shadow.
  mesh.onBeforeShadow = () => { w.instanceCount = 1; }; mesh.onAfterShadow = () => { w.instanceCount = layers + 1; }; return mesh;
}

/** A plain body that is never seen and only throws the shadow of what is too fine to throw its own. */
export function shadowOnly(g) { const w = new THREE.InstancedBufferGeometry(); w.index = g.index; for (const [name, a] of Object.entries(g.attributes)) w.setAttribute(name, a); w.instanceCount = 0; const mesh = solid(new THREE.Mesh(w, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))); mesh.frustumCulled = false; mesh.onBeforeShadow = () => { w.instanceCount = 1; }; mesh.onAfterShadow = () => { w.instanceCount = 0; }; return mesh; }

/* ------------------------------------------------------------ long hair -- */

/** Grows locks one after the other into one net. */
export class Locks {
  constructor() { this.P = []; this.N = []; this.uv = []; this.flow = []; this.color = []; this.more = []; this.root = []; this.index = []; this.many = 0; }
  /**
   * One lock. `path`: places from root to tip; `out`: which way its outer side looks at the root (a direction, or one for each place);
   * `wide(k)`: how wide; `hue(k)`: its colour [r, g, b]; `tile`: which of the four pictures; `bow`: how round it is across.
   */
  add({ path, out, wide, hue, tile = 0, bow = 0.25, own = 0, loose = 1, across = 2, puff = null }) {
    const n = path.length, first = this.P.length / 3, T = new THREE.Vector3(), S = new THREE.Vector3(), O = new THREE.Vector3(), Q = new THREE.Vector3(), v = (p) => new THREE.Vector3(...p);
    for (let i = 0; i < n; i += 1) {
      const k = i / (n - 1), p = v(path[i]); T.copy(v(path[Math.min(n - 1, i + 1)])).sub(v(path[Math.max(0, i - 1)])).normalize(); O.set(...(Array.isArray(out[0]) ? out[i] : out)); O.addScaledVector(T, -O.dot(T)).normalize(); S.crossVectors(T, O); const w = wide(k), c = hue(k);
      for (let j = 0; j <= across; j += 1) { const u = j / across - 0.5; Q.copy(p).addScaledVector(S, u * w).addScaledVector(O, bow * w * (0.25 - u * u) * 2); this.P.push(Q.x, Q.y, Q.z); const lean = Q.copy(O).addScaledVector(S, u * 1.5); if (puff) lean.addScaledVector(v(puff), 0.9); lean.normalize(); this.N.push(lean.x, lean.y, lean.z); this.uv.push((tile + 0.04 + 0.92 * (u + 0.5)) / 4, 1 - k * 0.995); this.flow.push(T.x, T.y, T.z); this.color.push(...c); this.more.push(k, own, loose); this.root.push(...path[0]); }
      if (i < n - 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.index.push(a, b, b + 1, a, b + 1, a + 1); }
    }
    this.many += 1;
  }
  geometry() { const g = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.uv, 2], ['flow', this.flow, 3], ['color', this.color, 3], ['more', this.more, 3], ['root', this.root, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(this.index); return g; }
}
/** What makes hair swing: where it was a moment ago, seen from where it is now (two moments), which way it falls, and a breath of wind from the front (a roar, a laugh). */
export const swingOf = () => ({ lagA: { value: new THREE.Matrix4() }, lagB: { value: new THREE.Matrix4() }, fall: { value: new THREE.Vector3() }, blow: { value: 0 } });
/** The material of locks. `face`: roots go with the pushes of the face; `swing`: from `swingOf`. */
export function hairSkin({ face = null, swing = null, shine = 0.3, thin = 0.4, sway = 0.02, golden = true }) {
  const m = new THREE.MeshLambertMaterial({ map: picture('vanraj_mane.webp'), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.3, alphaToCoverage: true, shadowSide: THREE.DoubleSide }); lightUp();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, face ? { pull: face } : {}, swing ?? {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 flow; attribute vec3 more; attribute vec3 root; uniform float beat; uniform float wind; varying vec3 vRoom; varying vec3 vFlow; varying float vK; varying vec3 vPuff;\n${swing ? 'uniform mat4 lagA; uniform mat4 lagB; uniform vec3 fall; uniform float blow;' : ''}\n${face ? PUSH : ''}`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; ${face ? 'transformed += push(root) - root;' : ''} { float k = more.x, own = more.y * 6.28, l = more.z, d = length(position - root);
  ${swing ? `vec3 a = (lagA * vec4(transformed, 1.0)).xyz, b = (lagB * vec4(transformed, 1.0)).xyz; float w = k * k * (1.6 - 0.6 * k); vec3 was = transformed; transformed = mix(mix(transformed, a, min(1.0, w * 1.15) * l), b, k * k * 0.62 * l) + fall * d * k * 0.6 * l + vec3(0.0, 0.35 * abs(sin(own)), -1.0) * blow * d * k * (0.7 + 0.5 * sin(beat * 23.0 + own * 3.0) * k) * l;
  // Hair does not grow longer: what is pulled away is brought back to its own length.
  vec3 from = ${face ? 'push(root)' : 'root'}, to = transformed - from; float q = length(to); if (q > 1e-4) transformed = from + to * min(1.0, d * 1.06 / q);` : ''}
  transformed += vec3(sin(beat * 1.3 + own + root.y * 3.0), 0.5 * sin(beat * 1.7 + own * 2.0), 0.6 * sin(beat * 1.1 + own * 1.3)) * ${f(sway)} * wind * k * k * l * (0.6 + 0.4 * sin(beat * 0.43 + root.x)); vK = k; }`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vRoom = (modelMatrix * vec4(transformed, 1.0)).xyz; vFlow = normalize(normalMatrix * flow); vPuff = normalize(normalMatrix * normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec4 bite; varying vec3 vRoom; varying vec3 vFlow; varying float vK; varying vec3 vPuff;\n${DAPPLE}`)
      .replace('#include <map_fragment>', 'if (distance(vRoom, bite.xyz) < bite.w) discard; vec4 hair = texture2D(map, vMapUv); vec2 px = fwidth(vMapUv) * 1024.0; float lod = max(0.0, log2(max(px.x, px.y))); diffuseColor.a *= clamp(hair.a * (1.0 + 0.3 * lod), 0.0, 1.0) * smoothstep(0.0, 0.05, vK); diffuseColor.rgb *= 0.44 + 0.84 * hair.r;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vPuff); vec3 nonPerturbedNormal = normal;')
      .replace('#include <opaque_fragment>', `{ // A band of light lies across the hairs, and the sun shines through the tips.
  vec3 e = normalize(vViewPosition), sun_ = normalize((viewMatrix * vec4(sunTo, 0.0)).xyz), t = normalize(vFlow), h = normalize(e + sun_); float c = dot(t, h), band = pow(sqrt(max(0.0, 1.0 - c * c)), 26.0) * smoothstep(-0.2, 0.5, dot(normal, sun_)); outgoingLight += warm * diffuseColor.rgb * band * ${f(shine)} * 2.0 * hair.r * (0.35 + 0.65 * dapple(vRoom));
  float away = pow(1.0 - clamp(abs(dot(normal, e)), 0.0, 1.0), 2.0); outgoingLight += diffuseColor.rgb * warm * (away * 0.8 + 0.25 * vK) * ${f(thin)} * vK * glow; ${RIM('normal', '0.75 * (0.25 + 0.75 * vK) * (0.35 + 0.65 * hair.r)')} /* deep between the tufts it is brown, never black */ outgoingLight = max(outgoingLight, diffuseColor.rgb * 0.42 * glow + vec3(0.075, 0.034, 0.01) * glow); /* also in the shade it is gold, not olive */ outgoingLight = mix(outgoingLight, dot(outgoingLight, vec3(0.42, 0.44, 0.14)) * vec3(1.7, 0.8, 0.2), 0.16); }\n#include <opaque_fragment>`)
      .replace('#include <lights_fragment_end>', throughLeaves(SHADE));
  };
  if (!golden) { const made = m.onBeforeCompile; m.onBeforeCompile = (s) => { made(s); s.fragmentShader = s.fragmentShader.replace('vec3(1.7, 0.8, 0.2), 0.16)', 'vec3(1.0), 0.0)'); }; }
  const key = `vanraj-hair|${golden}|${Boolean(face)}|${Boolean(swing)}|${shine}|${thin}|${sway}`; m.customProgramCacheKey = () => key; return m;
}
export const hairMesh = (locks, material, casts = false) => { const mesh = (casts ? solid : (x) => quiet(x, true))(new THREE.Mesh(locks.geometry(), material)); mesh.frustumCulled = false; if (casts) mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: material.map, alphaTest: 0.4, side: THREE.DoubleSide }); return mesh; };
