/**
 * Things stood on a shelf, for the tools that lay a lesson out (colours,
 * shapes). Kept in one place so a banana is tipped and fitted the same way
 * whichever lesson it turns up in.
 */

/** A number as the lesson files write one: three places at most, no trailing zeros. */
export const n3 = (v) => String(Number(v.toFixed(3)));
export const at = (x, y, z) => `${n3(x)} ${n3(y)} ${n3(z)}`;
export const cap = (text) => text[0].toUpperCase() + text.slice(1);

/**
 * A model stood at `x y` on a ledge, grown or shrunk to fit `fit`.
 *
 * Everything ends up much the same size: a strawberry as big as a bucket is
 * wrong for a shop and right for a page that says "these are red".
 *
 * `tilt` tips a flat thing up to face the child; `yaw` turns a long thing
 * side on (quarter turns only).
 */
export function shelfThing(library, id, { model, tilt, yaw }, x, y, z, fit) {
  const size = library[model];
  if (!size) throw new Error(`${model} is not in the library`);

  // A tipped thing is as tall as its depth stood up, and has to be lifted by
  // the part of it the tip swings below where it stood.
  let { width, height, depth } = size;
  if (yaw) [width, depth] = [depth, width];
  let lift = 0;
  if (tilt) {
    const a = (Math.abs(tilt) * Math.PI) / 180;
    [height, depth, lift] = [
      size.depth * Math.sin(a) + size.height * Math.cos(a),
      size.depth * Math.cos(a) + size.height * Math.sin(a),
      (size.depth / 2) * Math.sin(a),
    ];
  }
  const scale = Math.floor(Math.min(fit.width / width, fit.height / height, fit.depth / depth) * 20) / 20;

  const object = {
    id, model,
    position: at(x, y + lift * scale, z),
    scale: at(scale, scale, scale),
    arrive: { how: 'fall', from: 0.6, duration: 0.7 },
    ring: Math.round(Math.min(0.55, (width * scale) / 2 + 0.04) * 100) / 100,
  };
  if (yaw) object.rotation = `0 ${yaw} 0`;
  if (tilt) {
    object.rotation = `${tilt} 0 0`;
    // The dark patch under a thing tips up with it, and stands behind it like a grey plate.
    object.contact = false;
  }
  return object;
}
