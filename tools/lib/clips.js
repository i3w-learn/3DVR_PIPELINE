/**
 * Dropping animation clips a lesson will never play.
 *
 * The CC0 animal packs ship thirteen clips each — Attack_Headbutt, Death,
 * Gallop_Jump and so on. A pre-primary lesson uses two or three. The rest is
 * keyframe data for every bone, and it dominates the file.
 *
 * The trap, learned the hard way: clips of equal length SHARE their keyframe
 * accessors. Disposing an unwanted clip's accessors directly also destroys the
 * data a kept clip was pointing at, and the model then fails to load with
 * "Cannot read properties of undefined (reading 'bufferView')" — a message
 * that names nothing useful.
 *
 * So this never touches accessors. It disposes channels, samplers and the
 * animation itself, then lets `prune` decide which accessors are genuinely
 * unreferenced. That is the whole difference between a model that loads and
 * one that does not.
 */

import { PropertyType } from '@gltf-transform/core';
import { prune } from '@gltf-transform/functions';

export class ClipError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

/**
 * Keep only the named clips, and reclaim the keyframe data behind the rest.
 *
 * @param {import('@gltf-transform/core').Document} document
 * @param {string[] | null} keep  clip names to keep; null keeps everything
 * @returns {Promise<{kept: string[], dropped: string[]}>}
 */
export async function keepOnlyClips(document, keep) {
  const animations = document.getRoot().listAnimations();
  const present = animations.map((a) => a.getName());

  if (!keep) return { kept: present, dropped: [] };

  // A typo in a sidecar would silently ship a model that cannot move, so a
  // clip that was asked for and does not exist is an error, not a warning.
  const missing = keep.filter((name) => !present.includes(name));
  if (missing.length) {
    throw new ClipError(
      'STD_CONTRACT',
      `Clip(s) not in this model: ${missing.join(', ')}. Available: ${present.join(', ')}.`
    );
  }

  const wanted = new Set(keep);
  const dropped = [];

  for (const animation of animations) {
    if (wanted.has(animation.getName())) continue;

    dropped.push(animation.getName());

    // Channels first: they reference the samplers. Nothing here touches an
    // accessor — see the note above.
    for (const channel of animation.listChannels()) channel.dispose();
    for (const sampler of animation.listSamplers()) sampler.dispose();

    animation.dispose();
  }

  // Now that nothing points at them, unreferenced keyframe accessors can go.
  // The default prune does not include accessors, so they are named explicitly.
  if (dropped.length) {
    await document.transform(prune({ propertyTypes: [PropertyType.ACCESSOR] }));
  }

  return { kept: keep, dropped };
}

/**
 * Keep an animal on its spot while its clip plays.
 *
 * Some clips carry the animal along as well as moving its limbs: the sea
 * turtle's swim cycle swims it four metres off and snaps it back. In a lesson
 * the *lesson* decides where a thing is — `wander` walks it, a position places
 * it — so a clip that also moves it puts the turtle somewhere the ring and the
 * name card are not.
 *
 * Dropping the translation track of the named bones leaves them at their rest
 * position; every rotation, which is the swimming, is untouched.
 *
 * @param {import('@gltf-transform/core').Document} document
 * @param {string[] | null} bones  node names whose translation tracks to drop
 * @returns {string[]} the bones that were actually held
 */
export function holdInPlace(document, bones) {
  if (!bones?.length) return [];

  const wanted = new Set(bones);
  const held = new Set();

  for (const animation of document.getRoot().listAnimations()) {
    for (const channel of animation.listChannels()) {
      const name = channel.getTargetNode()?.getName();
      if (channel.getTargetPath() !== 'translation' || !wanted.has(name)) continue;

      channel.dispose();
      held.add(name);
    }
  }

  const missing = bones.filter((name) => !held.has(name));
  if (missing.length) {
    throw new ClipError('STD_CONTRACT', `inPlace names bone(s) with no translation track: ${missing.join(', ')}.`);
  }

  return [...held];
}

/**
 * Thin a walk baked as morph frames, one target per tick and one tick per
 * keyframe (a 4-second walk as 99 copies of the whole body: 17 MB). Keeps
 * every `every`th target, the keyframes where a kept one is fully on (plus a
 * key with all targets off, which is the base pose), and lets linear blending
 * fill the gaps. Morph normals are dropped: the base normals are close enough
 * for a small animal and the file shrinks by half again.
 */
export function thinMorphs(document, every) {
  if (!every) return 0;
  let kept = 0;
  const root = document.getRoot();
  for (const mesh of root.listMeshes()) {
    const prims = mesh.listPrimitives();
    const count = prims[0]?.listTargets().length ?? 0;
    if (count < every * 2) continue;
    const keep = [];
    for (let i = 0; i < count; i += every) keep.push(i);
    for (const prim of prims) {
      prim.listTargets().forEach((target, i) => {
        if (keep.includes(i)) target.setAttribute('NORMAL', null);
        else { prim.removeTarget(target); target.dispose(); }
      });
    }
    mesh.setWeights(keep.map(() => 0));
    // Rewrite every weights track aimed at a node holding this mesh.
    for (const anim of root.listAnimations()) {
      for (const channel of anim.listChannels()) {
        if (channel.getTargetPath() !== 'weights' || channel.getTargetNode()?.getMesh() !== mesh) continue;
        const sampler = channel.getSampler();
        const times = sampler.getInput().getArray();
        const rows = sampler.getOutput().getArray();
        const newTimes = [];
        const newRows = [];
        for (let k = 0; k < times.length; k += 1) {
          const row = rows.slice(k * count, (k + 1) * count);
          const on = row.findIndex((w) => w > 0.5);
          if (on !== -1 && !keep.includes(on)) continue;
          newTimes.push(times[k]);
          newRows.push(...keep.map((i) => row[i]));
        }
        sampler.getInput().setArray(new Float32Array(newTimes));
        sampler.getOutput().setArray(new Float32Array(newRows));
      }
    }
    kept = keep.length;
  }
  return kept;
}
