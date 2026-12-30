/**
 * The skin of the pond of "मछली जल की रानी है": the surface, and the bright brim
 * where it is cut open before the child.
 *
 * THE SURFACE mirrors the bank, the trees and the sky (`mirror`, a cube drawn from
 * the middle of the pond), more the flatter one looks at it, and lets one look in
 * where one looks down. Small waves run over it, and rings where something has
 * touched it: real ones, that lift the brim too (`waved`). Whoever has the eyes
 * under the line (a small child with a headset) sees it from below.
 */
import { ripples } from './panghat-land.js';
import { sprites, softDot } from './finish-kit.js';
import { FRONT, LEVEL, U, WATER, WAVED, mix, quiet, smooth, some } from './jalrani-stuff.js';

/** The places of the net across and into the depth: close together where one looks at it. */
const across = (near) => { const l = []; for (let x = -2.9; x <= 2.9001; x += near) l.push(x); let s = 0.08; for (let x = 2.9; x < 13;) { x += s; s *= 1.3; l.push(x); l.unshift(-x); } return l; }, wide = across(0.145), brimmed = across(0.08);
const deep = (() => { const l = [FRONT]; let s = 0.04; for (let z = FRONT; z > -13;) { z -= s; s *= 1.25; l.push(z); } return l; })();
const net = (across, rows, at) => { const p = [], index = [], n = across.length; rows.forEach((r) => across.forEach((x) => p.push(...at(x, r)))); for (let j = 0; j < rows.length - 1; j += 1) for (let i = 0; i < n - 1; i += 1) { const a = j * n + i, b = a + n; index.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index); return g; };
const over = { transparent: true, depthWrite: false, fog: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, forceSinglePass: true };

export class Water {
  constructor(set, mirror) {
    const u = { ...U, ...mirror, waves: { value: ripples() } };
    this.top = quiet(new THREE.Mesh(net(wide, deep, (x, z) => [x, LEVEL, z]), new THREE.ShaderMaterial({ ...over, uniforms: u,
      vertexShader: `precision highp float; varying vec3 vAt; ${WAVED}
void main() { vec3 p = position; p.y += waved(p.xz) * smoothstep(9.0, 3.0, -p.z); vec4 w = modelMatrix * vec4(p, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp float; varying vec3 vAt; uniform samplerCube mirror0; uniform samplerCube mirror1; uniform float turnedTo; uniform sampler2D waves; ${WAVED}${WATER}
vec3 seen(vec3 d, float soft) { return min(mix(textureLod(mirror0, d, soft).rgb, textureLod(mirror1, d, soft).rgb, turnedTo), vec3(3.0)); }
void main() {
  vec2 q = vAt.xz - shift.xz; vec3 e = cameraPosition - vAt; float far = length(e); e /= far; vec2 p = q / 1.25; vec4 a = texture2D(waves, p + beat * vec2(0.021, 0.03)), b = texture2D(waves, p.yx * 1.7 + 0.31 - beat * vec2(0.026, 0.017)), c = texture2D(waves, p * 4.1 - beat * vec2(0.05, 0.03));
  vec2 l = ((a.rg - 0.5) * 1.4 + (b.gr - 0.5) + (c.ba - 0.5) * 0.22) * 0.05; { float h = waved(q), d = 0.012; l += vec2(waved(q + vec2(d, 0.0)) - h, waved(q + vec2(0.0, d)) - h) / d * 0.8 * smoothstep(7.0, 2.0, far); }
  vec3 n = normalize(vec3(-l.x, 1.0, -l.y)); float under = step(cameraPosition.y, vAt.y); float up = abs(dot(e, n));
  if (under > 0.5) { vec3 hue = pondHue(-e); float w = texture2D(net, q * 0.9 + l * 2.0 + beat * 0.02).r; gl_FragColor = vec4(hue * (1.15 + 1.5 * w) + skyHue * 0.18 * smoothstep(0.35, 0.9, up), 0.94); }
  else {
    float F = clamp(0.03 + 0.97 * pow(1.0 - max(0.02, up), 4.2), 0.0, 1.0); vec3 r = reflect(-e, n); r.y = abs(r.y) + 0.02; vec3 sky = seen(r, 2.4);
    // The sun breaks on the ripples: single points that come and go.
    vec2 g = q * vec2(17.0, 11.0) + l * 9.0, cell = floor(g); float who = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5), blink = pow(0.5 + 0.5 * sin(beat * (1.6 + 4.0 * who) + who * 60.0), 11.0); vec2 o = fract(g) - 0.5 - 0.5 * (vec2(who, fract(who * 7.3)) - 0.5); float dot0 = exp(-dot(o, o) * 26.0) * step(0.8, who) * blink * smoothstep(12.0, 3.0, far);
    vec3 own = pondHue(normalize(vec3(-e.x, -abs(e.y) - 0.25, -e.z))); float hide = 0.5 + 0.3 * smoothstep(2.0, 7.0, far);
    vec3 col = sky * F * vec3(0.95, 1.0, 1.0) + own * hide * (1.0 - F) + sunHue * 2.6 * dot0;
    // The great lamp lies on the water as a long, broken, golden light.
    { vec2 d = q - flame.xz + l * vec2(5.0, 2.0); float run = exp(-d.x * d.x * 60.0) * exp(-abs(d.y) * 2.6), pool = exp(-dot(d, d) * 5.0); col += flame.w * vec3(1.0, 0.56, 0.17) * (0.6 * run + 0.18 * pool); }
    gl_FragColor = vec4(col, mix(hide, 1.0, F)); }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` })));
    this.top.renderOrder = 2; this.top.frustumCulled = false;
    // The brim: down from the line, so far.
    const rows = [0, 0.16], brim = net(brimmed, rows, (x, d) => [x, -d, FRONT + 0.001]);
    this.brim = quiet(new THREE.Mesh(brim, new THREE.ShaderMaterial({ ...over, uniforms: U,
      vertexShader: `precision highp float; varying vec3 vAt; varying float vDown; ${WAVED}
void main() { vec3 p = position; vDown = -p.y; p.y = level - shift.y + 0.0035 - vDown + waved(p.xz) * (1.0 - vDown / 0.16 * 0.7); vec4 w = modelMatrix * vec4(p, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp float; varying vec3 vAt; varying float vDown; ${WAVED}${WATER}
void main() { float x = vAt.x - shift.x, own = texture2D(net, vec2(x * 0.33 + beat * 0.012, 0.4)).g + 0.6 * texture2D(net, vec2(x * 0.9 - beat * 0.02, 0.1)).r, thick = 0.0042 + 0.004 * own, d = vDown;
  float line = smoothstep(0.0, 0.0012, d) * smoothstep(thick + 0.0022, thick, d), dark = smoothstep(thick, thick + 0.002, d) * exp(-max(0.0, d - thick) / 0.0085), glow = smoothstep(thick, thick + 0.012, d) * exp(-d / 0.034);
  float run = texture2D(net, vec2(x * 1.3 + beat * 0.018, d * 2.2 - beat * 0.01)).r; vec3 light = (skyHue * 0.75 + sunHue * 0.5);
  vec3 col = light * line * (0.5 + 0.6 * own) + litHue * sunHue * glow * (0.05 + 0.3 * run); float alpha = clamp(line * 0.86 + dark * 0.42 + glow * 0.12, 0.0, 1.0); col += deepHue * dark * 0.42; { float fx = x - flame.x; col += flame.w * vec3(1.0, 0.55, 0.17) * (line * 0.7 + glow * 0.22) * exp(-fx * fx * 7.0); } gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` })));
    this.brim.renderOrder = 6; this.brim.frustumCulled = false;
    this.motes = sprites(120, softDot(32), { order: 3, glow: 0.6 }); set.add(this.top, this.brim, this.motes.mesh);
  }

  /** Small things that drift in the light under water. */
  show(clock) {
    const { motes } = this; motes.begin(); for (let n = 0; n < 110; n += 1) { const s = some(n, 3), x = -2.7 + 5.6 * ((some(n, 1) + clock * 0.0022 * (0.4 + s)) % 1), y = LEVEL - 0.05 - 0.8 * ((some(n, 2) + clock * 0.004 * (some(n, 5) - 0.5) + 1) % 1), z = FRONT - 0.05 - 1.6 * some(n, 4), w = 0.004 + 0.008 * s * s; motes.add(x + 0.05 * Math.sin(clock * 0.4 + n), y + 0.03 * Math.sin(clock * 0.31 + n * 2), z, w, w, '#e9fbe6', mix(0.18, 0.6, smooth(0.5 + 0.5 * Math.sin(clock * 0.7 + n * 1.7)))); } motes.end();
  }

  remove() { for (const m of [this.top, this.brim]) { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } this.motes.mesh.removeFromParent(); this.motes.dispose(); }
}
