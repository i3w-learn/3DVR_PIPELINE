/**
 * WOOL for the ewe and her lamb (mamta.js): the same skin as the others', and where wool grows (the last number of `own`) locks that
 * stand out in thin shells. How high each lock stands and how it curls comes from a block of numbers (bhedbaada-sheep.js), so no
 * seam runs anywhere; face, ears and legs keep the short hair of mamta-body.js. Registers nothing.
 */
import { locks } from './bhedbaada-sheep.js';
import { furStuff } from './mamta-body.js';

/** `thick`: how far the wool stands out, metres; `curl`: how many blocks of locks lie on a metre (a lamb's are small). */
const WOOL = { bhed: { thick: 0.034, curl: 5.4, root: '#a08a66', tip: '#cbb895', sun: '#e4d6b8' }, memna: { thick: 0.016, curl: 9.5, root: '#a8946f', tip: '#c3b290', sun: '#dccfb3' } };
export function woolStuff(fur, name) {
  const w = WOOL[name], m = Object.assign(furStuff({ ...fur, key: 'wool' }), { side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), /* where a wagging tail folds the wool inside out no hole may open */ c = (v) => ({ value: new THREE.Color(v) }), mine = { locks: { value: locks() }, thick: { value: w.thick }, curl: { value: w.curl }, root: c(w.root), tip: c(w.tip), sunny: c(w.sun), bare: { value: 0 } }; m.userData.u.bare = mine.bare;
  const put = (text, a, b) => { if (!text.includes(a)) throw new Error(`mamta-oon: "${a.slice(0, 40)}" is gone`); return text.replace(a, b); };
  m.userData.more = (s) => {
    Object.assign(s.uniforms, mine);
    s.vertexShader = put(put(put(s.vertexShader, 'uniform float hairs;', 'uniform float hairs; uniform float thick; varying vec3 vAt; varying mat3 vTurn; varying vec3 vUp;'), 'vLie = normalMatrix * mat3', 'vTurn = normalMatrix * mat3(skinMatrix); vLie = normalMatrix * mat3'),
      'vLay = lay; vOwn = own;', 'vLay = lay; vOwn = own; vAt = position; vUp = normal; { float g = smoothstep(0.02, 0.5, own.w) * thick; transformed += normal * g * (0.22 + 0.78 * lay) - vec3(0.0, 0.22, 0.0) * g * lay * lay * (1.0 - abs(normal.y)); }');
    let f = s.fragmentShader; f = put(f, 'uniform sampler2D tips;', 'precision highp sampler3D; uniform sampler3D locks; uniform float curl; uniform vec3 root; uniform vec3 tip; uniform vec3 sunny; uniform float bare; varying vec3 vAt; varying mat3 vTurn; varying vec3 vUp; float gWool = 0.0; float gUp = 0.0; vec3 gLean = vec3(0.0); uniform sampler2D tips;');
    f = put(f, 'if (vLay > 0.001) { float over = h.r', `gWool = smoothstep(0.04, 0.40, vOwn.w);
  if (gWool > 0.001) { vec4 one = texture(locks, vAt * curl), two = texture(locks, vAt.zxy * curl * 2.3 + 0.31), fine_ = texture(locks, vAt.yxz * curl * 5.6 + 0.17); float slow = texture(locks, vAt.yzx * 0.9 + 0.13).a, high = one.a * 0.76 + two.a * 0.24, fuzz = (fine_.a - 0.5) * mix(0.18, 0.62, vLay);
    if (vLay > 0.001) { float edge_ = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), over = high + fuzz - vLay * 0.84 - 0.6 * (1.0 - gWool) - 0.75 * vLay * edge_ * edge_ * edge_ * edge_, /* seen from the side no lock hangs loose in the air */ held = clamp(over / max(fwidth(over) * 1.5, 0.09) + 0.5, 0.0, 1.0); if (held < 0.05) discard; diffuseColor.a = held; }
    gUp = vLay > 0.001 ? vLay : mix(high * 0.45, 0.35 + 0.65 * high, bare); /* bare: seen from afar, without its shells, the skin itself is painted as the tips are */ vec3 wool_ = mix(root, tip, smoothstep(0.0, 0.62, gUp)); wool_ = mix(wool_, sunny, smoothstep(0.45, 1.0, gUp + 0.25 * (fine_.a - 0.5)) * clamp(vUp.y * 0.5 + 0.55, 0.0, 1.0)); wool_ *= (0.80 + 0.42 * slow) * (0.88 + 0.24 * two.a) * mix(0.62, 1.0, vOwn.y);
    gLean = (one.rgb - 0.5) * 1.6 + (two.gbr - 0.5) * 0.6 + (fine_.grb - 0.5) * 0.35; gLean -= vUp * dot(gLean, vUp); diffuseColor.rgb = mix(diffuseColor.rgb, wool_, gWool); }
  else if (vLay > 0.001) { float over = h.r`);
    f = put(f, '{ vec2 l = vec2(dFdx(h.r)', 'normal = normalize(vNormal); normal = normalize(normal - vTurn * gLean * gWool * mix(0.62, 0.42, vLay)); { vec2 l = vec2(dFdx(h.r)');
    f = put(f, 'mix(c, coat, hair) * mix(vec3(0.30, 0.24, 0.22), vec3(1.0), vOwn.y)', 'mix(c, coat, hair) * mix(mix(vec3(0.30, 0.24, 0.22), vec3(1.0), vOwn.y), vec3(1.0), gWool)');
    f = put(f, 'outgoingLight += diffuseColor.rgb * warm', 'outgoingLight += turned * gWool * (0.06 + 0.42 * gUp * gUp) * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse); outgoingLight += diffuseColor.rgb * warm'); s.fragmentShader = f;
  };
  return m;
}
