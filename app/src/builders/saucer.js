/**
 * A saucer: the small white plate a teacup stands on.
 *
 * The count-and-match lesson (tools/build/countmatch.js) puts one cup on each
 * saucer at a roadside chai stall, as the voice counts "one cup, one saucer".
 * The free tea sets in the library are cups alone, and a dinner plate made
 * small reads as a plate, so the saucer is turned here as a potter turns it:
 * a shallow dish with a ring in the middle where the cup sits, and a thin
 * coloured line round its rim, as a dhaba's china has.
 *
 * The origin is the middle of its foot, on whatever it stands on.
 *
 * Params:
 *   size   across, in metres (default 0.16)
 *   rim    the colour of the line round the rim (default a blue)
 */

AFRAME.registerComponent('saucer', {
  schema: {
    size: { type: 'number', default: 0.16 },
    rim: { type: 'color', default: '#2a5db0' },
  },

  init() {
    const r = this.data.size / 2;
    // The profile from the middle out, then back in along the top: foot ring, well, wall, lip.
    const out = [
      [0, 0.004], [0.42, 0.004], [0.46, 0], [0.52, 0], [0.55, 0.02], [0.8, 0.07], [0.97, 0.13], [1, 0.15],
      [0.985, 0.165], [0.95, 0.15], [0.78, 0.095], [0.56, 0.05], [0.5, 0.045], [0.4, 0.05], [0, 0.05],
    ].map(([x, y]) => new THREE.Vector2(x * r, y * r));
    const body = new THREE.LatheGeometry(out, 48);
    body.computeVertexNormals();
    const china = new THREE.MeshStandardMaterial({ color: '#f7f6f2', roughness: 0.28, metalness: 0 });
    const line = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.955, r * 0.018, 6, 64),
      new THREE.MeshStandardMaterial({ color: this.data.rim, roughness: 0.35, metalness: 0 }),
    );
    line.rotation.x = Math.PI / 2;
    line.position.y = r * 0.145;
    const group = new THREE.Group();
    group.add(new THREE.Mesh(body, china), line);
    group.traverse((node) => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.getObject3D('mesh')?.traverse((node) => {
      if (!node.isMesh) return;
      node.geometry.dispose();
      node.material.dispose();
    });
    this.el.removeObject3D('mesh');
  },
});
