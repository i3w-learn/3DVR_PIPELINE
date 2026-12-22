/**
 * Give back the memory a lesson used, before its stage is emptied.
 *
 * Taking an entity out of the page does not free what three.js sent to the
 * graphics chip for it. A-Frame's `gltf-model` only unhooks the model: its
 * shapes, its materials and its pictures stay on the chip for as long as the
 * page lives. One lesson after another in the same page, on a headset, and the
 * browser is killed for running out of memory after eight or ten of them.
 *
 * So, before a stage is emptied, everything drawn inside it is freed by hand.
 *
 * Freeing is safe for things other lessons share too (a person model fetched
 * once, the glyph pictures, the dark patch under an animal): it only drops the
 * copy on the chip, and three.js sends it again the next time it is drawn,
 * from the picture or the numbers it still holds. Nothing here closes or
 * throws away the picture itself.
 *
 * Two kinds of picture are left alone, because they are drawn INTO rather
 * than sent, and freeing one would leave a hole nothing fills again: the
 * sky's light (`scene.environment`) and anything else a render target owns.
 */

/**
 * @param {Element} stage  the lesson's stage entity
 * @returns {{ geometries: number, textures: number }} how many were freed
 */
export function freeStage(stage) {
  const root = stage?.object3D;
  if (!root) return { geometries: 0, textures: 0 };

  const scene = stage.sceneEl?.object3D;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const skeletons = new Set();

  const keepTexture = (texture) =>
    texture.isRenderTargetTexture || texture === scene?.environment || texture === scene?.background;
  const takeTexture = (value) => {
    if (value?.isTexture && !keepTexture(value)) textures.add(value);
  };

  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.skeleton) skeletons.add(object.skeleton);
    const list = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of list) if (material) materials.add(material);
  });

  // Every picture a material holds: the usual slots (`map`, `normalMap`, …)
  // and, for a material with its own shader, the pictures handed to it.
  for (const material of materials) {
    for (const value of Object.values(material)) takeTexture(value);
    for (const uniform of Object.values(material.uniforms ?? {})) takeTexture(uniform?.value);
  }

  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const texture of textures) texture.dispose();
  for (const skeleton of skeletons) skeleton.dispose();

  return { geometries: geometries.size, textures: textures.size };
}

/**
 * Forget the pictures that were unpacked from inside model files.
 *
 * A-Frame keeps three.js's download cache on, and three.js files each picture
 * it unpacks from a `.glb` under a one-off `blob:` address. That address is
 * never asked for again, so the entry is never used — but it is never let go
 * either, and every lesson adds its models' pictures again on top.
 *
 * Entries under real addresses (a `.glb`, a ground picture, a sound) are kept:
 * those are asked for again, and that is what the cache is for. The pictures
 * are not closed, only forgotten: a model kept for later still draws with them.
 *
 * @returns {number} how many were forgotten
 */
export function forgetModelPictures() {
  const files = globalThis.THREE?.Cache?.files;
  if (!files) return 0;
  const unpacked = Object.keys(files).filter((key) => key.startsWith('blob:'));
  for (const key of unpacked) delete files[key];
  return unpacked.length;
}
