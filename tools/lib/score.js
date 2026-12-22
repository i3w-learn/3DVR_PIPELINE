/**
 * What the lessons with living things in them share (tools/build/birds.js and
 * wateranimals.js): how a score for app/src/behaviours/perform.js is written
 * down in a lesson's file.
 */

/** To the millimetre, and to the thousandth of a second. */
export const round = (n) => Math.round(n * 1000) / 1000;

/** A score with its places and times rounded, so the file reads easily. */
export function tidy(score) {
  return { ...score, path: score.path.map((p) => ({ ...p, t: round(p.t), at: p.at.map(round) })) };
}

/**
 * A lesson as the text of its file: laid out like every other lesson's, but
 * with each place, each move and each list of numbers on one line. Written out
 * in full, one duck's swim is two hundred lines.
 */
export function lessonText(lesson) {
  const kept = [];
  const onOneLine = (value) => { kept.push(JSON.stringify(value).replace(/([:,])(?=\S)/g, '$1 ')); return `\u0000${kept.length - 1}\u0000`; };
  const brief = {
    ...lesson,
    objects: lesson.objects.map((object) => {
      if (!object.perform) return object;
      const { moves, play, path, loop, ...rest } = object.perform;
      return {
        ...object,
        perform: {
          ...rest,
          ...(loop ? { loop: onOneLine(loop) } : {}),
          ...(moves ? { moves: Object.fromEntries(Object.entries(moves).map(([name, move]) => [name, onOneLine(move)])) } : {}),
          ...(play ? { play: play.map(onOneLine) } : {}),
          path: path.map(onOneLine),
        },
      };
    }),
  };
  return `${JSON.stringify(brief, null, 2).replace(/"\\u0000(\d+)\\u0000"/g, (_, n) => kept[Number(n)])}\n`;
}
