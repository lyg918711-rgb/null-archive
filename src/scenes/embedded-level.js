export function createEmbeddedLevel(container, source, label) {
  const frame = document.createElement('iframe');
  frame.className = 'embedded-level-frame';
  frame.title = label;
  frame.allow = 'fullscreen; gamepad; autoplay';
  let paused = false;
  const syncPause = () => frame.contentWindow?.postMessage({
    source: 'null-archive', type: 'level-pause', paused,
  }, window.location.origin);
  frame.addEventListener('load', syncPause);
  frame.src = source;
  container.replaceChildren(frame);

  return {
    setPaused(value) {
      paused = value;
      syncPause();
    },
    dispose() {
      frame.removeEventListener('load', syncPause);
      frame.src = 'about:blank';
      frame.remove();
      container.replaceChildren();
    },
  };
}
