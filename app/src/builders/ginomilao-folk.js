/**
 * Who plays in "Count and match" (ginomilao.js): toy children, plump birds and
 * toy dogs, all with the one face of ginomilao-things.js. The child grew out of
 * the one in the odd-and-even lesson; this one has longer legs, so it can sit
 * and swing them, and bare feet that a shoe goes on. Registers nothing.
 */
import { place } from './terrain.js';
import { INK, ball, gaze, look, makeFace, mix, highShoeParts, shoeParts, solid } from './ginomilao-things.js';

const DOWN = new THREE.Vector3(0, -1, 0), V = new THREE.Vector3();
const R = 0.2;
/** How high the trunk sits over its own zero. */
export const LIFT = 0.09;
export const LEG = 0.27, HIP = { x: 0.076, y: 0.27 };
/** How far over its feet the seat of a child is, for a child one unit tall. */
export const BOTTOM = 0.15 + LIFT;
/** From its feet to the top of its hair. */
export const CHILD_TALL = 1.06;

function hairOf(kind, hair, cloth) {
  const lit = [0.9, 1.5];
  const parts = [{ geometry: new THREE.SphereGeometry(R * 1.045, 24, 11, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: lit }];
  const fringe = (s, r = 0.075) => parts.push({ geometry: ball(r), matrix: place(s * 0.082, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: lit });
  if (kind === 'bunches') {
    for (const s of [-1, 1]) {
      fringe(s);
      parts.push({ geometry: ball(0.074), matrix: place(s * 0.222, 0.1, -0.03, { sy: 1.2, rz: s * 0.42 }), color: hair, shade: lit });
      parts.push({ geometry: ball(0.034, 10, 8), matrix: place(s * 0.176, 0.142, -0.015), color: cloth });
    }
  } else if (kind === 'plaits') {
    for (const s of [-1, 1]) {
      fringe(s);
      for (let i = 0; i < 3; i += 1) parts.push({ geometry: ball(0.042 - i * 0.004, 10, 8), matrix: place(s * (0.198 + i * 0.006), -0.05 - i * 0.056, 0.005), color: hair, shade: lit });
      parts.push({ geometry: ball(0.032, 10, 8), matrix: place(s * 0.214, -0.215, 0.005), color: cloth });
    }
  } else if (kind === 'curls') {
    for (let i = 0; i < 7; i += 1) {
      const a = Math.PI * (0.1 + 0.8 * (i / 6));
      parts.push({ geometry: ball(0.052, 10, 8), matrix: place(Math.cos(a) * 0.168, 0.05 + Math.sin(a) * 0.125, 0.075 + 0.03 * Math.sin(a)), color: hair, shade: lit });
    }
  } else {
    parts.push({ geometry: ball(0.1), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: lit });
    parts.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: lit });
  }
  return parts;
}

const ARM = 0.235;
/** A toy child about one unit tall. Its place is the ground under it. */
export function makeChild({ frock, skin, hair, kind, cloth, bare = false, shoe = null }) {
  const group = new THREE.Group(), body = new THREE.Group(), trunk = new THREE.Group();
  group.add(body); body.add(trunk);
  trunk.position.y = LIFT;
  const deep = mix(cloth, '#000000', 0.32), pale = mix(cloth, '#ffffff', 0.72);
  const profile = (frock
    ? [[0, 0.15], [0.178, 0.15], [0.186, 0.172], [0.165, 0.27], [0.128, 0.39], [0.104, 0.48], [0.075, 0.545], [0, 0.57]]
    : [[0, 0.15], [0.132, 0.15], [0.15, 0.18], [0.15, 0.28], [0.135, 0.4], [0.114, 0.48], [0.078, 0.545], [0, 0.57]]
  ).map(([x, y]) => new THREE.Vector2(x, y));
  trunk.add(solid([
    { geometry: new THREE.LatheGeometry(profile, 22), color: cloth, shade: [0.84, 1.06] },
    { geometry: new THREE.CylinderGeometry(frock ? 0.184 : 0.153, frock ? 0.189 : 0.152, 0.026, 22, 1, true), matrix: place(0, frock ? 0.178 : 0.185, 0), color: pale },
    { geometry: new THREE.TorusGeometry(0.076, 0.02, 7, 20), matrix: place(0, 0.54, 0.004, { rx: Math.PI / 2 }), color: pale },
    ...[0, 1].map((i) => ({ geometry: ball(0.013, 8, 6), matrix: place(0, 0.44 - i * 0.065, 0.12 + i * 0.016), color: pale })),
  ]));

  // Its lap, for when it sits: two thighs from the body to the knees.
  const lap = solid([-1, 1].map((s) => ({ geometry: new THREE.CapsuleGeometry(0.056, 0.12, 4, 12), matrix: place(s * HIP.x, HIP.y + 0.005, 0.12, { rx: Math.PI / 2 }), color: cloth })));
  lap.visible = false;
  body.add(lap);

  const shoes = [];
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * HIP.x, HIP.y, 0);
    // Bare legs go on a little way up under the frock, so that the frock can be lifted off them (the last step).
    const more = bare ? 0.07 : 0;
    const parts = [{ geometry: new THREE.CylinderGeometry(0.039, 0.036, LEG - 0.05 + more, 10), matrix: place(0, (more - LEG + 0.05) / 2, 0), color: frock || bare ? skin : deep }];
    if (bare) {
      parts.push({ geometry: ball(0.056, 14, 9), matrix: place(0, -LEG + 0.036, 0.028, { sy: 0.62, sz: 1.5 }), color: skin });
      // Five toes, the big one inside.
      for (let i = 0; i < 5; i += 1) parts.push({ geometry: ball(0.018 - i * 0.0016, 8, 6), matrix: place(-s * (0.036 - i * 0.0185), -LEG + 0.022, 0.108 - i * i * 0.0022), color: mix(skin, '#ffb09a', 0.25) });
    } else parts.push(...shoeParts(shoe ?? deep).map((p) => ({ ...p, matrix: new THREE.Matrix4().makeTranslation(0, -LEG, 0).multiply(p.matrix) })));
    hip.add(solid(parts, true));
    if (bare && shoe) {
      const on = solid(highShoeParts(shoe));
      on.position.y = -LEG;
      on.visible = false;
      hip.add(on);
      shoes.push(on);
    }
    body.add(hip);
    return hip;
  });

  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.108, 0.488, 0.01);
    shoulder.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.041, 0.07, 4, 10), matrix: place(0, -0.045, 0), color: cloth },
      { geometry: new THREE.CapsuleGeometry(0.029, 0.11, 4, 10), matrix: place(0, -0.145, 0), color: skin },
      { geometry: ball(0.043, 12, 9), matrix: place(0, -ARM, 0), color: skin },
    ]));
    trunk.add(shoulder);
    return shoulder;
  });

  const head = new THREE.Group(), skull = new THREE.Group();
  head.position.y = 0.555;
  skull.position.y = 0.205;
  trunk.add(head); head.add(skull);
  skull.add(solid([
    { geometry: ball(R, 26, 18), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.88, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.04, 10, 8), matrix: place(s * 0.196, -0.02, 0, { sx: 0.6 }), color: skin })),
    ...hairOf(kind, hair, cloth),
  ]));
  const face = makeFace({ r: R, ex: R * 0.38, ey: -R * 0.08, my: -R * 0.42, surf: (x, y) => Math.sqrt(Math.max(0.001, R * R - x * x - y * y)) * 0.96, cheeks: mix(skin, '#f0563e', 0.42) });
  skull.add(face.group);
  return { group, body, trunk, head, face, arms, legs, shoes, lap };
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward`. */
export function armPose(who, i, out, forward = 0) {
  V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
}
/** An arm aimed so that the hand is at this place in the trunk's own measure. */
export function reach(who, i, x, y, z, much) {
  V.set(x, y, z).sub(who.arms[i].position).normalize();
  who.arms[i].quaternion.slerp(who.aim.setFromUnitVectors(DOWN, V), much);
}
export function restChild(who, T, k) {
  who.aim ??= new THREE.Quaternion();
  who.body.position.set(0, 0, 0); who.body.rotation.set(0, 0, 0);
  who.trunk.rotation.set(0, 0, 0);
  who.trunk.scale.set(1, 1 + 0.008 * Math.sin(T * 2.2 + k), 1);
  who.head.rotation.set(0, 0, 0);
  for (const leg of who.legs) { leg.rotation.set(0, 0, 0); leg.position.z = 0; }
  who.lap.visible = false;
  armPose(who, 0, 0.42); armPose(who, 1, 0.42);
  gaze(who.face);
  look(who.face, (T + k * 1.37) % 4.3 < 0.13 ? 'shut' : 'open', 'smile');
}
/** Walking or running: `go` is how far, `much` how hard. */
export function stride(who, go, much) {
  if (much <= 0.01) return;
  const beat = go * 9;
  who.legs[0].rotation.x = 0.75 * much * Math.sin(beat);
  who.legs[1].rotation.x = -0.75 * much * Math.sin(beat);
  who.body.position.y = 0.04 * much * Math.abs(Math.cos(beat));
  who.body.rotation.z = 0.05 * much * Math.sin(beat);
  armPose(who, 0, 0.35, 0.6 * much * Math.sin(beat));
  armPose(who, 1, 0.35, -0.6 * much * Math.sin(beat));
}

/* -------------------------------------------------------------- the bird -- */

/** A plump bird about 0.6 tall that sits on its own place and faces +z. */
export function makeBird(color) {
  const deep = mix(color, '#000000', 0.2), pale = mix(color, '#ffffff', 0.66);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const r = 0.25, cy = 0.25;
  body.add(solid([
    { geometry: ball(r, 40, 30), matrix: place(0, cy, 0, { sy: 1.06 }), color, shade: [0.84, 1.06] },
    { geometry: ball(r * 0.8, 40, 30), matrix: place(0, cy - 0.075, 0.078, { sy: 0.88, sz: 0.95 }), color: pale, shade: [0.95, 1.02] },
    // Three feathers on the head, three in the tail.
    ...[-1, 0, 1].map((s) => ({ geometry: ball(0.04, 10, 8), matrix: place(s * 0.035, cy + r * 1.06 + 0.03 - Math.abs(s) * 0.012, -0.01, { rz: -s * 0.5, sx: 0.5, sy: 1.5, sz: 0.5 }), color: deep })),
    ...[-1, 0, 1].map((s) => ({ geometry: ball(0.09, 12, 8), matrix: place(s * 0.05, cy + 0.02, -0.29, { rx: -0.9, ry: s * 0.35, sx: 0.45, sy: 0.25, sz: 1.5 }), color: deep })),
  ]));
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.position.set(s * r * 0.9, cy + 0.06, -0.01);
    w.add(solid([
      { geometry: ball(0.13, 16, 10), matrix: place(s * 0.02, -0.105, 0, { sx: 0.32, sy: 1.12, sz: 0.85 }), color: deep, shade: [0.9, 1.08] },
      ...[-1, 1].map((q) => ({ geometry: ball(0.06, 10, 8), matrix: place(s * 0.02, -0.2, q * 0.045, { sx: 0.4, sy: 1.1, sz: 0.75 }), color: deep })),
    ]));
    body.add(w);
    return w;
  });
  const face = makeFace({ r: 0.235, ex: 0.098, ey: cy + 0.085, my: 0, surf: (x, y) => Math.sqrt(Math.max(0.001, r * r - x * x - ((y - cy) / 1.06) ** 2)), mouth: false, cheeks: '#ff9a86' });
  body.add(face.group);
  const beak = [1, -1].map((s) => {
    const b = new THREE.Group();
    b.position.set(0, cy + 0.02, r * 0.93);
    b.add(solid([{ geometry: new THREE.ConeGeometry(0.052, 0.12, 12), matrix: place(0, s * 0.011, 0.045, { rx: Math.PI / 2, sz: 0.55 }), color: s > 0 ? '#ff9f1c' : '#ef7f10', shade: [1, 1] }], false));
    body.add(b);
    return b;
  });
  return { group, body, face, wings, beak };
}
/** `flap` 0 folded, else beating; `sing` opens the beak. */
export function poseBird(b, T, flap, sing) {
  b.wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.z = s * (0.12 + flap * (1.35 + 0.75 * Math.sin(T * 24))); });
  b.beak[0].rotation.x = -0.5 * sing; b.beak[1].rotation.x = 0.42 * sing;
}

/* --------------------------------------------------------------- the dog -- */

const FRONT = 0.36;
/** A toy dog, about 0.95 tall sitting, that faces +z. */
export function makeDog({ coat, ear, collar }) {
  const group = new THREE.Group(), trunk = new THREE.Group();
  group.add(trunk);
  const pale = mix(coat, '#ffffff', 0.62), tone = [0.86, 1.05];
  trunk.add(solid([
    { geometry: new THREE.CapsuleGeometry(0.155, 0.25, 8, 18), matrix: place(0, 0, 0.17, { rx: Math.PI / 2 }), color: coat, shade: tone },
    { geometry: ball(0.17, 16, 12), matrix: place(0, 0, -0.01), color: coat, shade: tone },
  ]));
  const front = [-1, 1].map((s) => {
    const leg = new THREE.Group();
    leg.add(solid([{ geometry: new THREE.CylinderGeometry(0.056, 0.05, 1, 12), matrix: place(0, -0.5, 0), color: coat }]));
    group.add(leg);
    const paw = solid([{ geometry: ball(0.068, 14, 9), matrix: place(0, 0.04, 0.03, { sy: 0.68, sz: 1.35 }), color: pale }]);
    group.add(paw);
    return { leg, paw, s };
  });
  const back = [-1, 1].map((s) => {
    const thigh = solid([{ geometry: ball(0.13, 16, 11), matrix: place(0, 0, 0, { sx: 0.7, sy: 1.05, sz: 1.15 }), color: coat, shade: tone }]);
    const leg = new THREE.Group();
    leg.add(solid([{ geometry: new THREE.CylinderGeometry(0.056, 0.048, 1, 12), matrix: place(0, -0.5, 0), color: coat }]));
    const paw = solid([{ geometry: ball(0.068, 14, 9), matrix: place(0, 0.04, 0.03, { sy: 0.68, sz: 1.45 }), color: pale }]);
    group.add(thigh, leg, paw);
    return { thigh, leg, paw, s };
  });
  const tail = new THREE.Group();
  tail.add(solid([0, 1, 2, 3, 4, 5].map((i) => ({ geometry: ball(0.052 - i * 0.004, 12, 8), matrix: place(0, i * 0.058, -0.03 - Math.sin(i * 0.45) * 0.07), color: i > 3 ? pale : coat, shade: [1, 1] }))));
  group.add(tail);

  const head = new THREE.Group();
  group.add(head);
  const r = 0.215;
  head.add(solid([
    { geometry: ball(r, 26, 18), matrix: place(0, 0.12, 0, { sx: 1.05, sy: 0.95, sz: 0.94 }), color: coat, shade: tone },
    { geometry: ball(0.112, 18, 12), matrix: place(0, 0.05, 0.17, { sx: 1.15, sy: 0.8, sz: 0.86 }), color: pale, shade: [0.95, 1.02] },
    { geometry: ball(0.045, 14, 10), matrix: place(0, 0.107, 0.25, { sx: 1.25, sy: 0.85, sz: 0.8 }), color: '#2c1a14', shade: [0.9, 1.5] },
    { geometry: new THREE.TorusGeometry(0.128, 0.027, 8, 26), matrix: place(0, -0.112, -0.01, { rx: Math.PI / 2 - 0.1 }), color: collar, shade: [1, 1] },
    { geometry: ball(0.034, 12, 8), matrix: place(0, -0.155, 0.13), color: '#ffd23f', shade: [1, 1] },
  ]));
  const ears = [-1, 1].map((s) => {
    const e = new THREE.Group();
    e.position.set(s * 0.165, 0.255, -0.01);
    e.add(solid([{ geometry: ball(0.09, 14, 10), matrix: place(s * 0.035, -0.105, 0.01, { sx: 0.55, sy: 1.5, sz: 0.85, rz: s * 0.16 }), color: ear, shade: [0.9, 1.06] }]));
    head.add(e);
    return e;
  });
  const face = makeFace({ r: 0.235, ex: 0.088, ey: 0.175, my: 0.056, surf: (x, y) => (y < 0.09 ? 0.262 : Math.sqrt(Math.max(0.001, r * r - x * x - (y - 0.12) ** 2)) * 0.95), cheeks: null });
  head.add(face.group);
  return { group, trunk, front, back, tail, head, ears, face, mouth: new THREE.Vector3(0, 0.026, 0.278) };
}
/**
 * `sit` 0 on four legs, 1 sitting. `gait` is the beat of the trot and `much`
 * how hard it trots; `wag` how wide the tail goes; `nod` dips the head.
 */
export function poseDog(d, T, { sit = 1, gait = 0, much = 0, wag = 0, nod = 0 } = {}) {
  const pitch = sit * 1.02, y = 0.37 - sit * 0.2 + 0.03 * much * Math.abs(Math.sin(gait)), z = -0.18;
  d.trunk.position.set(0, y, z);
  d.trunk.rotation.x = -pitch;
  const sy = y + FRONT * Math.sin(pitch), sz = z + FRONT * Math.cos(pitch);
  const reachTo = (leg, x, top, z0, foot, lift) => {
    V.set(0, lift + 0.04 - top, foot - z0);
    const long = V.length();
    leg.position.set(x, top, z0);
    leg.quaternion.setFromUnitVectors(DOWN, V.normalize());
    leg.scale.y = long;
  };
  for (const f of d.front) {
    const swing = 0.15 * much * Math.sin(gait + (f.s > 0 ? Math.PI : 0)), lift = 0.05 * much * Math.max(0, Math.cos(gait + (f.s > 0 ? Math.PI : 0)));
    const foot = sz + 0.05 * sit + swing;
    reachTo(f.leg, f.s * 0.09, sy - 0.02, sz + 0.02, foot, lift);
    f.paw.position.set(f.s * 0.09, lift, foot);
  }
  for (const b of d.back) {
    const phase = gait + (b.s > 0 ? 0 : Math.PI);
    const swing = 0.15 * much * Math.sin(phase), lift = 0.05 * much * Math.max(0, Math.cos(phase));
    const x = b.s * (0.1 + 0.075 * sit), foot = z + 0.02 + 0.2 * sit + swing;
    b.thigh.position.set(x, y - 0.02 - 0.03 * sit, z + 0.05 * sit);
    reachTo(b.leg, x, y - 0.04, z + 0.03 * sit, foot, lift);
    b.paw.position.set(x + b.s * 0.02 * sit, lift, foot);
  }
  d.tail.position.set(0, y + 0.03 - 0.06 * sit, z - 0.12);
  d.tail.rotation.set(-0.35, 0, wag * 0.75 * Math.sin(T * 15) - 0.95 * sit);
  d.head.position.set(0, sy + 0.115 - 0.02 * sit, sz + 0.05 + 0.05 * (1 - sit));
  d.head.rotation.set(0.75 * nod, 0, 0.05 * wag * Math.sin(T * 7.5));
  d.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.05 + 0.18 * much * Math.abs(Math.sin(gait)) + 0.1 * wag * Math.abs(Math.sin(T * 7.5))); });
}
export { INK };
