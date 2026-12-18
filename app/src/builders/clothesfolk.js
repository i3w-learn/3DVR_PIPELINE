/**
 * One real person, standing at ease in their clothes: breathing, shifting
 * their weight, looking about, and waving now and then.
 *
 *   clothesfolk   kind     boy | girl | woman: which real model (schoollife.js)
 *                 height   metres tall
 *                 pose     wave | still: whether they wave as well
 *                 tone     which of the school's skin tones
 *
 * The school's children come in its uniform, a white shirt and navy below,
 * so a `boy` here is a schoolboy in uniform: that is what the clothes lesson
 * (tools/build/clothes.js) names when it says "school uniform". The figure
 * is the school's own (people-model.js): the real model given our thirteen
 * bones, its arms down at its sides, not the T-pose it was made in.
 *
 * Moves on the lesson's own clock (lesson-seconds.js), so every headset sees
 * the same wave and Pause holds it.
 */

import { lessonSeconds } from './lesson-seconds.js';
import { alive } from './people-moves.js';
import { fetchModels, person } from './schoollife.js';

AFRAME.registerComponent('clothesfolk', {
  schema: {
    kind: { type: 'string', default: 'boy' },
    height: { type: 'number', default: 1.1 },
    pose: { type: 'string', default: 'wave' },
    tone: { type: 'number', default: 0 },
  },

  init() {
    this.root = new THREE.Group();
    this.el.setObject3D('folk', this.root);
    const { kind, height, tone } = this.data;
    fetchModels(this.el.sceneEl, [kind]).then((models) => {
      if (this.left) return;
      this.figure = person(models, { kind, height, tone }, true);
      this.root.add(this.figure.mesh);
    });
  },

  tick() {
    if (!this.figure || !this.el.object3D.visible) return;
    alive(this.figure, this.data.pose, lessonSeconds(), 1.3);
  },

  remove() {
    this.left = true;
    this.figure?.free();
    this.el.removeObject3D('folk');
  },
});
