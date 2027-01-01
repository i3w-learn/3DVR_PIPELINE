/**
 * The girl's map in "Places around us" (nukkad.js): a sheet of paper with a winding street and room for eight painted houses. Small beside the cards, where each right
 * answer puts the next house in; large at the end, when it is full and each house hops at its name. (naksha: map.) Registers nothing.
 */
import { picture, quiet } from './nukkad-stuff.js';

const CELL = 0.58, W = 4 * CELL + 0.16, H = 2 * CELL + 0.2;
export const houseAt = (j) => [(j % 4 - 1.5) * CELL, j < 4 ? 0.33 : -0.27];
export class Naksha {
  constructor(root) {
    const g = this.group = new THREE.Group(), c = document.createElement('canvas'), k = 440, x = c.getContext('2d'); g.visible = false; root.add(g); c.width = Math.round(W * k); c.height = Math.round(H * k); const w = c.width, h = c.height; x.fillStyle = '#b98a4c'; this.#sheet(x, 5, w, h); x.fill(); x.fillStyle = '#f7e6bd'; this.#sheet(x, 15, w, h); x.fill(); x.lineCap = x.lineJoin = 'round';
    const path = () => { x.beginPath(); x.moveTo(0.04 * w, 0.475 * h); x.lineTo(0.88 * w, 0.475 * h); x.bezierCurveTo(1.0 * w, 0.475 * h, 1.0 * w, 0.91 * h, 0.88 * w, 0.91 * h); x.lineTo(0.05 * w, 0.91 * h); x.stroke(); }; x.strokeStyle = '#d3ad72'; x.lineWidth = 34; path(); x.strokeStyle = '#fbf2d8'; x.lineWidth = 5; x.setLineDash([22, 24]); path(); this.paper = new THREE.CanvasTexture(c); this.paper.colorSpace = THREE.SRGBColorSpace; this.paper.anisotropy = 8;
    const basic = (more) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthWrite: false, depthTest: false, ...more }); this.back = quiet(new THREE.Mesh(new THREE.PlaneGeometry(W, H), basic({ map: this.paper }))); this.back.renderOrder = 8; g.add(this.back); this.map = picture('nukkad_ghar.webp'); this.glowMap = null;
    this.houses = Array.from({ length: 8 }, (_, j) => { const geo = new THREE.PlaneGeometry(CELL * 0.96, CELL * 0.96), uv = geo.attributes.uv; for (let i = 0; i < 4; i += 1) uv.setXY(i, (j % 4 + uv.getX(i)) / 4, (j < 4 ? 0.5 : 0) + uv.getY(i) / 2); const m = quiet(new THREE.Mesh(geo, basic({ map: this.map }))); m.renderOrder = 10; g.add(m); return m; });
  }
  #sheet(x, r, w, h) { x.beginPath(); for (let i = 0; i <= 60; i += 1) { const a = i / 60, y = r + 5 * Math.sin(a * 21) + 3 * Math.sin(a * 47); if (i) x.lineTo(r + (w - 2 * r) * a, y); else x.moveTo(r, y); } for (let i = 0; i <= 60; i += 1) { const a = 1 - i / 60; x.lineTo(r + (w - 2 * r) * a, h - r + 5 * Math.sin(a * 17 + 1) + 3 * Math.sin(a * 41)); } x.closePath(); }
  /** `at`: the middle before the child; `size`; `open` 0 to 1; `house(j)`: { full: how much it is there, hop, glow }. */
  show(on, { at = [0, 0, 0], size = 1, open = 1, turn = false, house = () => ({ full: 1, hop: 0, glow: 0 }) } = {}) {
    this.group.visible = on && open > 0.01; if (!this.group.visible) return; this.group.position.set(...at); if (turn) this.group.lookAt(this.group.parent.localToWorld(new THREE.Vector3(at[0] * 0.4, 1.15, 0))); else this.group.quaternion.identity(); this.group.scale.set(size * open, size * (0.6 + 0.4 * open), 1); this.back.material.opacity = Math.min(1, open * 3);
    this.houses.forEach((m, j) => { const { full, hop, glow } = house(j), [x, y] = houseAt(j), k = 1.13 * (0.9 + 0.1 * full) * (1 + 0.24 * hop); m.position.set(x, y + 0.05 * hop + CELL * 0.48 * (k - 1) * 0.6, 0.012 + 0.05 * hop); m.scale.set(k, k, 1); const pale = 1 - full; m.material.opacity = Math.min(1, open * 1.6 - 0.6) * (1 - 0.74 * pale); m.material.color.setRGB(1 + 0.25 * glow, 1 + 0.16 * glow, 1).multiplyScalar(1 - 0.35 * pale); });
  }
  remove() { this.paper.dispose(); this.map.dispose(); for (const m of [this.back, ...this.houses]) { m.geometry.dispose(); m.material.dispose(); } }
}
