// Browser platform adapter. Blood owns simulation, controls, menus and drawing.
const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d');
const status = document.querySelector('#status');
let instance;

const saveKey = "vesper.campaign.v1";
const decoder = new TextDecoder();
const graphics = {
  arena_hud: hud,
  arena_campaign: campaign,
  arena_store(address, length) {
    try {
      const bytes = new Uint8Array(instance.exports.memory.buffer, address >>> 0, Number(length));
      const encoded = decoder.decode(bytes);
      showArsenal(JSON.parse(encoded).upgrades);
      localStorage.setItem(saveKey, encoded);
    } catch { write('checkpoint', 'Saving is unavailable in this browser.'); }
  },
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
  let restored = false;
  try {
    const saved = localStorage.getItem(saveKey);
    if (saved && saved.length < 2000000) {
      const data = new TextEncoder().encode(saved);
      const ptr = Number(api.blood_alloc(data.length,16)) >>> 0;
      if (ptr) {
        new Uint8Array(api.memory.buffer,ptr,data.length).set(data);
        restored = Boolean(api.arena_restore(game,ptr,data.length));
        api.blood_free(ptr,data.length);
        if(restored) showArsenal(JSON.parse(saved).upgrades);
      }
    }
  } catch { write('checkpoint','Saving is unavailable in this browser.'); }
  const persist = () => api.arena_snapshot(game);
  window.addEventListener('pagehide',persist);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();});
  const stamp = () => Math.trunc(performance.now()) >>> 0;
  function action(code) {
    api.arena_key(game, code, 1, 1, stamp());
    api.arena_frame(game, 0);
    persist();
  }
  byId('rush').onclick = () => action(21);
  byId('form').onclick = () => action(9);
  document.querySelectorAll('[data-mark]').forEach(b => b.onclick = () => action(64 + Number(b.dataset.mark)));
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
  if(!restored) showArsenal([]);
  byId('launch').disabled = false;
  let previous = performance.now();
  let budget = 0, lastSave = performance.now();
  function frame(now) {
    budget += Math.min(96, Math.max(0, now - previous));
    previous = now;
    const steps = Math.floor(budget / 16);
    budget -= steps * 16;
    api.arena_frame(game, steps);
    if (now-lastSave >= 10000) {persist();lastSave=now;}
    requestAnimationFrame(frame);
  }
  api.arena_frame(game, 0);
  status.hidden = true;
  if(restored) write('checkpoint','Campaign resumed. Progress saves on this device.');
  requestAnimationFrame(frame);
}

const byId = id => document.getElementById(id);
const catalog = [
  ['Thorn','Stronger bolts','✣'], ['Branch','Wider bolt spread','⟡'],
  ['Cinder','More burn damage','✧'], ['Bell','Stronger area strike','♢'],
  ['Lantern','Longer firing range','☼'], ['Vigil','Faster shots','✶'],
  ['Stone','Repair and reinforce','⬡'],
  ['Ossuary Guard','Summon a skeleton and scale damage by phase','☠'],['Frost Chains','Slow every hero approaching the throne','❄'],
  ['Blood Thorns','Damage heroes on contact','✣'],['Silver Quill','Increase bolt velocity','➶'],
  ['Grave Halo','Widen the bell strike','◉'],['Echo Chime','Reduce time between bell strikes','♢'],
  ['Life Drain','Regenerate vitality; merge with Blood Thorns II','♥'],['War Horn','Draw raiders into the keep faster','⚑'],
  ['Bone Armor','Extend protection after taking damage','⬡'],['Reaper','Bonus damage to wounded heroes','☾'],
  ['Corpse Bloom','Fallen enemies explode; merges with Ash Vespers','✿']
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
    const cover = mode === 0 || mode === 3 || mode === 4;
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
    if (mode === 4) {
      write('title','The throne endures');
      write('premise','The final hero party has fallen. You defeated ' + kills + ' challengers and broke the Last Crusade.');
      byId('launch').hidden = true;
    }
    if (mode === 3) {
      write('title','Your form was broken');
      write('premise','Your blood, relics, and raid progress endure. Rise again on raid ' + wave + '.');
      write('launch','Rise again →');
    }
  }
  currentWave = wave;
  balance = blood;
  write('wave','Raid ' + wave + ' / 108'); write('hp',hp + ' / ' + maxHp);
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
function showArsenal(ranks) {
  const entries=ranks.flatMap((rank,i)=>rank>0?[catalog[i][0]+' · Rank '+rank]:[]);
  const list=byId('arsenal');
  list.replaceChildren(...(entries.length?entries:['Earn your first relic after five kills.']).map(text=>{
    const li=document.createElement('li');li.textContent=text;return li;
  }));
}
let currentWave = 1;
function campaign(mark, recovery, fury, rushed, ticks, shield, healer, executioner) {
  const w=currentWave;
  const minutes=Math.floor(ticks*0.016/60);
  write('elapsed','Campaign time · '+Math.floor(minutes/60)+'h '+minutes%60+'m');
  write('act',w<37?'I · The Awakening':w<73?'II · The Siege':'III · The Last Crusade');
  write('objective',w===108?'The last party stands before your throne. Mark a champion to focus your bolts.':
    w<37?'Hunters enter the crypt. Harvest blood and grow your arsenal.':w<73?'Shieldbearers and healers now march together.':'Executioners join the crusade. Your final form is awake.');
  byId('rush').disabled=Boolean(rushed)||w===108;
  write('rush',rushed?'Raid accelerated':'Summon the raid early');
  byId('form').hidden=w<73;
  byId('form').disabled=recovery>0;
  write('form',fury?'Final form active':recovery?'Final form · '+Math.ceil(recovery*.016)+'s':'Unleash final form');
  byId('party').hidden=w!==108;
  if(w===108){
    const hp=[shield,healer,executioner],names=['Garran · Shield','Iona · Healer','Vey · Executioner'];
    document.querySelectorAll('[data-mark]').forEach((b,i)=>{
      const label=names[i]+' · '+Math.max(0,hp[i])+' HP';
      if(b.textContent!==label)b.textContent=label;
      b.setAttribute('aria-pressed',String(mark===i+1));
      b.disabled=hp[i]<=0;
    });
  }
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
