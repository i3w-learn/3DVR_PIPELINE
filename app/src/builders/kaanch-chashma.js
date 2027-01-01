/**
 * The glassblower's goggles in "Blends" (kaanch.js), pushed up on the head while there is no fire to look into: two brass cups with dark sea-green glass and a leather band that lies on
 * the hair all round. Where the band lies is felt once from the shape of the head. Registers nothing.
 */
import { Dher } from './kaanch-dher.js';

/** `p`: the person (kaanch-tan.js), `stuffs`: brass, plain and glass of the workshop. Gives back the group that hangs on the head. */
export function goggles(p, stuffs) {
  const E = p.face.head.eye.at, group = new THREE.Group(), feel = [p.hair.nets.near?.all[0], p.face.nets.near?.mesh].filter(Boolean).map((m) => new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))), ray = new THREE.Raycaster(), heart = new THREE.Vector3(0, 0, E[2] - 0.95), O = new THREE.Vector3(), D = new THREE.Vector3();
  const box = new THREE.Box3().setFromBufferAttribute(feel[0].geometry.attributes.position), top = box.max.y, front = E[1] + (top - E[1]) * 0.62, back = E[1] + (top - E[1]) * 0.20; heart.z = (box.max.z + box.min.z) / 2;
  const out = (a) => { const c = Math.cos(a), y = back + (front - back) * (0.5 + 0.5 * c); D.set(-Math.sin(a), 0, -c); O.set(heart.x, y, heart.z).addScaledVector(D, -4); ray.set(O, D); const hits = ray.intersectObjects(feel, false); return { y, r: hits.length ? 4 - hits[0].distance : 0.9 }; };
  const N = 48, raw = Array.from({ length: N }, (_, i) => out((i / N) * Math.PI * 2)), ring = raw.map((q, i) => ({ y: q.y, r: Math.max(q.r, (raw[(i + N - 1) % N].r + q.r + raw[(i + 1) % N].r) / 3) + 0.022 })), at = (a) => { const f = (((a / (Math.PI * 2)) % 1) + 1) % 1 * N, i = Math.floor(f) % N, k = f - Math.floor(f), A = ring[i], B = ring[(i + 1) % N], r = A.r + (B.r - A.r) * k; return [heart.x + Math.sin(a) * r, A.y + (B.y - A.y) * k, heart.z + Math.cos(a) * r]; };
  const band = new Dher(), brass = new Dher(), glass = new Dher(), WIDE = 0.062;
  band.net(N, 4, (u, v) => { const a = u * Math.PI * 2, q = at(a), k = v * 2 - 1, up = 0.016 * (1 - k * k); return { p: [q[0] + Math.sin(a) * (up - 0.02 * k), q[1] + k * WIDE, q[2] + Math.cos(a) * (up - 0.02 * k)], c: '#5a3420', u: [u * 3, v * 0.1], a: 1 }; });
  const R = 0.185; for (const s of [1, -1]) { const a = s * 0.27, q = at(a), n = new THREE.Vector3(Math.sin(a) * 0.9, 0.42, Math.cos(a)).normalize(), tilt = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)), t = [tilt.x, tilt.y, tilt.z];
    brass.lathe([[R * 0.92, -0.10], [R * 1.02, 0.0], [R * 1.05, 0.06], [R * 1.12, 0.065], [R * 1.12, 0.10], [R * 1.02, 0.115], [R * 0.90, 0.108], [R * 0.86, 0.085]], q, '#e0b060', { across: 26, tilt: t }); glass.lathe([[R * 0.87, 0.088], [R * 0.6, 0.102], [R * 0.3, 0.110], [0.001, 0.112]], q, '#0d5560', { across: 22, tilt: t }); }
  { const l = at(0.04), r = at(-0.04); brass.tube([[l[0] + 0.03, l[1] + 0.02, l[2] + 0.055], [0, l[1] + 0.045, l[2] + 0.075], [r[0] - 0.03, r[1] + 0.02, r[2] + 0.055]], 0.02, '#e0b060', 8); }
  group.add(band.mesh(stuffs.plain, false), brass.mesh(stuffs.brass, false), glass.mesh(stuffs.glass, false)); for (const m of feel) m.material.dispose(); group.traverse((m) => { m.frustumCulled = false; }); p.headGroup.add(group); return group;
}
