export function createFrameRateSample(duration = 4000) {
  let firstFrame;
  let intervals = 0;

  return {
    reset() {
      firstFrame = undefined;
      intervals = 0;
    },
    record(timestamp) {
      if (firstFrame === undefined) {
        firstFrame = timestamp;
        return null;
      }
      intervals++;
      const elapsed = timestamp - firstFrame;
      return elapsed >= duration ? intervals * 1000 / elapsed : null;
    },
  };
}
