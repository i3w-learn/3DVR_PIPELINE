/**
 * A path across the ground.
 *
 * A lawn with a building on it is a field. A lawn with a path running to the
 * door is a place people arrive at — and for a lesson that starts at the gate
 * and ends at the classroom, the path is the lesson's own shape laid on the
 * ground. A child follows it without being told to.
 *
 * It is a flat strip laid just above the ground plane, with a kerb either
 * side. Not a hole cut in the grass: cutting one would mean a second ground
 * mesh and a seam to hide, and this reads identically.
 *
 * The strip is made of the same thing as the ground it lies on (see
 * scene/ground-material): matt, a little patchy, its bumps fading with
 * distance. With its own roughness map a road shone like wet tarmac towards
 * the sun, and in a headset that shine is a crawling glitter.
 */

import { finishGround, groundLook, groundMap, groundUniforms } from '../scene/ground-material.js';

AFRAME.registerComponent('path', {
  schema: {
    length: { type: 'number', default: 24 },
    width: { type: 'number', default: 3.4 },

    /** Raised edging either side. 0 for none. */
    kerb: { type: 'number', default: 0.12 },

    /** Texture set in assets/textures, without the _color suffix. */
    surface: { type: 'string', default: 'paving' },

    /** How many times the texture repeats along the length. */
    repeat: { type: 'number', default: 8 },

    kerbColor: { type: 'color', default: '#d8d2c6' },

    /** A colour the surface is dyed with (multiplied): white plaster dyed a warm brown is the mud-plastered floor of a village courtyard. */
    tint: { type: 'color', default: '#ffffff' },

    /** A broken white line down the middle — a road for vehicles, not a footpath. */
    lane: { type: 'boolean', default: false },
  },

  init() {
    this.build();
  },

  update() {
    this.build();
  },

  build() {
    this.el.innerHTML = '';

    const { length, width, kerb, surface, repeat, kerbColor, lane, tint } = this.data;

    this.unlay();
    const look = groundLook(`${surface}_color.jpg`);
    const across = Math.max(1, Math.round(repeat * (width / length)));
    const map = (name, colorSpace) => {
      const texture = groundMap(`${surface}_${name}.jpg`, 1, colorSpace);
      texture.repeat.set(across, repeat);
      return texture;
    };
    const material = new THREE.MeshStandardMaterial({
      map: map('color', THREE.SRGBColorSpace),
      normalMap: map('normal'),
      normalScale: new THREE.Vector2(look.bump, look.bump),
      color: new THREE.Color(tint),
      roughness: 1,
      metalness: 0,
    });
    const uniforms = groundUniforms();
    uniforms.uSoften.value = look.soften;
    uniforms.uPatches.value = look.patches;
    uniforms.uDry.value.set(look.dry);
    finishGround(material, uniforms);

    const geometry = new THREE.PlaneGeometry(width, length);
    geometry.rotateX(-Math.PI / 2);
    const strip = new THREE.Mesh(geometry, material);
    // Clear of the ground plane, or the two flicker against each other. And
    // clear of the other paths: two that cross at one height are two sheets
    // in one place, and where they overlap the eye is shown now one, now the
    // other. So each path in a land lies half a centimetre above the one
    // made before it. By its place in the page, which is the same on every
    // headset.
    const paths = [...(this.el.sceneEl?.querySelectorAll('[path]') ?? [])];
    const level = 0.015 + (Math.max(0, paths.indexOf(this.el)) % 6) * 0.005;
    strip.position.y = level;
    // A strip lying on the ground has nothing under it to shade.
    strip.userData.castShadow = false;
    this.el.setObject3D('strip', strip);

    if (lane) {
      // Three metres of paint, six of gap — the rhythm of a real centre line.
      for (let z = -length / 2 + 2; z < length / 2 - 2; z += 9) {
        const dash = document.createElement('a-plane');
        dash.setAttribute('width', 0.14);
        dash.setAttribute('height', 3);
        dash.setAttribute('rotation', '-90 0 0');
        dash.setAttribute('position', `0 ${(level + 0.007).toFixed(3)} ${z + 1.5}`);
        dash.setAttribute('material', { color: '#e9e6dc', roughness: 0.85, metalness: 0 });
        this.el.appendChild(dash);
      }
    }

    if (!kerb) return;

    for (const side of [-1, 1]) {
      const edge = document.createElement('a-box');
      edge.setAttribute('width', 0.18);
      edge.setAttribute('height', kerb);
      edge.setAttribute('depth', length);
      edge.setAttribute('position', `${(side * (width + 0.18)) / 2} ${kerb / 2} 0`);
      edge.setAttribute('material', { color: kerbColor, roughness: 0.9, metalness: 0 });
      this.el.appendChild(edge);
    }
  },

  unlay() {
    const strip = this.el.getObject3D('strip');
    if (!strip) return;
    strip.geometry.dispose();
    for (const name of ['map', 'normalMap']) strip.material[name]?.dispose();
    strip.material.dispose();
    this.el.removeObject3D('strip');
  },

  remove() {
    this.unlay();
  },
});
