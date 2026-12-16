/**
 * Leaves that look like leaves.
 *
 * A tree in these lands is a trunk and a few hundred flat cards, each with a
 * picture of a spray of leaves on it and the rest of the card cut away. Three
 * things went wrong with that, and all three are why the far trees read as
 * dead black twigs and the near ones as paper:
 *
 * **The leaves thinned out with distance.** Far away the graphics chip reads
 * a smaller copy of the picture, in which a thin leaf and the empty card
 * round it have been averaged together — and the average is "mostly empty",
 * so the leaf is cut away with the card. A tree twenty metres off had half
 * its leaves; one at sixty had a tenth. The cut is now made a little more
 * generously for each step down in picture size, which keeps the same share
 * of the card leafy at every distance (`thick`). Only for trees: their cards
 * are cut to the shape of a spray, and one that fills in far off is a clump
 * of leaves. A tuft of grass is a square card, and filled in it is a box.
 *
 * **Every leaf had a dark rim.** In most of these pictures the part that is
 * cut away is stored as black. At the edge of a leaf the chip blends the leaf
 * with its black surround, so every leaf was outlined in soot, and a far tree,
 * which is all edges, went black. Where a model is known to be stored that way
 * (`rim` below) the blackness is divided back out of the outermost fringe.
 *
 * **Each card was lit as a flat board.** A card that happened to face away
 * from the sun was dark, the one next to it bright: a crown of confetti. A
 * real crown is lit as one rounded mass, bright on top and shaded beneath. So
 * a leaf's facing is leaned towards straight up (`up`), and the crown shades
 * as a whole.
 *
 * And one tree — the oak — simply came with a leaf picture a third as bright
 * as a leaf, and nearly grey (`tint`).
 *
 * None of this is a second pass or a per-frame job: it is a few lines added
 * to the leaf's own shader, once, when its model arrives.
 */

/**
 * The plants this knows, by model file.
 *
 *   tint  what the leaf picture is multiplied by (white = as it came; the
 *         numbers may go over 1, to brighten)
 *   rim   1 if the cut-away part of the picture is stored black
 *   up    0–1, how far a leaf's facing leans towards straight up
 *   thick how much more generously the card is cut for each halving of the
 *         picture's size with distance (0 = as it came)
 *   leaves which of the model's materials are its leaves, by name, where its
 *         bark is cut out of a card too and must keep its own colour
 *   cut   for a model whose leaves came as see-through sheets, not cut-outs:
 *         the opacity below which a pixel is cut away. See-through sheets
 *         have to be sorted back to front every frame and still show through
 *         each other wrongly; a cut-out is drawn once, and throws a leafy
 *         shadow instead of a square one.
 *
 * Measured from the models themselves: `rim` is set where the hidden texels
 * average under a quarter of the brightness of the leaf.
 */
const TREE = { tint: [1, 1, 1], rim: 0, up: 0.55, thick: 0.3 };
/** The oak's leaves as they came are (40, 45, 32) out of 255: this takes them to a living green. */
const OAK = [2.3, 3.4, 1.5];
/** The jungle tree's leaves are a dull olive, (86, 91, 50): lifted towards green, its bark left alone. */
const JUNGLE = { ...TREE, tint: [1.1, 1.4, 0.95], leaves: /Cluster|Vines/i, cut: 0.35 };
const PLANTS = {
  realoak: { ...TREE, tint: OAK, rim: 1 },
  realoakfar: { ...TREE, tint: OAK, rim: 1 },
  realoakfull: { ...TREE, tint: OAK, rim: 1 },
  realmangotree: { ...TREE, rim: 1 },
  realmangotreefar: { ...TREE, rim: 1 },
  realfir: { ...TREE, rim: 1 },
  realfirfar: { ...TREE, rim: 1 },
  realpalm: { ...TREE, rim: 1, up: 0.35 },
  realpalmtree: { ...TREE, rim: 1, up: 0.35 },
  realpalmfar: { ...TREE, rim: 1, up: 0.35 },
  realpalms: { ...TREE, up: 0.35 },
  realjungletree: JUNGLE,
  realjungletreefar: JUNGLE,
  realbigjungletree: JUNGLE,
  realjunglefull: JUNGLE,
  realbamboo: TREE,
  realgrass: { ...TREE, rim: 1, up: 0.7, thick: 0 },
  realfern: { ...TREE, rim: 1, up: 0.5, thick: 0.1 },
  realsunflower: { ...TREE, rim: 1, up: 0.2, thick: 0 },
  // The tufts `grassfield` draws: painted here, and stored black where cut away.
  grassfield: { ...TREE, rim: 1, up: 0.75, thick: 0 },
};

/** Anything else that is cut out of a card — a net, a fence, fur: only its edge is softened. */
const OTHER = { tint: [1, 1, 1], rim: 0, up: 0, thick: 0 };

/** Which model an entity shows: its own, or the one its builder stands up many times. */
function modelOf(el) {
  const own = el.getAttribute?.('gltf-model');
  const file = typeof own === 'string' ? own : '';
  if (file) return file.replace(/^.*\//, '').replace(/\.glb.*$/, '');
  for (const name of ['treeline', 'planted']) {
    const model = el.components?.[name]?.data?.model;
    if (model) return model;
  }
  if (el.components?.grassfield) return 'grassfield';
  return '';
}

function finish(material, look) {
  if (material.userData.leafFinished) return;
  material.userData.leafFinished = true;

  // With multisampling on, the cut edge dissolves across the samples instead
  // of ending in a stair-step, and a crown stops looking like paper.
  material.alphaToCoverage = true;

  const tint = { value: new THREE.Vector3(...look.tint) };
  const leaf = { value: new THREE.Vector3(look.rim, look.up, look.thick) };

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLeaf = leaf;
    shader.uniforms.uLeafTint = tint;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uLeaf;\nuniform vec3 uLeafTint;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        #ifdef USE_MAP
          // The black the leaf's outermost fringe was blended with, divided back out.
          diffuseColor.rgb *= uLeafTint / mix( 1.0, clamp( diffuseColor.a / 0.3, 0.4, 1.0 ), uLeaf.x );
          // The same share of the card stays leaf at every distance.
          vec2 leafTexel = vMapUv * vec2( textureSize( map, 0 ) );
          vec2 leafDx = dFdx( leafTexel ), leafDy = dFdy( leafTexel );
          float leafLevel = max( 0.0, 0.5 * log2( max( dot( leafDx, leafDx ), dot( leafDy, leafDy ) ) ) );
          diffuseColor.a *= 1.0 + leafLevel * uLeaf.z;
        #endif`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        // Lit as part of a rounded crown, not as a flat board.
        normal = normalize( mix( normal, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ), uLeaf.y ) );`
      );
  };
  // Leaves share one program; what differs between plants is a handful of numbers.
  material.customProgramCacheKey = () => 'leaf';
  material.needsUpdate = true;
}

/**
 * Every model, as it arrives. A system, so it needs no markup: it is there
 * whenever there is a scene.
 */
AFRAME.registerSystem('foliage', {
  init() {
    const arrived = (event) => {
      const el = event.target;
      if (!el?.object3D) return;
      const look = PLANTS[modelOf(el)] ?? OTHER;

      el.object3D.traverse((part) => {
        if (!part.isMesh) return;
        for (const material of [].concat(part.material)) {
          if (!material?.map || !material.isMeshStandardMaterial) continue;
          if (look.cut && material.transparent && !material.alphaTest) {
            material.transparent = false;
            material.depthWrite = true;
            material.alphaTest = look.cut;
          }
          const leafy = !look.leaves || look.leaves.test(material.name);
          if (material.alphaTest > 0) finish(material, leafy ? look : OTHER);
        }
      });
    };

    this.el.addEventListener('model-loaded', arrived);
    // A builder that stands one model up many times (`treeline`, `planted`)
    // sets its meshes on itself and says so with this.
    this.el.addEventListener('object3dset', arrived);
  },
});
