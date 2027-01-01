/**
 * What mirrors the kitchen: brass and the skin of an aubergine. The photograph
 * itself stands in it, bent as the thing is bent, so that one sees the window with
 * its bars on every round side.
 */
import { LOOKUP, photographs } from './chauka-place.js';
import { CLAY, HEAD, wired } from './chauka-spud.js';

const MIRROR = `vec3 mirrorOf(vec3 n, vec3 v, float blur) { vec3 d = reflect(-v, n); d = (vec4(d, 0.0) * viewMatrix).xyz; vec2 at = roomAt(d); vec3 c = vec3(0.0); for (int i = 0; i < 4; i += 1) c += unfilm(texture2D(room, at + (vec2(float(i & 1), float(i >> 1)) - 0.5) * blur).rgb); return c * 0.25; }`;

/** An aubergine: nearly black violet, wet with light, a little red where it is thin; fine pale streaks, and a bloom that takes the shine away in spots. */
export function violetStuff(u) {
  const all = { ...u, room: { value: photographs().room } }, m = wired(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), all, 'chauka-violet', `
  float a = atan(p.x, p.z), h = p.y / size.x; vec2 q = vec2(a * 2.2, h * 0.35); vec3 g = texture2D(pores, vec2(a * 0.95, h * 0.22)).rgb; float fine = texture2D(pores, vec2(p.x + p.z * 0.6, p.y) * 5.0).b;
  vec3 c = mix(vec3(0.036, 0.007, 0.042), vec3(0.064, 0.012, 0.062), smoothstep(0.45, 0.8, g.b)); c = mix(c, vec3(0.12, 0.034, 0.095), smoothstep(0.55, 0.98, h) * 0.5); c = mix(c, vec3(0.13, 0.03, 0.085), 0.5 * smoothstep(-0.7, -1.0, h));
  still0 = 0.0; ${CLAY}
  float fm = front * hump(vec2(p.x, p.y - eye.y + eye.z * 1.0), vec2(eye.x + eye.z * 1.5, eye.z * 2.9)); c = mix(c, vec3(0.105, 0.032, 0.112), 0.62 * fm);
  float ck = hump(vec2(abs(p.x) - eye2.y, p.y - eye2.z), eye.zz * vec2(0.95, 0.7)); c = mix(c, vec3(0.26, 0.05, 0.13), front * 0.24 * ck * blush); c = mix(c, vec3(0.135, 0.046, 0.142), 0.5 * front * hump(vec2(abs(p.x) - eye.x, p.y - eye.y), eye.zz * 1.05));
  c *= mix(vec3(1.0), vec3(0.45), clamp(hollow, 0.0, 0.9) * front); bend *= 0.5; dusty = max(smoothstep(0.62, 0.8, fine) * 0.3, 0.93 * smoothstep(0.12, 0.62, fm));
  shut0 = 1.0 - 0.45 * smoothstep(-0.35, -1.0, h); if (!bare) { c = mix(c, vOwn.rgb, clamp((vOwn.a - 1.0) * 2.5, 0.0, 0.92)); wetness = smoothstep(1.36, 1.46, vOwn.a); }
  diffuseColor.rgb = c;`, 'mix(0.34 + 0.3 * dusty, 0.3, wetness)', 'vec3(0.62, 0.3, 0.62) * 0.55', 'vec3(0.5, 0.1, 0.3)');
  const was = m.onBeforeCompile; m.onBeforeCompile = (s) => { was(s); s.fragmentShader = s.fragmentShader.replace(HEAD, `${HEAD}\n${LOOKUP}\n${MIRROR}`).replace('#include <opaque_fragment>', `{ vec3 v = normalize(vViewPosition), n = normal; float f = 0.045 + 0.95 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0); outgoingLight += mirrorOf(n, v, 0.004) * f * 1.5 * (1.0 - dusty) * shut0 * (1.0 - wetness); }\n#include <opaque_fragment>`); }; return m;
}

/** Brass that has been scoured with ash for many years: bright, with fine rings and a little brown in its hollows. */
export function brassStuff() {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0, vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), u = { room: { value: photographs().room }, glow: { value: 0 }, stone: { value: photographs().stone } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp float; varying vec3 vOn; uniform sampler2D stone; uniform float glow; ${LOOKUP}\n${MIRROR}`)
      .replace('#include <opaque_fragment>', `{ float a = atan(vOn.x, vOn.z); vec4 g = texture2D(stone, vec2(a * 0.8, vOn.y * 1.6)); vec3 v = normalize(vViewPosition), n = normalize(normal + vec3(0.0, 1.0, 0.0) * 0.018 * sin(vOn.y * 900.0) + (g.rgb - 0.3) * 0.05); float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0), old = smoothstep(0.62, 0.3, g.a) * 0.35; vec3 tone = mix(vec3(1.0, 0.455, 0.085), vec3(0.6, 0.235, 0.045), old) * vColor;
  // The green wall in it would make it pale and yellow-green: brass takes most of a colour out of what it mirrors and gives its own.
  vec3 seen = mirrorOf(n, v, 0.012 + 0.02 * old); float grey = dot(seen, vec3(0.3, 0.55, 0.15)); seen = mix(vec3(grey), seen, 0.25) * mix(0.36, 1.35, smoothstep(0.12, 1.1, grey)); float shade = NUMSUN; outgoingLight = mix(tone, vec3(1.0, 0.8, 0.5), f * 0.8) * (seen * 3.0 + vec3(0.03, 0.02, 0.01)) + tone * (shade + 0.02 + 0.16 * glow); }\n#include <opaque_fragment>`.replace('NUMSUN', '0.36 * dot(reflectedLight.directDiffuse, vec3(0.333)) + 0.02'));
  }; m.customProgramCacheKey = () => 'chauka-brass'; m.userData.glow = u.glow; return m;
}
