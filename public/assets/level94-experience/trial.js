// Castle-local coordinates, measured along the red carpet toward the throne.
export const marks = [68, 78, 88];
export const radius = 1.85;
const holdSeconds = 1.4;

export function createTrial() {
  let count = 0, held = 0, finished = false;
  return {
    restore(saved) {
      if (Number.isInteger(saved) && saved > count && saved <= marks.length) {
        count = saved;
        held = 0;
      }
    },
    update(x, depth, moving, dt) {
      const onMark = count < marks.length && Math.hypot(x, depth - marks[count]) <= radius;
      held = onMark && !moving ? held + dt : 0;
      if (held >= holdSeconds) {
        count++;
        held = 0;
      }
      const exit = !finished && count === marks.length && Math.abs(x) <= 1.6 && depth >= 94;
      if (exit) finished = true;
      return { count, progress: held / holdSeconds, exit };
    },
  };
}
