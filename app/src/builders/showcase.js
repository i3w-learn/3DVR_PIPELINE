/**
 * A showcase: a plain room of one colour that hides the land, so there is
 * nothing to look at but the one thing being shown.
 *
 *   showcase   a round wall and a floor of one deep colour, with a soft pool
 *              of light where the thing is shown
 *
 * Made for the money lesson (tools/build/coins.js). A coin is a small pale
 * disc, and in front of a shop full of packets a child's eye goes to the
 * packets: the coin's name hung over the shelves could not be read at all.
 * A lesson shows this for the steps that are about one small thing, and
 * leaves it out of the steps that are about the place.
 *
 * It is a lesson's object, not a land's: it is put where the child stands,
 * and every step that lists it has the land hidden behind it. The wall is
 * near (a few metres), so it stands between the child and the buildings, and
 * anything the lesson shows must be inside it.
 *
 * ## Why it is not lit
 *
 * Wall and floor are drawn in their own colours, taking no light. A floor
 * that took the sun would never be the colour of the wall, and a line would
 * show where they meet; it would also take the shadows of the buildings it
 * is hiding. The colour is worked out at each corner of the room from how far
 * that corner is from `glow`, so the pool of light runs from the floor up the
 * wall behind the thing with no join.
 *
 * ## Shadows
 *
 * Since the floor takes no light it takes no shadow, and a thing with no
 * shadow hangs in a picture of a room, not in a room. So every model the
 * lesson is showing inside the room gets a soft dark patch on the floor
 * straight under it, which follows it as it moves and fades as it goes up.
 *
 * Params:
 *   radius   how far off the wall is, in metres (default 4.6)
 *   floor    how high its floor lies over the land's own ground (default 0.05):
 *            over every path a land lays, so none shows through. What the
 *            lesson stands on the floor stands at this height.
 *   color    the colour of the room away from the light (default a deep green)
 *   light    the colour at the middle of the pool of light
 *   glow     where the middle of the pool is, from the middle of the room
 *   spread   how far the pool reaches, in metres
 *   fade     seconds it takes to come up when it is first shown (default 0.45)
 */

const PATCHES = 6;

/** A soft round dark patch, drawn once and shared. */
let soft = null;
function softTexture() {
  if (soft) return soft;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d');
  const fill = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  fill.addColorStop(0, 'rgba(0,0,0,1)');
  fill.addColorStop(0.45, 'rgba(0,0,0,0.55)');
  fill.addColorStop(1, 'rgba(0,0,0,0)');
  pen.fillStyle = fill;
  pen.fillRect(0, 0, 64, 64);
  soft = new THREE.CanvasTexture(canvas);
  return soft;
}

AFRAME.registerComponent('showcase', {
  schema: {
    radius: { type: 'number', default: 4.6 },
    floor: { type: 'number', default: 0.05 },
    color: { type: 'color', default: '#0b2f2a' },
    light: { type: 'color', default: '#2f8f78' },
    glow: { type: 'vec3', default: { x: 0, y: 0.7, z: -3.4 } },
    spread: { type: 'number', default: 2.6 },
    fade: { type: 'number', default: 0.45 },
  },

  init() {
    const { radius, color, light, glow, spread } = this.data;
    const FLOOR = this.data.floor;
    const dark = new THREE.Color(color), bright = new THREE.Color(light), tint = new THREE.Color();
    const middle = new THREE.Vector3(glow.x, glow.y, glow.z), corner = new THREE.Vector3();

    /** Colour every corner of a shape by how far it is from the middle of the pool of light. */
    const paint = (geometry) => {
      const position = geometry.getAttribute('position');
      const colours = [];
      for (let i = 0; i < position.count; i += 1) {
        const far = corner.fromBufferAttribute(position, i).distanceTo(middle) / spread;
        tint.copy(dark).lerp(bright, Math.exp(-far * far));
        colours.push(tint.r, tint.g, tint.b);
      }
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
      return geometry;
    };

    this.paintMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false });

    // The wall and roof: the top half of a ball, seen from inside.
    const wall = new THREE.Mesh(paint(new THREE.SphereGeometry(radius, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2)), this.paintMaterial);
    wall.position.y = FLOOR;

    // The floor: rings of corners, so the pool of light is round on it too.
    const rings = new THREE.RingGeometry(0.001, radius, 64, 24);
    rings.rotateX(-Math.PI / 2);
    rings.translate(0, FLOOR, 0);
    const floor = new THREE.Mesh(paint(rings), this.paintMaterial);

    this.room = new THREE.Group();
    this.room.add(wall, floor);
    this.room.traverse((node) => { if (node.isMesh) { node.castShadow = false; node.receiveShadow = false; node.userData.castShadow = false; } });

    // The patches under the things shown.
    this.patchMaterials = [];
    this.patches = [];
    const flat = new THREE.PlaneGeometry(1, 1);
    flat.rotateX(-Math.PI / 2);
    for (let i = 0; i < PATCHES; i += 1) {
      const material = new THREE.MeshBasicMaterial({ map: softTexture(), color: '#000000', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
      const patch = new THREE.Mesh(flat, material);
      patch.position.y = FLOOR + 0.004 + i * 0.0005;
      patch.renderOrder = 2;
      patch.visible = false;
      patch.userData.castShadow = false;
      this.patchMaterials.push(material);
      this.patches.push(patch);
      this.room.add(patch);
    }
    this.flat = flat;

    this.el.setObject3D('showcase', this.room);
    this.box = new THREE.Box3();
    this.here = new THREE.Vector3();
    this.shownSince = null;
  },

  tick(time) {
    const o = this.el.object3D;
    if (!o.visible) { this.shownSince = null; return; }
    // "Eyes on me" puts the whole class in the dark; the room goes with it.
    this.room.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;

    // Coming up when first shown.
    if (this.shownSince === null) this.shownSince = time;
    const up = this.data.fade > 0 ? Math.min(1, (time - this.shownSince) / (this.data.fade * 1000)) : 1;
    const material = this.paintMaterial;
    if (up < 1) { material.transparent = true; material.opacity = up; } else if (material.transparent) { material.transparent = false; material.opacity = 1; material.needsUpdate = true; }

    // A soft dark patch under each model the lesson is showing inside the room.
    const stage = this.el.parentNode;
    o.getWorldPosition(this.here);
    const reach = this.data.radius - 0.2;
    let used = 0;
    for (const el of stage?.children ?? []) {
      if (used >= PATCHES) break;
      if (el === this.el || !el.object3D?.visible || el.classList.contains('prop') || !el.hasAttribute('gltf-model')) continue;
      const mesh = el.getObject3D('mesh');
      if (!mesh) continue;
      this.box.setFromObject(mesh);
      if (this.box.isEmpty()) continue;
      const x = (this.box.min.x + this.box.max.x) / 2, z = (this.box.min.z + this.box.max.z) / 2;
      if (Math.hypot(x - this.here.x, z - this.here.z) > reach) continue;
      const wide = this.box.max.x - this.box.min.x, deep = this.box.max.z - this.box.min.z;
      const high = Math.max(0, this.box.min.y - this.here.y - this.data.floor);
      const patch = this.patches[used];
      // In the room's own space: the room is not turned, only moved.
      patch.position.x = x - this.here.x;
      patch.position.z = z - this.here.z;
      // Wider and fainter the higher the thing is, as a real shadow is under a soft light.
      const grow = 1 + high * 0.35;
      patch.scale.set(Math.max(wide, 0.12) * 1.25 * grow, 1, Math.max(deep, wide * 0.38, 0.12) * 1.25 * grow);
      this.patchMaterials[used].opacity = 0.5 * up / (1 + high * 1.1);
      patch.visible = true;
      used += 1;
    }
    for (let i = used; i < PATCHES; i += 1) this.patches[i].visible = false;
  },

  remove() {
    this.room.traverse((node) => { if (node.isMesh && node.geometry !== this.flat) node.geometry.dispose(); });
    this.flat.dispose();
    this.paintMaterial.dispose();
    for (const material of this.patchMaterials) material.dispose();
    this.el.removeObject3D('showcase');
  },
});
