/**
 * Validation rules, as data.
 *
 * Each rule is an object with an id, a one-line title, and a `check` that
 * returns a list of problems (empty means it passed). The runner knows nothing
 * about any individual rule — it iterates this array.
 *
 * That is the Open/Closed part: adding rule L15 is adding one entry here, with
 * no change to validate-lessons.js. Removing a rule is deleting an entry. No
 * rule can accidentally depend on the order of another, because none of them
 * can see each other.
 *
 * See docs/CONTENT-CREATION-PIPELINE.md §12.6.
 */

import { riverCost } from '../../../app/src/builders/river-plan.js';
import { streetCost } from '../../../app/src/builders/street-plan.js';

/**
 * What a built thing costs to draw, where its builder can say.
 *
 * A model's triangles are looked up in the library. A thing that is built
 * from numbers has no entry there, and for most of them (a wall, a numeral)
 * that hardly matters. A whole river is another matter: its ground, its
 * water and its grass are as heavy as a dozen models. A builder that knows
 * what it draws says so here, by its name: `triangles`, `calls` (drawing
 * instructions), `textures` (pictures from app/assets/textures) and, if it
 * loads a model itself, `model` (or `models`, if it loads several).
 */
const BUILT = { ...riverCost(), ...streetCost() };

/** The triangles of the models a built thing loads for itself. */
const loadedTriangles = (library, cost) =>
  [cost.model, ...(cost.models ?? [])].reduce((sum, id) => sum + (library.models[id]?.triangles ?? 0), 0);

/** Everything in the land and the lesson that is built by a builder that says what it costs. */
function builtThings(resolvedStage, lesson) {
  return [...(resolvedStage.props ?? []), ...lesson.objects]
    .filter((thing) => BUILT[thing.build])
    .map((thing) => ({ thing, cost: BUILT[thing.build] }));
}

/** Limits on a ride: a lesson that carries the child across the land (`ride`; see app/src/behaviours/travel.js). */
export const RIDE_LIMITS = {
  /** Metres a second. */
  pace: 0.8,
  /** Seconds to come up to the pace, at the least. */
  ease: 2,
  /** Metres of float, and times a second. */
  bob: 0.02,
  bobHz: 0.3,
};

/** Budgets. Every one of these except frame rate is decidable on a laptop. */
export const BUDGET = {
  triangles: 150_000,
  drawCalls: 100,
  bytes: 40_000_000,
  distinctProps: 4,
  minStepDuration: 1000, // ms
};

/**
 * The templates that exist in app/src/templates.
 *
 * Only implemented ones belong here. `sequence` was listed before it was
 * written, which meant a lesson could name it, pass validation, and then throw
 * "Unknown template" on a headset — exactly the class of failure this file
 * exists to catch on a laptop. It is written now, so it is back.
 */
export const TEMPLATES = ['identify', 'explore', 'compare', 'count', 'match', 'sort', 'sequence', 'lobby'];

/** A-Frame vec3 strings: "x y z", decimals and negatives allowed. */
const VEC3 = /^-?\d+(\.\d+)?( -?\d+(\.\d+)?){2}$/;

/**
 * Every rule receives the same context object:
 *
 *   lesson         the parsed recipe
 *   lessonId       filename stem
 *   kit            the stage kit named by the lesson
 *   resolvedStage  kit merged with stageOverride
 *   library        assets/library.json
 *   languages      audio language folders we ship
 *   nextOf         every lesson id → the lesson it hands on to, or null
 *   instances      every placement: stage props + lesson objects
 */
export const RULES = [
  {
    id: 'VAL_L2',
    title: 'lesson id matches its filename',
    check: ({ lesson, lessonId }) =>
      lesson.id === lessonId ? [] : [`id is "${lesson.id}" but the file is ${lessonId}.json`],
  },

  {
    id: 'VAL_L3',
    title: 'template is one that exists',
    check: ({ lesson }) =>
      TEMPLATES.includes(lesson.template)
        ? []
        : [`template "${lesson.template}" is not one of ${TEMPLATES.join(', ')}`],
  },

  {
    id: 'VAL_L4',
    title: 'every model reference exists in the library',
    check: ({ instances, library }) =>
      instances
        .filter((i) => !library.models[i.model])
        .map((i) => `${i.where} names model "${i.model}", which is not in the library`),
  },

  {
    id: 'VAL_L5',
    title: 'every clip exists on the model that plays it',
    check: ({ instances, library }) =>
      instances.flatMap((i) => {
        if (!i.clip) return [];

        const model = library.models[i.model];
        if (!model) return []; // L4 already reported this

        if (!model.rigged) return [`${i.where} plays a clip but "${i.model}" has no skeleton`];

        return model.clips.includes(i.clip)
          ? []
          : [`${i.where} plays "${i.clip}"; ${i.model} has ${model.clips.join(', ')}`];
      }),
  },

  {
    id: 'VAL_L6',
    title: 'every object a step names exists',
    check: ({ lesson }) => {
      const ids = new Set(lesson.objects.map((o) => o.id));
      const problems = [];

      lesson.objects.forEach((o, i) => {
        if (!o.id) problems.push(`objects[${i}] has no id`);
      });

      if (ids.size !== lesson.objects.length) {
        problems.push('two objects share an id — ids must be unique within a lesson');
      }

      // Every way a step can point at something. `compare` names its second
      // object with `against`, `match` with `partner`, `sort` with `answer`,
      // `sequence` names where the chain has reached with `at`, and any
      // template may reveal with `show`. A typo in any one of them is
      // a step that silently points at nothing — the scene simply does not
      // light up, and there is no way to tell that from a lesson that meant
      // to light up nothing.
      //
      // `explore` steps name none of these: there, a step is an invitation and
      // the child chooses.
      const POINTERS = ['highlight', 'against', 'partner', 'answer', 'at', 'show'];

      lesson.steps.forEach((step, i) => {
        for (const field of POINTERS) {
          for (const id of [step[field]].flat().filter(Boolean)) {
            if (!ids.has(id)) {
              problems.push(`steps[${i}].${field} names "${id}", which is not an object`);
            }
          }
        }

        for (const key of Object.keys(step.visible ?? {})) {
          if (!ids.has(key)) {
            problems.push(`steps[${i}].visible names "${key}", which is not an object`);
          }
        }
      });

      return problems;
    },
  },

  {
    id: 'VAL_L7',
    title: 'narration exists in every language we ship',
    check: ({ lesson, library, languages }) => {
      // Two places, because the templates differ: `identify` speaks per step,
      // `explore` speaks per object. A missing file is the same failure either
      // way — a lesson that plays silence.
      const named = [
        ...lesson.steps.map((step, i) => [step.audio, `steps[${i}]`]),
        ...lesson.objects.map((o) => [o.audio, `object "${o.id}"`]),
      ];

      return named.flatMap(([audio, where]) => {
        if (!audio) return []; // teacher reads `script` instead — allowed

        return languages
          .filter((lang) => !library.audio[lang]?.[audio])
          .map((lang) => `${where} needs audio/${lang}/${audio}, which is missing`);
      });
    },
  },

  {
    id: 'VAL_L15',
    title: 'every sound effect an object names exists',
    check: ({ lesson, library }) =>
      lesson.objects
        .filter((o) => o.sound && !library.sfx?.[o.sound])
        .map((o) => `object "${o.id}" names sfx/${o.sound}, which is not in the library`),
  },

  {
    id: 'VAL_L8',
    title: 'steps last long enough to be understood',
    check: ({ lesson }) =>
      lesson.steps
        .map((step, i) =>
          typeof step.duration === 'number' && step.duration >= BUDGET.minStepDuration
            ? null
            : `steps[${i}] duration is ${step.duration}; minimum is ${BUDGET.minStepDuration} ms`
        )
        .filter(Boolean),
  },

  {
    id: 'VAL_L9',
    title: 'triangle budget',
    check: ({ instances, library, resolvedStage, lesson }) => {
      // Every placement counts. A tree used five times is five times the
      // geometry on screen: A-Frame does not instance gltf-model entities.
      const placed = instances.reduce(
        (sum, i) => sum + (library.models[i.model]?.triangles ?? 0),
        0
      );

      // A far tree line is one light tree drawn many times. Instancing saves
      // drawing *instructions*, not triangles: sixty trees of a thousand
      // triangles are sixty thousand triangles on screen, and the count has to
      // say so or a forest passes here and stutters on the device.
      //
      // Counted at half. The builder sorts the trees into six wedges round the
      // child and the renderer skips the wedges out of view; a headset's field
      // of view takes in three of the six at most.
      const forest = (resolvedStage.props ?? [])
        .filter((prop) => prop.build === 'treeline')
        .reduce((sum, prop) => sum + (library.models[prop.params?.model]?.triangles ?? 0) * (prop.params?.count ?? 0), 0) / 2;
      // A grass field is drawn clumps, twelve triangles each, batched and
      // wedged like the tree line — so counted the same way, at half.
      const grass = (resolvedStage.props ?? [])
        .filter((prop) => prop.build === 'grassfield')
        .reduce((sum, prop) => sum + 12 * (prop.params?.count ?? 300), 0) / 2;

      // A crop field is drawn plants on a sheet of ridged soil: per plant, crossed
      // cards (12 triangles), a dark patch under it (14) and, for a cabbage, a
      // head (80); then the soil, eight triangles a metre of ridge, and the
      // grass along the edge of the bed. Batched like the grass, and the fields
      // of a farm lie on different sides of the child, so counted at half too.
      const crops = (resolvedStage.props ?? [])
        .filter((prop) => prop.build === 'croprows')
        .reduce((sum, prop) => {
          const { rows = 6, plants = 14, length = 14, gap = 1.3, crop = 'cabbage' } = prop.params ?? {};
          const perPlant = 12 + 14 + (crop === 'cabbage' ? 80 : 0);
          const soil = 2 + rows * Math.max(2, Math.round(length)) * 8;
          const edge = 12 * Math.round((2 * (rows * gap + length)) / 0.42);
          // The plants of a field that throws shadows (`castShadow` not false)
          // are drawn a second time for the shadow map; soil and edge are not.
          const shade = prop.castShadow === false || resolvedStage.shadows === false ? 0 : rows * plants * (perPlant - 14);
          return sum + rows * plants * perPlant + soil + edge + shade;
        }, 0) / 2;

      // One model stood in many places (`planted`: a field of corn, a run of
      // fence). Drawn with one instruction, but every one of them is on
      // screen, and nothing here is sorted into wedges, so counted in full;
      // and a second time for the shadow map unless told not to throw one.
      const stood = (resolvedStage.props ?? [])
        .filter((prop) => prop.build === 'planted')
        .reduce((sum, prop) => {
          const each = library.models[prop.params?.model]?.triangles ?? 0;
          const many = String(prop.params?.spots ?? '').split(',').filter((spot) => spot.trim()).length;
          const twice = prop.castShadow === false || resolvedStage.shadows === false ? 1 : 2;
          return sum + each * many * twice;
        }, 0);

      // Things built by a builder that says what it draws (the river). One
      // that loads a model of its own is that model's triangles as well.
      const built = builtThings(resolvedStage, lesson)
        .reduce((sum, { cost }) => sum + cost.triangles + loadedTriangles(library, cost), 0);
      // And drawn again for the shadow map if it throws a shadow.
      const builtCasting = resolvedStage.shadows === false ? 0 : builtThings(resolvedStage, lesson)
        .filter(({ thing }) => thing.castShadow !== false)
        .reduce((sum, { cost }) => sum + cost.triangles + loadedTriangles(library, cost), 0);

      const geometry = placed + forest + grass + crops + stood + built;

      // Only shadow casters are drawn twice. A prop with `castShadow: false`
      // is submitted once, which is the whole point of turning it off.
      const casting = instances.reduce(
        (sum, i) => (i.raw.castShadow === false ? sum : sum + (library.models[i.model]?.triangles ?? 0)),
        0
      );

      // A shadow-casting scene renders its casters a second time, from the
      // sun's point of view. The renderer's own counter shows that doubling and
      // this check has to as well, or a lesson passes on a laptop and breaches
      // on the device. Kits with `shadows: false` pay it once.
      // A caster is drawn twice — once for the camera, once for the shadow
      // map — and both are counted by the renderer. The earlier 0.8 factor was
      // a guess that ran 25% under what the device actually saw.
      const total = resolvedStage.shadows === false ? geometry : geometry + casting + builtCasting;

      // A lesson may carry its own cap, set on purpose and saying why. The
      // dinosaur park does: full trees were judged worth more than the
      // standard headroom, and it must be measured on the headset before it
      // ships. The default stays the default for everything else.
      const cap = lesson.budget?.triangles ?? BUDGET.triangles;

      return total <= cap
        ? []
        : [
            `${total.toLocaleString()} triangles on screen ` +
              `(${geometry.toLocaleString()} of geometry${resolvedStage.shadows === false ? '' : ' + shadow pass'}); ` +
              `budget is ${cap.toLocaleString()}`,
          ];
    },
  },

  {
    id: 'VAL_L10',
    title: 'draw-call budget (proxy)',
    check: ({ instances, library, lesson, resolvedStage }) => {
      // A proxy, not a promise: one primitive is roughly one draw call, but
      // the renderer decides. 72 fps is only ever measured on the headset.
      const meshes = instances.reduce((sum, i) => sum + (library.models[i.model]?.meshes ?? 0), 0);
      // One model stood in many places is one instruction for each of its pieces.
      const stood = (resolvedStage.props ?? [])
        .filter((prop) => prop.build === 'planted')
        .reduce((sum, prop) => sum + (library.models[prop.params?.model]?.meshes ?? 0), 0);
      const built = builtThings(resolvedStage, lesson).reduce((sum, { cost }) => sum + cost.calls, 0);
      const ground = 1;
      const highlightRing = 1;
      const total = meshes + stood + built + ground + highlightRing;

      const cap = lesson.budget?.drawCalls ?? BUDGET.drawCalls;

      return total <= cap
        ? []
        : [`${total} draw calls (proxy); budget is ${cap}`];
    },
  },

  {
    id: 'VAL_L11',
    title: 'lesson bundle size',
    check: ({ instances, library, resolvedStage, lesson, languages }) => {
      const files = new Set();
      let bytes = 0;

      const add = (record) => {
        if (!record || files.has(record.file)) return;
        files.add(record.file);
        bytes += record.bytes;
      };

      for (const i of instances) add(library.models[i.model]);

      // What the built things bring with them: a model one loads itself, the
      // model another stands in many places, and the pictures they are drawn with.
      for (const { cost } of builtThings(resolvedStage, lesson)) {
        for (const id of [cost.model, ...(cost.models ?? [])]) add(library.models[id]);
        for (const picture of cost.textures ?? []) add(library.textures[picture]);
      }
      for (const prop of resolvedStage.props ?? []) if (prop.build === 'planted') add(library.models[prop.params?.model]);

      // A ground is a set of maps, not one image. Older kits name a single
      // file; both forms count toward the same budget. A land may also have no
      // ground at all — there is nothing to stand on in space.
      const ground = resolvedStage.ground;
      const maps = !ground
        ? []
        : typeof ground === 'string'
          ? [ground]
          : [ground.color, ground.normal, ground.rough, ground.ao].filter(Boolean);
      for (const map of maps) add(library.textures[map]);

      // Anything a prop or an object names by file path — the planet maps are
      // the first of these. Built props carry their pictures in `params`, and
      // a picture nobody counted is a picture that still has to be downloaded.
      for (const holder of [...(resolvedStage.props ?? []), ...lesson.objects]) {
        const src = holder.params?.src;
        if (typeof src === 'string') add(library.planets?.[src.split('/').pop()]);
      }
      for (const object of lesson.objects) add(library.sfx?.[object.sound]);

      // The captured sky is usually the single largest file in a lesson.
      if (resolvedStage.sky?.hdri) add(library.hdri?.[resolvedStage.sky.hdri]);

      for (const step of lesson.steps) {
        if (!step.audio) continue;
        for (const lang of languages) add(library.audio[lang]?.[step.audio]);
      }

      return bytes <= BUDGET.bytes
        ? []
        : [`${(bytes / 1e6).toFixed(1)} MB of assets; budget is ${BUDGET.bytes / 1e6} MB`];
    },
  },

  {
    id: 'VAL_L12',
    title: 'distinct prop models in a stage kit',
    check: ({ kit, lesson }) => {
      // Reuse is the rule: one tree model at five positions and scales reads
      // as five trees. A fifth distinct prop means rethink the scene.
      // Built props have no model — they are made from numbers and cost no
      // download — so they are not what this rule is rationing.
      const distinct = new Set(kit.props.map((p) => p.model).filter(Boolean));

      // A lesson may raise the limit in its budget, with a `why` — the kit look
      // test does, because its whole point is to show every piece of the kit.
      const cap = lesson.budget?.distinctProps ?? BUDGET.distinctProps;

      return distinct.size <= cap
        ? []
        : [
            `stage "${kit.id}" uses ${distinct.size} distinct prop models ` +
              `(${[...distinct].join(', ')}); limit is ${cap}`,
          ];
    },
  },

  {
    id: 'VAL_L13',
    title: 'stageOverride does not replace props',
    check: ({ lesson }) =>
      lesson.stageOverride?.props
        ? ['stageOverride.props is not allowed — change the kit or add lesson objects']
        : [],
  },

  {
    id: 'VAL_L14',
    title: 'positions, rotations and scales are A-Frame vec3 strings',
    check: ({ instances }) =>
      instances.flatMap((i) =>
        ['position', 'rotation', 'scale']
          .filter((field) => i.raw[field] !== undefined && !VEC3.test(String(i.raw[field])))
          .map(
            (field) =>
              `${i.where} has ${field}: ${JSON.stringify(i.raw[field])} — expected "x y z"`
          )
      ),
  },

  {
    id: 'VAL_L16',
    title: 'every glyph a lesson draws is in a shipped font atlas',
    check: ({ lesson, glyphs, letters }) => {
      // No atlases on disk yet — `npm run content:fonts` has not been run.
      // Silence here rather than failing every lesson: the rule checks glyph
      // coverage, and with no atlas there is no coverage question to answer.
      if (!glyphs?.size) return [];

      const drawn = [
        ...lesson.objects
          .filter((o) => o.build === 'glyph')
          .map((o) => [String(o.params?.char ?? ''), `object "${o.id}"`]),
        ...lesson.steps.map((step, i) => [
          step.tally == null ? '' : String(step.tally),
          `steps[${i}].tally`,
        ]),
      ];

      // The 3D letter extrudes an outline, not an atlas glyph, so it is
      // checked against the outline file instead.
      const solid = lesson.objects
        .filter((o) => o.build === 'letter3d')
        .map((o) => [String(o.params?.char ?? ''), `object "${o.id}"`])
        // A number such as "10" is extruded digit by digit, so each
        // character is looked up on its own.
        .flatMap(([text, where]) => (text && [...text].every((c) => letters?.has(c)) ? [] : [
          `${where} extrudes "${text}", which is not in lib/fonts/letters-3d.json — ` +
          'add it to tools/build/letters.js and rerun `npm run content:letters`',
        ]));

      // A Hindi word with a matra in it is not drawn from the atlas at all:
      // `glyph` hands it to the browser, which shapes it with the whole
      // Devanagari face (see `needsShaping` there). So its letters need not
      // be in the atlas — "पाँच" is drawn right, chandrabindu and all, and
      // was being refused for a sheet it never touches.
      const shaped = (text) => [...text].length > 1 && /[\u093a-\u094f\u0955-\u0957\u0962\u0963\u093c]/.test(text);

      return solid.concat(drawn.flatMap(([text, where]) => {
        const missing = [...new Set([...text])]
          .filter((c) => c !== ' ' && !glyphs.has(c))
          .filter((c) => !(shaped(text) && /[\u0900-\u097f]/.test(c)));

        return missing.map((c) => {
          const code = c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
          return (
            `${where} draws "${c}" (U+${code}), which is in no atlas — ` +
            'add it to the charset in tools/build/fonts.js and rerun `npm run content:fonts`'
          );
        });
      }));
    },
  },

  {
    id: 'VAL_L17',
    title: 'every object is used by at least one step',
    check: ({ lesson }) => {
      // An object no step ever mentions is not neutral. If the lesson switches
      // anything at all, the unmentioned object is never switched — so it
      // stands there for the whole lesson while everything around it comes and
      // goes. A counting lesson grew two spare beads this way, one at each end
      // of the sum, and a child counting the row would have got the wrong
      // answer while every other check passed.
      //
      // Scenery belongs to the stage kit, which is exactly why a lesson object
      // that teaches nothing is a mistake rather than a decoration.
      const used = new Set();

      for (const step of lesson.steps) {
        for (const field of ['highlight', 'against', 'partner', 'answer', 'at', 'show']) {
          for (const id of [step[field]].flat().filter(Boolean)) used.add(id);
        }
        for (const id of Object.keys(step.visible ?? {})) used.add(id);
      }

      // `explore` is the exception by design: there no step names anything,
      // because the child chooses what to look at.
      if (lesson.template === 'explore') return [];

      // The running total is written by the `count` template rather than named
      // by a step, so it is used even when nothing points at it.
      const written = lesson.template === 'count' ? new Set([lesson.tally ?? 'tally']) : new Set();

      return lesson.objects
        .filter((o) => !used.has(o.id) && !written.has(o.id))
        .map((o) => `object "${o.id}" is never named by any step — it will stand there all lesson`);
    },
  },

  {
    id: 'VAL_L18',
    title: '`next` names a lesson that exists, and the run of lessons ends',
    check: ({ lesson, lessonId, nextOf }) => {
      if (lesson.next === undefined) return [];

      // The hand-over happens on the teacher's tablet at the end of the last
      // step, with a class watching. A name that is not a lesson is an error
      // message across the scene at exactly that moment.
      if (!nextOf.has(lesson.next)) return [`next is "${lesson.next}", which is not a lesson`];

      // And a run that comes back to where it began never lets go of the
      // class: the alphabet would reach Z and start again at A, for ever.
      const seen = new Set([lessonId]);
      for (let id = lesson.next; id; id = nextOf.get(id)) {
        if (seen.has(id)) return [`next leads back round to "${id}" — the run of lessons never ends`];
        seen.add(id);
      }

      return [];
    },
  },

  {
    id: 'VAL_L19',
    title: 'a ride is gentle enough for a small child',
    check: ({ lesson }) => {
      const { ride } = lesson;
      if (!ride) return [];

      // A ride moves a seated child through the world for most of a minute.
      // What makes that comfortable is known, and every part of it can be
      // read off the lesson: slow, no sudden start or stop, in one straight
      // line (so nothing the child sees turns round them), and still while
      // they are first looking about. The builder holds a ride to the first
      // two whatever a lesson says; a lesson that asks for more than it will
      // get is stopped here, where its author sees why.
      const problems = [];
      const number = (name) => (typeof ride[name] === 'number' ? ride[name] : null);

      if (number('pace') === null || ride.pace <= 0) problems.push('ride.pace must be a number of metres a second');
      else if (ride.pace > RIDE_LIMITS.pace) problems.push(`ride.pace is ${ride.pace} m/s; the most is ${RIDE_LIMITS.pace}`);
      if (number('ease') === null) problems.push('ride.ease must be a number of seconds');
      else if (ride.ease < RIDE_LIMITS.ease) problems.push(`ride.ease is ${ride.ease} s; a ride takes at least ${RIDE_LIMITS.ease} s to get going and to stop`);
      if ((ride.bob ?? 0) > RIDE_LIMITS.bob) problems.push(`ride.bob is ${ride.bob} m; the most is ${RIDE_LIMITS.bob}`);
      if ((ride.bobHz ?? 0) > RIDE_LIMITS.bobHz) problems.push(`ride.bobHz is ${ride.bobHz}; the most is ${RIDE_LIMITS.bobHz} a second`);

      const places = lesson.steps.map((step) => String(step.stand ?? '0 0 0').trim().split(/\s+/).map(Number));
      if (places[0]?.some((n) => n !== 0)) problems.push('step 1 has a `stand`: nothing may move while the child is first looking about');
      if (lesson.steps.some((step) => step.via?.length)) problems.push('a ride goes straight: no step of it may have a `via`');

      // One straight line, level, and never back the way it came.
      const end = places[places.length - 1] ?? [0, 0, 0];
      const long = Math.hypot(end[0], end[2]);
      let gone = 0;
      places.forEach(([x, y, z], i) => {
        if (y !== 0) problems.push(`step ${i + 1} stands at height ${y}: a ride stays level`);
        if (!long) return;
        const along = (x * end[0] + z * end[2]) / long;
        const off = Math.hypot(x - (end[0] / long) * along, z - (end[2] / long) * along);
        if (off > 0.01) problems.push(`step ${i + 1} stands ${off.toFixed(2)} m off the straight line of the ride`);
        if (along < gone - 0.001) problems.push(`step ${i + 1} goes back the way the ride came`);
        // A stop a hand's breadth on from the last one cannot be eased into:
        // the boat would have to brake. The same place again is fine (it rests there).
        const room = ((ride.pace ?? 0) * (ride.ease ?? 0)) / 2;
        const on = along - gone;
        if (on > 0.01 && on < room) problems.push(`step ${i + 1} is only ${on.toFixed(2)} m on from the step before; a ride needs ${room.toFixed(2)} m to stop gently`);
        gone = Math.max(gone, along);
      });

      return problems;
    },
  },
];
