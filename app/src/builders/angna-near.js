/**
 * What is close to the child who watches: the bamboo pole of the shade under which one sits, with
 * strings of marigolds and white tuberoses that hang from it to the left and to the right, as on
 * every day of a feast. They frame the picture and stand before everything else, so the yard gets
 * its depth. And leaves of the neem that fall now and then.
 *
 * The flowers are painted petal by petal (textures/angna_genda.webp, tools/build/angna-genda.js),
 * each on its own small card and none quite as large as the next, lit as round things by the lamp
 * from the left and by the moon from behind; now and then two mango leaves hang between them.
 */
import { finished } from './finish-kit.js';
import { groundMap } from '../scene/ground-material.js';
import { place } from './terrain.js';
import { TAU, U, clamp01, mix, quiet, smooth, some } from './angna-stuff.js';

const Z = -1.38, POLE = 3.02, EDGE = 0.1, ORANGE = '#ff8a14', YELLOW = '#ffc21c', WHITE = '#fff3dc', DEEP = '#e2561a', LEAF = '#b9d99a';

export class Near {
  constructor(root) {
    const P = [], UV = [], T = [], OWN = [], C2 = [], I = [], c = new THREE.Color(); let n = 0;
    const card = (x, y, z, size, k, a, color, hang) => { const f = P.length / 3, co = Math.cos(a), si = Math.sin(a); c.set(color); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + ((u * co - v * si) * size) / 2, y + ((u * si + v * co) * size) / 2, z); UV.push((k + (u + 1) / 2) / 5, (v + 1) / 2); T.push(c.r, c.g, c.b); C2.push(u, v); OWN.push(hang, some(n, 823) * TAU, co, si); } I.push(f, f + 1, f + 2, f, f + 2, f + 3); n += 1; };
    const flower = (x, y, z, size, color, hang) => card(x, y, z + 0.004 * (n % 3), size, Math.floor(some(n, 821) * 4) % 4, (some(n, 822) - 0.5) * 5, color, hang);
    /** One string from (x, y) down, `long` metres: sixes of one colour and a white one between; the last flower is great and dark. */
    const string = (x, long, first, late) => { let down = 0.03; for (let i = first; down < long; i += 1) { const run = i % 14, white = run % 7 === 6, size = EDGE * (white ? 0.8 : mix(0.86, 1.2, some(i + x, 824))); down += size * 0.36; if (white) card(x, POLE - down - 0.055, Z + 0.012 * late - 0.006, 0.15, 4, (some(i, 825) - 0.5) * 0.3, LEAF, down); flower(x + 0.014 * (some(i + x, 826) - 0.5), POLE - down, Z + 0.012 * late, size, white ? WHITE : run < 7 ? ORANGE : YELLOW, down); down += size * 0.36; } flower(x, POLE - down - 0.035, Z + 0.012 * late, EDGE * 1.5, DEEP, down); };
    for (const s of [-1, 1]) { string(s * 1.74, s < 0 ? 1.12 : 0.84, s < 0 ? 2 : 9, 1); string(s * 1.905, s < 0 ? 1.72 : 1.42, s < 0 ? 7 : 3, 2);
      // A bow from the pole to the middle, out of sight on a screen; who looks up in a headset sees it.
      for (let i = 0; i < 26; i += 1) { const k = i / 25, x = s * mix(1.6, 0.1, k); flower(x, POLE - 0.06 - 0.2 * 4 * k * (1 - k), Z - 0.01, EDGE, i % 6 === 5 ? WHITE : Math.floor(i / 6) % 2 ? YELLOW : ORANGE, 0.05); } }
    const g = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', P, 3], ['uv', UV, 2], ['tint', T, 3], ['own', OWN, 4], ['round', C2, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(I);
    this.map = groundMap('angna_genda.webp', 1, THREE.SRGBColorSpace); this.map.wrapS = this.map.wrapT = THREE.ClampToEdgeWrapping;
    this.flowers = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { map: { value: this.map }, beat: U.beat, wind: U.wind }, vertexShader: `attribute vec3 tint; attribute vec4 own; attribute vec2 round; varying vec2 vAt; varying vec2 vRound; varying vec3 vTint; uniform float beat; uniform float wind;
void main() { vAt = uv; vTint = tint; vec2 q = round * 1.12; vRound = vec2(q.x * own.z - q.y * own.w, q.x * own.w + q.y * own.z); vec3 p = position; float h = own.x; p.x += (0.018 * sin(beat * 0.9 + p.x * 3.0) + 0.007 * sin(beat * 2.1 - h * 3.0 + p.x * 5.0)) * h * (0.5 + 1.4 * wind); p.z += 0.012 * sin(beat * 0.7 + p.x * 4.0) * h; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`, fragmentShader: `uniform sampler2D map; varying vec2 vAt; varying vec2 vRound; varying vec3 vTint;
void main() { vec4 a = texture2D(map, vAt); if (a.a < 0.45) discard; float l = dot(a.rgb, vec3(0.4, 0.5, 0.1)), r = min(1.0, length(vRound)); vec3 n = vec3(vRound, sqrt(1.0 - r * r)); float lamp = clamp(dot(n, normalize(vec3(-0.35, 0.1, 0.9))), 0.0, 1.0), rim = pow(clamp(dot(n, normalize(vec3(0.35, 0.8, -0.3))), 0.0, 1.0), 2.5) * smoothstep(0.45, 1.0, r);
  vec3 c = vTint * mix(vec3(0.62, 0.24, 0.12), vec3(1.0), smoothstep(0.02, 0.32, l)) * (0.22 + 2.2 * l); c *= mix(vec3(0.2, 0.17, 0.27), vec3(0.92, 0.8, 0.68), lamp); c += vec3(0.42, 0.55, 0.85) * rim * (0.2 + l) * 0.6; gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}` }))); root.add(this.flowers);
    // The pole and its two posts, and the cord that ties them.
    const parts = [{ geometry: new THREE.CylinderGeometry(0.03, 0.034, 6.7, 9, 6).rotateZ(Math.PI / 2), matrix: place(0, POLE, Z - 0.02), color: '#b98d4f', kind: 'wood', shade: [0.7, 1.1] }]; for (const s of [-1, 1]) { parts.push({ geometry: new THREE.CylinderGeometry(0.034, 0.04, 3.2, 9, 3), matrix: place(s * 3.15, 1.58, Z - 0.08), color: '#a87d44', kind: 'wood', shade: [0.55, 1.1] }, { geometry: new THREE.TorusGeometry(0.052, 0.014, 5, 9), matrix: place(s * 3.15, POLE - 0.02, Z - 0.05, { rx: Math.PI / 2, sy: 1 }), color: '#8d6a3a', kind: 'wood' }); for (let i = 0; i < 3; i += 1) parts.push({ geometry: new THREE.TorusGeometry(0.0325, 0.005, 4, 9), matrix: place(s * (0.45 + i * 0.8), POLE, Z - 0.02, { ry: Math.PI / 2 }), color: '#8a6535', kind: 'wood' }); }
    this.pole = finished(parts, { casts: false, takes: false }); root.add(this.pole);
  }
  dispose() { this.flowers.material.dispose(); this.flowers.geometry.dispose(); this.map.dispose(); }
}

/** Leaves of the neem: two are always on their way down, slowly; a touch on the tree shakes off fourteen more. */
export class Leaves {
  constructor(set) {
    // One leaflet: long, narrow, bent like a sickle, folded along its rib.
    const g = new THREE.BufferGeometry(), p = [], I = []; for (let i = 0; i <= 5; i += 1) { const k = i / 5, w = 0.17 * Math.sin(Math.PI * Math.min(1, k * 0.92 + 0.05)) ** 0.8 * (i === 5 ? 0 : 1), b = 0.16 * k * k; p.push(b - w, k - 0.5, 0.05 * w * 6, b, k - 0.5, 0, b + w, k - 0.5, 0.05 * w * 6); if (i < 5) for (const q of [0, 1]) { const a = i * 3 + q; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals();
    this.mesh = quiet(new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#8fb878', roughness: 0.6, side: THREE.DoubleSide, emissive: '#23402f', emissiveIntensity: 0.55 }), 18)); this.mesh.material.userData.leafFinished = true; this.o = new THREE.Object3D(); set.add(this.mesh);
  }
  /** `f`: when the tree was touched, or null. */
  show(clock, f) {
    let n = 0; const { o, mesh } = this, fall = (s, i, from = 3.1, size = 1) => { const y = from - 0.5 * s - 0.1 * Math.sin(s * 2.2 + i), lies = y < 0.02, u = Math.min(s, (from - 0.02) / 0.5); if (s < 0 || y < -0.5) return; const x = mix(1.1, 3.9, some(i, 831)) - 0.09 * u + 0.17 * Math.sin(u * 2.2 + i), z = mix(-4.1, -2.9, some(i, 832)) + 0.12 * Math.cos(u * 1.7 + i); o.position.set(x, Math.max(0.02, y), z); o.rotation.set(lies ? -1.5 : 0.8 * Math.sin(u * 2.9 + i), u * 1.4 + i, lies ? i : 1.1 * Math.sin(u * 2.2 + i * 2)); o.scale.setScalar(0.105 * size * smooth(s * 5) * (1 - smooth((-0.12 - y) / 0.35)) + 0.0001); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); n += 1; };
    for (const i of [0, 1, 2]) { const long = 9.5 + 1.7 * i, k = clock / long + i * 0.37; fall((k - Math.floor(k)) * long, i + 7 * Math.floor(k)); }
    if (f?.odd) for (let i = 0; i < 14; i += 1) fall(f.s * 1.5 - i * 0.05, i + 40 + 20 * f.n, mix(2.5, 3.5, some(i, 833)), clamp01((2.6 - f.s) / 0.4)); mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.mesh.dispose(); }
}
