/**
 * The small child of "Wild animals" (wildplay.js): a round-headed toy girl in
 * a yellow frock with two buns, made in the way of this project's other built
 * children. She waves hello, and later stands by the elephant's leg and under
 * the giraffe, so that big and tall can be seen.
 *
 * One measure tall, stands on 0, looks along +z. Registers nothing.
 */

import { orb, piece, roll, toyStuff, eyeStuff } from './wildplay-clay.js';
import { place } from './terrain.js';

const SKIN = '#c98a5c', HAIR = '#2b1a16', FROCK = '#ffc21f', TRIM = '#ffffff', SHOE = '#e2453c';

export function makeChild() {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  root.add(body); body.add(head);
  const roller = (r0, r1, long, x, y, z, color, turn = {}) => ({ geometry: new THREE.CylinderGeometry(r0, r1, long, 18), matrix: place(x, y, z, turn), color, shade: [0.88, 1.04] });
  body.add(piece([
    roller(0.085, 0.185, 0.27, 0, 0.345, 0, FROCK),
    roller(0.186, 0.186, 0.022, 0, 0.215, 0, TRIM),
    orb(0, 0.475, 0, 0.092, 0.05, 0.08, FROCK),
    orb(0, 0.52, 0, 0.04, 0.05, 0.04, SKIN),
  ]));
  const limb = (x, y, parts) => { const g = new THREE.Group(); g.position.set(x, y, 0); g.add(piece(parts)); body.add(g); return g; };
  const legs = [1, -1].map((s) => limb(s * 0.062, 0.24, [
    ...roll([[0, 0, 0], [0, -0.17, 0]], 0.042, 0.036, SKIN),
    orb(0, -0.205, 0.022, 0.05, 0.036, 0.075, SHOE),
  ]));
  const arms = [1, -1].map((s) => limb(s * 0.088, 0.475, [
    orb(0, -0.01, 0, 0.05, 0.055, 0.05, FROCK),
    ...roll([[0, -0.02, 0], [0, -0.17, 0]], 0.034, 0.03, SKIN),
    orb(0, -0.2, 0, 0.038, 0.042, 0.036, SKIN),
  ]));
  head.position.set(0, 0.54, 0);
  const R = 0.2, y = 0.19;
  head.add(piece([
    orb(0, y, 0, R, R * 0.96, R * 0.94, SKIN, {}, [0.94, 1.04], 28),
    ...[1, -1].flatMap((s) => [
      orb(s * R * 0.98, y - 0.015, 0, 0.03, 0.04, 0.032, SKIN),
      orb(s * 0.115, y - 0.055, 0.15, 0.034, 0.024, 0.014, '#ee9079', { ry: s * 0.6 }, [1, 1]),
      orb(s * 0.155, y + 0.16, -0.05, 0.078, 0.078, 0.078, HAIR, {}, [0.9, 1.4]),
      orb(s * 0.128, y + 0.115, -0.035, 0.034, 0.034, 0.04, '#ff5d73'),
      orb(s * 0.078, y + 0.12, 0.118, 0.105, 0.06, 0.06, HAIR, { rz: -s * 0.42, ry: s * 0.3 }, [0.95, 1.45]),
    ]),
    { geometry: new THREE.SphereGeometry(R * 1.04, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), matrix: place(0, y, -0.008, { rx: -0.45, sz: 0.97 }), color: HAIR, shade: [0.9, 1.45] },
    orb(0, y - 0.03, 0.19, 0.014, 0.011, 0.012, '#b57347'),
  ]));
  const eyes = new THREE.Group(), shut = new THREE.Group();
  eyes.add(piece([1, -1].flatMap((s) => [
    orb(s * 0.07, y + 0.005, 0.172, 0.036, 0.041, 0.018, '#ffffff', {}, [1, 1]),
    orb(s * 0.069, y + 0.004, 0.182, 0.026, 0.031, 0.014, '#22130d', {}, [1, 1]),
    orb(s * 0.069 + 0.009, y + 0.017, 0.195, 0.008, 0.009, 0.004, '#ffffff', {}, [1, 1], 8),
  ]), eyeStuff(), false));
  shut.add(piece([1, -1].flatMap((s) => roll([[s * 0.07 - 0.03, y - 0.004, 0.182], [s * 0.07, y + 0.02, 0.187], [s * 0.07 + 0.03, y - 0.004, 0.18]], 0.006, 0.006, HAIR)), toyStuff(), false));
  shut.visible = false;
  head.add(eyes, shut, piece([
    ...[1, -1].flatMap((s) => roll([[s * 0.045, y + 0.068, 0.186], [s * 0.072, y + 0.075, 0.181], [s * 0.1, y + 0.064, 0.17]], 0.005, 0.005, HAIR)),
    { geometry: new THREE.CircleGeometry(0.048, 20, Math.PI, Math.PI), matrix: place(0, y - 0.062, 0.187, { rx: 0.12 }), color: '#7a1f1c' },
    orb(0, y - 0.092, 0.182, 0.026, 0.012, 0.008, '#f27a84', {}, [1, 1], 10),
  ], toyStuff(), false));
  return { root, body, head, arms, legs, eyes, shut };
}

/**
 * Stand her: `walk` is how far through her stride she is (`stride` 0 stands
 * still), `wave` 0 to 1 lifts her arm and waves it, `up` lifts her face,
 * `turn` turns it, `joy` lifts both her arms.
 */
export function poseChild(kid, T, { walk = 0, stride = 0, wave = 0, up = 0, turn = 0, joy = 0 } = {}) {
  const swing = Math.sin(walk * Math.PI * 2) * 0.6 * stride;
  kid.legs[0].rotation.x = swing; kid.legs[1].rotation.x = -swing;
  kid.body.position.y = 0.03 * stride * Math.abs(Math.cos(walk * Math.PI * 2));
  kid.arms[0].rotation.set(-swing * 0.8, 0, 0.28 + joy * 2.0);
  kid.arms[1].rotation.set(swing * 0.8 * (1 - wave), 0, -0.28 - joy * 2.0 * (1 - wave) - wave * (2.35 + 0.35 * Math.sin(T * 9)));
  kid.head.rotation.set(-up, turn, 0.05 * Math.sin(T * 1.7) + 0.06 * wave);
  const blink = (T + 1.3) % 3.9 < 0.13;
  kid.eyes.visible = !blink; kid.shut.visible = blink;
}
