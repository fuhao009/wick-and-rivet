// Keyboard and mouse bindings for desktop play. Coordinates are canvas pixels.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    down: new Set(),
    up: new Set(),
    mouse: { x: 0, y: 0, dx: 0, dy: 0, wx: 0, wy: 0 },
    buttons: 0,
    pressed: 0,
    released: 0,
    wheel: 0,
    inside: false,
  };

  const mapKey = (event) => {
    if (event.key.length === 1) return event.key.toLowerCase();
    return event.key;
  };

  const point = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.mouse.x = (event.clientX - rect.left) * scaleX;
    input.mouse.y = (event.clientY - rect.top) * scaleY;
  };

  window.addEventListener('keydown', (event) => {
    const key = mapKey(event);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Tab', 'Backspace'].includes(event.key)) {
      event.preventDefault();
    }
    if (!input.keys.has(key)) input.down.add(key);
    input.keys.add(key);
  });

  window.addEventListener('keyup', (event) => {
    const key = mapKey(event);
    input.keys.delete(key);
    input.up.add(key);
  });

  canvas.addEventListener('mousedown', (event) => {
    point(event);
    input.buttons |= (1 << event.button);
    input.pressed |= (1 << event.button);
    event.preventDefault();
  });

  window.addEventListener('mouseup', (event) => {
    point(event);
    input.buttons &= ~(1 << event.button);
    input.released |= (1 << event.button);
  });

  window.addEventListener('mousemove', (event) => {
    const ox = input.mouse.x;
    const oy = input.mouse.y;
    point(event);
    input.mouse.dx += input.mouse.x - ox;
    input.mouse.dy += input.mouse.y - oy;
  });

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    input.wheel += event.deltaY;
  }, { passive: false });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('mouseenter', () => { input.inside = true; });
  canvas.addEventListener('mouseleave', () => { input.inside = false; });

  return input;
}

export function endInputFrame(input) {
  input.down.clear();
  input.up.clear();
  input.pressed = 0;
  input.released = 0;
  input.wheel = 0;
  input.mouse.dx = 0;
  input.mouse.dy = 0;
}

export function keyHeld(input, key) { return input.keys.has(key); }
export function keyDown(input, key) { return input.down.has(key); }
export function mousePressed(input, button) { return (input.pressed & (1 << button)) !== 0; }
export function mouseReleased(input, button) { return (input.released & (1 << button)) !== 0; }
export function mouseHeld(input, button) { return (input.buttons & (1 << button)) !== 0; }
