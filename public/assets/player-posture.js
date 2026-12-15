export function createPosture({ active, canCrouch = () => true, jump, root = document.body }) {
  const events = new AbortController();
  const touch = matchMedia('(any-pointer: coarse)');
  if (!document.getElementById('posture-controls-style')) {
    const style = document.createElement('style');
    style.id = 'posture-controls-style';
    style.textContent = `
      .posture-controls{position:absolute;right:calc(14px + env(safe-area-inset-right));bottom:calc(105px + env(safe-area-inset-bottom));z-index:9;display:grid;gap:7px}
      body>.posture-controls{position:fixed}
      .posture-controls[hidden],.posture-controls button[hidden]{display:none}
      .posture-controls button{min-width:54px;min-height:44px;padding:5px 10px;touch-action:manipulation;border:1px solid #e9e4cc99;border-radius:12px;color:#fff3d4;background:#151614d9;font:600 13px system-ui}
      .posture-controls button[aria-pressed=true]{background:#e0c88b;color:#191711}
    `;
    document.head.append(style);
  }
  const group = document.createElement('div');
  group.className = 'posture-controls';
  group.hidden = true;
  const crouchButton = document.createElement('button');
  crouchButton.type = 'button';
  crouchButton.textContent = '蹲下';
  crouchButton.setAttribute('aria-pressed', 'false');
  group.append(crouchButton);
  if (jump) {
    const jumpButton = document.createElement('button');
    jumpButton.type = 'button';
    jumpButton.textContent = '跳跃';
    jumpButton.onclick = () => { if (active()) jump(); };
    group.append(jumpButton);
  }
  root.append(group);

  let crouched = false;
  let drop = 0;
  function setCrouch(value) {
    if (value === crouched) return;
    crouched = value;
    crouchButton.setAttribute('aria-pressed', String(value));
    crouchButton.textContent = value ? '起身' : '蹲下';
  }
  crouchButton.onclick = () => {
    if (active() && canCrouch()) setCrouch(!crouched);
  };
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        event.target?.matches?.('input,textarea,select,[contenteditable]') || !active()) return;
    if (event.code === 'KeyC' && canCrouch()) {
      setCrouch(!crouched);
      event.preventDefault();
    } else if (event.code === 'Space' && jump && !event.target?.closest?.('button')) {
      jump();
      event.preventDefault();
    }
  }, { signal:events.signal });

  return {
    get speed() { return crouched ? 0.58 : 1; },
    update(dt, allowCrouch = true) {
      const enabled = active();
      group.hidden = !touch.matches || !enabled;
      crouchButton.hidden = !allowCrouch;
      if (!allowCrouch) setCrouch(false);
      drop += ((crouched ? 0.57 : 0) - drop) * Math.min(1, dt * 13);
      return drop;
    },
    hide() { group.hidden = true; },
    stand() { setCrouch(false); drop = 0; },
    dispose() { events.abort(); group.remove(); },
  };
}

export function createJump() {
  let height = 0;
  let speed = 0;
  return {
    request() {
      if (height === 0 && speed === 0) speed = 5.1;
    },
    step(dt) {
      if (height > 0 || speed > 0) {
        speed -= 14 * dt;
        height = Math.max(0, height + speed * dt);
        if (height === 0) speed = 0;
      }
      return height;
    },
    reset() { height = speed = 0; },
  };
}
