/**
 * The faces of "Animals of the hot desert and the cold snow" (yatra.js): skin with lids and lips that close all the way, lashes, ears, teeth and tongue, and all that a face can do.
 *
 * The nets were worked out by tools/build/yatra-heads.js (assets/textures/yatra_head_<who>.bin), their paint by yatra-skin.js. Here they are only
 * mixed: `show({ glad: 1, laugh: 0.6, … })` moves each corner as far as the parts of the face ask, and only those corners that move. Each head has two
 * nets with one paint: `near` for the one who is named, `far` for those who stand behind.
 *
 * SKIN. Light sinks into it: where the sun's light ends it goes on a little, in red; it shines through ears when the low sun stands behind them; a
 * soft pale down lies along the outline. Lips, the edges of the lids and the tip of the nose are moist. Folds and pores lean the light (`relief`).
 */
import { U, clamp01, lists, patch, picture, quiet, shady, smooth } from './yatra-tanstuff.js';

/** The stuff of all skin: faces (with a sheet), necks, arms, hands and feet (those have no sheet, but a colour at each corner). */
export function skinStuff({ map = null, relief = null, corners = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap: relief, vertexColors: corners, roughness: 0.55, metalness: 0, envMapIntensity: 0.8 });
  const shoe = m.userData.shoe = { value: 0.075 }, arm = m.userData.arm = { elbow: { value: new THREE.Vector3(9, 9, 9) }, wrist: { value: new THREE.Vector3(9, 8, 9) }, coat: { value: new THREE.Color('#c8452c') } }; m.onBeforeCompile = (s) => {
    s.uniforms.shoe = shoe; Object.assign(s.uniforms, arm); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec3 look; varying vec3 vLook; varying float vRim;' + (corners ? ' varying vec3 vShoe; uniform float shoe; uniform vec3 elbow; uniform vec3 wrist; varying float vArm;' : '')], ['#include <begin_vertex>', `#include <begin_vertex>\nvLook = look; ${corners ? 'vShoe = position; transformed -= normal * 0.010 * step(position.y, shoe) * smoothstep(0.0, 0.02, position.y); { vec3 q = vec3(abs(position.x), position.yz), a = wrist - elbow; float k = dot(q - elbow, a) / dot(a, a), off = length(q - elbow - a * k); vArm = off < (k > 1.0 ? 0.13 : 0.075) && k > -1.1 && k < 2.2 && shoe > 0.12 ? k : 9.0; transformed += normal * (vArm < 0.97 ? 0.014 : vArm < 5.0 ? 0.0085 : 0.0); }' : ''} /* the second light comes from behind: a face lets it reach its outline, not the sides of the nose */ vRim = ${corners ? '1.0' : 'mix(1.0, smoothstep(0.4, 0.62, abs(position.x)), smoothstep(0.15, 0.45, position.z))'};`]]);
    s.fragmentShader = patch(s.fragmentShader, [
      ['#include <common>', `#include <common>\nvarying vec3 vLook; varying float vRim;${corners ? ' varying vec3 vShoe; uniform float shoe; varying float vArm; uniform vec3 coat;' : ''}`],
      // Leather shoes; in the snow high boots with a woollen rim.
      ...(corners ? [['#include <color_fragment>', '#include <color_fragment>\nif (vArm > 0.97 && vArm < 5.0) diffuseColor.rgb = vec3(0.60, 0.30, 0.060) * (0.86 + 0.14 * sin(vArm * 120.0)); /* woollen mittens */\nelse if (vArm < 0.97) diffuseColor.rgb = vArm > 0.76 ? vec3(0.76, 0.67, 0.52) : coat * mix(0.52, 1.06, smoothstep(0.0, 0.45, abs(sin(vArm * 10.0)))); /* in the snow the coat has long sleeves */\nif (vShoe.y < shoe) { float sole = 1.0 - smoothstep(0.014, 0.020, vShoe.y), rim = shoe > 0.12 ? smoothstep(shoe - 0.040, shoe - 0.034, vShoe.y) : 0.0; diffuseColor.rgb = mix(mix(vec3(0.165, 0.062, 0.026), vec3(0.050, 0.030, 0.020), sole), vec3(0.62, 0.52, 0.38), rim); }']] : []),
      ['#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); if ( UNROLLED_LOOP_INDEX > 0 ) directLight.color *= vRim;')],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.56, 0.2, vLook.z);'],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float deep = max(vLook.x, 0.0); reflectedLight.indirectDiffuse *= pow(vec3(deep), vec3(0.72, 1.0, 1.12)); reflectedLight.directDiffuse *= pow(vec3(mix(1.0, deep, 0.7)), vec3(0.7, 1.0, 1.1)) * smoothstep(0.12, 0.55, deep); float wet = smoothstep(0.0, 0.7, vLook.z); reflectedLight.directSpecular *= mix(0.42, 1.0, wet) * smoothstep(0.0, 0.6, deep); reflectedLight.indirectSpecular *= mix(0.7, 1.0, wet) * smoothstep(0.0, 0.7, deep); /* Under the hair nothing shines, and dry skin never turns white. */ float bare = smoothstep(0.03, 0.16, diffuseColor.r); reflectedLight.directSpecular *= bare; reflectedLight.directSpecular /= 1.0 + reflectedLight.directSpecular / mix(0.045, 0.4, wet); reflectedLight.indirectSpecular *= bare; }`],
      ['#include <opaque_fragment>', `{
  /* the sand and the snow throw light back into a face under a hat */ outgoingLight += max(diffuseColor.rgb, vec3(0.0)) * vec3(0.30, 0.255, 0.225) * smoothstep(0.03, 0.16, diffuseColor.r);
  vec3 own = max(diffuseColor.rgb, vec3(0.0)), N0 = normal; float away = 1.0 - clamp(dot(N0, geometryViewDir), 0.0, 1.0); vec3 fall = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  #if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) {
    vec3 L = directionalLights[i].direction, hue = directionalLights[i].color * RECIPROCAL_PI * (i > 0 ? vRim : 1.0); float n = dot(N0, L);
    // Where the light ends it has gone in and comes out warm.
    vec3 w = vec3(0.42, 0.17, 0.1), sunk = clamp((n + w) / (1.0 + w), 0.0, 1.0); sunk = sunk * sunk * (0.9 + 0.1 * sunk) - clamp(n, 0.0, 1.0) * clamp(n, 0.0, 1.0); outgoingLight += own * hue * max(sunk, 0.0) * vec3(0.95, 0.62, 0.5) * mix(0.35, 1.0, vLook.x) * 0.6;
    // Thin flesh with the light behind it.
    outgoingLight += own * hue * vec3(1.25, 0.4, 0.2) * vLook.y * clamp(-n * 0.9 + 0.08, 0.0, 1.0);
  }
  #endif
  outgoingLight += fall * (0.16 * away * away + 0.16 * pow(away, 4.0)) * vec3(1.0, 0.92, 0.84) * smoothstep(0.2, 0.9, vLook.x);
}
#include <opaque_fragment>`],
    ]);
  };
  m.customProgramCacheKey = () => `yatra-log-skin${map ? 1 : 0}${relief ? 1 : 0}${corners ? 1 : 0}`; return m;
}

/** A net whose corners move as far as each `part` of a face asks. */
export class Mould {
  constructor(l, key, targets, corners) {
    const P = 1.6 / 32767; this.at0 = Float32Array.from(l[`${key}:at`], (v) => v * P); this.n0 = Float32Array.from(l[`${key}:normal`], (v) => v / 127); this.at = this.at0.slice(); this.n = this.n0.slice(); this.parts = {}; this.last = ''; void corners;
    for (const name of targets) { const i = l[`${key}:${name}:i`], p = Float32Array.from(l[`${key}:${name}:p`], (v) => (v * 0.5) / 32767), m = Float32Array.from(l[`${key}:${name}:n`], (v) => (v * 2) / 127); this.parts[name] = { i, p, m, side: Float32Array.from(i, (k) => smooth(this.at0[k * 3] / 0.12 + 0.5)) }; }
    const touched = new Set(); for (const { i } of Object.values(this.parts)) for (const k of i) touched.add(k); this.moves = Uint16Array.from(touched);
    this.pos = new THREE.BufferAttribute(this.at, 3).setUsage(THREE.DynamicDrawUsage); this.nor = new THREE.BufferAttribute(this.n, 3).setUsage(THREE.DynamicDrawUsage);
  }
  /** `how`: { part: how much, or [their left, their right] }. The way of a lid is bent round the ball by its half way. Nothing is done when nothing changed. */
  show(how) {
    let sign = ''; for (const n of Object.keys(this.parts)) { const v = how[n] ?? 0; sign += Array.isArray(v) ? `${v[0].toFixed(3)},${v[1].toFixed(3)};` : `${v.toFixed(3)};`; } if (sign === this.last) return; this.last = sign;
    const { at, n, at0, n0, parts } = this; for (const k of this.moves) for (let q = k * 3; q < k * 3 + 3; q += 1) { at[q] = at0[q]; n[q] = n0[q]; }
    const lay = (name, a, b) => { const t = parts[name]; if (!t || (Math.abs(a) < 0.002 && Math.abs(b) < 0.002)) return; const { i, p, m, side } = t; for (let j = 0, o = 0; j < i.length; j += 1, o += 3) { const w = b + (a - b) * side[j], k = i[j] * 3; at[k] += p[o] * w; at[k + 1] += p[o + 1] * w; at[k + 2] += p[o + 2] * w; n[k] += m[o] * w; n[k + 1] += m[o + 1] * w; n[k + 2] += m[o + 2] * w; } };
    for (const [name, v] of Object.entries(how)) { const [a, b] = Array.isArray(v) ? v : [v, v]; lay(name, a, b); if (parts[`${name}Half`]) lay(`${name}Half`, 4 * clamp01(a) * (1 - clamp01(a)), 4 * clamp01(b) * (1 - clamp01(b))); }
    this.pos.needsUpdate = true; this.nor.needsUpdate = true;
  }
}

export class Chehra {
  constructor(on, who) {
    this.group = new THREE.Group(); on.add(this.group); this.map = picture(`yatra_skin_${who}.webp`); this.relief = picture(`yatra_relief_${who}.webp`, { raw: true }); this.stuff = skinStuff({ map: this.map, relief: this.relief }); this.stuff.normalScale.set(1, 1);
    this.dark = new THREE.MeshBasicMaterial({ color: who === 'dadi' || who === 'dada' ? '#2f211a' : '#150a07', side: THREE.DoubleSide }); this.nets = {};
    this.ready = lists(`yatra_head_${who}.bin`).then((d) => { if (!this.gone) this.make(d); }).catch((e) => console.error('[yatra] no face', who, e));
  }
  make({ head, lists: l }) {
    this.head = head; for (const key of Object.keys(head.nets)) {
      const info = head.nets[key], mould = new Mould(l, key, info.targets, info.corners), g = new THREE.BufferGeometry(); g.setAttribute('position', mould.pos); g.setAttribute('normal', mould.nor); g.setAttribute('uv', new THREE.BufferAttribute(l[`${key}:uv`], 2, true)); g.setAttribute('look', new THREE.BufferAttribute(l[`${key}:look`], 3, true)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1.7);
      const [from, many] = info.lash, all = l[`${key}:index`], rest = new Uint16Array(all.length - many); rest.set(all.subarray(0, from)); rest.set(all.subarray(from + many), from); g.setIndex(new THREE.BufferAttribute(rest, 1)); const hair = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'uv', 'look']) hair.setAttribute(name, g.getAttribute(name)); hair.setIndex(new THREE.BufferAttribute(all.slice(from, from + many), 1)); hair.boundingSphere = g.boundingSphere;
      const mesh = shady(new THREE.Mesh(g, this.stuff), false), lash = quiet(new THREE.Mesh(hair, this.dark)); this.group.add(mesh, lash); this.nets[key] = { mould, g, hair, mesh, lash };
    }
    this.done = true; this.detail('near');
  }
  /** Which of the nets is seen. */
  detail(net) { this.net = net; for (const [key, n] of Object.entries(this.nets)) n.mesh.visible = n.lash.visible = key === net; }
  show(how) { if (this.done) this.nets[this.net].mould.show(how); }
  /** Folds grow a little deeper in a laugh. */
  fold(k) { this.stuff.normalScale.setScalar(Math.min(1.2, k)); }
  remove() { this.gone = true; for (const n of Object.values(this.nets)) { n.g.dispose(); n.hair.dispose(); } this.dark.dispose(); this.map.dispose(); this.relief.dispose(); this.stuff.dispose(); }
}
void U;
