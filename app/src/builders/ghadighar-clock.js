/**
 * The clock of Hickory Dickory Dock: a tall old pendulum clock of dark polished walnut, with turned columns, a white
 * enamel face in a brass ring, blued hands, a long glass door with a big brass pendulum and two weights behind it, and on top a
 * small open bell house. It has no face of its own: it is a clock.
 *
 * It stands with its middle at the group's place, its front looking along z. The ledge on top (`TOP`) is where the mouse sits.
 * PENDULUM: 0.635 m from the pin to the bob, which is just as long as a real one has to be to swing once in 0.8
 * seconds; `show` is given how far it has swung.
 */
import { as, finished as made, picture, softDot, sprites, turned } from './finish-kit.js';
import { place } from './terrain.js';
import { Boards, brassed, onlySeen, plainer } from './ghadighar-wood.js';

const TAU = Math.PI * 2, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const WALNUT = '#5e3420', DEEP = '#48271a', WARM = '#7a4528';
/** Heights: the foot, the trunk, the hood, the ledge on top. And how wide and deep each is. */
export const BASE = { h: 0.42, w: 0.74, d: 0.4 }, TRUNK = { y: 0.42, h: 0.88, w: 0.6, d: 0.32 }, HOOD = { y: 1.34, h: 0.64, w: 0.78, d: 0.38 }, TOP = 2.06, DIAL = { y: 1.66, r: 0.262, z: 0.196 };
/** The five stars along the cornice: how high, how far in front. */
export const STAR = { y: 2.012, z: 0.262 };
const PIN = 1.285, LONG = 0.635;

/** The enamel: numbers exactly round, minute marks, a thin blue ring of leaves. Only flat colours. */
function enamel(numbers = true, lit = -1) {
  const N = 1024, canvas = document.createElement('canvas'); canvas.width = canvas.height = N; const c = canvas.getContext('2d'), m = N / 2; c.fillStyle = '#fbf5e6'; c.fillRect(0, 0, N, N); c.translate(m, m); c.fillStyle = c.strokeStyle = '#1c1512';
  c.lineWidth = 3; for (const r of [0.965, 0.905]) { c.beginPath(); c.arc(0, 0, m * r, 0, TAU); c.stroke(); } for (let i = 0; i < 60; i += 1) { c.save(); c.rotate((i / 60) * TAU); const five = i % 5 === 0; c.fillRect(five ? -7 : -2.5, -m * 0.965, five ? 14 : 5, m * 0.06); c.restore(); }
  c.fillStyle = '#2f5f94'; c.strokeStyle = '#2f5f94'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, m * 0.41, 0, TAU); c.stroke(); for (let i = 0; i < 24; i += 1) { c.save(); c.rotate((i / 24) * TAU); c.translate(0, -m * 0.365); c.rotate(i % 2 ? 0.6 : -0.6); c.beginPath(); c.ellipse(0, 0, 7, 19, 0, 0, TAU); c.fill(); c.restore(); } c.beginPath(); c.arc(0, 0, m * 0.315, 0, TAU); c.stroke();
  if (numbers) { c.font = `700 ${Math.round(m * 0.255)}px Georgia, "Times New Roman", serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; for (let i = 1; i <= 12; i += 1) { const a = (i / 12) * TAU, t = String(i), b = c.measureText(t), up = (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2, side = (b.actualBoundingBoxRight - b.actualBoundingBoxLeft) / 2; c.fillStyle = i === lit ? '#c5301c' : '#1c1512'; c.fillText(t, Math.sin(a) * m * 0.705 - side, -Math.cos(a) * m * 0.705 + up); } }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map;
}

export class Clock {
  constructor(set) {
    const g = this.group = new THREE.Group(); set.add(g); const wood = new Boards(), b = BASE, t = TRUNK, h = HOOD, groove = (w, hh) => (x, y) => { const e = Math.min(w / 2 - Math.abs(x), hh / 2 - Math.abs(y)); return mix(0.45, 1, smooth(e / 0.02)); };
    // The foot: a plinth, a case with a raised panel, a cap.
    wood.moulding([[0.02, 0], [0.02, 0.06], [0.012, 0.075], [0, 0.085]], b.w, b.d, 0, 0, 0, DEEP); wood.board(b.w, b.h - 0.02, b.d, 0, b.h / 2, 0, WALNUT, { r: 0.004 }); wood.board(b.w - 0.16, 0.2, 0.016, 0, 0.235, b.d / 2 + 0.004, WARM, { r: 0.007, dark: groove(b.w - 0.16, 0.2) }); wood.moulding([[0.026, -0.03], [0.03, -0.018], [0.026, -0.006], [0.01, 0.006], [0.0, 0.02], [-0.09, 0.03]], b.w, b.d, 0, b.h, 0, DEEP);
    // The trunk is open in front: two posts, a back, a floor. The door is a frame of its own.
    const T = t.y + t.h, depth = t.d; wood.board(0.034, t.h, depth, -t.w / 2 + 0.017, t.y + t.h / 2, 0, WALNUT, { r: 0.003 }); wood.board(0.034, t.h, depth, t.w / 2 - 0.017, t.y + t.h / 2, 0, WALNUT, { r: 0.003 }); wood.board(t.w - 0.05, t.h, 0.014, 0, t.y + t.h / 2, -depth / 2 + 0.03, '#7d4c2e', { r: 0.002, dark: (x, y) => mix(0.6, 1.1, smooth((0.29 - Math.abs(x)) / 0.12)) * mix(0.55, 1, smooth((t.h / 2 - y) / 0.35)) }); wood.board(t.w, 0.03, depth, 0, t.y + 0.022, 0, DEEP, { r: 0.003 });
    const zf = depth / 2, fw = t.w - 0.1, y0 = t.y + 0.055, y1 = T - 0.05, fy = (y0 + y1) / 2, fh = y1 - y0; for (const s of [-1, 1]) wood.board(0.05, fh, 0.026, s * (fw / 2 - 0.025), fy, zf + 0.004, WARM, { r: 0.008 }); for (const y of [y0 + 0.025, y1 - 0.03]) wood.board(fw, y > fy ? 0.06 : 0.05, 0.0255, 0, y, zf + 0.004, WARM, { r: 0.008 });
    // Turned columns at the corners, below and above.
    const column = (H2, r) => { const l = [[r * 1.5, 0], [r * 1.5, 0.018], [r * 1.05, 0.026], [r * 1.35, 0.04], [r * 0.9, 0.055], [r, 0.07], [r * 1.06, H2 * 0.4], [r * 0.95, H2 * 0.62]]; for (let i = 0; i < 1; i += 1) l.push([r * 0.86, H2 * 0.66], [r * 1.35, H2 * 0.69], [r * 0.86, H2 * 0.72]); l.push([r * 0.88, H2 - 0.07], [r * 1.3, H2 - 0.055], [r * 0.95, H2 - 0.04], [r * 1.4, H2 - 0.022], [r * 1.5, H2 - 0.012], [r * 1.5, H2]); return l.reverse(); };
    for (const s of [-1, 1]) { wood.lathe(column(t.h - 0.03, 0.02), s * (t.w / 2 - 0.004), t.y + 0.03, zf + 0.004, DEEP, { rows: 32, across: 9 }); wood.lathe(column(h.h - 0.05, 0.023), s * (h.w / 2 - 0.028), h.y + 0.02, h.d / 2 + 0.02, DEEP, { rows: 32, across: 9 }); }
    wood.moulding([[-0.005, -0.035], [0.018, -0.02], [0.03, 0.0], [0.09, 0.012], [0.128, 0.03], [0.132, 0.045], [0.12, 0.055]], t.w, t.d + 0.02, 0, T, 0, DEEP);
    // The hood: a frame with a round window for the face.
    { const s = new THREE.Shape(), W = h.w / 2, H2 = h.h / 2; s.moveTo(-W, -H2); s.lineTo(W, -H2); s.lineTo(W, H2); s.lineTo(-W, H2); const o = new THREE.Path(); o.absarc(0, DIAL.y - h.y - H2, DIAL.r + 0.012, 0, TAU, true); s.holes.push(o); const f = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 24 }); f.computeVertexNormals(); wood.add(f, place(0, h.y + H2, h.d / 2 - 0.03), WALNUT, { along: 'x', dark: (x, y, z, a, b2, c) => (c > 0.5 ? 1 : 0.6) }); }
    for (const s of [-1, 1]) wood.board(0.03, h.h, h.d - 0.03, s * (h.w / 2 - 0.015), h.y + h.h / 2, -0.015, WALNUT, { r: 0.002 }); wood.board(h.w - 0.05, h.h, 0.02, 0, h.y + h.h / 2, -h.d / 2 + 0.02, DEEP, { r: 0.002 });
    // Small carved leaves in the four corners of the face.
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 5; i += 1) { const a = (i - 2) * 0.42 + Math.atan2(-sy, -sx), l = 0.05 - Math.abs(i - 2) * 0.008, lx = sx * 0.262 + Math.cos(a) * l * 0.5, ly = DIAL.y + sy * 0.25 + Math.sin(a) * l * 0.5; wood.add(new THREE.SphereGeometry(1, 7, 5), place(lx, ly, h.d / 2 + 0.001, { rz: a, sx: l * 0.56, sy: 0.0105, sz: 0.011 }), WARM, { along: 'x' }); }
    // The cornice, and the ledge on which somebody can sit.
    const cy = h.y + h.h; wood.moulding([[0.0, -0.03], [0.012, -0.018], [0.016, 0.0], [0.034, 0.012], [0.052, 0.034], [0.07, 0.042], [0.074, 0.058], [0.068, 0.07]], h.w, h.d, 0, cy, 0, DEEP); wood.board(h.w + 0.136, 0.02, h.d + 0.136, 0, TOP - 0.01, 0, WALNUT, { r: 0.006 });
    // The bell house: four turned posts, a small roof with a curved front and a ball on top.
    for (const s of [-1, 1]) for (const z of [-0.05, 0.07]) wood.lathe(column(0.27, 0.0105), s * 0.1, TOP, z, WARM, { rows: 18, across: 6 }); wood.board(0.27, 0.018, 0.19, 0, TOP + 0.276, 0.01, DEEP, { r: 0.006 });
    { const s = new THREE.Shape(); s.moveTo(-0.125, 0); s.bezierCurveTo(-0.09, 0.0, -0.075, 0.075, 0, 0.085); s.bezierCurveTo(0.075, 0.075, 0.09, 0.0, 0.125, 0); const f = new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1, curveSegments: 10 }); wood.add(f, place(0, TOP + 0.285, -0.065), WALNUT, { along: 'x' }); wood.lathe([[0.001, 0.055], [0.014, 0.045], [0.018, 0.032], [0.012, 0.018], [0.007, 0.012], [0.016, 0.004], [0.017, 0]], 0, TOP + 0.37, 0.01, WARM, { rows: 14, across: 12 }); }
    g.add(this.wood = wood.mesh());

    // The face: enamel, sunk a little, in a ring of brass.
    this.plain = enamel(); this.red = enamel(true, 1); const face = new THREE.Mesh(new THREE.CircleGeometry(DIAL.r + 0.002, 64), new THREE.MeshStandardMaterial({ map: this.plain, roughness: 0.32, metalness: 0, envMapIntensity: 0.6 })); face.position.set(0, DIAL.y, DIAL.z - 0.024); face.userData = { castShadow: false, receiveShadow: true }; g.add(face); this.face = face;
    const brass = '#d8a546', tube = (R, r, z) => ({ geometry: new THREE.TorusGeometry(R, r, 6, 44), matrix: place(0, DIAL.y, z), color: brass }); const fix = [tube(DIAL.r + 0.012, 0.0125, DIAL.z - 0.002), tube(DIAL.r + 0.001, 0.004, DIAL.z - 0.012), { geometry: new THREE.SphereGeometry(0.0085, 10, 7), matrix: place(fw / 2 - 0.027, fy + 0.02, zf + 0.024), color: brass }, { geometry: new THREE.CylinderGeometry(0.0125, 0.0125, 0.004, 14), matrix: place(fw / 2 - 0.027, fy + 0.02, zf + 0.018, { rx: Math.PI / 2 }), color: brass }]; for (const s of [-1, 1]) fix.push({ geometry: new THREE.SphereGeometry(0.017, 12, 8), matrix: place(s * (h.w / 2 + 0.03), TOP + 0.022, h.d / 2 + 0.03), color: brass }, { geometry: new THREE.CylinderGeometry(0.012, 0.016, 0.01, 12), matrix: place(s * (h.w / 2 + 0.03), TOP + 0.004, h.d / 2 + 0.03), color: brass });
    g.add(brassed(made(as('brass', fix), { casts: false })));

    // The hands: blued steel, the short one with an open heart, the long one slim.
    const blue = '#1c2f5c', hand = (long, wide, heart) => { const s = new THREE.Shape(), q = heart * long; s.moveTo(-wide * 0.5, -0.045); s.lineTo(wide * 0.5, -0.045); s.lineTo(wide * 0.42, q - wide * 2.2); s.bezierCurveTo(wide * 2.8, q - wide * 1.2, wide * 2.4, q + wide * 2.2, wide * 0.42, q + wide * 2.6); s.lineTo(0, long); s.lineTo(-wide * 0.42, q + wide * 2.6); s.bezierCurveTo(-wide * 2.4, q + wide * 2.2, -wide * 2.8, q - wide * 1.2, -wide * 0.42, q - wide * 2.2); const o = new THREE.Path(); o.absellipse(0, q + wide * 0.4, wide * 1.15, wide * 1.35, 0, TAU, true, 0); s.holes.push(o); return { geometry: new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 1, curveSegments: 7 }), color: blue }; };
    const pin = (z) => ({ geometry: new THREE.CylinderGeometry(0.013, 0.015, 0.006, 20), matrix: place(0, 0, z, { rx: Math.PI / 2 }), color: blue }); this.short = made([...as('satin', hand(0.142, 0.013, 0.58), pin(0.002))], { casts: false }); this.long = made([...as('satin', hand(0.226, 0.0092, 0.66), pin(0.002)), ...as('brass', { geometry: new THREE.SphereGeometry(0.0075, 10, 7), matrix: place(0, 0, 0.006), color: brass })], { casts: false }); this.short.position.set(0, DIAL.y, DIAL.z - 0.019); this.long.position.set(0, DIAL.y, DIAL.z - 0.012); g.add(this.short, this.long);

    // The pendulum: a flat rod and a big polished bob, turned like a plate.
    const p = this.pendulum = new THREE.Group(); p.position.set(0, PIN, 0.02); g.add(p); const bob = (R) => turned([[0.001, 0.021], [R * 0.3, 0.019], [R * 0.44, 0.0135], [R * 0.52, 0.0135], [R * 0.82, 0.0115], [R * 0.93, 0.0095], [R, 0.002], [R * 0.96, -0.006], [0.001, -0.01]], { across: 30, rows: 14 }); p.add(this.bob = brassed(made(as('brass', { geometry: new THREE.BoxGeometry(0.0085, LONG, 0.004), matrix: place(0, -LONG / 2, 0), color: '#c99a42' }, { geometry: bob(0.092), matrix: place(0, -LONG, 0, { rx: Math.PI / 2 }), color: '#e0ac4c' }, { geometry: new THREE.CylinderGeometry(0.0075, 0.0075, 0.03, 10), matrix: place(0, -LONG - 0.105, 0), color: brass }), { casts: false })));
    // Two weights on their lines.
    const w = []; for (const [s, y] of [[-1, 0.9], [1, 0.82]]) w.push({ geometry: turned([[0.001, 0.105], [0.014, 0.102], [0.031, 0.094], [0.034, 0.082], [0.034, 0.012], [0.031, 0.002], [0.012, -0.004], [0.001, -0.005]], { across: 14, rows: 12 }), matrix: place(s * 0.15, y, -0.075), color: '#d3a044' }, { geometry: new THREE.CylinderGeometry(0.0022, 0.0022, 1.3 - y - 0.1, 5), matrix: place(s * 0.15, (1.3 + y + 0.1) / 2, -0.075), color: '#b98d43' }); g.add(brassed(made(as('brass', w), { casts: false })));
    // A little warm light inside the case, so that the brass is seen to move.
    this.inside = new THREE.PointLight('#ffd9a0', 0.32, 1.1, 1.6); this.inside.position.set(0, 1.02, 0.1); g.add(this.inside);

    // Glass, before the pendulum and before the face: only what is mirrored in it is seen.
    const glass = this.glass = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.04, metalness: 0, envMapIntensity: 0.8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); glass.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <opaque_fragment>', `{ // The tall window behind the child stands in the glass: two panes, soft at their edges. It moves as the head moves.
  vec3 d = normalize(vAt - cameraPosition); d.z = -d.z; float t = (2.6 - vAt.z) / max(0.05, d.z); vec2 w = vec2(vAt.x + d.x * t, vAt.y + d.y * t) - vec2(1.75, 1.9); vec2 e = smoothstep(vec2(0.0), vec2(0.22), vec2(0.62, 1.1) - abs(w)); float bar = smoothstep(0.02, 0.06, abs(w.x)) * smoothstep(0.02, 0.06, abs(w.y - 0.25)); outgoingLight += vec3(1.0, 0.95, 0.86) * 0.16 * e.x * e.y * bar; }
#include <opaque_fragment>`); };
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.09, fh - 0.1), glass); pane.position.set(0, fy, zf + 0.006); const lens = new THREE.Mesh(new THREE.CircleGeometry(DIAL.r + 0.006, 48), glass); lens.position.set(0, DIAL.y, DIAL.z + 0.001); for (const m of [pane, lens]) { m.userData = { castShadow: false, receiveShadow: false }; m.renderOrder = 3; g.add(m); }

    // The bell and its little hammer.
    const bell = this.bell = new THREE.Group(); bell.position.set(0, TOP + 0.252, 0.01); g.add(bell); bell.add(brassed(made(as('brass', { geometry: turned([[0.001, 0.0], [0.018, -0.002], [0.034, -0.012], [0.042, -0.032], [0.047, -0.06], [0.056, -0.083], [0.068, -0.096], [0.067, -0.1], [0.055, -0.092], [0.044, -0.07]], { across: 18, rows: 12 }), color: '#e3b04e' }, { geometry: new THREE.TorusGeometry(0.0095, 0.003, 6, 12), matrix: place(0, 0.006, 0), color: brass }, { geometry: new THREE.SphereGeometry(0.0125, 10, 7), matrix: place(0, -0.1, 0), color: '#a87a28' }), { casts: false })));
    const ham = this.hammer = new THREE.Group(); ham.position.set(0.082, TOP + 0.06, 0.035); g.add(ham); ham.add(made([...as('steel', { geometry: new THREE.CylinderGeometry(0.0028, 0.0028, 0.105, 7), matrix: place(0, 0.052, 0), color: '#8d8f94' }), ...as('brass', { geometry: new THREE.CylinderGeometry(0.0105, 0.0105, 0.026, 12), matrix: place(0, 0.105, 0, { rz: Math.PI / 2 }), color: brass })], { casts: false }));

    // Five brass stars along the cornice, under the crown: dull until they are won, then as bright as gold.
    this.stars = [0, 1, 2, 3, 4].map((i) => { const s = new THREE.Shape(); for (let q = 0; q < 10; q += 1) { const a = (q / 10) * TAU + Math.PI / 2, r = q % 2 ? 0.021 : 0.047; s[q ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const m = brassed(made(as('brass', { geometry: new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 }), color: '#7d6038' }), { casts: false })); m.position.set((i - 2) * 0.158, STAR.y, STAR.z); g.add(m); return m; });
    this.gold = new THREE.MeshStandardMaterial({ color: '#ffc22e', metalness: 0.55, roughness: 0.28, emissive: '#c47a00', emissiveIntensity: 0.55 }); this.lit = this.stars.map((s) => { const m = new THREE.Mesh(s.geometry, this.gold); m.position.copy(s.position); m.position.z += 0.002; m.userData = { castShadow: false, receiveShadow: false }; m.visible = false; g.add(m); return m; }); this.flyer = new THREE.Mesh(this.stars[0].geometry, this.gold); this.flyer.userData = { castShadow: false, receiveShadow: false }; this.flyer.visible = false; set.add(this.flyer);
    this.shine = sprites(14, softDot(), { order: 4, glow: 1 }); g.add(this.shine.mesh);
  }
  /** Triangles nobody can see are left out, once it stands where it stands. */
  trim() { this.group.updateMatrix(); for (const m of this.group.children) if (m.isMesh && m !== this.face) { m.updateMatrix(); onlySeen(m, this.group.matrix, 0.05); if (m.geometry.index?.count > 1500) plainer(m, 0.013); } }
  remove() { this.red.dispose(); this.gold.dispose(); this.plain.dispose(); this.face.material.dispose(); this.glass.dispose(); this.shine.dispose(); }

  /** `hours`: the time, as 12.9167 is five to one. `swing`: -1 to 1. `struck`: seconds since the bell was struck, or less than 0. `shiver`: how much the whole case trembles. */
  show({ hours, swing, struck = -1, clock = 0, shiver = 0, one = 0, awake = [] }) {
    this.short.rotation.z = -(hours / 12) * TAU; this.long.rotation.z = -(hours % 1) * TAU; this.pendulum.rotation.z = 0.15 * swing; const ring = struck >= 0 ? Math.exp(-struck * 1.3) : 0; this.bell.rotation.z = 0.32 * ring * Math.sin(struck * 15); this.hammer.rotation.z = struck >= -0.35 ? mix(-0.5, 0.05, struck < 0 ? 1 - smooth(-struck / 0.12) : 1) * (struck < 0 ? 1 : Math.exp(-struck * 5)) - 0.24 : -0.24;
    this.group.position.x = this.home.x + shiver * 0.004 * Math.sin(clock * 90); this.shine.begin(); const s = Math.max(0, 1 - Math.abs(swing) * 1.6); this.shine.add(0.15 * swing * LONG - 0.03, PIN - LONG + 0.035, 0.19, 0.12 * s, 0.12 * s, '#fff2cf', 0.7 * s); this.face.material.map = one > 0.5 ? this.red : this.plain; if (one > 0) { const q = 0.9 + 0.1 * Math.sin(clock * 4); this.shine.add(Math.sin(TAU / 12) * DIAL.r * 0.705, DIAL.y + Math.cos(TAU / 12) * DIAL.r * 0.705, DIAL.z + 0.004, 0.19 * q, 0.19 * q, '#ffb43a', 0.6 * one); } this.shine.end();
    this.lit.forEach((m, i) => { const k = awake[i] ?? 0; m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k * 1.12)); m.rotation.z = (1 - Math.min(1, k)) * 2.2; });
  }
  at(x, z) { this.home = { x, z }; this.group.position.set(x, this.group.position.y, z); return this; }
}
