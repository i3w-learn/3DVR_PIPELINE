/**
 * The flat ground under the child, as a real surface rather than a coloured
 * plane.
 *
 * What the surface is made of — matt, patchy, paling into the horizon — is in
 * `ground-material.js`, because the land that rises round the child (`dunes`)
 * has to be made of exactly the same thing. This is the part that belongs to
 * the plane: which maps the kit named, and the numbers it may override.
 */

import { finishGround, groundLook, groundMap, groundUniforms } from './ground-material.js';

AFRAME.registerComponent('pbr-ground', {
  schema: {
    color: { type: 'string' },
    normal: { type: 'string', default: '' },
    /** Still named by the kits, and no longer read: a shiny ground glitters in a headset (see ground-material). */
    rough: { type: 'string', default: '' },
    ao: { type: 'string', default: '' },
    repeat: { type: 'number', default: 45 },
    /**
     * Mown stripes, in metres per band. 0 for none.
     *
     * A cut lawn shows alternating bands because the mower lays the blades in
     * opposite directions and they catch the light differently. It is the
     * single cue that separates a kept lawn from rough grass, and it is two
     * lines of shader.
     */
    stripes: { type: 'number', default: 0 },
    /** Bump strength up close; it fades with distance. -1: what suits this kind of ground. */
    normalScale: { type: 'number', default: -1 },
    /** 0–1: how far the picture is drawn in to its own average colour. -1: what suits this ground. */
    soften: { type: 'number', default: -1 },
    /** 0–1: how patchy the ground is, in brightness and in colour. -1: what suits this ground. */
    patches: { type: 'number', default: -1 },
    /** The colour the drier patches lean to. Empty: what suits this ground. */
    dry: { type: 'string', default: '' },
    /** How much of its shine the surface keeps. A lawn, a yard and a beach are all matt. */
    shine: { type: 'number', default: 0.12 },
  },

  init() {
    this.material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    this.uniforms = groundUniforms();
    this.uniforms.uLaidDown.value = 1; // `<a-plane>` is made upright and turned flat
    finishGround(this.material, this.uniforms);
    this.textures = [];
    this.el.addEventListener('object3dset', () => this.attach());
    this.attach();
  },

  update() {
    const { data } = this;
    const look = groundLook(data.color);

    this.disposeTextures();

    this.material.map = this.load(data.color, THREE.SRGBColorSpace);
    this.material.normalMap = data.normal ? this.load(data.normal) : null;
    this.material.aoMap = data.ao ? this.load(data.ao) : null;

    const bump = data.normalScale >= 0 ? data.normalScale : look.bump;
    this.material.normalScale = new THREE.Vector2(bump, bump);

    this.uniforms.uSoften.value = data.soften >= 0 ? data.soften : look.soften;
    this.uniforms.uPatches.value = data.patches >= 0 ? data.patches : look.patches;
    this.uniforms.uDry.value.set(data.dry || look.dry);
    this.uniforms.uShine.value = data.shine;
    this.uniforms.uStripeScale.value = data.stripes > 0 ? data.repeat / data.stripes : 0;

    // Defines change the compiled program, so the material has to be rebuilt
    // when stripes are switched on or off.
    this.material.defines = data.stripes > 0 ? { LAWN_STRIPES: '' } : {};
    this.material.needsUpdate = true;

    this.attach();
  },

  load(file, colorSpace) {
    const texture = groundMap(file, this.data.repeat, colorSpace);
    this.textures.push(texture);
    return texture;
  },

  /** The AO map reads UV2, which a plane does not have until we give it one. */
  attach() {
    const mesh = this.el.getObject3D('mesh');
    if (!mesh) return;

    mesh.material = this.material;

    const uv = mesh.geometry.getAttribute('uv');
    if (uv && !mesh.geometry.getAttribute('uv2')) {
      mesh.geometry.setAttribute('uv2', uv.clone());
    }
  },

  disposeTextures() {
    for (const texture of this.textures) texture.dispose();
    this.textures = [];
  },

  remove() {
    this.disposeTextures();
    this.material.dispose();
  },
});
