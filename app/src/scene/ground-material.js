/**
 * What every stretch of ground is made of: the flat plane under the child
 * (`pbr-ground`) and the land that rises round it (`dunes`).
 *
 * They are two meshes and they have to be one surface. When each had its own
 * material the lawn and the hill behind it were two greens with a line where
 * they met, and anything done to one — taking the glitter off, making it
 * patchy — had to be done again to the other, or was not.
 *
 * ## What was wrong with the ground, seen in the headset
 *
 * **It glittered.** The grass came with a roughness map that said grass is
 * about as shiny as a polished floor (0.26 on a scale where 1 is chalk), and
 * a strong bump map on top. Every bump then caught the sun as a white point,
 * and in a headset, where the head is never still, those points crawl. A lawn
 * is matt. So ground is fully rough unless it asks to keep its roughness map
 * (wet sand does), what shine is left is turned down (`shine`), and the bumps
 * are gentler and fade out with distance, where they are finer than a pixel
 * and can only flicker.
 *
 * **It was a carpet.** One square of grass repeated to the horizon, in one
 * green. Real ground is patchy: lusher here, drier and yellower there. Two
 * slow patterns of light-and-dark and of green-and-straw are laid over the
 * picture, measured in metres on the land itself (so they do not change when
 * a kit changes its `repeat`, and they run unbroken from the lawn up the
 * hill), and the picture is drawn in to its own average colour a little
 * (`soften`), so no single blade shouts.
 *
 * **It ended.** The far edge showed as a line under the sky. Ground now pales
 * into the sky's own horizon colour on its way out, as open land does, and by
 * its edge it is that colour.
 *
 * ## What it costs
 *
 * Seven texture reads a pixel where there were five. The roughness map's read
 * is gone; three small ones came in: two of a 64-pixel noise picture, and one
 * of the colour map's single-texel average. No extra passes, nothing per
 * frame. And a land with dunes no longer draws the flat plane underneath
 * them, which was a second coat of ground over the whole lower half of the
 * view: there, the ground costs less than it did.
 *
 * Colour space matters and is easy to get wrong: the colour map is sRGB
 * because it is a picture, and the normal and AO maps are linear because they
 * are numbers. Marking a normal map as sRGB bends every surface normal.
 */

import { seeded } from '../builders/random.js';

const loader = new THREE.TextureLoader();

/**
 * How each kind of ground wants to be treated, unless its kit says otherwise.
 * Found by the start of the colour map's file name.
 *
 * `dry` is the colour the drier patches lean to (multiplied in). Only living
 * ground has them; on paving and sand the same pattern is a faint warm stain.
 */
const LOOKS = [
  { match: /^grass/, soften: 0.3, patches: 1, dry: '#fff0b8', bump: 0.5 },
  { match: /^kitgrass/, soften: 0, patches: 0.7, dry: '#fff3c4', bump: 0.5 },
  { match: /^earth/, soften: 0.25, patches: 0.7, dry: '#fff1d6', bump: 0.6 },
  { match: /^sand/, soften: 0, patches: 0.4, dry: '#fff6e6', bump: 0.75 },
  { match: /^(paving|plaster|asphalt)/, soften: 0, patches: 0.32, dry: '#fff4e2', bump: 0.6 },
];
const PLAIN = { soften: 0.2, patches: 0.6, dry: '#fff4e2', bump: 0.6 };

export function groundLook(colorFile) {
  return LOOKS.find((kind) => kind.match.test(colorFile)) ?? PLAIN;
}

/**
 * Slow, smooth, repeatable unevenness, as a small picture.
 *
 * Worked out from a seed and drawn once, so it is the same on every headset —
 * a pattern computed in the shader with `sin` comes out differently on
 * different graphics chips. Four separate patterns, one per colour channel;
 * each wraps round, so the picture can be repeated without a seam.
 */
let noise = null;

function noiseTexture() {
  if (noise) return noise;

  const SIZE = 64;
  const CELLS = 8; // lumps across the picture
  const data = new Uint8Array(SIZE * SIZE * 4);
  const smooth = (t) => t * t * (3 - 2 * t);

  for (let channel = 0; channel < 4; channel += 1) {
    const random = seeded(91 + channel * 17);
    const lattice = Array.from({ length: CELLS * CELLS }, () => random());
    const at = (x, y) => lattice[((y + CELLS) % CELLS) * CELLS + ((x + CELLS) % CELLS)];

    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        const gx = (x / SIZE) * CELLS, gy = (y / SIZE) * CELLS;
        const x0 = Math.floor(gx), y0 = Math.floor(gy);
        const fx = smooth(gx - x0), fy = smooth(gy - y0);
        const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
        const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
        data[(y * SIZE + x) * 4 + channel] = Math.round((top + (bottom - top) * fy) * 255);
      }
    }
  }

  noise = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  return noise;
}

/**
 * The sky's colour where it meets the land, and whether it is known yet
 * (`w`). One value for every piece of ground in the scene. Until the sky has
 * said, ground pales into the kit's own haze colour.
 */
const horizon = { value: new THREE.Vector4(1, 1, 1, 0) };

AFRAME.registerSystem('ground-horizon', {
  init() {
    this.el.addEventListener('sky-horizon', () => {
      const colour = this.el.object3D.userData.horizon;
      if (!colour) { horizon.value.w = 0; return; }
      // Haze is mixed in after the picture has been made ready for the screen,
      // so the colour is handed over as the screen wants it, not as light.
      const shown = colour.getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
      horizon.value.set(shown.r, shown.g, shown.b, 1);
    });
  },
});

/**
 * One of a ground's maps, set up the way ground needs.
 *
 * @param {string} file     in assets/textures
 * @param {number} repeat   tiles across the mesh
 * @param {THREE.ColorSpace} [colorSpace] omit for data maps — normal, AO, roughness
 */
export function groundMap(file, repeat, colorSpace) {
  const texture = loader.load(`assets/textures/${file}`);

  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  if (colorSpace) texture.colorSpace = colorSpace;

  // Ground is seen almost edge-on, and without this the far half of it blurs
  // into a smear. Eight is where the gain stops being visible; the sixteen it
  // used to ask for costs a headset twice the reads for nothing.
  texture.anisotropy = 8;

  return texture;
}

/**
 * The numbers a piece of ground can be asked to change after it is made.
 *
 * @returns {object} uniforms: `uSoften`, `uPatches`, `uDry`, `uShine`,
 *   `uStripeScale`, `uLaidDown`, and `uHaze` (metres from the eye at which the
 *   paling starts, and at which it is complete)
 */
export function groundUniforms() {
  return {
    uGroundNoise: { value: noiseTexture() },
    uSoften: { value: 0.3 },
    uPatches: { value: 1 },
    uDry: { value: new THREE.Color('#ffffff') },
    uShine: { value: 0.12 },
    uStripeScale: { value: 0 },
    uHaze: { value: new THREE.Vector2(14, 66) },
    // 1 for a sheet that was made standing up and then laid down (an A-Frame
    // plane); 0 for one made lying down. Which two of its own axes are the land's.
    uLaidDown: { value: 0 },
    uHorizon: horizon,
  };
}

/**
 * Give a standard material the parts of the ground's look it cannot be asked
 * for.
 *
 * Injected with `onBeforeCompile` rather than written as a new shader, so
 * everything else three.js does for a standard material — the environment,
 * the fog, the shadows — keeps working untouched.
 *
 * @param {THREE.MeshStandardMaterial} material
 * @param {object} uniforms  from `groundUniforms`
 */
export function finishGround(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    // Where on the land this pixel is, in metres: the patches are laid out
    // on the ground itself, not on the picture that is tiled over it. In the
    // land's own measure, not the world's: a lesson that walks the child
    // through its land slides the land (see behaviours/travel), and the
    // patches have to go with it.
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGroundAt;\nuniform float uLaidDown;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGroundAt = mix( transformed.xz, vec2( transformed.x, - transformed.y ), uLaidDown );');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vGroundAt;
        uniform sampler2D uGroundNoise;
        uniform float uSoften;
        uniform float uPatches;
        uniform vec3 uDry;
        uniform float uShine;
        uniform float uStripeScale;
        uniform vec2 uHaze;
        uniform vec4 uHorizon;`
      )
      .replace(
        '#include <map_fragment>',
        `
        #ifdef USE_MAP
          // Two reads of the unevenness: lumps twenty-odd metres across,
          // and lumps of four or five.
          vec4 slow = texture2D( uGroundNoise, vGroundAt * 0.0052 );
          vec4 quick = texture2D( uGroundNoise, vGroundAt * 0.026 + 0.31 );
          float away = length( vViewPosition );

          // Hide the repeat. One square of grass tiled forty times is forty
          // identical squares, and the eye finds that grid at once. So the
          // picture is read twice, the second time turned a third of a turn
          // and at a different size, and the two are mixed by the quick
          // lumps: no grid survives across the field.
          vec2 uvA = vMapUv;
          vec2 uvB = mat2( 0.5, -0.866, 0.866, 0.5 ) * vMapUv * 0.83 + 0.37;
          vec3 picture = mix( texture2D( map, uvA ).rgb, texture2D( map, uvB ).rgb, smoothstep( 0.42, 0.58, quick.g ) );

          // The picture's own average colour: its smallest copy, one texel.
          vec3 average = textureLod( map, uvA, 16.0 ).rgb;

          // Drawn in to that average: a little everywhere, and more far
          // off, where the blades are finer than a pixel.
          float keep = ( 1.0 - uSoften ) * ( 1.0 - 0.55 * smoothstep( 7.0, 42.0, away ) );
          vec3 ground = mix( average, picture, keep );

          // Patchy, the way ground is: lighter and darker…
          float lump = slow.r * 0.72 + quick.b * 0.28;
          ground *= 1.0 + uPatches * ( lump - 0.5 ) * 0.46;
          // …and drier in places.
          float dried = smoothstep( 0.48, 0.84, slow.g * 0.78 + quick.r * 0.22 );
          ground *= mix( vec3( 1.0 ), uDry, uPatches * dried );

          #ifdef LAWN_STRIPES
            // Alternating mown bands. The step is deliberately hard-edged —
            // a mower leaves a line, not a gradient.
            float band = floor( vMapUv.y * uStripeScale );
            ground *= mod( band, 2.0 ) < 1.0 ? 1.05 : 0.94;
          #endif

          diffuseColor.rgb *= ground;
        #endif
        `
      )
      // Bumps that fade with distance. Far off they are smaller than a
      // pixel, and a bump smaller than a pixel does not shade, it sparkles.
      .replace(
        '#include <normal_fragment_maps>',
        `
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
          mapN.xy *= normalScale * ( 1.0 - 0.8 * smoothstep( 3.0, 26.0, length( vViewPosition ) ) );
          normal = normalize( tbn * mapN );
        #endif
        `
      )
      // Matt. What the sun and the sky still glance off it is turned down.
      .replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
        reflectedLight.directSpecular *= uShine;
        reflectedLight.indirectSpecular *= uShine;`
      )
      // Paling into the sky's horizon colour on the way out: distance is read
      // from that more than from anything else in an open field, and the land
      // has no visible end. Only where the land has haze at all.
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
        #ifdef USE_FOG
          float hazed = smoothstep( uHaze.x, uHaze.y, length( vViewPosition ) );
          gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( fogColor, uHorizon.rgb, uHorizon.a ), hazed * hazed );
        #endif`
      );
  };
  // One program for every piece of ground: the numbers are uniforms, not code.
  material.customProgramCacheKey = () => 'ground';
}
