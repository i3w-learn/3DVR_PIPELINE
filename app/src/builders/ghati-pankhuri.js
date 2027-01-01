/**
 * One petal, and all that is worked out from it, for the flower valley of "गिनती 1 से 20" (ghati.js, ghati-phool.js).
 *
 * A petal is one formula. Its middle line begins at the foot at an angle to the axis of the flower and bends; across it is a part of
 * a tube. Between the bud and the open flower only these numbers change: the angles grow, the tube opens, the twist goes out, the rim
 * begins to frill. So every petal unrolls as a real one does, at every moment between shut (0) and open (1), and a net of few or
 * of many corners has the same shape. The graphics card does it for every corner (`PETAL`), and here the same sums stand once more for
 * the bee's feet and for the drops of dew (`petalAt`).
 *
 * A flower's own room: its axis is +z (that way it looks), its open radius is 1. A set of petals is six lists of four (`K`):
 *   C shut, O open: [angle at the foot, bend to the tip, how round across, how wide]
 *   S [width at the foot, where it is widest, how round the tip, radius of the foot]   E [frill along the edge, how many, frill at the tip, how many]
 *   M [how far it lies over the next, twist when shut, how much steeper the inner ones stand, how far one comes after the other]
 *   Q [length when shut, how far the middle of the tip draws in, light that goes through, -]
 */
import { clamp01, mix, patch, smooth, U } from './ghati-stuff.js';

export const FLOWERS = 5;
/** The petal in the language of the graphics card. `g`: across -1 to 1, up 0 to 1; `A`: [turn, layer, own number, set]; `B`: [length, width, how late, picture]. */
const PETAL = /* glsl */`
uniform vec4 K[12]; uniform mat4 F[${FLOWERS}]; uniform vec4 G[${FLOWERS}]; uniform vec4 R[${FLOWERS}]; uniform vec4 H[${FLOWERS}]; uniform float skip; /* this one is drawn elsewhere, finer */ uniform float mark; /* only for the check: 1 paints every flower in one flat colour of its own, 2 and more only flower mark - 2, and nothing else of its kind is drawn */\nfloat marked(float own) { return mark < 0.5 ? 0.0 : mark < 1.5 || abs(mark - 2.0 - who) < 0.5 ? own * (who + 1.0) : -1.0; }
float easy(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
/* turn: the petals open one after the other round the flower */ float ownOpen(vec4 A, vec4 B, vec4 g) { float turn = A.w > 0.5 ? 0.0 : g.w, s = mix(K[A.w > 0.5 ? 10 : 4].w, 5.0, turn), late = mix(B.z, fract(0.25 - A.x / 6.2832), turn), open = g.x; return easy(open * (1.0 + s) - late * s) + max(0.0, open - 1.0); }
float widthAt(vec4 S, float v) { return mix(S.x, 1.0, easy(v / S.y)) * (v > S.y && S.y < 0.99 ? pow(max(0.0, 1.0 - pow((v - S.y) / (1.0 - S.y), S.z)), 1.0 / 2.2) : 1.0); }
vec3 petalAt(vec2 g, vec4 A, vec4 B, float o) {
  int k = A.w > 0.5 ? 6 : 0; vec4 C = K[k], O = K[k + 1], S = K[k + 2], E = K[k + 3], M = K[k + 4], Q = K[k + 5]; float u = g.x, v = g.y, up = 1.0 - M.z * A.y;
  float a0 = mix(C.x, O.x * up, o), a1 = mix(C.y, O.y * mix(up, 1.0, 0.4), o), L = B.x * mix(Q.x, 1.0, min(o, 1.0)) * (1.0 - Q.y * (1.0 - u * u) * v * v), w = B.y * widthAt(S, v) * mix(C.w, O.w, min(o, 1.0)); a1 = abs(a1) < 1e-3 ? 1e-3 : a1;
  float a = a0 + a1 * v, r = L * (cos(a0) - cos(a)) / a1, z = L * (sin(a) - sin(a0)) / a1, s = u * w, kap = mix(C.z, O.z, min(o, 1.0)) + 1e-3, x = sin(kap * s) / kap, d = (1.0 - cos(kap * s)) / kap;
  float q = min(o, 1.0); d += M.x * s * v * mix(0.22, 0.7, q); d += q * L * (E.x * u * abs(u) * pow(v, 1.5) * sin(E.y * v * 6.2832 + A.z * 21.0 + u * 1.7) + E.z * pow(v, 4.0) * sin(E.w * u + A.z * 33.0));
  vec2 m = vec2(S.w + r - cos(a) * d, z + sin(a) * d); float t = A.x + M.y * (1.0 - q) * v; return vec3(cos(t) * m.x - sin(t) * x, sin(t) * m.x + cos(t) * x, m.y);
}
void petalFrame(vec2 g, vec4 A, vec4 B, float o, out vec3 p, out vec3 across, out vec3 along, out vec3 n) { p = petalAt(g, A, B, o); vec2 q = vec2(g.x, clamp(g.y, 0.02, 0.96)); vec3 c = petalAt(q, A, B, o); across = petalAt(q + vec2(0.04, 0.0), A, B, o) - petalAt(q - vec2(0.04, 0.0), A, B, o); along = petalAt(q + vec2(0.0, 0.02), A, B, o) - petalAt(q - vec2(0.0, 0.02), A, B, o); n = normalize(cross(along, across)); float puff = K[A.w > 0.5 ? 11 : 5].w * min(o, 1.0); if (puff > 0.0) n = normalize(mix(n, normalize(c + vec3(0.0, 0.0, 0.25)), puff)); across = normalize(across); along = normalize(along); }
`;
/** The stem: from the root up, and into the back of the flower. */
const STEM = /* glsl */`
vec3 stemAt(int i, float t, out vec3 way) { mat4 m = F[i]; float s = length(m[2].xyz); vec3 ax = m[2].xyz / s, a = R[i].xyz, d = m[3].xyz - ax * s * 0.05, up = vec3(0.0, 1.0, 0.0); float h = distance(a, d); vec3 b = a + up * h * 0.42 + vec3(H[i].x, 0.0, H[i].y), c = d - ax * h * 0.36; float q = 1.0 - t; way = normalize(3.0 * q * q * (b - a) + 6.0 * q * t * (c - b) + 3.0 * t * t * (d - c)); return q * q * q * a + 3.0 * q * q * t * b + 3.0 * q * t * t * c + t * t * t * d; }
`;
const VARY = 'varying vec3 vTex; varying vec3 vTone; varying vec4 vLook; varying float vHigh; varying vec4 vRim; varying float vMark;';
const HEAD = {
  petal: `attribute vec4 pa; attribute vec4 pb; attribute float who; ${VARY}\n${PETAL}`,
  dew: `attribute vec4 pa; attribute vec4 pb; attribute vec4 pd; attribute float who; ${VARY}\n${PETAL}`,
  body: `attribute vec4 pin; attribute vec3 tex; attribute vec2 thin; attribute float who; ${VARY}\n${PETAL}\n${STEM}`,
};
/** What stands in place of a corner's own place and normal. */
const MAKE = {
  petal: /* glsl */`vec3 objectNormal, transformed0; { int i = int(who + 0.5); vec3 p, a, b, n; float o = ownOpen(pa, pb, G[i]); petalFrame(position.xy, pa, pb, o, p, a, b, n); transformed0 = (F[i] * vec4(p, 1.0)).xyz; objectNormal = normalize(mat3(F[i]) * n);
    vec4 S = K[pa.w > 0.5 ? 8 : 2]; vRim = vec4(position.xy, 1.0 - pa.w, pa.z); vMark = marked(1.0); vTex = vec3(0.5 + 0.5 * position.x * widthAt(S, position.y) * 0.97, position.y * 0.97 + 0.01, pb.w); vTone = pa.w > 0.5 ? mix(vec3(1.75, 1.62, 1.15), vec3(1.15), min(o, 1.0)) : H[i].z * vec3(1.0) + vec3(0.0, H[i].w, 0.0); float deep = K[pa.w > 0.5 ? 11 : 5].w > 0.3 ? mix(0.10, 1.0, easy((position.y - 0.46) / 0.46)) : mix(0.30, 1.0, easy(position.y / 0.55)); deep = mix(deep, 1.0, 0.65 * (1.0 - min(o, 1.0)) ); vLook = vec4(deep, K[pa.w > 0.5 ? 11 : 5].z, 1.0 - pa.w, G[i].y); if (abs(who - skip) < 0.5) transformed0 = vec3(0.0, -60.0, 0.0); }`,
  dew: /* glsl */`vec3 objectNormal, transformed0; { int i = int(who + 0.5); vec3 p, a, b, n; float o = ownOpen(pa, pb, G[i]), big = pd.z * G[i].z; petalFrame(pd.xy, pa, pb, o, p, a, b, n); vec3 q = b * position.x + a * position.y + n * position.z * 0.8; transformed0 = (F[i] * vec4(p + q * big + n * 0.004, 1.0)).xyz; objectNormal = normalize(mat3(F[i]) * (b * normal.x + a * normal.y + n * normal.z / 0.8)); vRim = vec4(0.0); vMark = 0.0; vTex = vec3(position.xy, -1.0); vTone = vec3(1.0); vLook = vec4(1.0, 0.0, 0.0, G[i].y); }`,
  body: /* glsl */`vec3 objectNormal, transformed0; { int i = int(who + 0.5); vec3 way; vRim = vec4(0.0); vMark = pin.w > 0.5 && pin.w < 1.5 ? marked(1.0) : min(0.0, marked(0.0)); vTex = tex; vTone = color; vLook = vec4(1.0, thin.x, 0.0, 0.35 * G[i].y);
    if (pin.w < 0.5) { vec3 p = stemAt(i, position.x, way), n = normalize(cross(way, vec3(0.31, 0.05, 0.95))), b = cross(way, n); vec3 d = n * cos(position.y) + b * sin(position.y); float r = R[i].w * position.z; transformed0 = p + d * r; objectNormal = d; }
    else if (pin.w < 1.5) { float o = easy(G[i].x); vec3 p = position * mix(0.45, 1.0, o); transformed0 = (F[i] * vec4(p, 1.0)).xyz; objectNormal = normalize(mat3(F[i]) * normal); vLook.w = G[i].y; }
    else { vec3 p = stemAt(i, pin.x, way), out1 = vec3(sin(pin.y), 0.0, cos(pin.y)), side = vec3(cos(pin.y), 0.0, -sin(pin.y)); float s = pin.z * min(distance(R[i].xyz, F[i][3].xyz), 0.47); /* a stem that stretches keeps its leaves as they are */ vec3 q = position; q.y += 0.05 * sin(beat * 1.7 + pin.y * 3.0 + R[i].x * 9.0) * q.z * q.z * wind; transformed0 = p + (side * q.x + vec3(0.0, 1.0, 0.0) * q.y + out1 * q.z) * s; objectNormal = normalize(side * normal.x + vec3(0.0, 1.0, 0.0) * normal.y + out1 * normal.z); } if (abs(who - skip) < 0.5) transformed0 = vec3(0.0, -60.0, 0.0); }`,
};
/** Under the low sun: how much of it reaches this height (`dawn`: the height down to which it shines now). */
export const DAWN = 'float sunny = smoothstep(dawn - 0.16, dawn + 0.34, vHigh); reflectedLight.directDiffuse *= sunny; reflectedLight.directSpecular *= sunny;';

/** The outline of a petal's tip may be cut out of a wide end, finer than its corners: `rim` is its height over `u` (-1 to 1). */
/** The stuff of petals, of stems with their leaves and hearts, or of dew. `own`: { K, F, G, R, H } as uniforms. */
export function flowerStuff(what, own, sheet, light = false, rim = '', white = null) {
  const dew = what === 'dew', m = new THREE.MeshStandardMaterial({ roughness: dew ? 0.06 : 0.62, metalness: 0, envMapIntensity: dew ? 1.6 : 0.4, side: dew ? THREE.FrontSide : THREE.DoubleSide, vertexColors: what === 'body', transparent: dew, depthWrite: !dew, shadowSide: THREE.DoubleSide, alphaToCoverage: Boolean(rim) });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, U, { sheet: { value: sheet } });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\nuniform float beat; uniform float wind; ${HEAD[what]}`], ['#include <beginnormal_vertex>', MAKE[what]], ['#include <begin_vertex>', 'vec3 transformed = transformed0; vHigh = transformed.y;']]);
    s.fragmentShader = patch(s.fragmentShader, [
      ['#include <common>', `#include <common>\n${VARY} uniform sampler2D sheet; uniform float dawn; uniform vec3 sunHue; float own1High; float vein1;
/** The picture of this petal at q, never beyond its own cell. */
vec4 readAt(vec2 q) { vec2 e = clamp(fwidth(vTex.xy) * 0.8 + 0.004, 0.0, 0.3), c = clamp(q, e, 1.0 - e); float n = floor(vTex.z + 0.5); return texture2D(sheet, vec2((mod(n, 4.0) + c.x) * 0.25, (n < 3.5 ? 0.5 : 0.0) + 0.5 * c.y)); }`],
      ['#include <color_fragment>', dew ? 'own1High = 0.0; vein1 = 0.0;' : /* glsl */`{ vec3 own1 = vTone; own1High = 0.0; if (vTex.z > -0.5) { vec4 t = readAt(vTex.xy); own1 *= t.rgb${white ? ` * mix(vec3(1.0), vec3(${white.map((v) => v.toFixed(2)).join()}), step(vTex.z, 3.5))` : ''}; own1High = t.a * 2.0 - 1.0; }
        if (!gl_FrontFacing) own1 = mix(own1, vec3(dot(own1, vec3(0.33, 0.5, 0.17))) * 1.15 + own1 * 0.3, 0.22 * vLook.z); vein1 = smoothstep(0.75, 0.35, own1High); own1 = max(mix(vec3(dot(own1, vec3(0.3, 0.55, 0.15))), own1, 1.0 + 0.24 * vLook.z) * (1.0 - 0.12 * vLook.z), vec3(0.0)); diffuseColor.rgb = own1; ${rim ? `if (vRim.z > 0.5) { float u = vRim.x, r7 = vRim.w * 6.2832, h = ${rim} - vRim.y, e = clamp(h / max(fwidth(h), 1e-5) + 0.5, 0.0, 1.0); if (e < 0.02) discard; diffuseColor.a = e; }` : ''} }`],
      ...(dew ? [] : [['#include <normal_fragment_maps>', /* glsl */`{ vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection, tall = ${light ? '0.0' : '0.0042'}; vec2 dh = vTex.z > -0.5 ? vec2(readAt(vTex.xy + dFdx(vTex.xy)).a * 2.0 - 1.0 - own1High, readAt(vTex.xy + dFdy(vTex.xy)).a * 2.0 - 1.0 - own1High) * tall : vec2(0.0); vec3 bent = abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2); float l = length(bent); if (l > 1e-9) normal = normalize(mix(normal, bent / l, 0.85)); }`]]),
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>\n${DAWN}\n${dew ? '' : '{ float deep = max(vLook.x, 0.0); vec3 c = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(0.35)); reflectedLight.indirectDiffuse *= mix(c * 0.55, vec3(1.0), deep) * mix(0.55, 1.0, deep); reflectedLight.directDiffuse *= mix(0.5, 1.0, deep); reflectedLight.directSpecular *= 0.22; reflectedLight.indirectSpecular *= deep * 0.5; }'}`],
      ['#include <opaque_fragment>', dew ? /* glsl */`{ float f = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); vec3 L = directionalLights[0].direction; float under = clamp(0.5 - 0.5 * dot(normal, L), 0.0, 1.0); /* a drop gathers the light on the side away from the sun, and is dark at the side of the sun */ float lamp = pow(under, 2.5) * (1.0 - 0.4 * f); outgoingLight = totalSpecular * 1.2 + directionalLights[0].color * RECIPROCAL_PI * 0.75 * lamp * smoothstep(dawn - 0.2, dawn + 0.3, vHigh); diffuseColor.a = clamp(0.10 + 0.5 * pow(f, 2.2) + 0.55 * lamp + dot(totalSpecular, vec3(0.6)), 0.0, 0.95); outgoingLight = mix(vec3(0.02, 0.05, 0.03), outgoingLight / max(diffuseColor.a, 0.1), 0.86); }\n#include <opaque_fragment>`
        : /* glsl */`{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); vec3 own1 = diffuseColor.rgb;
  #if NUM_DIR_LIGHTS > 0
  { vec3 L = directionalLights[0].direction, hue = directionalLights[0].color * RECIPROCAL_PI; float back = clamp(-dot(normal, L), 0.0, 1.0), look = clamp(-dot(geometryViewDir, L), 0.0, 1.0); /* the sun comes through what is thin, deeper in colour; the veins stand dark in it */ outgoingLight += own1 * (0.45 + 0.9 * own1) * hue * vLook.y * (0.18 + 0.95 * back + 1.1 * back * look * look) * (1.0 - 0.42 * vein1) * mix(0.4, 1.0, vLook.x) * sunny; outgoingLight += (own1 * 0.7 + 0.03) * hue * pow(away, 4.0) * 0.22 * clamp(0.4 + dot(normal, L), 0.0, 1.0) * sunny * vLook.x; }
  #endif
  outgoingLight += own1 * 0.10 * away * away * vLook.x; { /* in full sun a petal keeps its deep colour, and white never burns: what is over 0.9 is held back */ float top = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b), over = max(0.0, top - 0.90); outgoingLight *= (min(top, 0.90) + over / (1.0 + 1.0 * over)) / max(top, 1e-4); } outgoingLight += own1 * vec3(1.0, 0.86, 0.6) * vLook.w; }\n#include <opaque_fragment>`],
      ['#include <dithering_fragment>', '#include <dithering_fragment>\nif (vMark < -0.5) discard; if (vMark > 0.5) gl_FragColor = vec4(mod(vMark, 2.0), mod(floor(vMark / 2.0), 2.0), floor(vMark / 4.0), 1.0);'],
    ]);
  }; m.customProgramCacheKey = () => `ghati-${what}${light ? '-l' : ''}${rim}${white ?? ''}`; return m;
}
/** The same corners for the shadow. */
export function flowerShade(what, own) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, own, U); s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\nuniform float beat; uniform float wind; ${what === 'body' ? 'attribute vec3 color; ' : ''}${HEAD[what]}`], ['#include <begin_vertex>', `${MAKE[what]}\nvec3 transformed = transformed0;`]]); }; m.customProgramCacheKey = () => `ghati-${what}-shade`; return m; }

/* ------------------------------------------------- the same petal, here -- */

export const ownOpen = (K, [turn, , , set, , , late], open, round = 0) => { const k = set ? 0 : round, s = mix(K[set ? 10 : 4][3], 5, k), f = 0.25 - turn / (Math.PI * 2), l = mix(late, f - Math.floor(f), k); return smooth(open * (1 + s) - l * s) + Math.max(0, open - 1); };
const widthAt = (S, v) => mix(S[0], 1, smooth(v / S[1])) * (v > S[1] && S[1] < 0.99 ? Math.max(0, 1 - ((v - S[1]) / (1 - S[1])) ** S[2]) ** (1 / 2.2) : 1);
/** A place on a petal, in the flower's own room. */
export function petalAt(K, [u, v], [turn, layer, own, set], [long, wide], o) {
  const k = set ? 6 : 0, [C, O, S, E, M, Q] = K.slice(k, k + 6), up = 1 - M[2] * layer, q = Math.min(o, 1), a0 = mix(C[0], O[0] * up, o); let a1 = mix(C[1], O[1] * mix(up, 1, 0.4), o); if (Math.abs(a1) < 1e-3) a1 = 1e-3;
  const L = long * mix(Q[0], 1, q) * (1 - Q[1] * (1 - u * u) * v * v), w = wide * widthAt(S, v) * mix(C[3], O[3], q), a = a0 + a1 * v, r = (L * (Math.cos(a0) - Math.cos(a))) / a1, z = (L * (Math.sin(a) - Math.sin(a0))) / a1, s = u * w, kap = mix(C[2], O[2], q) + 1e-3, x = Math.sin(kap * s) / kap;
  let d = (1 - Math.cos(kap * s)) / kap + M[0] * s * v * mix(0.22, 0.7, q); d += q * L * (E[0] * u * Math.abs(u) * v ** 1.5 * Math.sin(E[1] * v * 6.2832 + own * 21 + u * 1.7) + E[2] * v ** 4 * Math.sin(E[3] * u + own * 33));
  const m0 = S[3] + r - Math.cos(a) * d, m1 = z + Math.sin(a) * d, t = turn + M[1] * (1 - q) * v; return [Math.cos(t) * m0 - Math.sin(t) * x, Math.sin(t) * m0 + Math.cos(t) * x, m1];
}
void clamp01;
