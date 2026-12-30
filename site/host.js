// Browser input, responsive menus and local storage. The Blood module owns
// the horde ledger, combat, shop prices and the victory condition.
const el = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const screen = canvas.getContext('2d');
let ctx = screen;
const sprites = new Map();
let pendingSprite;
const fmt = new Intl.NumberFormat();
const saveKey = 'bonefall.million.v1';
const powers = [
  ['Iron Edge','Each strike fells two additional skeletons.'],
  ['Sweeping Blade','Cleave more skeletons across several formations.'],
  ['Spike Hilt','Add another kill to every weapon strike.'],
  ['Witchspark','Unlock an independent lightning attack.'],
  ['Chain Rune','Make Witchspark hit harder and split across fronts.'],
  ['Ossuary Nova','Unlock a repeating shockwave around you.'],
  ['Quick Hands','Shorten your weapon and spell cooldowns.'],
  ['Windstep','Move faster and recover your swing sooner.'],
  ['Shock Ring','Expand the number of skeletons caught by Nova.'],
  ['Marrow Harvest','Earn extra bones for every ten kills.'],
  ['Bone Ward','Recover faster when trapped against a formation.'],
  ['Deathblow','Land double-strength strikes at shorter intervals.']
];
const groups = [[0,1,2,11],[3,4,5,8],[6,7,9,10]];
let api, game, mode=-1, bones=0, tab=0, chosen=null, activePointer=null;
const ranks=Array(12).fill(0), prices=Array(12).fill(0);
const text=(id,value)=>{if(el(id).textContent!==value)el(id).textContent=value};
function drawMenu(){
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.tab)===tab)));
  const items=groups[tab].map(id=>{
    const button=document.createElement('button');button.className='choice';
    button.disabled=ranks[id]>=16||bones<prices[id];
    button.setAttribute('aria-pressed',String(chosen===id));
    const title=document.createElement('strong'),desc=document.createElement('small'),body=document.createElement('span'),cost=document.createElement('b');
    title.textContent=powers[id][0]+' · '+ranks[id]+'/16';desc.textContent=powers[id][1];
    cost.className='cost';cost.textContent=ranks[id]>=16?'Max':fmt.format(prices[id])+' bones';
    body.append(title,desc);button.append(body,cost);
    button.onclick=()=>{chosen=id;drawMenu();el('buy').focus({preventScroll:true})};
    return button;
  });
  el('choices').replaceChildren(...items);
  el('buy').disabled=chosen===null||bones<prices[chosen]||ranks[chosen]>=16;
  text('buy',chosen===null?'Select an upgrade':'Forge '+powers[chosen][0]+' · '+fmt.format(prices[chosen])+' bones');
}
let dirty=false;
function hud(next,kills,wallet,ticks,dash,last){
  if(mode!==next){
    mode=next;
    el('cover').hidden=mode!==0&&mode!==3;
    el('battle').hidden=mode===0||mode===3;
    el('shop').hidden=mode!==2;el('battle').inert=mode===2;
    if(mode===2){chosen=null;dirty=true;el('shop').scrollTop=0}
    if(mode===3){
      text('title','The last bone falls.');
      text('premise','All 1,000,000 skeletons are gone. You cleared the siege in '+Math.floor(ticks*.016/60)+' minutes of combat.');
      el('launch').hidden=true;
    }
  }
  if(bones!==wallet){dirty=true;bones=wallet}
  text('purse',fmt.format(wallet)+' bones');text('wallet',fmt.format(wallet));
  text('remaining',fmt.format(1000000-kills));text('slain',fmt.format(kills)+' slain');
  if(el('completion').value!==kills)el('completion').value=kills;
  text('clock',Math.floor(ticks*.016/60)+'m · Last strike '+fmt.format(last));
  el('dash').disabled=dash>0;text('dash',dash?'Dash · '+Math.ceil(dash*.016)+'s':'Dash');
}
const ground=document.createElement('canvas');ground.width=720;ground.height=480;
const stone=ground.getContext('2d');
for(let i=0;i<1800;i++){const x=(i*421+(i*i)%701)%720,y=(i*239+(i*i)%463)%480;stone.fillStyle=i%3?'#9abcaa12':'#05090d35';stone.fillRect(x,y,2+i%4,1)}
for(const radius of [42,48,98,175,181]){stone.beginPath();stone.strokeStyle='#d5b37f26';stone.ellipse(360,240,radius*1.3,radius,0,0,Math.PI*2);stone.stroke()}
const imports={
  arena_begin_sprite(x,y,stride) {
    const known=sprites.get(stride);
    if(known){screen.drawImage(known,x-8,y-12);return 0}
    const sprite=document.createElement('canvas');sprite.width=18;sprite.height=24;
    pendingSprite={x,y,stride,sprite};ctx=sprite.getContext('2d');return 1;
  },
  arena_end_sprite() {
    const {x,y,stride,sprite}=pendingSprite;
    sprites.set(stride,sprite);ctx=screen;ctx.drawImage(sprite,x-8,y-12);
  },
  arena_hud:hud,arena_power:(id,rank,price)=>{if(ranks[id]!==rank||prices[id]!==price)dirty=true;ranks[id]=rank;prices[id]=price},
  arena_store:(ptr,size)=>{try{localStorage.setItem(saveKey,new TextDecoder().decode(new Uint8Array(api.memory.buffer,Number(ptr),Number(size))))}catch{text('saved','Saving is unavailable in this browser.');}},
  SDL_SetRenderDrawColor:(_,r,g,b)=>{ctx.fillStyle=ctx.strokeStyle=`rgb(${r},${g},${b})`;return 0},
  SDL_RenderClear:()=>{ctx.clearRect(0,0,720,480);ctx.drawImage(ground,0,0);return 0},
  SDL_RenderFillRect:(_,ptr)=>{const v=new Int32Array(api.memory.buffer,Number(ptr),4);ctx.fillRect(v[0],v[1],v[2],v[3]);return 0},
  SDL_RenderDrawLine:(_,x,y,xx,yy)=>{ctx.beginPath();ctx.moveTo(x+.5,y+.5);ctx.lineTo(xx+.5,yy+.5);ctx.stroke();return 0}
};
async function launch(){
  const response=await fetch('arena.wasm');if(!response.ok)throw Error('Game download failed');
  api=(await WebAssembly.instantiate(await response.arrayBuffer(),{env:imports})).instance.exports;
  api.__wasm_call_ctors();game=api.arena_open();
  try{
    const saved=localStorage.getItem(saveKey);
    if(saved&&saved.length<100000){const bytes=new TextEncoder().encode(saved),ptr=api.blood_alloc(bytes.length,16);
      if(ptr){new Uint8Array(api.memory.buffer,ptr,bytes.length).set(bytes);api.arena_restore(game,ptr,bytes.length);api.blood_free(ptr,bytes.length)}}
  }catch{text('saved','Saving is unavailable in this browser.')}
  function paint(steps){api.arena_frame(game,steps);if(mode===2&&dirty){dirty=false;drawMenu()}}
  const save=()=>api.arena_snapshot(game);
  function command(code){api.arena_key(game,code,1,1);api.arena_key(game,code,0,0);paint(0);save()}
  el('launch').onclick=()=>command(40);el('forge').onclick=()=>command(5);el('back').onclick=()=>command(5);el('dash').onclick=()=>command(44);
  el('buy').onclick=()=>{if(chosen!==null&&api.arena_buy(game,chosen)){chosen=null;dirty=true;paint(0);save()}};
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=Number(b.dataset.tab);chosen=null;drawMenu()});
  const keys={KeyA:4,KeyD:7,KeyW:26,KeyS:22,ArrowLeft:80,ArrowRight:79,ArrowUp:82,ArrowDown:81};
  const held=new Set();
  function key(e,down){
    if(keys[e.code]&&mode===1){e.preventDefault();const code=keys[e.code];if(down)held.add(code);else held.delete(code);api.arena_key(game,code,+down,+!e.repeat);return}
    if(!down||e.repeat)return;
    if(e.code==='KeyB'&&(mode===1||mode===2)){e.preventDefault();command(5)}
    else if(e.code==='Escape'&&mode===2){command(5)}
    else if(e.code==='Space'&&mode===1&&e.target.tagName!=='BUTTON'){e.preventDefault();command(44)}
    else if(e.code==='Enter'&&mode===0&&e.target.tagName!=='BUTTON'){command(40)}
  }
  window.addEventListener('keydown',e=>key(e,true));window.addEventListener('keyup',e=>key(e,false));
  function point(e,down){const rect=canvas.getBoundingClientRect();api.arena_point(game,(e.clientX-rect.left)*720/rect.width,(e.clientY-rect.top)*480/rect.height,+down)}
  canvas.onpointerdown=e=>{if(mode===1&&activePointer===null){activePointer=e.pointerId;canvas.setPointerCapture(e.pointerId);point(e,true)}};
  canvas.onpointermove=e=>{if(e.pointerId===activePointer)point(e,true)};
  canvas.onlostpointercapture=()=>{activePointer=null;api.arena_point(game,0,0,0)};
  window.addEventListener('blur',()=>{for(const code of held)api.arena_key(game,code,0,0);held.clear();api.arena_point(game,0,0,0)});
  window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
  let last=performance.now(),bank=0,lastSave=last;
  function frame(now){bank+=Math.max(0,Math.min(96,now-last));last=now;const steps=Math.floor(bank/16);bank-=steps*16;
    const previous=mode;paint(steps);if((mode===3&&previous!==mode)||now-lastSave>10000){save();lastSave=now}requestAnimationFrame(frame)}
  paint(0);el('launch').disabled=false;el('status').hidden=true;requestAnimationFrame(frame);
}
launch().catch(error=>{console.error(error);text('status','Unable to load Bonefall. Reload to try again.')});
