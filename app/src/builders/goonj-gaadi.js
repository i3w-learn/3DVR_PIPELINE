/**
 * The car in the lane of "Sounds around me" (goonj.js): the small car of the library ("Milano '95" by Daniel Zhabotinsky, CC-BY, raw/realcar.meta.json) without its badges and plates, its
 * glass dark with the evening in it, its lamps alight; it rolls up, stops and sounds its horn. (gaadi: car.) Registers nothing.
 */
import { shady } from './goonj-stuff.js';

export class Gaadi {
  constructor(set, el) {
    this.group = new THREE.Group(); this.group.name = 'goonj-car'; set.add(this.group); this.group.visible = false; this.stuffs = []; const loader = new THREE.GLTFLoader(), draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    loader.load('assets/models/realcar.glb', (r) => { if (this.gone) return; const s = r.scene, box = new THREE.Box3(), out = []; s.traverse((o) => { if (o.isMesh && /plate|badge/i.test(`${o.name} ${o.material?.name}`)) out.push(o); }); for (const o of out) o.removeFromParent(); s.updateMatrixWorld(true); box.setFromObject(s); const size = box.getSize(new THREE.Vector3()), along = size.x > size.z, k = 3.75 / Math.max(size.x, size.z), mid = box.getCenter(new THREE.Vector3()), g = new THREE.Group(); s.position.sub(mid); s.position.y += size.y / 2; g.scale.setScalar(k); g.rotation.y = (along ? 0 : Math.PI / 2) + Math.PI; g.add(s); this.group.add(g); this.tall = size.y * k; this.wide = (along ? size.z : size.x) * k;
      s.traverse((o) => { if (!o.isMesh) return; shady(o, false, true); const m = o.material; this.stuffs.push(m); m.envMapIntensity = 0.5; if (/Lights_and_Glass/i.test(m.name) && /Transp/i.test(m.name)) { m.transparent = false; m.opacity = 1; m.color?.set('#10151d'); m.roughness = 0.12; m.metalness = 0.2; m.map = null; } if (/Body/i.test(m.name)) { m.roughness = 0.34; m.map = null; m.color.set('#a8281c'); } this[m.name] = m; }); const sh = shady(new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.7, this.wide * 0.86).translate(0, 0.55, 0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), true, false); this.group.add(sh); this.stuffs.push(sh.material); this.ready = true; }, undefined, (e) => { console.error('[goonj] no car', e); this.ready = true; });
  }
  show(on, x, z, yaw, dip = 0) { const g = this.group; g.visible = Boolean(on); if (on) { g.position.set(x, -0.02, z); g.rotation.set(0, yaw, dip); } }
  remove() { this.gone = true; this.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); for (const m of this.stuffs) { for (const t of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) m[t]?.dispose(); m.dispose(); } this.group.removeFromParent(); }
}
