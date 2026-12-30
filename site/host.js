// Browser platform adapter. Blood owns simulation, controls, menus and drawing.
const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d');
const status = document.querySelector('#status');
let instance;

const graphics = {
  arena_hud: hud,
  arena_relic: relic,
  SDL_SetRenderDrawColor(_, red, green, blue) {
    context.fillStyle = context.strokeStyle = `rgb(${red},${green},${blue})`;
    return 0;
  },
  SDL_RenderClear() {
    context.clearRect(0, 0, canvas.width, canvas.height);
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
  function action(code) {
    api.arena_key(game, code, 1, 1, stamp());
    api.arena_frame(game, 0);
  }
  byId('launch').onclick = () => action(40);
  byId('save').onclick = () => action(44);
  byId('buy').onclick = () => {
    if (selected !== null && !byId('buy').disabled) action(30 + selected);
  };
  window.addEventListener('keydown', event => {
    if (event.repeat || /^(BUTTON|INPUT)$/.test(event.target.tagName)) return;
    if (mode === 2 && /^Digit[123]$/.test(event.code)) select(Number(event.code.slice(-1)) - 1);
    else if (mode === 2 && event.code === 'Space') action(44);
    else if (event.code === 'Enter') {
      if (mode === 2) byId('buy').click();
      else if (mode === 0 || mode === 3) action(40);
    } else return;
    event.preventDefault();
  });
  byId('launch').disabled = false;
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

const byId = id => document.getElementById(id);
const catalog = [
  ['Thorn','Stronger bolts','✣'], ['Branch','Wider bolt spread','⟡'],
  ['Cinder','More burn damage','✧'], ['Bell','Stronger area strike','♢'],
  ['Lantern','Longer firing range','☼'], ['Vigil','Faster shots','✶'],
  ['Stone','Repair and reinforce','⬡']
];
let mode = -1, selected = null, balance = 0;
const offers = [];
const buttons = catalog.slice(0, 3).map((_, slot) => {
  const button = document.createElement('button');
  button.className = 'choice';
  button.onclick = () => select(slot);
  byId('choices').append(button);
  return button;
});
function select(slot) {
  if (mode !== 2 || !offers[slot] || buttons[slot].disabled) return;
  selected = slot;
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(slot === i)));
  byId('buy').disabled = false;
  byId('buy').textContent = 'Offer ' + offers[slot].cost + ' blood for ' + catalog[offers[slot].item][0];
}
function write(id, value) {
  const el = byId(id);
  if (el.textContent !== value) el.textContent = value;
}
function hud(next, wave, hp, maxHp, blood, xp, cost, kills, hit, chain, nova) {
  if (next !== mode) {
    mode = next;
    const cover = mode === 0 || mode === 3;
    byId('cover').hidden = !cover;
    byId('siege').hidden = cover;
    byId('shop').hidden = mode !== 2;
    byId('siege').inert = mode === 2;
    if (mode === 2) {
      selected = null; offers.length = 0;
      byId('buy').disabled = true;
      write('buy', 'Choose a relic');
      buttons.forEach(b => b.setAttribute('aria-pressed','false'));
      byId('shop').scrollTop = 0;
    }
    if (mode === 3) {
      write('title','The keep fell');
      write('premise','You held through wave ' + wave + ' and defeated ' + kills + ' enemies.');
      write('launch','Defend again →');
    }
  }
  balance = blood;
  write('wave','Wave ' + wave); write('hp',hp + ' / ' + maxHp);
  write('xp',xp + ' / ' + cost); write('balance',String(blood)); write('purse',blood + ' blood');
  for (const [id,v,max] of [['health',hp,maxHp],['altar',xp,cost]]) {
    const meter = byId(id);
    if (meter.max !== max) meter.max = max;
    if (meter.value !== v) meter.value = v;
  }
  document.querySelector('.field').classList.toggle('hit',Boolean(hit));
  byId('merges').hidden = !(chain || nova);
  write('merges',[chain && 'Briar Chain',nova && 'Ash Vespers'].filter(Boolean).join(' · '));
}
function relic(slot,item,rank,cost) {
  const old = offers[slot], button = buttons[slot];
  button.disabled = cost > balance;
  if (old && old.item === item && old.rank === rank && old.cost === cost) return;
  offers[slot] = {item,rank,cost};
  const [name,desc,icon] = catalog[item];
  button.innerHTML = '<span class="sigil" aria-hidden="true">' + icon + '</span><span><strong>' + name + ' · ' + rank +
    '</strong><small>' + desc + '</small></span><b class="cost">' + cost + ' blood</b>';
}
launch().catch(error => {
  console.error(error);
  status.textContent = 'Vesper Keep could not start. Reload to try again.';
});
