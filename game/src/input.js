// input.js — keyboard and mouse, translated into game coordinates (1280x480).
// Clicks are consumed as edges so one press is one chop, while holding the
// mouse down is what keeps a fishing line in the water.
export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 640, y: 240, down: false, clicked: false, clickX: 0, clickY: 0 },
    pressed: new Set(),
  };

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 480,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!input.keys.has(e.code)) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
    input.mouse.clickX = p.x;
    input.mouse.clickY = p.y;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.consumeClick = function consumeClick() {
    const c = input.mouse.clicked;
    input.mouse.clicked = false;
    return c;
  };
  input.consumePressed = function consumePressed(code) {
    const had = input.pressed.has(code);
    input.pressed.delete(code);
    return had;
  };
  input.endFrame = function endFrame() {
    input.pressed.clear();
    input.mouse.clicked = false;
  };
  return input;
}
