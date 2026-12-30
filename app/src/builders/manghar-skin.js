/**
 * The last finish of the people of the feelings lesson: how light meets their
 * skin, their lips and their hair when one looks from close by.
 *
 * `living(who)` goes once over everybody's corners when they are made: shade
 * under the chin, under the fringe and where an arm leaves its sleeve, so that
 * a head sits on its neck; a hairline that starts soft; and where flesh is
 * thin (ears, the tip of the nose, fingers) it is marked, so that the light
 * can shine through it. Then they wear a stuff of their own: the kit's, but
 * with finer and duller hair, still lips, and that warm light.
 */

import { skinAlong } from './jadu-face.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

let stuff = null;
function peopleStuff(kit) {
  if (stuff) return stuff;
  stuff = kit.clone();
  stuff.onBeforeCompile = (s, r) => {
    kit.onBeforeCompile(s, r);
    const swap = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('[manghar] the kit has changed:', a.slice(0, 60)); s.fragmentShader = s.fragmentShader.replace(a, b); };
    // What this corner is: hair, lip, or thin skin (0 to 1).
    swap('vec4 fleck = texture(small, vec3(vSmall, floor(vMade.x + 0.5)));', `float isHair = step(abs(vMade.x - 2.0), 0.1), soft = vMade.x - floor(vMade.x + 0.5), isSkin = step(0.1, abs(soft)), isLip = isSkin * step(vMade.y, 0.45), thin = isSkin * (1.0 - isLip) * clamp((abs(soft) - 0.2) / 0.2, 0.0, 1.0);
vec4 fleck = texture(small, vec3(vSmall * mix(vec2(1.0), vec2(2.3, 0.8), isHair), floor(vMade.x + 0.5))); fleck = mix(fleck, mix(vec4(0.5), fleck, 0.62), isHair);`);
    swap('clamp(vMade.y * (0.8 + 0.4 * fleck.a), 0.06, 1.0);', 'clamp(mix(mix(vMade.y, 0.6, isLip), 0.66, isHair) * (0.8 + 0.4 * fleck.a), 0.06, 1.0);');
    swap('* vWorn.x;', '* vWorn.x * mix(1.0, 0.8, isHair);');
    swap('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  { vec3 dim = mix(vec3(1.0), vec3(0.5, 0.4, 0.33), isHair) * mix(1.0, 0.5, isLip); reflectedLight.directSpecular *= dim; reflectedLight.indirectSpecular *= dim; }');
    swap('outgoingLight += vMade.w * turnedAway', 'outgoingLight += vMade.w * (1.0 - isLip) * mix(1.0, 0.5, isHair) * turnedAway');
    swap('#if NUM_DIR_LIGHTS > 0', `  outgoingLight += diffuseColor.rgb * vec3(1.0, 0.2, 0.08) * thin * (0.25 * light + 0.12);
#if NUM_DIR_LIGHTS > 0`);
  };
  stuff.customProgramCacheKey = () => 'manghar-people';
  return stuff;
}

export function living(who) {
  const { R, spec, leg: L, torso: T, upper, palm } = who, f = who.face.f, up = who.tall - R * 1.89, mid = up + R * 0.93, hand = who.shoulderHigh - upper * 2, tone = new THREE.Color(spec.skin).multiplyScalar(0.62), combed = spec.hair === 'plaits' || spec.hair === 'bun';
  for (const mesh of who.skinOf.meshes) {
    const g = mesh.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color'), made = g.getAttribute('made'), ink = g.getAttribute('ink');
    for (let i = 0; i < p.count; i += 1) {
      const kind = made.getX(i), rough = made.getY(i), x = p.getX(i), y = p.getY(i), z = p.getZ(i), hx = x / R, hy = (y - mid) / R, hz = z / R, inHead = Math.hypot(hx, hy, hz) < 1.45 && hy > -1.12;
      if (Math.abs(kind - 1.2) < 0.02 && rough > 0.5) {
        let dark = 1, thin = 0;
        if (inHead) {
          const ear = smooth((Math.abs(hx) - 0.93 * f.broad) / 0.08) * smooth((0.4 - Math.abs(hy + 0.09)) / 0.1) * smooth((0.35 - hz) / 0.2);
          thin = Math.max(ear, 0.1 * smooth((hz - 0.99) / 0.06) * Math.exp(-((hx / 0.12) ** 2) - (((hy - f.noseLow) / 0.12) ** 2)));
          dark *= 1 - 0.34 * smooth((-0.5 - hy) / 0.45) * smooth(-n.getY(i) * 1.3);
          // Under the hair: the forehead, and the cheek before the ear.
          if (combed && ear < 0.1) { const line = Math.acos(clamp01((0.0 * hx + hz) / Math.max(0.01, Math.hypot(hx, hy, hz)))); dark *= 1 - 0.3 * smooth((line - 0.42) / 0.26) * smooth((hy + 0.25) / 0.5); } else if (!combed && spec.hair !== 'old') dark *= 1 - 0.26 * smooth((hy - 0.36) / 0.2);
        } else if (Math.abs(x) < 0.1 && y > L + T - 0.09) dark *= 0.66;
        else if (Math.abs(x) > spec.wide * 0.7 && y > L * 0.3) { dark *= mix(0.7, 1, smooth((who.shoulderHigh - upper * 0.5 - y) / (upper * 0.42))); thin = 0.55 * smooth((hand - palm * 0.42 - y) / (palm * 0.25)); }
        if (dark < 1) { c.setXYZ(i, c.getX(i) * dark, c.getY(i) * dark ** 1.18, c.getZ(i) * dark ** 1.25); ink.setW(i, ink.getW(i) * dark); }
        if (thin > 0.01) made.setX(i, 1.2 + 0.19 * thin);
      } else if (Math.abs(kind - 2) < 0.02 && inHead && hz > 0.05 && spec.hair !== 'old') {
        // The hairline: where hair lies down on the skin it lets some of it through.
        const l = Math.hypot(hx / f.broad, hy / f.long, hz / 0.95), q = skinAlong(f, hx / f.broad / l, hy / f.long / l, hz / 0.95 / l, true), over = Math.hypot(hx, hy, hz) / Math.hypot(...q) - 1, k = 0.5 * smooth((0.034 - over) / 0.03) * smooth((hy + 0.3) / 0.3) * smooth((0.8 - hy) / 0.1);
        if (k > 0) c.setXYZ(i, mix(c.getX(i), tone.r, k), mix(c.getY(i), tone.g, k), mix(c.getZ(i), tone.b, k));
      }
    }
    mesh.material = peopleStuff(mesh.material);
  }
}
/** Give the stuff back. */
export function letPeopleGo() { stuff?.dispose(); stuff = null; }
