/**
 * The things three rhymes need that no free model does: a grandfather clock
 * whose hands turn and whose pendulum swings, the hole a mouse lives in, an
 * old fort's wall to sit on, Humpty Dumpty himself, the king's men, and a
 * pair of oars that row.
 *
 *   grandclock  a tall wooden clock, drawn: its pendulum swings on the
 *               step's clock (tick, tock), its hands go from `minute0` to
 *               `minute1` (minutes after twelve: 55 is five to one, 60 is
 *               one o'clock) over `over` seconds after `wait`, and at
 *               `strike` it shakes and a ring of sound spreads from its face
 *               (the chime itself is the mouse's `sound`, see
 *               tools/build/rhymehickory.js).
 *   mousehole   a dark arched hole at the foot of a wall.
 *   fortwall    a stretch of an old fort's red sandstone wall, battlements
 *               on top with a gap in the middle where Humpty sits, a gate
 *               tower with an arch, and a round bastion at each end.
 *   humpty      Humpty Dumpty: an egg with a face, a blue belt and a red bow,
 *               arms with white gloves and legs with red shoes. `act` is
 *               what he does in this step (see ACTS below).
 *   kingsmen    the king's men: real men (people-model.js) who walk in
 *               through the gate, try to put Humpty together, shake their
 *               heads, and at the end hug him.
 *   rowoars     two oars that row: blades dip, pull, lift and swing
 *               forward again, `rate` strokes a second. They ride in the
 *               boat with the child (`aboard`).
 *
 * Everything moves on the step's own clock (lesson-seconds.js), so every
 * headset shows the same and the teacher's Pause holds it still.
 *
 * Drawn, not downloaded: a clock must turn its hands when the voice says
 * "struck one", and an egg must crack and be mended. A model's parts cannot
 * be told to do either.
 */

import { lessonSeconds, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, walk } from './people-moves.js';
import { loadPerson, modelled, unmodel } from './people-model.js';
import { AT, grasp, strike } from './people-rig.js';
import { layStone, stoneMaterial } from './stone.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/* ------------------------------------------------------------ the clock -- */

let dialPicture = null;
function dialTexture() {
  if (dialPicture) return dialPicture;
  dialPicture = canvasTexture(512, 512, (ctx, w) => {
    const mid = w / 2;
    ctx.fillStyle = '#c9a24a';
    ctx.beginPath(); ctx.arc(mid, mid, mid, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(mid, mid, 10, mid, mid, mid * 0.92);
    g.addColorStop(0, '#fbf5e4'); g.addColorStop(1, '#efe3c3');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(mid, mid, mid * 0.9, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a2a1a';
    for (let i = 0; i < 60; i += 1) {
      const a = (i / 60) * TAU, big = i % 5 === 0;
      ctx.lineWidth = big ? 6 : 2.5;
      const r0 = mid * (big ? 0.74 : 0.79), r1 = mid * 0.84;
      ctx.beginPath();
      ctx.moveTo(mid + Math.sin(a) * r0, mid - Math.cos(a) * r0);
      ctx.lineTo(mid + Math.sin(a) * r1, mid - Math.cos(a) * r1);
      ctx.stroke();
    }
    ctx.fillStyle = '#22180f';
    ctx.font = 'bold 62px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let n = 1; n <= 12; n += 1) {
      const a = (n / 12) * TAU, r = mid * 0.6;
      ctx.fillText(String(n), mid + Math.sin(a) * r, mid - Math.cos(a) * r + 3);
    }
  });
  return dialPicture;
}

/** Wood with a grain, painted once: the case is mahogany. */
let woodPicture = null;
function woodTexture() {
  if (woodPicture) return woodPicture;
  woodPicture = canvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f2e6da';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 37) % w, wob = 6 + (i % 7) * 2;
      ctx.strokeStyle = `rgba(80,40,20,${0.08 + (i % 5) * 0.03})`;
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      for (let y = 0; y <= h; y += 16) ctx.lineTo(x + Math.sin(y / 40 + i) * wob, y);
      ctx.stroke();
    }
  });
  woodPicture.wrapS = woodPicture.wrapT = THREE.RepeatWrapping;
  return woodPicture;
}

AFRAME.registerComponent('grandclock', {
  schema: {
    height: { type: 'number', default: 2.4 },
    minute0: { type: 'number', default: 55 },
    minute1: { type: 'number', default: 55 },
    wait: { type: 'number', default: 0 },
    over: { type: 'number', default: 1.5 },
    /** Degrees the pendulum swings either side. */
    swing: { type: 'number', default: 9 },
    /** Second it strikes (a shake and a ring of sound); below 0, it does not. */
    strike: { type: 'number', default: -1 },
  },

  init() {
    const k = this.data.height / 2.4;
    this.root = new THREE.Group();
    this.root.scale.setScalar(k);
    this.el.setObject3D('clock', this.root);

    const WOOD = '#6b3420', DARK = '#4a2214', TRIM = '#7d4027';
    const parts = [];
    const box = (w, h, d, x, y, z, color, shade = [0.82, 1]) => parts.push({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z), color, shade });
    // Feet and plinth.
    box(0.68, 0.08, 0.46, 0, 0.04, 0, DARK);
    box(0.62, 0.4, 0.42, 0, 0.28, 0, WOOD);
    box(0.66, 0.05, 0.45, 0, 0.5, 0, TRIM);
    // The trunk, with a raised frame round its glass door.
    box(0.5, 1.12, 0.34, 0, 1.08, 0, WOOD);
    box(0.05, 1.02, 0.03, -0.205, 1.08, 0.175, TRIM);
    box(0.05, 1.02, 0.03, 0.205, 1.08, 0.175, TRIM);
    box(0.46, 0.05, 0.03, 0, 1.57, 0.175, TRIM);
    box(0.46, 0.05, 0.03, 0, 0.59, 0.175, TRIM);
    // The waist moulding and the hood.
    box(0.6, 0.06, 0.42, 0, 1.66, 0, TRIM);
    box(0.62, 0.64, 0.42, 0, 2.0, 0, WOOD);
    box(0.06, 0.64, 0.05, -0.29, 2.0, 0.2, DARK);
    box(0.06, 0.64, 0.05, 0.29, 2.0, 0.2, DARK);
    box(0.68, 0.06, 0.46, 0, 2.35, 0, TRIM);
    // The arched crown on top.
    const crown = new THREE.CylinderGeometry(0.31, 0.31, 0.4, 24, 1, false, Math.PI / 2, Math.PI);
    parts.push({ geometry: crown, matrix: place(0, 2.38, 0, { rx: Math.PI / 2 }), color: WOOD, shade: [0.85, 1] });
    const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), vertexColors: true, roughness: 0.45, metalness: 0.05 });
    const body = new THREE.Mesh(mergeParts(parts), wood);
    body.castShadow = true; body.receiveShadow = true;
    this.root.add(body);

    const brass = new THREE.MeshStandardMaterial({ color: '#d4a640', roughness: 0.3, metalness: 0.85 });
    for (const x of [-0.26, 0, 0.26]) {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(x ? 0.045 : 0.06, 12, 8), brass);
      finial.position.set(x, x ? 2.42 : 2.72, 0.05);
      this.root.add(finial);
    }

    // The face.
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.24, 48), new THREE.MeshStandardMaterial({ map: dialTexture(), roughness: 0.6 }));
    dial.position.set(0, 2.0, 0.214);
    this.root.add(dial);
    this.dialGlow = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.3, 48), new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: 0, depthWrite: false }));
    this.dialGlow.position.set(0, 2.0, 0.216);
    this.root.add(this.dialGlow);

    const iron = new THREE.MeshStandardMaterial({ color: '#1d1712', roughness: 0.5, metalness: 0.4 });
    const hand = (length, width) => {
      const pivot = new THREE.Group();
      const blade = new THREE.Mesh(new THREE.BoxGeometry(width, length, 0.008), iron);
      blade.position.y = length / 2 - 0.02;
      pivot.add(blade);
      pivot.position.set(0, 2.0, 0.226);
      this.root.add(pivot);
      return pivot;
    };
    this.hourHand = hand(0.13, 0.024);
    this.minuteHand = hand(0.2, 0.016);
    this.minuteHand.position.z = 0.232;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 12), brass);
    cap.rotation.x = Math.PI / 2; cap.position.set(0, 2.0, 0.24);
    this.root.add(cap);

    // The pendulum, behind the glass.
    this.pendulum = new THREE.Group();
    this.pendulum.position.set(0, 1.55, 0.1);
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.7, 0.01), brass);
    rod.position.y = -0.35;
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 28), brass);
    bob.rotation.x = Math.PI / 2; bob.position.y = -0.72;
    this.pendulum.add(rod, bob);
    this.root.add(this.pendulum);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.96), new THREE.MeshStandardMaterial({ color: '#cfe0e8', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false }));
    glass.position.set(0, 1.08, 0.172);
    this.root.add(glass);
    // Dark inside the trunk, so the brass shows against it.
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 1.0), new THREE.MeshStandardMaterial({ color: '#2a140b', roughness: 1 }));
    inside.position.set(0, 1.08, 0.166);
    this.root.add(inside);

    // The ring of the strike, widening from the face.
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    this.ring.position.set(0, 2.0, 0.25);
    this.root.add(this.ring);
  },

  tick() {
    if (!showing(this.el)) return;
    const t = stepSeconds();
    const { minute0, minute1, wait, over, swing, strike: at } = this.data;
    const minutes = lerp(minute0, minute1, smooth((t - wait) / Math.max(0.05, over)));
    this.minuteHand.rotation.z = -((minutes % 60) / 60) * TAU;
    this.hourHand.rotation.z = -(((minutes / 60) % 12) / 12) * TAU;
    // Tick, tock: one swing a second, as a long-case clock does.
    this.pendulum.rotation.z = THREE.MathUtils.degToRad(swing) * Math.sin(lessonSeconds() * Math.PI);

    const since = at >= 0 ? t - at : -1;
    if (since >= 0 && since < 3) {
      this.root.rotation.z = 0.02 * Math.sin(since * 40) * Math.exp(-since * 3);
      const k = since / 1.8;
      this.ring.scale.setScalar(0.3 + k * 1.6);
      this.ring.material.opacity = 0.7 * (1 - clamp01(k));
      this.dialGlow.material.opacity = 0.9 * Math.exp(-since * 1.2);
    } else {
      this.root.rotation.z = 0;
      this.ring.material.opacity = 0;
      this.dialGlow.material.opacity = 0;
    }
  },

  remove() {
    this.el.removeObject3D('clock');
  },
});

/* -------------------------------------------------------- the mouse hole -- */

AFRAME.registerComponent('mousehole', {
  schema: { width: { type: 'number', default: 0.22 } },
  init() {
    const w = this.data.width, h = w * 1.05;
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(-w / 2, h - w / 2);
    shape.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
    shape.lineTo(w / 2, 0);
    shape.closePath();
    const hole = new THREE.Mesh(new THREE.ShapeGeometry(shape, 16), new THREE.MeshBasicMaterial({ color: '#120b07' }));
    const rimShape = new THREE.Shape();
    const r = w / 2 + 0.025;
    rimShape.moveTo(-r, 0); rimShape.lineTo(-r, h - w / 2); rimShape.absarc(0, h - w / 2, r, Math.PI, 0, true); rimShape.lineTo(r, 0); rimShape.closePath();
    const rim = new THREE.Mesh(new THREE.ShapeGeometry(rimShape, 16), new THREE.MeshStandardMaterial({ color: '#7a5a3e', roughness: 1 }));
    rim.position.z = -0.002;
    const group = new THREE.Group();
    group.add(rim, hole);
    this.el.setObject3D('mesh', group);
  },
  remove() { this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------------- the fort -- */

AFRAME.registerComponent('fortwall', {
  schema: {
    length: { type: 'number', default: 16 },
    height: { type: 'number', default: 2.2 },
    thick: { type: 'number', default: 0.9 },
    color: { type: 'color', default: '#b5653f' },
    /** x of the gate tower's middle. */
    gate: { type: 'number', default: -5 },
    /** Half the width of the gap in the battlements over the middle, where Humpty sits. */
    seat: { type: 'number', default: 0.62 },
  },

  init() {
    const { length, height, thick, color, gate, seat } = this.data;
    const parts = [];
    const shadeA = [0.86, 1.02], shadeB = [0.9, 1.06];
    const box = (w, h, d, x, y, z, shade = shadeA) => parts.push({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z), color, shade });

    const towerW = 3.2, towerH = height + 2.2, opening = 2.2, archTop = 3.0;
    const left = -length / 2, right = length / 2;
    const gapA = gate - towerW / 2, gapB = gate + towerW / 2;
    // The wall, in two runs either side of the gate tower.
    for (const [a, b] of [[left, gapA], [gapB, right]]) {
      if (b - a > 0.01) box(b - a, height, thick, (a + b) / 2, height / 2, 0);
    }
    // A string course just under the battlements.
    box(length, 0.12, thick + 0.12, 0, height - 0.06, 0, shadeB);
    // Battlements (merlons), with the seat left open.
    const merlon = 0.62, every = 1.05;
    for (let x = left + 0.5; x < right; x += every) {
      if (Math.abs(x) < seat + merlon / 2) continue;
      if (x > gapA - 0.3 && x < gapB + 0.3) continue;
      box(merlon, 0.6, thick * 0.55, x, height + 0.3, thick * 0.2, x % 2 ? shadeA : shadeB);
    }

    // The gate tower: a block with an arched way through it.
    const outline = new THREE.Shape();
    outline.moveTo(-towerW / 2, 0); outline.lineTo(towerW / 2, 0); outline.lineTo(towerW / 2, towerH); outline.lineTo(-towerW / 2, towerH); outline.closePath();
    const way = new THREE.Path();
    const r = opening / 2;
    way.moveTo(-r, 0); way.lineTo(-r, archTop - r); way.absarc(0, archTop - r, r, Math.PI, 0, true); way.lineTo(r, 0); way.closePath();
    outline.holes.push(way);
    const tower = new THREE.ExtrudeGeometry(outline, { depth: thick + 0.5, bevelEnabled: false, curveSegments: 20 });
    tower.translate(0, 0, -(thick + 0.5) / 2);
    parts.push({ geometry: tower, matrix: place(gate, 0, 0), color: '#a9583a', shade: shadeB });
    for (let x = gate - towerW / 2 + 0.35; x <= gate + towerW / 2 - 0.3; x += 0.85) box(0.55, 0.55, thick + 0.5, x, towerH + 0.27, 0, shadeB);
    // A small domed kiosk (chhatri) on the tower.
    // Round bastions at both ends.
    for (const x of [left, right]) {
      parts.push({ geometry: new THREE.CylinderGeometry(1.5, 1.7, height + 1, 20), matrix: place(x, (height + 1) / 2, 0), color, shade: shadeA });
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * TAU;
        box(0.5, 0.55, 0.4, x + Math.sin(a) * 1.4, height + 1.27, Math.cos(a) * 1.4);
      }
    }
    const mesh = new THREE.Mesh(layStone(mergeParts(parts)), stoneMaterial('ashlar'));
    mesh.castShadow = true; mesh.receiveShadow = true;

    // The dark of the way through the gate, and a wooden door half open in it.
    const group = new THREE.Group();
    group.add(mesh);
    const chhatri = new THREE.Group();
    const pillar = new THREE.MeshStandardMaterial({ color: '#c47a52', roughness: 0.9 });
    for (const [px, pz] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8), pillar);
      p.position.set(px, 0.45, pz); chhatri.add(p);
    }
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.0), pillar);
    slab.position.y = 0.96; chhatri.add(slab);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9a57e', roughness: 0.85 }));
    dome.position.y = 1.02; chhatri.add(dome);
    chhatri.position.set(gate, towerH, 0);
    chhatri.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    group.add(chhatri);
    this.el.setObject3D('mesh', group);
  },

  remove() { this.el.removeObject3D('mesh'); },
});

/* ----------------------------------------------------------- Humpty Dumpty -- */

/**
 * His skin, painted: cream shell, a blue belt with a gold buckle and a red
 * bow at the front (the front is the middle of the picture), and his face.
 * `face`: smile | oh | sad | happy. `crack`, `bandage`: drawn over the shell.
 */
const humptyPictures = new Map();
function humptyTexture(face, crack, bandage) {
  const key = `${face}${crack ? 'c' : ''}${bandage ? 'b' : ''}`;
  if (humptyPictures.has(key)) return humptyPictures.get(key);
  const texture = canvasTexture(1024, 512, (ctx, w, h) => {
    // The shell, cream with a few freckles.
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#f3e6cc');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i += 1) {
      ctx.fillStyle = `rgba(190,150,100,${0.12 + (i % 4) * 0.04})`;
      ctx.beginPath(); ctx.arc((i * 211) % w, (i * 97) % h, 2 + (i % 3), 0, TAU); ctx.fill();
    }
    // The belt: v runs from the bottom (0) to the top (1); the picture's top is the egg's top.
    const beltY = h * 0.6;
    ctx.fillStyle = '#2f5fb3'; ctx.fillRect(0, beltY, w, h * 0.09);
    ctx.fillStyle = '#244a8c'; ctx.fillRect(0, beltY + h * 0.075, w, h * 0.015);
    const mid = w / 2;
    ctx.fillStyle = '#e8b730'; ctx.fillRect(mid - 26, beltY + 2, 52, h * 0.09 - 4);
    ctx.fillStyle = '#2f5fb3'; ctx.fillRect(mid - 14, beltY + 12, 28, h * 0.09 - 24);
    // The bow, just over the belt.
    ctx.fillStyle = '#d6332e';
    ctx.beginPath(); ctx.moveTo(mid, beltY - 8); ctx.lineTo(mid - 70, beltY - 42); ctx.lineTo(mid - 70, beltY + 22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(mid, beltY - 8); ctx.lineTo(mid + 70, beltY - 42); ctx.lineTo(mid + 70, beltY + 22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(mid, beltY - 10, 15, 0, TAU); ctx.fill();

    // The face, over the belt. Eyes, brows, cheeks, mouth.
    const eyeY = h * 0.32, eyeX = 58;
    ctx.fillStyle = '#ffffff';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(mid + s * eyeX, eyeY, 30, 38, 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#2b1d14'; ctx.lineWidth = 4;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(mid + s * eyeX, eyeY, 30, 38, 0, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = '#2b1d14';
    const look = face === 'sad' ? 10 : 4;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(mid + s * eyeX, eyeY + look, face === 'oh' ? 12 : 15, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffffff';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(mid + s * eyeX + 5, eyeY + look - 6, 5, 0, TAU); ctx.fill(); }
    // Brows.
    ctx.strokeStyle = '#5a3a24'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      const lift = face === 'oh' ? -16 : face === 'sad' ? 6 : 0;
      const tilt = face === 'sad' ? -10 * s : 0;
      ctx.moveTo(mid + s * (eyeX - 26), eyeY - 52 + lift - tilt);
      ctx.quadraticCurveTo(mid + s * eyeX, eyeY - 64 + lift, mid + s * (eyeX + 26), eyeY - 52 + lift + tilt);
      ctx.stroke();
    }
    // Cheeks.
    ctx.fillStyle = 'rgba(240,120,120,0.35)';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(mid + s * 105, eyeY + 52, 26, 16, 0, 0, TAU); ctx.fill(); }
    // The mouth.
    const mouthY = eyeY + 70;
    ctx.strokeStyle = '#7a2a1e'; ctx.lineWidth = 7;
    if (face === 'oh') {
      ctx.fillStyle = '#7a2a1e';
      ctx.beginPath(); ctx.ellipse(mid, mouthY + 6, 16, 22, 0, 0, TAU); ctx.fill();
    } else if (face === 'sad') {
      ctx.beginPath(); ctx.arc(mid, mouthY + 34, 30, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke();
    } else {
      const wide = face === 'happy' ? 52 : 40;
      ctx.fillStyle = face === 'happy' ? '#8a2b20' : 'rgba(0,0,0,0)';
      ctx.beginPath(); ctx.arc(mid, mouthY - 14, wide, 0.15 * Math.PI, 0.85 * Math.PI);
      if (face === 'happy') { ctx.closePath(); ctx.fill(); } else ctx.stroke();
    }
    // A crack down his side: a zigzag line.
    if (crack) {
      ctx.strokeStyle = '#5b4a36'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
      ctx.beginPath();
      let x = mid + 150, y = h * 0.08;
      ctx.moveTo(x, y);
      for (let i = 0; i < 7; i += 1) { x += i % 2 ? 22 : -18; y += h * 0.07; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // A plaster over the crack.
    if (bandage) {
      ctx.save();
      ctx.translate(mid + 150, h * 0.3);
      for (const turn of [0.6, -0.6]) {
        ctx.save(); ctx.rotate(turn);
        ctx.fillStyle = '#f0c9a0'; ctx.fillRect(-70, -18, 140, 36);
        ctx.fillStyle = '#e2b088'; ctx.fillRect(-22, -18, 44, 36);
        ctx.fillStyle = 'rgba(150,100,70,0.5)';
        for (let i = 0; i < 6; i += 1) { ctx.beginPath(); ctx.arc(-55 + i * 22, 0, 2.5, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      ctx.restore();
    }
  });
  humptyPictures.set(key, texture);
  return texture;
}

/** The outline of an egg, round the bottom and narrower at the top: points for a lathe. */
function eggProfile(height, wide) {
  const points = [];
  const n = 28;
  for (let i = 0; i <= n; i += 1) {
    const a = (i / n) * Math.PI; // 0 at the bottom, π at the top
    const y = (1 - Math.cos(a)) / 2;
    // Fuller below the middle, narrower towards the top.
    const r = Math.sin(a) * wide * (1 - 0.18 * y) * (1 + 0.06 * Math.sin(a));
    points.push(new THREE.Vector2(Math.max(r, 0.0001), y * height));
  }
  return points;
}

/**
 * What Humpty does in each step, by `act`:
 *
 *   wave     sitting on the wall, legs swinging, waving at the child
 *   sit      sitting on the wall, legs swinging, both hands on the wall
 *   fall     sitting, wobbles, tips forward, tumbles down to the ground and
 *            lands sitting up, cracked, saying "oh!"
 *   down     on the ground, cracked, looking sad (the horses come)
 *   try      on the ground, cracked: the men hold him, he wobbles, still sad
 *   mended   on the ground, a plaster on his crack, smiling, hearts rising
 *   happy    on the ground, mended, waving
 */
AFRAME.registerComponent('humpty', {
  schema: {
    act: { type: 'string', default: 'sit' },
    /** Metres tall. */
    size: { type: 'number', default: 0.9 },
    /** Where he lands, from where he sits: [across, down, forward]. */
    land: { type: 'vec3', default: { x: 0, y: -2.2, z: 1.3 } },
    wait: { type: 'number', default: 0.6 },
  },

  init() {
    const { size } = this.data;
    this.root = new THREE.Group();
    this.el.setObject3D('humpty', this.root);
    this.body = new THREE.Group();
    this.root.add(this.body);

    const h = size, wide = size * 0.4;
    const lathe = new THREE.LatheGeometry(eggProfile(h, wide), 40, Math.PI, TAU);
    const act = this.data.act;
    const cracked = !['wave', 'sit', 'fall'].includes(act);
    const mended = act === 'mended' || act === 'happy';
    const face = act === 'fall' ? 'smile' : act === 'down' || act === 'try' ? 'sad' : mended ? 'happy' : 'smile';
    this.shell = new THREE.MeshStandardMaterial({ map: humptyTexture(face, cracked, mended), roughness: 0.55 });
    this.faces = { smile: this.shell.map, oh: humptyTexture('oh', false, false), ohCracked: humptyTexture('oh', true, false) };
    const egg = new THREE.Mesh(lathe, this.shell);
    egg.castShadow = true;
    this.body.add(egg);
    this.h = h;

    const glove = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });
    const sleeve = new THREE.MeshStandardMaterial({ color: '#f4ead8', roughness: 0.7 });
    const trouser = new THREE.MeshStandardMaterial({ color: '#2f5fb3', roughness: 0.8 });
    const shoe = new THREE.MeshStandardMaterial({ color: '#c8302b', roughness: 0.5 });

    // Arms: a pivot at each side, the arm hanging down from it.
    this.arms = [-1, 1].map((s) => {
      const pivot = new THREE.Group();
      pivot.position.set(s * wide * 0.92, h * 0.46, 0.02);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * h / 0.9, 0.025 * h / 0.9, h * 0.3, 8), sleeve);
      arm.position.y = -h * 0.15;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(h * 0.055, 12, 10), glove);
      hand.position.y = -h * 0.31;
      pivot.add(arm, hand);
      pivot.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      this.body.add(pivot);
      return { pivot, s };
    });
    // Legs: from the bottom of the egg, a little apart.
    this.legs = [-1, 1].map((s) => {
      const pivot = new THREE.Group();
      pivot.position.set(s * wide * 0.4, h * 0.1, 0.06);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * h / 0.9, 0.03 * h / 0.9, h * 0.32, 8), trouser);
      leg.position.y = -h * 0.16;
      const foot = new THREE.Mesh(new THREE.SphereGeometry(h * 0.07, 12, 10), shoe);
      foot.scale.set(0.8, 0.6, 1.4);
      foot.position.set(0, -h * 0.33, h * 0.04);
      pivot.add(leg, foot);
      pivot.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      this.body.add(pivot);
      return { pivot, s };
    });

    // Little bits of shell on the ground, after the fall.
    this.bits = new THREE.Group();
    const bitMaterial = new THREE.MeshStandardMaterial({ color: '#f7eedb', roughness: 0.6, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i += 1) {
      const bit = new THREE.Mesh(new THREE.CircleGeometry(h * 0.05, 3), bitMaterial);
      bit.rotation.x = -Math.PI / 2;
      bit.rotation.z = i * 1.3;
      bit.position.set((i - 1.5) * h * 0.28, 0.01, h * (0.3 + (i % 2) * 0.12));
      this.bits.add(bit);
    }
    this.bits.visible = cracked;
    this.root.add(this.bits);

    // Hearts, for the end.
    this.hearts = [];
    if (mended) {
      const heartShape = new THREE.Shape();
      heartShape.moveTo(0, -0.5);
      heartShape.bezierCurveTo(-0.9, 0.1, -0.5, 0.9, 0, 0.45);
      heartShape.bezierCurveTo(0.5, 0.9, 0.9, 0.1, 0, -0.5);
      const heartGeometry = new THREE.ShapeGeometry(heartShape, 12);
      for (let i = 0; i < 5; i += 1) {
        const heart = new THREE.Mesh(heartGeometry, new THREE.MeshBasicMaterial({ color: '#ff4f7b', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
        heart.scale.setScalar(h * 0.14);
        this.root.add(heart);
        this.hearts.push(heart);
      }
    }
  },

  tick() {
    if (!showing(this.el)) return;
    const t = stepSeconds();
    const { act, wait, land } = this.data;
    const h = this.h;
    const b = this.body;
    b.position.set(0, 0, 0); b.rotation.set(0, 0, 0);
    const swingLegs = (much) => this.legs.forEach(({ pivot, s }, i) => { pivot.rotation.x = -0.55 * much + 0.4 * much * Math.sin(t * 3 + i * Math.PI); pivot.rotation.z = 0; });
    const standLegs = () => this.legs.forEach(({ pivot }) => { pivot.rotation.x = -1.35; pivot.rotation.z = 0; });
    const arm = (i, out, forward = 0) => { const a = this.arms[i]; a.pivot.rotation.z = a.s * out; a.pivot.rotation.x = -forward; };
    const restArms = () => { arm(0, 0.5); arm(1, 0.5); };

    if (act === 'wave' || act === 'sit') {
      swingLegs(1);
      b.rotation.z = 0.04 * Math.sin(t * 1.3);
      if (act === 'wave') { arm(0, 0.5); arm(1, 2.4 + 0.35 * Math.sin(t * 7)); }
      else restArms();
      return;
    }

    if (act === 'fall') {
      // Sitting; at `wait` a wobble that grows; then over he goes.
      const tip = wait + 1.6, landAt = tip + 1.1;
      if (t < tip) {
        swingLegs(1 - smooth((t - wait) / 1.6) * 0.5);
        const grow = smooth((t - wait) / 1.6);
        b.rotation.z = (0.04 + 0.22 * grow) * Math.sin(t * (3 + grow * 6));
        arm(0, 0.5 + 1.4 * grow * (0.5 + 0.5 * Math.sin(t * 9)));
        arm(1, 0.5 + 1.4 * grow * (0.5 + 0.5 * Math.sin(t * 9 + 1.5)));
        this.shell.map = this.faces.smile;
        if (t > wait + 0.9) this.shell.map = this.faces.oh;
        return;
      }
      this.shell.map = t < landAt ? this.faces.oh : this.faces.ohCracked;
      const k = clamp01((t - tip) / (landAt - tip));
      // Off the edge and down: an arc, and one tumble forward.
      const x = land.x * k, z = land.z * k;
      const y = land.y * k * k + 0.25 * Math.sin(k * Math.PI);
      b.position.set(x, y, z);
      b.rotation.x = TAU * smooth(k) * 1.0;
      arm(0, 2.2 + 0.4 * Math.sin(t * 14)); arm(1, 2.2 + 0.4 * Math.sin(t * 14 + 1));
      if (t >= landAt) {
        // Landed: a little bounce, then sitting up, legs out.
        const since = t - landAt;
        b.position.set(land.x, land.y + 0.12 * Math.abs(Math.sin(since * 7)) * Math.exp(-since * 3), land.z);
        b.rotation.x = 0;
        b.rotation.z = 0.12 * Math.sin(since * 6) * Math.exp(-since * 1.5);
        standLegs();
        restArms();
        this.bits.visible = true;
        this.bits.position.set(land.x, land.y, land.z);
      } else {
        this.legs.forEach(({ pivot }, i) => { pivot.rotation.x = -0.6 + 0.6 * Math.sin(t * 12 + i); });
        this.bits.visible = false;
      }
      return;
    }

    // On the ground from here on: his `position` is where he landed.
    standLegs();
    this.bits.position.set(0, 0, 0);
    if (act === 'down') {
      b.rotation.z = 0.05 * Math.sin(t * 0.9);
      arm(0, 0.35); arm(1, 0.35);
    } else if (act === 'try') {
      // The men press him together; he wobbles, and wobbles again.
      b.rotation.z = 0.1 * Math.sin(t * 5) * (0.5 + 0.5 * Math.sin(t * 0.8));
      arm(0, 0.5); arm(1, 0.5);
    } else if (act === 'mended' || act === 'happy') {
      b.rotation.z = 0.05 * Math.sin(t * 2.2);
      b.position.y = 0.04 * Math.abs(Math.sin(t * 2.2));
      if (act === 'happy') { arm(0, 0.5); arm(1, 2.4 + 0.35 * Math.sin(t * 7)); }
      else { arm(0, 1.9, 0.6); arm(1, 1.9, 0.6); }
      this.hearts.forEach((heart, i) => {
        const k = ((t - wait - i * 0.7) % 3.5) / 3.5;
        const on = t > wait + i * 0.7 ? 1 : 0;
        heart.position.set((i - 2) * h * 0.18 + 0.05 * Math.sin(t * 2 + i), h * (1.0 + k * 1.3), 0.1);
        heart.material.opacity = on * 0.95 * Math.sin(Math.PI * clamp01(k));
      });
    }
  },

  remove() {
    this.el.removeObject3D('humpty');
  },
});

/* ------------------------------------------------------- the king's men -- */

const COATS = ['#b3262e', '#9c1f3a', '#c0392b'];
const TONES = [0.9, 0.8, 0.86];
/** How far above the head bone the top of the head is, in heights. */
const TURBAN_UP = 0.085;

/**
 * The king's men, walking in and trying. They are the school boy's model
 * (people-model.js) grown to a man's height and dressed in the king's red.
 * `men` is a list, "model x0 z0 x1 z1"
 * per man separated by `|`: where he comes from and where he stops. `walk`
 * is the second they set off (all together, a little apart), and `act` what
 * they do once there: stand | try (hands out to Humpty, then a shake of the
 * head) | hug (arms round him). `to` is where Humpty is, "x z".
 */
AFRAME.registerComponent('kingsmen', {
  schema: {
    men: { type: 'string', default: '' },
    walk: { type: 'number', default: 0.5 },
    act: { type: 'string', default: 'stand' },
    to: { type: 'vec2', default: { x: 0, y: -3 } },
    height: { type: 'number', default: 1.7 },
    pace: { type: 'number', default: 1.0 },
  },

  init() {
    this.root = new THREE.Group();
    this.el.setObject3D('men', this.root);
    this.figures = [];
    const list = this.data.men.split('|').map((s) => s.trim()).filter(Boolean).map((s) => {
      const [model, x0, z0, x1, z1] = s.split(/\s+/);
      return { model, from: [Number(x0), Number(z0)], to: [Number(x1), Number(z1)] };
    });
    list.forEach((man, i) => {
      loadPerson(this.el.sceneEl, man.model).then((template) => {
        if (this.left) return;
        // The king's men in his colours: a red coat, white trousers and a red turban.
        const figure = modelled(template, { height: this.data.height, wear: { top: COATS[i % COATS.length], bottom: '#efe6d2', skin: TONES[i % TONES.length] } });
        figure.mesh.userData.castShadow = true;
        figure.mesh.frustumCulled = false;
        const turban = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color: COATS[i % COATS.length], roughness: 0.8 }));
        const head = figure.size.h;
        turban.scale.set(head * 0.068, head * 0.05, head * 0.072);
        turban.position.set(0, head * TURBAN_UP, -head * 0.004);
        turban.castShadow = true;
        figure.bones.head.add(turban);
        figure.gait = gaitOf(figure, { bounce: 0.1 });
        this.root.add(figure.mesh);
        this.figures.push({ figure, ...man, seed: i * 1.7 + 0.4, order: i, model: template });
      }).catch((error) => console.warn('[kingsmen] no model', man.model, error));
    });
  },

  tick() {
    if (!showing(this.el) || !this.figures.length) return;
    const t = stepSeconds();
    const { walk: setOff, act, to, pace } = this.data;
    for (const man of this.figures) {
      const { figure, from, to: stop, seed, order } = man;
      const dx = stop[0] - from[0], dz = stop[1] - from[1];
      const length = Math.hypot(dx, dz);
      const gone = Math.max(0, Math.min(length, (t - setOff - order * 0.4) * pace));
      const x = from[0] + (dx * gone) / Math.max(length, 0.001), z = from[1] + (dz * gone) / Math.max(length, 0.001);
      figure.mesh.position.set(x, 0, z);
      const arrived = gone >= length - 0.001;
      if (!arrived) {
        figure.mesh.rotation.y = Math.atan2(dx, dz);
        walk(figure, figure.pose, gone, figure.gait, t, seed);
      } else {
        // Face Humpty.
        figure.mesh.rotation.y = Math.atan2(to.x - x, to.y - z);
        stand(figure, figure.pose, t, seed);
        const p = figure.pose;
        const since = t - setOff - order * 0.4 - length / pace;
        const { h, shoulderY } = figure.size;
        const up = (y) => y - figure.rest[1] - figure.chestUp;
        if (act === 'try' || act === 'hug') {
          const much = smooth(since / 0.8);
          const reachOut = act === 'hug' ? 0.3 : 0.42;
          for (const s of [1, -1]) grasp(figure, p, s, s * h * (act === 'hug' ? 0.16 : 0.1), up(shoulderY - h * (act === 'hug' ? 0.12 : 0.28)), h * reachOut, much, 0.9);
        }
        if (act === 'try') {
          // After trying, a slow shake of the head: no, it will not go back.
          const shake = smooth((since - 2.5) / 0.4) * (since > 2.5 ? Math.sin((since - 2.5) * 6) : 0);
          lookAt(p, 0, 1, -0.6, 1);
          p[AT.head + 1] += 0.45 * shake;
        } else if (act === 'hug') {
          lookAt(p, 0, 1, -0.5, 1);
        } else {
          lookAt(p, 0, 1, -0.6, 0.8);
        }
      }
      strike(figure, figure.pose);
    }
  },

  remove() {
    this.left = true;
    for (const { figure } of this.figures) unmodel(figure);
    this.el.removeObject3D('men');
  },
});

/* ------------------------------------------------------------- the oars -- */

/**
 * Two oars, one each side of the boat, rowing. The child faces the bow, so
 * the blades dip in ahead of the child, sweep back past them as the boat is
 * pulled on, lift out flat, and swing forward again. `rate` strokes a second, from `from`;
 * before that they rest with their blades in the air. `wide` is half the
 * distance between the oarlocks, `y` their height and `z` how far ahead of
 * the child's seat they are.
 */
AFRAME.registerComponent('rowoars', {
  schema: {
    from: { type: 'number', default: 0.8 },
    rate: { type: 'number', default: 0.45 },
    wide: { type: 'number', default: 0.62 },
    y: { type: 'number', default: 0.42 },
    z: { type: 'number', default: -0.45 },
    rowing: { type: 'boolean', default: true },
    /** Where in a stroke the step begins (0 to 1), so a stroke goes on from one step to the next without a jump. */
    phase: { type: 'number', default: 0 },
    /** Whether the oars come up from rest at `from` (the first stroke), or are rowing already. */
    ease: { type: 'boolean', default: false },
  },

  init() {
    const { wide, y, z } = this.data;
    this.root = new THREE.Group();
    this.el.setObject3D('oars', this.root);
    const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), color: '#b98552', roughness: 0.7 });
    const blade = new THREE.MeshStandardMaterial({ map: woodTexture(), color: '#9c6a3e', roughness: 0.75 });
    this.oars = [-1, 1].map((s) => {
      const lock = new THREE.Group();
      lock.position.set(s * wide, y, z);
      const sweep = new THREE.Group();
      lock.add(sweep);
      const dip = new THREE.Group();
      sweep.add(dip);
      // The shaft runs out over the side, sloping down to the water; the handle comes in towards the child.
      const outward = 1.55, inward = 0.55;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, outward + inward, 8), wood);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.x = s * (outward - inward) / 2;
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 0.15), blade);
      paddle.position.x = s * (outward - 0.15);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.8 }));
      grip.rotation.z = Math.PI / 2;
      grip.position.x = -s * (inward - 0.06);
      dip.add(shaft, paddle, grip);
      dip.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      this.root.add(lock);
      return { s, sweep, dip };
    });
  },

  tick() {
    if (!showing(this.el)) return;
    const t = stepSeconds();
    const { from, rate, rowing, phase: start, ease } = this.data;
    for (const { s, sweep, dip } of this.oars) {
      let phase = 0, on = 0;
      if (rowing && (t > from || !ease)) {
        on = ease ? smooth((t - from) / 0.8) : 1;
        phase = (start + Math.max(0, t - (ease ? from : 0)) * rate) % 1;
      }
      // Pull for 60% of a stroke (blade in, sweeping back), recover for 40% (blade up, swinging forward).
      const pull = phase < 0.6;
      const k = pull ? phase / 0.6 : (phase - 0.6) / 0.4;
      const angle = pull ? lerp(0.55, -0.45, smooth(k)) : lerp(-0.45, 0.55, smooth(k));
      sweep.rotation.y = s * angle * on;
      // Down into the water while pulling (the blade end lower), lifted out while recovering.
      const down = pull ? 0.18 * Math.sin(Math.PI * Math.min(1, k * 1.15)) + 0.02 : 0;
      dip.rotation.z = -s * (0.37 + down * on) + (1 - on) * s * 0.2;
      // The blade turns flat on the way back (feathering), upright in the water.
      dip.children[1].rotation.x = pull ? Math.PI / 2 : 0;
    }
  },

  remove() {
    this.el.removeObject3D('oars');
  },
});
