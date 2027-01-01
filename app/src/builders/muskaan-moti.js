/**
 * Moti, the little tooth of "Our teeth" (muskaan.js): a crown of glazed porcelain on two short roots, with the eyes, lids and mouth that the people have. (moti: pearl.)
 *
 * The shape and all its face can do: tools/build/muskaan-form.js (`tooth`), muskaan-heads.js. `sticky` lets syrup of toffees run down its crown, `grey` lets a dull spot come, `foam` wraps it
 * in foam, `gleam` lets it shine. It has no arms: it nods, droops, hops and turns. Registers nothing.
 */
import { Aankhen } from './muskaan-aankh.js';
import { Chehra } from './muskaan-chehra.js';
import { clamp01, patch, shady } from './muskaan-stuff.js';

export class Moti {
  constructor(on, shared) {
    this.group = new THREE.Group(); this.group.name = 'muskaan-moti'; on.add(this.group); this.body = new THREE.Group(); this.group.add(this.body); this.face = new Chehra(this.body, 'moti'); this.u = { sticky: { value: 0 }, grey: { value: 0 }, gleam: { value: 0 }, polish: { value: 0 } };
    const m = this.face.stuff, was = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, { sticky: this.u.sticky, grey: this.u.grey, gleam: this.u.gleam, polish: this.u.polish });
      s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vRaw;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvRaw = position;']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>
varying vec3 vRaw; uniform float sticky, grey, gleam, polish; float syrup;
float bump(vec2 p) { return sin(p.x) * sin(p.y); }`], ['#include <color_fragment>', `#include <color_fragment>
{ diffuseColor.rgb *= vec3(0.86, 0.84, 0.80); /* syrup runs down from the crown in soft tongues, thicker at their ends */ float a = atan(vRaw.x, vRaw.z), d1 = 0.5 + 0.5 * cos(a * 7.0 + 0.9), d2 = 0.5 + 0.5 * cos(a * 4.0 - 1.1), front = smoothstep(1.0, 0.35, abs(a)), low = 0.80 - sticky * (0.10 + (0.34 * pow(d1, 2.2) + 0.22 * d2 * d2) * (1.0 - 0.62 * front)); syrup = sticky > 0.01 ? smoothstep(low - 0.012, low + 0.03, vRaw.y) : 0.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.16, 0.042, 0.006), vec3(0.24, 0.075, 0.012), smoothstep(low, low + 0.3, vRaw.y)), syrup * 0.95);
  /* the dull spot on its cheek: soft at the edge, grey-brown */ vec3 q = (vRaw - vec3(0.50, -0.16, 0.72)) / vec3(0.13, 0.12, 0.3); float d = length(q) + 0.12 * bump(vRaw.xy * 17.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.175, 0.15), grey * (1.0 - smoothstep(0.55, 1.05, d)) * 0.88); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.54, 0.42), grey * 0.22 * (1.0 - syrup)); }`],
      ['float roughnessFactor = mix(0.56, 0.2, vLook.z);', 'float roughnessFactor = mix(mix(0.42, 0.16, max(vLook.z * 0.8, polish)), 0.12, syrup);'],
      ['#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * gleam * vec3(0.26, 0.23, 0.17);\n#include <opaque_fragment>']]); };
    m.customProgramCacheKey = () => `${key()}-moti`;
    this.ready = this.face.ready.then(() => { if (this.gone) return; const h = this.face.head; this.size = h.size; this.body.scale.setScalar(h.size); this.eyes = new Aankhen(this.body, h.eye, shared.iris, shared.sun); for (const n of Object.values(this.face.nets)) shady(n.mesh, true, true); this.done = true; });
  }
  /** Where its feet stand: `x, y, z`, turned by `yaw`; `droop` 0 to 1 lets it sink and lean forward, `hop` metres up, `squash` more or less high. */
  stands(x, y, z, yaw = 0, { droop = 0, hop = 0, squash = 0, lean = 0, big = 1 } = {}) { this.group.position.set(x, y + hop, z); this.group.rotation.set(0, yaw, 0); const s = (this.size ?? 0.2) * big, q = 1 + squash - 0.07 * droop; this.body.scale.set(s / Math.sqrt(q), s * q, s / Math.sqrt(q)); this.body.position.set(0, 1.545 * s * q, 0); this.body.rotation.set(0.2 * droop, 0, lean, 'YXZ'); }
  feel(how, gaze = [[0, 0], [0, 0]]) { if (!this.done) return; this.face.show(how); const E = this.face.head.eye, two = (v) => (Array.isArray(v) ? v : [v ?? 0, v ?? 0]), g = two(how.glad), s = two(how.shut), k = [0, 1].map((i) => clamp01(Math.max(g[i], s[i]))); this.eyes.lids(E.up - 0.21 * k[0], E.up - 0.21 * k[1], -E.down + 0.05 * k[0], -E.down + 0.05 * k[1]); this.eyes.look(gaze[0], gaze[1]); }
  remove() { this.gone = true; this.face.remove(); this.eyes?.remove(); this.group.removeFromParent(); }
}
