/**
 * The ten handprints of "Skip counting" (osara.js): wet paint on the white wall. (chhaap: print.) Each is one sheet close on the wall, all drawn at once; the picture is
 * osara_chhaap.webp (tools/build/osara-chhaap.js): how thick the paint lies, which finger, how high, where. A print dries slowly, its drips run while it is wet, its fingers light one after another. Registers nothing.
 */
import { patch, picture, quiet } from './osara-stuff.js';

export const PAINT = ['#d8372a', '#f0a51e', '#2f6fc0', '#3f9a48', '#8a4fb0', '#e8702a', '#1f9a96', '#d8488a', '#b8871c', '#4a55b8'];
/** How wide the sheet of a print is, in metres; it is 1.25 times as high. The middle of its palm lies 0.05 of that under its middle. */
export const SHEET = 0.176;
export class Chhaap {
  /** `spots`: ten times [x, y, z] of the middle; `right`: whether it is the print of a right hand. */
  constructor(on, spots, right) {
    const g = new THREE.PlaneGeometry(1, 1.25), n = spots.length, look = new Float32Array(n * 4), live = this.live = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); live.setUsage(THREE.DynamicDrawUsage); spots.forEach((_, i) => { const c = new THREE.Color(PAINT[i]); look.set([c.r, c.g, c.b, (right[i] ? 1 : 0) + 2 * (i % 2)], i * 4); }); g.setAttribute('look', new THREE.InstancedBufferAttribute(look, 4)); g.setAttribute('live', live);
    const m = this.stuff = new THREE.MeshStandardMaterial({ map: picture('osara_chhaap.webp'), transparent: true, roughness: 0.4, envMapIntensity: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }); m.onBeforeCompile = (s) => { s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 look; attribute vec4 live; varying vec4 vLook; varying vec4 vLive; varying vec2 vP;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvLook = look; vLive = live; vP = uv; if (mod(look.w, 2.0) > 0.5) vP.x = 1.0 - vP.x; if (look.w > 1.5) vP.x += 1.0; vP.x *= 0.5;']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec4 vLook; varying vec4 vLive; varying vec2 vP; vec4 paint_;'], ['#include <map_fragment>', `paint_ = texture2D(map, vP); { float y = vP.y, wet = vLive.y; float fall = smoothstep(0.17 - 0.17 * vLive.z - 0.01, 0.17 - 0.17 * vLive.z + 0.01, y); /* the drips come down */ float t = paint_.r; float finger = paint_.g * 5.0; float lit = finger > 0.5 ? smoothstep(finger - 0.55, finger - 0.05, vLive.w) : 0.0; diffuseColor.rgb = vLook.rgb * mix(1.28, 0.74, t); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + vec3(0.30, 0.22, 0.06), 0.62 * lit); diffuseColor.a = paint_.a * vLive.x * fall; if (diffuseColor.a < 0.01) discard; }`],
        ['#include <normal_fragment_maps>', '{ vec2 e = vec2(dFdx(paint_.b), dFdy(paint_.b)); vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, normal), r2 = cross(normal, a); float det = dot(a, r1); vec3 grad = sign(det) * (e.x * r1 + e.y * r2) * 0.0014; normal = normalize(abs(det) * normal - grad); }'], ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.72, 0.26, vLive.y);']]); }; m.customProgramCacheKey = () => 'osara-chhaap';
    this.mesh = quiet(new THREE.InstancedMesh(g, m, n), true); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; const M = new THREE.Matrix4(); spots.forEach(([x, y, z], i) => { M.makeRotationZ([0.05, -0.07, 0.03, -0.04, 0.08, -0.05, 0.04, -0.08, 0.06, -0.03][i]).scale(new THREE.Vector3(SHEET, SHEET, SHEET)).setPosition(x, y, z + 0.004); this.mesh.setMatrixAt(i, M); }); on.add(this.mesh);
  }
  /** `wide`: seen from the yard they are larger, five at each side of the children; `up` times as large. */
  place(wide, up = 1) { const key = `${wide}${up.toFixed(3)}`; if (this.placed === key) return; this.placed = key; this.home ??= Array.from({ length: 10 }, (_, i) => { const m = new THREE.Matrix4(); this.mesh.getMatrixAt(i, m); return m; }); const M = new THREE.Matrix4(), s = 0.33 * up; for (let i = 0; i < 10; i += 1) this.mesh.setMatrixAt(i, wide ? M.makeRotationZ(0.06 * Math.sin(i * 2.3)).scale(new THREE.Vector3(s, s, s)).setPosition((i < 5 ? -1 : 1) * [1.66, 1.27, 0.88, 1.47, 1.08][i < 5 ? i : [2, 1, 0, 4, 3][i - 5]], i % 5 < 3 ? 1.335 : 0.93, -1.392) : this.home[i]); this.mesh.instanceMatrix.needsUpdate = true; }
  get ready() { return this.stuff.map.userData.ready; }
  /** Print `i`: there, wet, how far its drips have run, how many fingers are lit (0 to 5). */
  put(i, here, wet, run, lit) { this.live.setXYZW(i, here, wet, run, lit); this.live.needsUpdate = true; }
  remove() { this.stuff.map.dispose(); this.stuff.dispose(); this.mesh.geometry.dispose(); this.mesh.dispose(); }
}
