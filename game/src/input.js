// Keyboard + mouse input. Held direction keys steer; buttons are canvas hitboxes from render.js.
const KEY_DIRS = {
  ArrowUp: 'north', KeyW: 'north',
  ArrowRight: 'east', KeyD: 'east',
  ArrowDown: 'south', KeyS: 'south',
  ArrowLeft: 'west', KeyA: 'west',
};

export function createInput(canvas, handlers) {
  const input = { sprint: false, held: [] };

  window.addEventListener('keydown', (event) => {
    if (KEY_DIRS[event.code]) {
      event.preventDefault();
      const dir = KEY_DIRS[event.code];
      input.held = input.held.filter((d) => d !== dir);
      input.held.push(dir);
      handlers.onDirection(dir);
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      input.sprint = true;
    } else if (event.code === 'Space') {
      event.preventDefault();
      handlers.onPulse();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      handlers.onPauseToggle();
    } else if (event.code === 'KeyR') {
      handlers.onRestart();
    } else if (event.code === 'KeyM') {
      handlers.onMuteToggle();
    } else if (event.code === 'Enter') {
      handlers.onConfirm();
    }
  });

  window.addEventListener('keyup', (event) => {
    if (KEY_DIRS[event.code]) {
      input.held = input.held.filter((d) => d !== KEY_DIRS[event.code]);
      const last = input.held[input.held.length - 1];
      if (last) handlers.onDirection(last);
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      input.sprint = false;
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onClick(x, y);
  });

  return input;
}
