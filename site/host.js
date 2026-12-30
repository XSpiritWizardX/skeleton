// Browser platform adapter. Blood owns simulation, controls, menus and drawing.
const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d', { alpha: false });
const status = document.querySelector('#status');
let instance;

const graphics = {
  SDL_SetRenderDrawColor(_, red, green, blue) {
    context.fillStyle = context.strokeStyle = `rgb(${red},${green},${blue})`;
    return 0;
  },
  SDL_RenderClear() {
    context.fillRect(0, 0, canvas.width, canvas.height);
    return 0;
  },
  SDL_RenderFillRect(_, address) {
    const rect = new Int32Array(instance.exports.memory.buffer, address >>> 0, 4);
    context.fillRect(rect[0], rect[1], rect[2], rect[3]);
    return 0;
  },
  SDL_RenderDrawLine(_, x, y, endX, endY) {
    context.beginPath();
    context.moveTo(x + 0.5, y + 0.5);
    context.lineTo(endX + 0.5, endY + 0.5);
    context.stroke();
    return 0;
  }
};

async function launch() {
  const response = await fetch('./arena.wasm');
  if (!response.ok) throw Error('Game download failed');
  ({ instance } = await WebAssembly.instantiate(await response.arrayBuffer(), { env: graphics }));
  const api = instance.exports;
  api.__wasm_call_ctors();
  const game = api.arena_open();
  if (!game) throw Error('Game initialization failed');
  const stamp = () => Math.trunc(performance.now()) >>> 0;
  const keys = { KeyA: 4, KeyD: 7, KeyW: 26, KeyS: 22, ArrowLeft: 80, ArrowRight: 79,
    ArrowUp: 82, ArrowDown: 81, Enter: 40, Space: 44, Digit1: 30, Digit2: 31, Digit3: 32 };
  const held = new Set();
  function keyboard(event) {
    const code = keys[event.code];
    if (code === undefined) return;
    event.preventDefault();
    const down = event.type === 'keydown';
    if (down) held.add(code);
    else held.delete(code);
    api.arena_key(game, code, Number(down), Number(!event.repeat), stamp());
  }
  window.addEventListener('keydown', keyboard);
  window.addEventListener('keyup', keyboard);
  let activePointer = null;
  function pointer(event, down) {
    const bounds = canvas.getBoundingClientRect();
    api.arena_point(game, (event.clientX - bounds.left) * canvas.width / bounds.width,
      (event.clientY - bounds.top) * canvas.height / bounds.height, Number(down), stamp());
  }
  canvas.onpointerdown = event => {
    if (activePointer !== null) return;
    activePointer = event.pointerId;
    canvas.setPointerCapture(activePointer);
    canvas.focus();
    pointer(event, true);
  };
  canvas.onpointermove = event => {
    if (activePointer === event.pointerId) pointer(event, true);
  };
  canvas.onlostpointercapture = event => {
    if (activePointer === event.pointerId) {
      activePointer = null;
      api.arena_point(game, 0, 0, 0, stamp());
    }
  };
  window.addEventListener('blur', () => {
    for (const code of held) api.arena_key(game, code, 0, 0, stamp());
    held.clear();
    if (activePointer !== null && canvas.hasPointerCapture(activePointer)) canvas.releasePointerCapture(activePointer);
  });
  let previous = performance.now();
  let budget = 0;
  function frame(now) {
    budget += Math.min(96, Math.max(0, now - previous));
    previous = now;
    const steps = Math.floor(budget / 16);
    budget -= steps * 16;
    api.arena_frame(game, steps);
    requestAnimationFrame(frame);
  }
  api.arena_frame(game, 0);
  status.hidden = true;
  requestAnimationFrame(frame);
}

launch().catch(error => {
  console.error(error);
  status.textContent = 'Night Circuit could not start. Reload to try again.';
});
