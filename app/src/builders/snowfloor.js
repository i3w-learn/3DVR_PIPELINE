/**
 * Snow underfoot, for a place where the sun is strong and low.
 *
 *   snowfloor   a white floor to the horizon, with the small ripples the wind
 *               leaves in snow, that takes shadows
 *
 * The snow field of the demo (app/stages/snow.json) lays the paving picture
 * on its ground and lights it mostly from the sky, which makes it white. The
 * snow camp (app/stages/snowcamp.json) is lit the other way about: a dim sky
 * and a strong low sun, so that a tent throws a dark shadow. Under that light
 * the paving picture is what it is, grey-brown stone, and the snow looked
 * like a wet road. This floor is white in itself, so in the sun it is bright
 * snow and in a shadow it is the blue-grey that a shadow on snow really is.
 *
 * The ripples are the sand's (assets/textures/sand_normal.jpg): wind lays
 * snow and sand in the same small waves, and without them a white floor is a
 * sheet of paper with nothing for the eye to judge distance by.
 */

const loader = new THREE.TextureLoader();

AFRAME.registerComponent('snowfloor', {
  schema: {
    /** How far the floor reaches from the middle, in metres. */
    radius: { type: 'number', default: 180 },
    color: { type: 'color', default: '#f3f7fb' },
    /** How many metres one tile of ripples covers. */
    tile: { type: 'number', default: 3.2 },
    /** How deep the ripples look. */
    bump: { type: 'number', default: 0.45 },
    /**
     * How much of the sky's light the snow takes, 1 for all of it. A shadow
     * is lit by the sky alone, so this is how dark a shadow on the snow is:
     * with all of it, a snowman's shadow is a pale grey the eye passes over.
     */
    sky: { type: 'number', default: 0.4 },
    /** How high over y = 0 the floor lies, so that nothing under it shows through. */
    lift: { type: 'number', default: 0 },
  },

  init() {
    const { radius, color, tile, bump, sky, lift } = this.data;

    this.ripples = loader.load('assets/textures/sand_normal.jpg');
    this.ripples.wrapS = THREE.RepeatWrapping;
    this.ripples.wrapT = THREE.RepeatWrapping;
    this.ripples.repeat.set((radius * 2) / tile, (radius * 2) / tile);
    this.ripples.anisotropy = 8;

    this.material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.86,
      metalness: 0,
      normalMap: this.ripples,
      normalScale: new THREE.Vector2(bump, bump),
      envMapIntensity: sky,
    });

    const floor = new THREE.Mesh(new THREE.CircleGeometry(radius, 72), this.material);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = lift;
    floor.receiveShadow = true;
    // It takes shadows and throws none: `shadowed` reads this.
    floor.userData.castShadow = false;
    this.el.setObject3D('snowfloor', floor);
  },

  remove() {
    this.el.removeObject3D('snowfloor');
    this.ripples?.dispose();
    this.material?.dispose();
  },
});
