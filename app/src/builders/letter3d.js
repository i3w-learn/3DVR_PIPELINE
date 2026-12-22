/**
 * A letter with depth, floating in the sky.
 *
 * The letter lesson's one idea: the letter is huge, it hangs in the air where
 * the child is already looking, and the things it stands for arrive on the
 * sand underneath it. A `glyph` is a flat card and will not do — seen from a
 * step to the side it is a line, and it throws no shadow. This extrudes the
 * real outline of the letter, so it is a solid thing with a shadow on the
 * sand, the way a wooden block letter is.
 *
 * ## Where the outline comes from
 *
 * `lib/fonts/letters-3d.json`, built by `tools/build/letters.js` from the same
 * Noto TTFs as the atlases. The fetch happens once per page and is shared.
 *
 * ## How it moves
 *
 * On first showing it drops in from the sky and settles, then bobs and sways
 * gently for as long as it is up: a still letter reads as a sign, a moving one
 * as a character. Movement is applied to an inner group, so the entity's own
 * position stays exactly what the lesson wrote.
 *
 * ## How it is pointed at
 *
 * Not with the ring. A torus in the air in front of a letter hides the letter
 * and reads as a hoop, not a mark. The letter has a soft halo behind it that
 * breathes all the time and brightens when the letter is highlighted, and the
 * face itself warms. The ring is still set — the templates do that — but it
 * is told to draw nothing.
 *
 * Params:
 *   char    the letter, or a number of several digits such as "10" (every
 *           character must be in the JSON; the checker looks, VAL_L16)
 *   height  cap height in metres (default 1.2)
 *   depth   thickness in metres (default 0.22)
 *   color   face colour (default a school-yellow)
 *   side    colour of the extruded sides (default: the face colour, darkened)
 *   shadow  a soft shadow on the ground under the letter (default true)
 *   spacing extra room between characters, as a share of the font size
 *           (default 0). A word of solid letters needs some: set as type is,
 *           their rounded edges touch and "THREE" reads as one lump.
 *   float   bob and sway once settled (default true)
 *   drop    metres it falls in from (default 6; 0 = just appear)
 *   wait    seconds it stays unseen before it comes in (default 0): three
 *           letters shown by one step then land one after another, as the
 *           voice says them
 *   slide   metres to the side it comes in from, in place of falling
 *           (default 0; negative is the child's left): the letters of a word
 *           slide together from where they stood apart
 *   curve   how many straight pieces each curve of the outline is cut into
 *           (default 14), and
 *   bevel   how many strips the rounded edge is made of (default 4). A big
 *           letter a metre from the child needs both. A word seven metres
 *           away does not: at `curve: 3, bevel: 0` it looks the same from
 *           there and is a tenth of the triangles.
 */

const FILE = 'lib/fonts/letters-3d.json';
let outlines = null;

/** The outlines, fetched once. Also what `numberland` writes its flat digits with. */
export async function loadOutlines() {
  outlines ??= fetch(FILE).then((r) => {
    if (!r.ok) throw new Error(`${FILE}: ${r.status}`);
    return r.json();
  });
  return outlines;
}

/**
 * opentype's commands into three.js shapes, in em units.
 *
 * opentype hands the outline out with y pointing DOWN, as fonts do; three.js
 * has y up. Used as they come, every letter is upside down and — because the
 * flip also reverses the winding — inside out: the front face points away
 * from the child and is culled, and what shows is the hollow inside of the
 * side walls. A "B" flipped is still a B, which is how that got past a first
 * look. So y is negated here.
 */
function shapesFor(glyph, unitsPerEm, shift = 0) {
  const path = new THREE.ShapePath();
  const s = 1 / unitsPerEm;
  const x = (v) => (v + shift) * s; // `shift`: how far along the row this character stands, in font units
  for (const c of glyph.commands) {
    switch (c[0]) {
      case 'M': path.moveTo(x(c[1]), -c[2] * s); break;
      case 'L': path.lineTo(x(c[1]), -c[2] * s); break;
      case 'Q': path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s); break;
      case 'C': path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s); break;
      case 'Z': path.currentPath?.closePath(); break;
      default: break;
    }
  }
  // Noto's outlines are consistently wound, so holes (the inside of an A, a B,
  // an O) come out as holes rather than as second solids.
  return path.toShapes(false);
}

/**
 * Put all the faces of a word together, and all its sides together.
 *
 * Extruding several letters at once leaves the triangles in letter order:
 * the faces of the first letter, its sides, the faces of the second, its
 * sides. The renderer draws each run with one instruction, so a word of
 * eight letters was sixteen instructions where two will do. This sorts the
 * triangles into one run for each material. Nothing looks any different.
 */
function oneRunEach(geometry) {
  const runs = geometry.groups;
  if (geometry.index || runs.length <= 2) return;
  const sorted = [...runs].sort((a, b) => a.materialIndex - b.materialIndex);
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const size = attribute.itemSize, moved = new attribute.array.constructor(attribute.array.length);
    let to = 0;
    for (const run of sorted) {
      moved.set(attribute.array.subarray(run.start * size, (run.start + run.count) * size), to);
      to += run.count * size;
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(moved, size, attribute.normalized));
  }
  geometry.clearGroups();
  let start = 0;
  for (const material of new Set(sorted.map((run) => run.materialIndex))) {
    const count = sorted.filter((run) => run.materialIndex === material).reduce((sum, run) => sum + run.count, 0);
    geometry.addGroup(start, count, material);
    start += count;
  }
}

/**
 * A soft dark patch, drawn once and shared: the letter's shadow on the ground.
 *
 * The sun's own shadow of a letter is no use. The letter hangs three metres
 * up and the beach sun is low, so that shadow lands ten metres away in the
 * waves, where nobody connects it with the letter; what the child saw was a
 * thing in the air with nothing under it. This is the shadow a thing has at
 * noon, straight underneath, and it is what says how high the letter is.
 */
let shadeTexture = null;
function shade() {
  if (shadeTexture) return shadeTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(40, 30, 20, 1)');
  g.addColorStop(0.55, 'rgba(40, 30, 20, 0.72)');
  g.addColorStop(0.85, 'rgba(40, 30, 20, 0.2)');
  g.addColorStop(1, 'rgba(40, 30, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  shadeTexture = new THREE.CanvasTexture(canvas);
  return shadeTexture;
}

/**
 * A soft round glow, drawn once and shared: white in the middle, nothing at
 * the edge. White, so the letter can tint it with its own colour.
 */
let haloTexture = null;
function halo() {
  if (haloTexture) return haloTexture;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.35, 'rgba(255, 255, 255, 0.55)');
  g.addColorStop(0.7, 'rgba(255, 255, 255, 0.14)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  haloTexture = new THREE.CanvasTexture(canvas);
  haloTexture.colorSpace = THREE.SRGBColorSpace;
  return haloTexture;
}

AFRAME.registerComponent('letter3d', {
  schema: {
    char: { type: 'string', default: 'A' },
    height: { type: 'number', default: 1.2 },
    depth: { type: 'number', default: 0.22 },
    color: { type: 'color', default: '#ffd23f' },
    side: { type: 'color', default: '' },
    shadow: { type: 'boolean', default: true },
    /** Extra room between characters, as a share of the font size: for a word. */
    spacing: { type: 'number', default: 0 },
    float: { type: 'boolean', default: true },
    drop: { type: 'number', default: 6 },
    /** Seconds it stays unseen before it comes in. */
    wait: { type: 'number', default: 0 },
    /** Metres to the side it slides in from, in place of falling. */
    slide: { type: 'number', default: 0 },
    /** How many straight pieces each curve of the outline is cut into. */
    curve: { type: 'int', default: 14 },
    /** How many strips the rounded edge is made of. */
    bevel: { type: 'int', default: 4 },
  },

  async init() {
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    this.time = Math.random() * 10;
    this.settled = this.data.drop <= 0 && this.data.slide === 0;
    this.fall = 0;
    this.waiting = 0;
    this.lit = 0;          // 0 = plain, 1 = highlighted; eased between
    this.wantLit = this.el.hasAttribute('highlight');

    // Drop in the first time the letter is shown, not when the lesson loads:
    // every letter of a lesson is placed at the start and hidden, and the fall
    // has to happen in front of the child.
    this.onShown = () => this.begin();
    this.el.addEventListener('shown', this.onShown);

    // The templates ring things by setting `highlight`; the letter answers
    // with its halo instead of a hoop.
    this.onComponent = (event) => {
      if (event.detail.name !== 'highlight') return;
      this.wantLit = event.type === 'componentinitialized';
    };
    this.el.addEventListener('componentinitialized', this.onComponent);
    this.el.addEventListener('componentremoved', this.onComponent);

    const { unitsPerEm, glyphs } = await loadOutlines();
    // One character is a letter; more than one is a number such as "10". The
    // digits stand side by side, each moved along by the width the font gives
    // the one before it, and are extruded together as one solid thing.
    const shapes = [];
    let pen = 0;
    for (const char of [...this.data.char]) {
      const glyph = glyphs[char];
      if (!glyph) {
        console.warn(`[letter3d] no outline for "${char}"`);
        return;
      }
      for (const shape of shapesFor(glyph, unitsPerEm, pen)) shapes.push(shape);
      pen += glyph.advance + this.data.spacing * unitsPerEm;
    }
    if (!shapes.length) return;
    const em = this.data.height / 0.714; // Noto's cap height, in em
    const geometry = new THREE.ExtrudeGeometry(shapes, {
      depth: this.data.depth / em,
      bevelEnabled: true,
      // A rounded edge is where the sun catches a block letter. Too small and
      // the letter is a cut-out; this is a finger's width on a metre letter.
      bevelThickness: 0.028,
      bevelSize: 0.022,
      bevelSegments: this.data.bevel,
      curveSegments: this.data.curve,
    });
    oneRunEach(geometry);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    // Centred left-right and front-back, standing on its baseline, so the
    // entity's position is the point under the middle of the letter.
    geometry.translate(-(box.min.x + box.max.x) / 2, 0, -(box.min.z + box.max.z) / 2);

    // Painted wood with a coat of varnish: colour underneath, a thin gloss on
    // top that takes the sky. Plain matte plastic reads as a toy.
    const face = new THREE.MeshPhysicalMaterial({
      color: this.data.color, roughness: 0.32, metalness: 0,
      clearcoat: 0.7, clearcoatRoughness: 0.25,
      emissive: new THREE.Color(this.data.color), emissiveIntensity: 0,
    });
    // The sides are the face colour in shade, unless the lesson names one: a
    // letter of any colour then has sides that belong to it.
    const sideColor = this.data.side
      ? new THREE.Color(this.data.side)
      : new THREE.Color(this.data.color).multiplyScalar(0.62);
    const side = new THREE.MeshPhysicalMaterial({
      color: sideColor, roughness: 0.4, metalness: 0,
      clearcoat: 0.5, clearcoatRoughness: 0.3,
      emissive: sideColor.clone(), emissiveIntensity: 0,
    });
    const mesh = new THREE.Mesh(geometry, [face, side]);
    mesh.scale.setScalar(em);
    mesh.castShadow = true;
    mesh.receiveShadow = false;

    // The halo: a sprite behind the letter, always faintly there so the
    // letter is lit from behind like a thing in the sun, brighter when it is
    // the one being pointed at.
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: halo(), transparent: true, depthWrite: false, opacity: 0.16,
      // The letter's own colour, lifted halfway to white: a red letter glows
      // rose, a blue one sky. One yellow glow behind every colour was mud.
      blending: THREE.AdditiveBlending, color: new THREE.Color(this.data.color).lerp(new THREE.Color('#ffffff'), 0.35),
    }));
    const width = (box.max.x - box.min.x) * em;
    this.glowBase = { x: Math.max(width, this.data.height) * 1.55, y: this.data.height * 1.55 };
    glow.scale.set(this.glowBase.x, this.glowBase.y, 1);
    glow.position.set(0, this.data.height * 0.5, -this.data.depth * 0.5 - 0.05);
    glow.renderOrder = -1;

    this.mesh = mesh;
    this.face = face;
    this.sideMat = side;
    this.glow = glow;
    this.group.add(glow, mesh);

    // The shadow lies on the ground, so it is hung beside the letter (on the
    // stage), not on it: the letter's own position is three metres up, and
    // whatever walks the letter's meshes to switch sun shadows on would
    // otherwise make this flat patch cast one too.
    if (this.data.shadow && this.el.object3D.parent) {
      const under = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: shade(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
      );
      under.rotation.x = -Math.PI / 2;
      under.renderOrder = 1; // after the ground, or the ground paints over it
      under.visible = false;
      // As wide as the letter, and a good deal deeper than it is thick: a
      // shadow exactly the letter's footprint is a dark line seen from the side.
      this.underSize = { x: width * 1.1, z: Math.max(this.data.depth * 3.2, width * 0.42) };
      this.under = under;
      this.el.object3D.parent.add(under);
    }
    this.el.emit('model-loaded', { format: 'built', model: this.group }, false);

    if (this.el.getAttribute('visible') !== false && !this.settled) this.begin();
  },

  /** Start the fall: the letter is `drop` metres up and comes down over ~1.4 s. */
  begin() {
    if (this.settled || this.falling) return;
    this.falling = true;
    this.fall = 0;
    this.waiting = this.data.wait;
    if (this.waiting > 0) this.group.visible = false;
  },

  tick(_, dt) {
    if (!this.mesh) return;
    const seconds = dt / 1000;
    this.time += seconds;

    // Its turn has not come yet: unseen, and no shadow on the ground.
    if (this.falling && this.waiting > 0) {
      this.waiting -= seconds;
      if (this.waiting > 0) { this.layShadow(this.data.drop, 0); return; }
      this.group.visible = true;
    }

    let lift = 0;
    let shift = 0;
    if (this.falling) {
      this.fall = Math.min(1, this.fall + seconds / 1.4);
      // Ease out with a small overshoot, like a thing settling on a cushion of
      // air rather than hitting the ground.
      const t = this.fall;
      const eased = 1 - Math.pow(1 - t, 3);
      const bounce = Math.sin(t * Math.PI) * 0.08;
      lift = this.data.drop * (1 - eased) - bounce;
      shift = this.data.slide * (1 - eased);
      if (t >= 1) {
        this.falling = false;
        this.settled = true;
        // Whatever measured the letter while it was still up in the sky (its
        // touch box, for one) must measure it again now that it has landed.
        this.el.emit('settled', null, false);
      }
    }

    if (this.settled && this.data.float) {
      lift += Math.sin(this.time * 1.1) * 0.06;
      this.group.rotation.y = Math.sin(this.time * 0.55) * 0.12;
      this.group.rotation.z = Math.sin(this.time * 0.8 + 1) * 0.03;
    }
    this.group.position.y = lift;
    this.group.position.x = shift;

    // Highlight eases in and out rather than snapping, and the halo breathes.
    const target = this.wantLit ? 1 : 0;
    this.lit += (target - this.lit) * Math.min(1, seconds * 5);
    const breath = 0.5 + 0.5 * Math.sin(this.time * 2.2);
    const swell = 1 + this.lit * (0.1 + breath * 0.1);
    this.glow.material.opacity = 0.16 + this.lit * (0.3 + breath * 0.16);
    this.glow.scale.set(this.glowBase.x * swell, this.glowBase.y * swell, 1);
    this.face.emissiveIntensity = this.lit * (0.18 + breath * 0.12);
    this.sideMat.emissiveIntensity = this.lit * 0.08;

    this.layShadow(lift, shift);
  },

  /**
   * Keep the shadow under the letter. It is not there while the letter is
   * still up in the sky; it gathers as the letter comes down, and then
   * breathes a little with the bob — smaller and darker as the letter dips,
   * wider and paler as it rises, which is how the eye judges height.
   */
  layShadow(lift, shift = 0) {
    const under = this.under;
    if (!under) return;
    const el = this.el.object3D;
    const begun = (this.settled || this.falling) && !(this.waiting > 0);
    under.visible = el.visible && begun;
    if (!under.visible) return;

    // 1 when the letter is at its resting height, 0 from the top of its fall.
    const near = this.data.drop > 0 ? Math.max(0, Math.min(1, 1 - lift / this.data.drop)) : 1;
    const bob = this.settled ? lift : 0; // ±0.06 m
    const spread = (1.7 - 0.7 * near) * (1 + bob * 1.2);
    under.material.opacity = 0.42 * near * near * (1 - bob * 1.5);
    under.scale.set(this.underSize.x * el.scale.x * spread, this.underSize.z * el.scale.z * spread, 1);
    // On the ground (taken as y = 0, as every land's is), and clear of the
    // sheets a land lays on it: the beach's wet sand is 3.5 cm up.
    under.position.set(el.position.x + shift, 0.05 - (el.parent?.position.y ?? 0), el.position.z);
    under.rotation.z = el.rotation.y + this.group.rotation.y; // turn with the sway
  },

  /** The ring draws nothing here; the halo is the mark. */
  highlightAnchor() {
    const anchor = new THREE.Object3D();
    anchor.position.set(0, this.data.height * 0.5, 0);
    this.group.add(anchor);
    return { object3D: anchor, radius: 0.001, thickness: 0.01, opacity: 0, billboard: true };
  },

  remove() {
    this.el.removeEventListener('shown', this.onShown);
    this.el.removeEventListener('componentinitialized', this.onComponent);
    this.el.removeEventListener('componentremoved', this.onComponent);
    this.el.removeObject3D('mesh');
    if (this.under) {
      this.under.removeFromParent();
      this.under.geometry.dispose();
      this.under.material.dispose();
    }
  },
});
