/**
 * Real people: a child or a teacher from a model somebody made of a real
 * one, moved by the same thirteen bones as the drawn figures.
 *
 * ## Why not play the model's own animation
 *
 * A model with a skeleton usually comes with one clip (a dance, a run). A
 * clip is a recording: the feet go where they went when it was recorded,
 * whatever ground is under them now, and two headsets that start it a moment
 * apart never agree again. The school needs the opposite: a walk whose feet
 * stay where they are put, a wave that can start at any second, and the same
 * pose on every headset at the same lesson second. people-moves.js already
 * does that for a figure with thirteen bones. So the model is given those
 * bones, and every move there works on it unchanged.
 *
 * ## How a model is given our bones
 *
 * The model's own skeleton (sixty bones, down to each finger) is used once,
 * when the file arrives, and then thrown away:
 *
 *  1. **Stood as our figures stand.** It arrives with its arms straight out.
 *     Its own bones turn the arms down to its sides and set the legs
 *     straight under the hips, which is how every move here expects a
 *     figure to be when all its numbers are nought.
 *  2. **Frozen like that.** Every point of the skin is worked out in that
 *     pose and kept. That is the shape the figure now rests in.
 *  3. **Handed over.** Each point of skin says how much it follows each of
 *     the model's bones (a point on the elbow: half the upper arm, half the
 *     forearm). Each of those bones is one of ours, or hangs from one: a
 *     finger from the forearm, the collar bone from the chest. The shares
 *     are added up under our thirteen names. The skin still bends softly
 *     at a joint, because the shares were soft to begin with.
 *
 * ## Clothes and skin
 *
 * The models wear what they came in (a yellow shirt and jeans; a pink
 * blouse and skirt). A school has a uniform, and no class is all one
 * colour of skin. Both are done when the picture is put on the skin, not by
 * keeping a second picture: a point whose colour is the shirt's yellow is
 * drawn in the uniform's white, as light or as dark as the yellow was there,
 * so the folds stay. One picture serves every child made from a model.
 *
 * Registers nothing; schoollife.js uses it. If a model cannot be fetched,
 * that file falls back to the drawn figures of people-real.js.
 */

import { BONES, HANGS_FROM, newPose } from './people-rig.js';

/** How far out from straight down an arm hangs at rest, in radians. */
const HANG = 0.1;
/** From the wrist to the middle of the palm, as a part of the height: where a hand "is" when it is put somewhere. */
const PALM = 0.042;

/**
 * What is known about each model, that the file itself cannot say.
 *
 * `first`, `second`: what it is wearing as it comes, so that can be changed.
 * The two colours of cloth, each as [where on the colour wheel (0 to 6: red,
 * yellow, green, cyan, blue, magenta), how far either side of that still
 * counts, how strong a colour must be to count, how light the cloth is in
 * plain light]. A cloth of the first colour below `waist` (a part of the
 * height) is worn on the legs: a blouse and a skirt of one pink are two
 * things. `skirt`: between these two heights everything but the arms is
 * cloth whatever its colour, for a skirt with a pale pattern (or jeans
 * faded nearly white) that colour alone cannot tell from skin. `sleeve`: an arm below this height is bare,
 * whatever colour the cloth beside it has thrown on it. `hair`: green in
 * the hair is a mistake of the photograph, and is drawn as dark hair.
 *
 * `web`: these models were made from photographs, and where a photograph
 * showed two trouser legs close together the maker joined them with a skin,
 * and let skin on one leg follow the other leg's bones a little. Standing
 * still that is hidden; in a walk it stretches from one foot to the other.
 * Below this part of the height each leg is made its own: skin on one side
 * of the middle follows that side's leg only, and skin that joins the two
 * is cut away. The cut leaves a slit on the inside of each leg, so the
 * cloth is drawn from both sides and the slit shows trouser, not daylight.
 * (Not for a skirt or a saree, which do go round both legs.)
 */
const KNOWN = {
  realschoolboy: { first: [0.82, 0.25, 0.5, 0.74], second: [3.42, 0.55, 0.16, 0.52], waist: 0.33, skirt: [0.075, 0.33], web: 0.33 },
  realschoolgirl: { first: [4.95, 1.05, 0.2, 0.52], second: [0, 0, 2, 0.5], waist: 0.585, skirt: [0.075, 0.575], sleeve: 0.7, hair: true, web: 0.19 },
};

const fetched = new Map();

/**
 * Fetch a model and make it ready to be stood up as people. The same model
 * asked for twice is fetched once.
 *
 * @param {Element} sceneEl  the scene, for the decoder its models are packed with
 * @param {string} id        the model's name in assets/models
 * @returns {Promise<object>} what `modelled` needs
 */
export function loadPerson(sceneEl, id) {
  if (!fetched.has(id)) {
    const loader = new THREE.GLTFLoader();
    const draco = sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    fetched.set(id, new Promise((done, failed) => {
      loader.load(`assets/models/${id}.glb`, (gltf) => {
        try {
          done({ ...measured(gltf.scene, KNOWN[id] ?? {}), id, users: 0 });
        } catch (error) {
          failed(error);
        }
      }, undefined, failed);
    }).catch((error) => {
      fetched.delete(id);
      throw error;
    }));
  }
  return fetched.get(id);
}

const at = (bone) => new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);

/** Steps 1 to 3 of the note at the top of this file. */
function measured(scene, known) {
  let skin = null;
  scene.traverse((object) => { if (object.isSkinnedMesh) skin ??= object; });
  if (!skin) throw new Error('This model has no skeleton to take the bones from.');

  const { bones, boneInverses } = skin.skeleton;
  // "mixamorig:LeftArm", "mixamorigLeftArm_09" and "LeftArm" are one bone.
  const called = (bone) => bone.name.replace(/^mixamorig:?/i, '').replace(/_\d+$/, '');
  const bone = (name, must = true) => {
    const found = bones.find((one) => called(one) === name);
    if (!found && must) throw new Error(`This model has no bone called ${name}.`);
    return found;
  };

  // 1. Stood as our figures stand. A bone is turned by where it points now
  // and where it should, both seen from outside, so it does not matter
  // which way the modeller's own axes run.
  const turned = (one, was, way) => {
    const turn = new THREE.Quaternion().setFromUnitVectors(was, way);
    const world = one.getWorldQuaternion(new THREE.Quaternion());
    const above = one.parent.getWorldQuaternion(new THREE.Quaternion());
    one.quaternion.copy(above.invert().multiply(turn).multiply(world));
    scene.updateMatrixWorld(true);
  };
  const aim = (from, to, way) => turned(from, at(to).sub(at(from)).normalize(), way);
  scene.updateMatrixWorld(true);
  const middle = at(bone('LeftUpLeg')).add(at(bone('RightUpLeg'))).multiplyScalar(0.5);
  const down = new THREE.Vector3(0, -1, 0);
  // Our `R` is the figure's +x side, whichever hand the modeller calls that.
  const sides = ['Left', 'Right'].map((name) => ({ name, s: at(bone(`${name}Arm`)).x >= middle.x ? 1 : -1 }));
  for (const { name, s } of sides) {
    const hang = new THREE.Vector3(s * Math.sin(HANG), -Math.cos(HANG), 0);
    aim(bone(`${name}Arm`), bone(`${name}ForeArm`), hang);
    aim(bone(`${name}ForeArm`), bone(`${name}Hand`), hang);
    aim(bone(`${name}UpLeg`), bone(`${name}Leg`), down);
    aim(bone(`${name}Leg`), bone(`${name}Foot`), down);
  }

  // 3. (first, because 2 needs it) Which of our bones each of theirs is, or hangs from.
  const ours = new Map([[bone('Hips'), 'hips'], [bone('Spine'), 'chest'], [bone('Neck', false) ?? bone('Head'), 'head']]);
  for (const { name, s } of sides) {
    const S = s > 0 ? 'R' : 'L';
    ours.set(bone(`${name}Arm`), `arm${S}`).set(bone(`${name}ForeArm`), `fore${S}`);
    ours.set(bone(`${name}UpLeg`), `thigh${S}`).set(bone(`${name}Leg`), `shin${S}`).set(bone(`${name}Foot`), `foot${S}`);
  }
  const owner = bones.map((one) => {
    let up = one;
    while (up && !ours.has(up)) up = up.parent;
    return BONES.indexOf(up ? ours.get(up) : 'hips');
  });

  // 2. Frozen like that: every point of the skin, where it is now.
  const from = skin.geometry;
  const count = from.getAttribute('position').count;
  const [wasAt, wasFacing, wasOn, follows, share] = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].map((name) => from.getAttribute(name));
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  const skinIndex = new Uint16Array(count * 4), skinWeight = new Float32Array(count * 4);
  const point = new THREE.Vector3(), facing = new THREE.Vector3(), part = new THREE.Vector3();
  const shares = new Float32Array(BONES.length);
  let ground, top;
  const heel = {}, toe = {};

  const freeze = () => {
    const moved = bones.map((one, i) => new THREE.Matrix4().multiplyMatrices(one.matrixWorld, boneInverses[i]).multiply(skin.bindMatrix));
    ground = Infinity;
    top = -Infinity;
    for (const { name, s } of sides) {
      const S = s > 0 ? 'R' : 'L';
      heel[S] = Infinity;
      toe[S] = { far: 0, ankle: at(bone(`${name}Foot`)), tip: new THREE.Vector3() };
    }

    for (let i = 0; i < count; i += 1) {
      point.set(0, 0, 0);
      facing.set(0, 0, 0);
      shares.fill(0);
      let all = 0;
      for (let k = 0; k < 4; k += 1) {
        const weight = share.getComponent(i, k);
        if (!(weight > 0)) continue;
        const theirs = follows.getComponent(i, k);
        point.addScaledVector(part.fromBufferAttribute(wasAt, i).applyMatrix4(moved[theirs]), weight);
        if (wasFacing) facing.addScaledVector(part.fromBufferAttribute(wasFacing, i).transformDirection(moved[theirs]), weight);
        shares[owner[theirs]] += weight;
        all += weight;
      }
      point.multiplyScalar(1 / all);
      point.toArray(position, i * 3);
      facing.normalize().toArray(normal, i * 3);
      if (wasOn) uv.set([wasOn.getX(i), wasOn.getY(i)], i * 2);

      // The four of our bones it follows most.
      for (let k = 0, kept = 0; k < 4; k += 1) {
        let most = 0;
        for (let b = 1; b < shares.length; b += 1) if (shares[b] > shares[most]) most = b;
        skinIndex[i * 4 + k] = most;
        skinWeight[i * 4 + k] = shares[most];
        kept += shares[most];
        shares[most] = 0;
        if (k === 3) for (let j = 0; j < 4; j += 1) skinWeight[i * 4 + j] /= kept;
      }

      ground = Math.min(ground, point.y);
      top = Math.max(top, point.y);
      const leads = BONES[skinIndex[i * 4]];
      if (leads === 'footR' || leads === 'footL') {
        const S = leads.slice(-1);
        heel[S] = Math.min(heel[S], point.z);
        const far = point.distanceToSquared(toe[S].ankle);
        if (far > toe[S].far) { toe[S].far = far; toe[S].tip.copy(point); }
      }
    }
  };
  freeze();

  // Some arrive on tiptoe, the feet hanging as if from a hook. A foot at
  // rest is flat: its toes ahead of the ankle and only a little below it.
  // The toes are found on the skin, since the bone in a foot is often not
  // where the foot is.
  let tiptoe = false;
  for (const { name, s } of sides) {
    const { ankle, tip } = toe[s > 0 ? 'R' : 'L'];
    const way = tip.sub(ankle).setX(0).normalize();
    if (Math.atan2(-way.y, way.z) < 0.6) continue;
    turned(bone(`${name}Foot`), way, new THREE.Vector3(0, -0.34, 0.94));
    tiptoe = true;
  }
  if (tiptoe) freeze();

  // On the ground, with the middle of the hips over the spot it stands on.
  const h = top - ground;
  // For the clothes: how high each point is at rest (a part of the height), and whether it is bare (a head, or an arm below its sleeve).
  const rest = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    position[i * 3] -= middle.x;
    position[i * 3 + 1] -= ground;
    position[i * 3 + 2] -= middle.z;
    rest[i * 2] = position[i * 3 + 1] / h;
    const leads = BONES[skinIndex[i * 4]];
    rest[i * 2 + 1] = leads === 'head' || (/^(arm|fore)/.test(leads) && rest[i * 2] < (known.sleeve ?? 0)) ? 1 : 0;
  }
  const where = (one) => at(one).sub(middle).setY(at(one).y - ground).toArray();

  const joints = { hips: [0, middle.y - ground, 0] };
  joints.chest = [0, where(bone('Spine'))[1], 0];
  joints.head = [0, ...where(bone('Neck', false) ?? bone('Head')).slice(1)];
  let ball = 0, back = 0;
  for (const { name, s } of sides) {
    const S = s > 0 ? 'R' : 'L';
    joints[`arm${S}`] = where(bone(`${name}Arm`));
    joints[`fore${S}`] = where(bone(`${name}ForeArm`));
    // A hand is where its palm is, a little beyond the wrist.
    const wrist = where(bone(`${name}Hand`));
    joints[`hand${S}`] = [wrist[0] + s * Math.sin(HANG) * PALM * h, wrist[1] - Math.cos(HANG) * PALM * h, wrist[2]];
    joints[`thigh${S}`] = where(bone(`${name}UpLeg`));
    joints[`shin${S}`] = where(bone(`${name}Leg`));
    joints[`foot${S}`] = where(bone(`${name}Foot`));
    const toes = bone(`${name}ToeBase`, false);
    ball += (toes ? where(toes)[2] - joints[`foot${S}`][2] : 0.075 * h) / 2;
    back += (joints[`foot${S}`][2] - (heel[S] - middle.z)) / 2;
  }

  // Each leg its own below the `web` (see KNOWN).
  const web = known.web ?? 0;
  for (let i = 0; i < count; i += 1) {
    if (rest[i * 2] >= web) continue;
    const side = position[i * 3] >= 0 ? 'R' : 'L';
    for (let k = 0; k < 4; k += 1) {
      const name = BONES[skinIndex[i * 4 + k]];
      if (/^(thigh|shin|foot)/.test(name) && !name.endsWith(side)) skinIndex[i * 4 + k] = BONES.indexOf(name.slice(0, -1) + side);
    }
  }
  const corners = from.index ? Array.from(from.index.array) : Array.from({ length: count }, (_, i) => i);
  const kept = [];
  for (let i = 0; i < corners.length; i += 3) {
    const [a, b, c] = [corners[i], corners[i + 1], corners[i + 2]];
    const right = (position[a * 3] >= 0) + (position[b * 3] >= 0) + (position[c * 3] >= 0);
    const joins = right > 0 && right < 3 && Math.max(rest[a * 2], rest[b * 2], rest[c * 2]) < web;
    if (!joins) kept.push(a, b, c);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(kept);
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  geometry.setAttribute('rest', new THREE.BufferAttribute(rest, 2));
  geometry.computeBoundingSphere();
  // Measured standing with arms down: room for an arm held up, and for a figure made a little taller.
  geometry.boundingSphere.radius *= 1.4;
  from.dispose();
  if (web) skin.material.side = THREE.DoubleSide;

  const half = (a, b, i) => (Math.abs(joints[a][i]) + Math.abs(joints[b][i])) / 2;
  return {
    geometry,
    material: skin.material,
    joints,
    size: {
      h, young: h < 1.3, seat: h * 0.108, hipY: joints.hips[1], shoulderY: half('armR', 'armL', 1), hipWide: half('thighR', 'thighL', 0),
      ankle: half('footR', 'footL', 1), heel: Math.min(Math.max(back, 0.03 * h), 0.07 * h), ball: Math.min(Math.max(ball, 0.05 * h), 0.1 * h),
    },
  };
}

/* -------------------------------------------------------------- clothes -- */

const WHITE = new THREE.Color(1, 1, 1);

/**
 * The model's own surface, with the clothes and the skin it is to have.
 * Every figure has its own (the colours are its own), and all of them made
 * from one model share one picture and one program on the graphics chip.
 */
function worn(template, wear) {
  const material = template.material.clone();
  const came = KNOWN[template.id];
  const changes = Boolean(came && wear.top);
  const colour = (value, fallback) => new THREE.Color(value ?? fallback);
  const skin = wear.skin ?? 1;
  const to = {
    wearFirst: { value: new THREE.Vector4(...(came?.first ?? [0, 1, 1, 1])) },
    wearSecond: { value: new THREE.Vector4(...(came?.second ?? [0, 1, 1, 1])) },
    wearTop: { value: colour(wear.top, '#ffffff') },
    wearBottom: { value: colour(wear.bottom, '#ffffff') },
    wearSkin: { value: typeof skin === 'number' ? WHITE.clone().multiplyScalar(skin) : colour(skin) },
    // Below `x` the first cloth is worn on the legs; above `y` is the face, which is never cloth; `z` is whether clothes change at all.
    wearCut: { value: new THREE.Vector3(came?.waist ?? -1, template.joints.head[1] / template.size.h + 0.03, changes ? 1 : 0) },
    // From `x` up to `y` everything not bare is cloth; `z` is whether green hair is put right.
    wearZone: { value: new THREE.Vector3(...(came?.skirt ?? [0, 0]), came?.hair ? 1 : 0) },
  };

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, to);
    shader.vertexShader = `attribute vec2 rest;\nvarying vec2 vRest;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vRest = rest;'
    );
    shader.fragmentShader = `
      uniform vec4 wearFirst;
      uniform vec4 wearSecond;
      uniform vec3 wearTop;
      uniform vec3 wearBottom;
      uniform vec3 wearSkin;
      uniform vec3 wearCut;
      uniform vec3 wearZone;
      varying vec2 vRest;
      // How much a colour is this cloth: near it on the colour wheel, and strong enough.
      float wearIs(vec4 cloth, float hue, float strong) {
        float off = abs(mod(hue - cloth.x + 3.0, 6.0) - 3.0);
        return (1.0 - smoothstep(cloth.y * 0.72, cloth.y, off)) * smoothstep(cloth.z * 0.6, cloth.z, strong);
      }
      ${shader.fragmentShader}`.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      {
        // As the eye sees it, not as the lights are added up: colours are told apart there.
        vec3 seen = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(0.4545));
        float hi = max(seen.r, max(seen.g, seen.b));
        float span = hi - min(seen.r, min(seen.g, seen.b));
        float hue = span < 0.0001 ? 0.0 : hi == seen.r ? mod((seen.g - seen.b) / span, 6.0) : hi == seen.g ? (seen.b - seen.r) / span + 2.0 : (seen.r - seen.g) / span + 4.0;
        float strong = span / max(hi, 0.0001);
        float high = vRest.x;
        float cloth = wearCut.z * (1.0 - step(wearCut.y, high)) * (1.0 - step(0.5, vRest.y));
        float skirt = step(wearZone.x, high) * step(high, wearZone.y);
        float first = max(wearIs(wearFirst, hue, strong), skirt) * cloth;
        float second = wearIs(wearSecond, hue, strong) * cloth;
        float low = step(high, wearCut.x);
        float green = wearZone.z * step(wearCut.y, high) * (1.0 - smoothstep(0.9, 1.3, abs(mod(hue - 3.3 + 3.0, 6.0) - 3.0))) * smoothstep(0.1, 0.22, strong);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 0.55), green);
        float top = first * (1.0 - low);
        float bottom = max(second, first * low);
        // As light or as dark as the cloth was there, so its folds are kept.
        float light = dot(seen, vec3(0.299, 0.587, 0.114));
        vec3 shirt = wearTop * pow(clamp(light / wearFirst.w, 0.25, 1.2), 2.2);
        vec3 legs = wearBottom * pow(clamp(light / mix(wearSecond.w, wearFirst.w, first * low), 0.3, 1.22), 2.2);
        diffuseColor.rgb = mix(mix(diffuseColor.rgb * wearSkin, shirt, top), legs, bottom);
      }`
    );
  };
  material.customProgramCacheKey = () => 'worn';
  return material;
}

/* --------------------------------------------------------------- figure -- */

/**
 * Stand one person up from a fetched model.
 *
 * @param {object} template  from `loadPerson`
 * @param {object} who
 * @param {number} who.height  metres; the model is made that tall
 * @param {object} [who.wear]  `top` and `bottom` (colours: the uniform; left
 *   out, the clothes stay as they came) and `skin` (a number to darken or
 *   lighten by, or a colour to tint by)
 * @returns {object} a figure, as `rigged` in people-rig.js gives: `mesh` to
 *   put in the scene and everything people-moves.js asks of one
 */
export function modelled(template, { height, wear = {} }) {
  const k = height / template.size.h;

  const joints = {};
  for (const name of Object.keys(template.joints)) joints[name] = template.joints[name].map((value) => value * k);
  const size = {};
  for (const name of Object.keys(template.size)) size[name] = typeof template.size[name] === 'number' ? template.size[name] * k : template.size[name];

  // Every figure made from a model shares its one skin: the graphics chip
  // holds a boy once, however many boys there are.
  const mesh = new THREE.SkinnedMesh(template.geometry, worn(template, wear));
  const bones = {};
  for (const name of BONES) {
    bones[name] = new THREE.Bone();
    bones[name].name = name;
    // The same order of turning as a drawn figure's bones (people-rig.js).
    bones[name].rotation.order = ['hips', 'chest', 'head'].includes(name) ? 'YXZ' : 'XZY';
  }
  for (const name of BONES) {
    const parent = HANGS_FROM[name];
    const [x, y, z] = joints[name];
    const [px, py, pz] = parent ? joints[parent] : [0, 0, 0];
    bones[name].position.set(x - px, y - py, z - pz);
    (parent ? bones[parent] : mesh).add(bones[name]);
  }
  // The skin is as tall as the model; the bones are this figure's size.
  // Each point of skin is made that size on its way to the bones.
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(BONES.map((name) => bones[name])), new THREE.Matrix4().makeScale(k, k, k));

  const between = (a, b) => Math.hypot(joints[a][0] - joints[b][0], joints[a][1] - joints[b][1], joints[a][2] - joints[b][2]);
  const both = (a, b) => (between(`${a}R`, `${b}R`) + between(`${a}L`, `${b}L`)) / 2;
  template.users += 1;

  return {
    mesh,
    bones,
    template,
    rest: joints.hips,
    size: { ...size, thigh: both('thigh', 'shin'), shin: both('shin', 'foot'), upperArm: both('arm', 'fore'), foreArm: both('fore', 'hand') },
    shoulder: [(joints.armR[0] - joints.armL[0]) / 2, (joints.armR[1] + joints.armL[1]) / 2 - joints.chest[1], (joints.armR[2] + joints.armL[2]) / 2 - joints.chest[2]],
    hang: [Math.sin(HANG), -Math.cos(HANG), 0],
    chestUp: joints.chest[1] - joints.hips[1],
    pose: newPose(),
    spare: [newPose(), newPose()],
  };
}

/** Free what `modelled` made, and the model itself when nobody is left made from it. */
export function unmodel(figure) {
  figure.mesh.removeFromParent();
  figure.mesh.skeleton.dispose();
  figure.mesh.material.dispose();

  const { template } = figure;
  template.users -= 1;
  if (template.users > 0) return;
  template.geometry.dispose();
  template.material.map?.dispose();
  template.material.dispose();
  fetched.delete(template.id);
}
