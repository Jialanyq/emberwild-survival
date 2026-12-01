// Emberwild — keyboard and mouse, kept in one small state the loop reads.
export function createInput() {
  return {
    keys: new Set(),
    mx: 0, // movement axis -1..1
    my: 0,
    mouseX: 0, // canvas pixels
    mouseY: 0,
    clickX: null, // a click waiting to be handled (canvas pixels)
    clickY: null,
    clicked: false,
  };
}

/** Movement axes from WASD or the arrow keys. */
export function updateAxes(input) {
  const k = input.keys;
  const left = k.has('KeyA') || k.has('ArrowLeft');
  const right = k.has('KeyD') || k.has('ArrowRight');
  const up = k.has('KeyW') || k.has('ArrowUp');
  const down = k.has('KeyS') || k.has('ArrowDown');
  input.mx = (right ? 1 : 0) - (left ? 1 : 0);
  input.my = (down ? 1 : 0) - (up ? 1 : 0);
}

/** Wire the canvas and window to the input state. `onKey` sees single presses. */
export function attachInput(input, canvas, onKey) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      input.keys.add(e.code);
      if (onKey) onKey(e.code);
    }
    updateAxes(input);
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    updateAxes(input);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    updateAxes(input);
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clickX = (e.clientX - r.left) * (canvas.width / r.width);
    input.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    input.clicked = true;
  });
}

/** Take the pending click, if any, and clear it. */
export function takeClick(input) {
  if (!input.clicked) return null;
  input.clicked = false;
  return { x: input.clickX, y: input.clickY };
}
