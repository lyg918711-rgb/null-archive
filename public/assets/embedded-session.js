export function createEmbeddedSession(clearInput, getAudio = () => null) {
  let pausedAt = null;
  let pausedDuration = 0;
  let pausedAudio = null;
  const now = (time = performance.now()) => (pausedAt ?? time) - pausedDuration;
  let last = now();
  let elapsedTime = 0;
  const timers = new Map();
  function update(frameTime) {
    const time = now(frameTime);
    for (const [callback, deadline] of timers) {
      if (time < deadline) continue;
      timers.delete(callback);
      callback();
    }
    return time;
  }

  window.addEventListener('message', (event) => {
    if (parent === window || event.source !== parent || event.origin !== location.origin) return;
    if (event.data?.source !== 'null-archive' || event.data.type !== 'level-pause') return;
    const paused = event.data.paused === true;
    if (paused === (pausedAt !== null)) return;

    if (paused) {
      pausedAt = performance.now();
      clearInput();
      if (document.pointerLockElement) document.exitPointerLock();
      const audio = getAudio();
      if (audio?.state === 'running') {
        pausedAudio = audio;
        audio.suspend().catch(() => {});
      }
    } else {
      pausedDuration += performance.now() - pausedAt;
      pausedAt = null;
      last = now();
      pausedAudio?.resume().catch(() => {});
      pausedAudio = null;
    }
  });

  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointermove', 'click']) {
    window.addEventListener(type, (event) => {
      if (pausedAt === null) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  }

  return {
    get paused() { return pausedAt !== null; },
    get elapsedTime() { return elapsedTime; },
    now,
    update,
    after(milliseconds, callback) {
      timers.set(callback, now() + milliseconds);
    },
    getDelta() {
      const time = update();
      const delta = Math.max(0, (time - last) / 1000);
      last = time;
      elapsedTime += delta;
      return delta;
    },
  };
}
