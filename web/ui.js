'use strict';
const $=selector=>document.querySelector(selector);
const icons={
  sound:'M4 12h6l8-7v22l-8-7H4z M22 10q6 6 0 12 M26 6q10 10 0 20',
  muted:'M4 12h6l8-7v22l-8-7H4z M22 12l7 8m0-8-7 8',
  settings:'M13 2h6l1 4 3 1 4-1 3 5-3 3v4l3 3-3 5-4-1-3 1-1 4h-6l-1-4-3-1-4 1-3-5 3-3v-4l-3-3 3-5 4 1 3-1z M21.5 16a5.5 5.5 0 1 0-11 0 5.5 5.5 0 1 0 11 0',
  play:'M8 5q0-3 3-1l17 10q3 2 0 4L11 28q-3 2-3-1z',
  add:'M13 4h6v9h9v6h-9v9h-6v-9H4v-6h9z',
  edit:'M4 28l2-8L21 5l6 6L12 26zM23 3l2-2 6 6-2 2z',
  close:'M7 7l18 18M25 7 7 25',pause:'M6 5h7v22H6zM19 5h7v22h-7z',
  dash:'M18 2 5 19h10l-3 11 15-18H17z',
  warning:'M14 4q2-4 4 0l13 23q1 3-2 3H3q-3 0-2-3zM14 11h4l-.5 10h-3zM14 23h4v4h-4z',
  jump:'M4 25C0 9 17 12 30 3Q29 12 18 14L28 13Q26 20 14 20L22 21Q17 28 4 25Z',
  drag:'M10 27 4 16q-1-5 3-3l4 4V5q2-5 5 0v8q12-4 12 4l-3 10z'
};
function icon(k) {
  const stroke=k==='sound'||k==='muted'||k==='close';
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${icons[k]}" fill-rule="evenodd" ${stroke?'stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" fill="none"':''}/></svg>`;
}
const emojis=['fox','panda','tiger_face','rabbit_face','frog','lion','unicorn','bear','monkey_face','koala','cat_face','dog_face'];
const img=(name,css='')=>`<img class="${css}" src="art/${name}.png" alt="">`;
const clean=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const key='sssnake:1';
let profiles=[],leaderboard=[];
let settings={sound:true,music:true,muted:false,calm:false,mirror:false,light:false,lang:/^(he|iw)\b/.test(navigator.language)?'he':'en'};
let writable=true,last=0;
try {
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved) {
    // Only retire untouched starter cards from older installs.
    for(const p of saved.profiles) {
      if(!p.started && ((p.name==='Milo' && p.icon==='fox') || (p.name==='Luna' && p.icon==='panda'))) continue;
      if(p.unlocked===undefined) p.unlocked=p.wins;
      if(!p.id) p.id=Date.now()+profiles.length;
      if(!p.run) p.run=runStats(!!p.started);
      if(p===saved.profiles[saved.last]) last=profiles.length;
      profiles.push(p);
    }
    restoreLayout(profiles,saved.cellSize);
    leaderboard=saved.leaderboard||[];
    Object.assign(settings,saved.settings);
  }
} catch(e) { writable=false; $('#storage').hidden=false; }
function save() {
  if(!writable) return;
  if(game) game.checkpoint();
  try { localStorage.setItem(key,JSON.stringify({profiles,leaderboard,settings,last,cellSize})); }
  catch(e) { writable=false; $('#storage').hidden=false; }
}
let audio, nextBeat=0,beat=0;
function audioOn() {
  if(!window.AudioContext || (!settings.sound&&!settings.music)) return;
  if(!audio) audio=new AudioContext();
  if(audio.state==='suspended') audio.resume();
}
function note(f,h=.12,delay=0,music=false) {
  if(!audio || settings.muted || !(music?settings.music:settings.sound)) return;
  const now=audio.currentTime+delay, v=audio.createGain(), osc=audio.createOscillator();
  osc.type=music?'sine':'triangle'; osc.frequency.value=f;
  v.gain.setValueAtTime(.0001,now); v.gain.exponentialRampToValueAtTime(music?.038:.13,now+.012);v.gain.exponentialRampToValueAtTime(.0001,now+h);
  osc.connect(v); v.connect(audio.destination); osc.start(now); osc.stop(now+h);
}
const song=[392,494,587,659,587,0,494,0,440,523,659,784,659,0,523,0,494,587,740,880,784,659,587,0,440,523,494,440,392,0,294,0];
function music() {
  if(!audio || settings.muted || !settings.music) return;
  if(game.boss) { bossMusic(audio,game.stage,game.p.stars,!!narrator);return; }
  if(audio.currentTime<nextBeat) return;
  nextBeat=audio.currentTime+.265;
  if(beat%4===0) note([196,220,247,165][Math.floor(beat/8)],.56,0,true);
  if(song[beat]) note(song[beat],.27,0,true);
  beat=(beat+1)%song.length;
}
document.addEventListener('pointerdown',audioOn,true);
document.addEventListener('click',e=>{if(e.target.closest('button')) note(570,.09);});
const shade=$('#shade'),sheet=$('.sheet'),home=$('#home'),play=$('#play'),row=$('#row');
let game,scene,frame,prev,steer,jumpId,back,playing=false,ready=false,toastUntil=0;
function button(id,name,type='primary') {return `<button class="${type}" id="${id}">${tr(name)}</button>`;}
function dialog(title,body,close) {
  back=close; shade.hidden=false;
  sheet.innerHTML=(close?`<button class="close" aria-label="${tr('Back')}">${icon('close')}</button>`:'')+`<h2 id="heading">${tr(title)}</h2>`+body;
  sheet.scrollTop=0; if(close) $('.close').onclick=close;
}
function dismiss(){ shade.hidden=true; sheet.innerHTML=''; back=null; }
function apply() {
  const audible=!settings.muted && (settings.music || settings.sound);
  $('#sound').innerHTML=icon(audible?'sound':'muted');
  $('#sound').setAttribute('aria-pressed',audible);
  document.body.classList.toggle('mirror',settings.mirror); document.body.classList.toggle('calm',settings.calm);
}
function localize() {
  language=settings.lang;
  const rtl=language==='he';
  document.documentElement.lang=language;document.documentElement.dir=rtl?'rtl':'ltr';
  document.title=tr('Sssnake');
  $('.brand').setAttribute('aria-label',document.title);
  $('.title').src=rtl?'art/title-he.svg':'art/title.svg';
  $('h1').textContent=tr('Who’s playing?');
  for(const [id,key] of Object.entries({settings:'Settings',sound:'Sound',previous:'Previous players',next:'More players',pause:'Pause',field:'Drag to steer'})) {
    $('#'+id).setAttribute('aria-label',tr(key));
  }
  $('#help').innerHTML=img('open_book')+tr('How to play');
  $('#android span').textContent=tr('Get Android app');
  $('#leaders').title=tr('Leaderboard');
  $('#leaders').setAttribute('aria-label',tr('Leaderboard'));
  $('#multiplier span').textContent=tr('Next bite');
  $('#addPlayer').innerHTML=icon('add')+tr('New player');
  $('#storage').textContent=tr('Can’t save here. Progress will last only this session.');
  if(game) {$('#toast').hidden=true;hud();scene.draw(game,true);}
  else renderPlayers();
}
function options(close) {
  const opts={sound:'Sound effects',music:'Music',calm:'Reduced motion',light:'Battery saver · 30 fps'};
  const group=(label,k,choices)=>`<div class="option choice" role="group" aria-label="${tr(label)}">${tr(label)}<div>${choices.map(([v,name])=>`<button data-key="${k}" data-value="${v}" aria-pressed="${settings[k]===v}">${name}</button>`).join('')}</div></div>`;
  dialog('Settings',group('Language','lang',[['en','English'],['he','עברית']])+
    group('Sprint & jump','mirror',[[true,tr('Left')],[false,tr('Right')]])+
    Object.keys(opts).map(k=>`<button class="option" data-option="${k}" aria-pressed="${settings[k]}">${tr(opts[k])}<i>${tr(settings[k]?'On':'Off')}</i></button>`).join('')+`<p>${tr('Saved on this device')}</p>`+
    (window.SssnakeUpdates?button('update','Check for updates','secondary'):'')+button('done','Done'),close);
  if(window.SssnakeUpdates) $('#update').onclick=()=>{save();window.SssnakeUpdates.check(language);};
  for(const el of sheet.querySelectorAll('[data-key]')) el.onclick=()=>{
    const key=el.dataset.key;
    settings[key]=key==='lang'?el.dataset.value:el.dataset.value==='true';
    save();apply();localize();options(close);
  };
  for(const el of sheet.querySelectorAll('[data-option]')) el.onclick=()=>{
    const k=el.dataset.option;settings[k]=!settings[k];
    if((k==='music'||k==='sound') && settings[k]) settings.muted=false;
    el.setAttribute('aria-pressed',settings[k]);el.querySelector('i').textContent=tr(settings[k]?'On':'Off');
    save();apply();
  };
  $('#done').onclick=close;
}
function help(close) {
  const instructions=[
    [icon('drag'),'Drag to steer','Touch anywhere and drag from that spot. Lift to keep going.'],
    [img('red_apple'),'Eat and grow','Match or beat the number above a snack to eat it. The + shows how much you grow.'],
    [img('star'),'Math magic','+5 grows you now. ×2 and ×3 multiply your next bite.'],
    [icon('jump'),'Jump or sprint','Hold Jump to glide. Sprint to catch fleeing animals.'],
    [img('lady_beetle'),'Mind your tail','Cross your body and the tail breaks off. Scoop up gold to grow some back.'],
    [img('star'),'Spike treasure','Take the gold for +10 while the spikes are down. Red means jump!'],
    [img('rabbit_face'),'Bolt bunnies','Ride the arrows, then steer toward the golden bunny.'],
    [icon('jump'),'Pace birds','Follow the blue bird until it pants. It matches your speed, then stops for a rest.'],
    ['<img src="art/mascot.svg" alt="">','Who’s chasing who?','Only one foe attacks at a time. Dodge the red ring. Reach its number and it runs from you!'],
    ...[['Shield','Bump into danger without losing growth.'],['Speed','Race ahead, just like on arrow pads.'],['Magnet','Pull in nearby food and dropped gold.']].map(([k,text])=>[`<img src="${pickupImage(k)}" alt="">`,k,text]),
    [img('crown'),'Meet the bosses','Every 100 levels, eat three correct answers. Beat the boss and the world changes around you!']
  ];
  dialog('How to play',`<button id="openWildlife" class="secondary">${img('lady_beetle')}${tr('Wildlife guide')}${icon('play')}</button>`+
    instructions.map(([image,title,text])=>`<div class="guide"><span>${image}</span><span><b>${tr(title)}</b>${tr(text)}</span></div>`).join('')+button('done','Got it!'),close);
  $('#openWildlife').onclick=()=>fieldGuide(()=>help(close));
  $('#done').onclick=close;
}
// Each family has a name at index 0, then one tip per rank.
const notes={
    beetle:['Beetle',
      'Its antennae point the way. Aim just ahead!',
      'It bends its path. Watch the antennae and cut across.',
      'It zigzags! Follow the antennae, not the last turn.'],
    Hopper:['Hopper',
      'When it crouches, head for the leaf where it lands.',
      'It hops sideways. Turn toward the leaf, not the Hopper.',
      'Two hops! Look for the second leaf and meet it there.'],
    Runner:['Pace Bird',
      'It matches your speed. Follow until it pants, then catch it resting.',
      'Follow around one wide bend. Catch it when it rests.',
      'Stay close through two bends. It needs a rest after that!',
      'Watch its wing for the next turn. Follow until it tires.',
      'Stay in its golden trail to tire it out faster.'],
    Bolt:['Bolt Bunny','Ride the arrows, then steer toward the golden bunny.',
      'Boost on the pad, then follow the bend in the arrows.',
      'Two quick turns! Race across the zigzag to the last arrow.'],
    Bubble:['Bubble Skipper',
      'Little bubbles are breaths. Catch it in the big ring.',
      'It swims as it rises. Aim ahead for the big ring.',
      'Two little breaths first. Go for the big ring!',
      'It hooks back on its last breath. Cut across the bubbles.'],
    Glowbug:['Glowbug',
      'Faster than you! Cut across the oval to meet the light.',
      'It draws an eight. Meet it at the crossing.',
      'A double eight! Pick a crossing and time your bite.',
      'It weaves out, then flies straight back. Cut across the return lane.'],
    Peek:['Peekaboo Mouse',
      'Turn away to coax it out. When the ears pop up, curve back.',
      'Two leaps! Approach each hole, then turn away. Catch it resting.',
      'Three quick leaps! Visit each gold hole and turn away again.'],
    Mirror:['Mirror Mink',
      'It copies you like a mirror. Steer toward the line to meet.',
      'It copies late. Turn sharply to beat it to the slanted line.',
      'It swaps sides! Turn toward the new line before it copies you.'],
    Spinner:['Spinner',
      'It circles a flower. Cut across the circle to meet it.',
      'It flies in an oval. Cut across the narrow part.',
      'It shoots across the flower when it turns. Aim for the middle.'],
    Puff:['Puffball',
      'Watch it drift. Aim where the wind will carry it.',
      'A gust pushes it farther. Aim a little farther ahead.',
      'The wind turns. Follow the new drift, not the old one.',
      'Four gusts in a row! Catch it in the calm between gusts.'],
    Hitch:['Hitchhiker Gecko',
      'Go straight until it rides beside you. Turn wide to toss it ahead.',
      'Go straight for a ride, then turn wide the way the arrow points.',
      'Go straight a little longer. Wait for the arrow, then turn wide.',
      'Go straight, then follow both arrows in a gentle S.'],
    Chime:['Chime Cricket',
      'Count three wing flashes. Meet it on the landing shadow.',
      'A short hop, then a long one. Aim for the gold landing ring.'],
    Kite:['Kite Squirrel',
      'Get close to make it glide. Jump to meet it or race to the ring.',
      'It glides in an S. Skip the bends and aim for the landing.',
      'It doubles back over your tail! Turn early or jump to catch it.'],
    snake:['Hunter Snake',
      'The green snake gives chase. Lead it into a tree!',
      'The gold arrow shows its next turn. Dodge the other way!',
      'It aims ahead each turn. Change course when the gold arrow appears.',
      'Dodge its turns, then get off the stripe before the cobra dashes.'],
    Ram:['Ram',
      'It charges straight down the stripe. Steer to the side.',
      'It aims ahead and speeds up at the gold marks. Leave the stripe early!'],
    Crab:['Sideways Crab',
      'It scuttles across your path. Slip behind it.',
      'It crosses a wider strip. Go around behind it.',
      'It steps sideways into a new lane to come back. Watch the second stripe!'],
    Viper:['Burrowing Viper',
      'It pops up where you just ate. Keep moving away from the mark.',
      'It remembers two bites! Steer clear of both meal spots.',
      'Two bites far apart? It pops up in the middle too. Avoid all three rings!'],
    Leaper:['Leaping Lizard',
      'It jumps at your spot. Leave the marked circle.',
      'It aims ahead. Turn away from the landing mark.',
      'It bounces straight on. Leave the red ring and dodge the gold one next!'],
    Clock:['Clockwork Pangolin',
      'It rolls when you turn. Lift your finger to go straight and freeze it!',
      'It speeds up after the bend. Go straight to freeze it!',
      'Slow, fast, slow! Go straight to freeze it on the double arrow.'],
    Swing:['Swingtail Serpent',
      'It swings fastest in the middle. Stay outside the curve.',
      'It slows down at the end, then swings back! Stay clear.',
      'The third swing cuts inside. Dodge before it speeds up in the middle!'],
    Magpie:['Greedy Magpie',
      'It guards the nearest snack. Pick another. It won’t steal this one!',
      'It guards the biggest bite. Pick another or use a Magnet.',
      'It guards two snacks in turn. Choose one off its path.',
      'After landing it picks a snack ahead of you. Turn away from the new ring.'],
    Echo:['Echo Drake',
      'It copies your path from its own spot. Curve, then dodge the copy.',
      'It copies a longer trail. Steer away from the whole marked path.',
      'It follows your trail backwards from its own spot. Watch the double arrows!'],
    Ripple:['Ripple Toad',
      'Puffy cheeks mean a wave! Steer through the gap or jump.',
      'Two waves! Gold shows the next gap. Steer between the two arrows.']
  };
function animalName(id) { return tr(notes[id][0]); }
function fieldGuide(close) {
  function backToHelp() {
    sheet.classList.remove('fieldGuide');
    close();
  }
  dialog('Wildlife guide',`<div class="zonePicker">
    <button id="prevZone" aria-label="${tr('Previous zone')}">${icon('play')}</button>
    <select id="guideZone" aria-label="${tr('Zone')}">${zones.map((name,i)=>`<option value="${i}">${i+1} · ${tr(name)}</option>`).join('')}</select>
    <button id="nextZone" aria-label="${tr('Next zone')}">${icon('play')}</button>
  </div>
  <div class="wildKey">
    <div><span><b class="tooBig" dir="ltr">${icon('warning')}8</b></span>${tr('Red means danger! Reach the number above the animal to eat it.')}</div>
    <div><span><b class="bite" dir="ltr">+3</b></span>${tr('The + shows how much you grow. ×2 or ×3 multiplies your next bite.')}</div>
    <div><span><i class="huntRing"></i></span>${tr('Only one foe attacks at a time. Dodge the red ring. Reach its number and it runs from you!')}</div>
  </div>
  <div id="roster"></div>${button('done','How to play','quiet')}`,backToHelp);
  sheet.classList.add('fieldGuide');
  const picker=$('#guideZone');
  function show(zone) {
    picker.selectedIndex=zone;
    const h=habitats[zone];
    function entry(id) {
      const rank=rankOf(id,zone),value=wildlife[id].values[rank-1];
      const name=id==='Runner' && rank===5?'Royal Pace Bird':notes[id][0];
      return `<article data-animal="${id}">
        <div class="specimen"><img alt="" src="${wildlifeImage(id,rank)}"><b class="bite" dir="ltr">+${value}</b></div>
        <div><h4>${tr(name)}</h4>${tr(notes[id][rank])}</div></article>`;
    }
    $('#roster').innerHTML=`<section><h3>${tr('Prey')}</h3>${h.prey.map(entry).join('')}</section>
      <section class="foes"><h3>${tr('Foes')}</h3>${h.foes.map(entry).join('')}
        <div class="fruitNote">${img('red_apple')}${tr('Fruit gives +1.')}</div>
      </section>`;
  }
  picker.onchange=()=>show(picker.selectedIndex);
  $('#prevZone').onclick=()=>show((picker.selectedIndex+zones.length-1)%zones.length);
  $('#nextZone').onclick=()=>show((picker.selectedIndex+1)%zones.length);
  $('#done').onclick=backToHelp;
  show(game?game.stage:0);
}
function scrollControls() {
  const offset=Math.abs(row.scrollLeft);
  $('#previous').hidden=offset<2;
  $('#next').hidden=offset+row.clientWidth>=row.scrollWidth-2;
}
row.onscroll=scrollControls;
for(const id of ['previous','next']) $('#'+id).onclick=()=>{
  const step=row.children[1].offsetLeft-row.children[0].offsetLeft;
  row.scrollBy({left:id==='next'?step:-step,behavior:settings.calm?'auto':'smooth'});
};
function showHome() {
  stop(); game=null;dismiss();home.hidden=false;play.hidden=true;
  renderPlayers();
}
function renderPlayers() {
  $('#addPlayer').hidden=profiles.length===0;
  row.innerHTML=profiles.map((p,i)=>`<article class="card${p.started?' ongoing':''}">
    <button class="cardInfo" aria-label="${tr('Adventure of %',clean(p.name))}"><span class="avatar ${i%2?'alt':''}">${img(p.icon)}</span>
      <bdi class="person">${clean(p.name)}</bdi><span class="stats"><span>${img('star')}${tr('Level')} ${p.level}</span><span aria-label="${tr('Bosses beaten')}: ${p.wins}">${img('trophy')}<bdi dir="ltr">${p.wins}/10</bdi></span></span>
    </button><button class="edit" aria-label="${tr('Edit %',clean(p.name))}">${icon('edit')}</button>
    <button class="primary">${icon('play')}${tr(p.started?'Continue':'Play')}</button>
    ${p.started?`<button class="restart">${tr('New game')}</button>`:''}</article>`).join('')+`<button class="card new"><span>${icon('add')}</span><b>${tr('New player')}</b></button>`;
  profiles.forEach((p,i)=>{
    const card=row.children[i];
    card.querySelector('.primary').onclick=()=>start(p);
    if(p.started) card.querySelector('.restart').onclick=()=>wardrobe(p,dismiss,true);
    card.querySelector('.cardInfo').onclick=()=>details(p);
    card.querySelector('.edit').onclick=()=>edit(p);
  });
  $('.new').onclick=()=>edit();
  const current=row.children[last]||row.firstElementChild;
  current.scrollIntoView({inline:'center',block:'nearest'});
  scrollControls();
}
function edit(p) {
  let chosen=p?p.icon:emojis[Math.floor(Math.random()*emojis.length)];
  const tiles=emojis.map(k=>`<button type="button" class="${k===chosen?'chosen':''}" aria-label="${tr(k).replace('_face','')}" data-icon="${k}">${img(k)}</button>`).join('');
  dialog(p?'Edit player':'New player',`<form><div class="avatars">${tiles}</div><label for="name">${tr('Your name')}</label><input dir="auto" autocomplete="off" maxlength="16" id="name" value="${p?clean(p.name):''}" placeholder="${tr('Enter a name')}"><div class="notice" role="alert"></div><div class="stack">${button('create',p?'Save':'Create & play')}</div></form>${p?button('remove','Remove player','danger'):''}`,dismiss);
  for(const el of sheet.querySelectorAll('[data-icon]')) el.onclick=()=>{
    $('.avatars .chosen').classList.remove('chosen'); el.classList.add('chosen'); chosen=el.dataset.icon;
  };
  $('form').onsubmit=e=>{
    e.preventDefault(); const name=$('#name').value.trim();
    if(!name || profiles.some(q=>q!==p && q.name===name && q.icon===chosen)) {
      $('.notice').textContent=tr(name?'Pick a different emoji or name.':'Enter your name.'); return;
    }
    if(p) { p.name=name; p.icon=chosen;last=profiles.indexOf(p);save();showHome(); }
    else { const next=newPlayer(name,chosen);profiles.push(next);start(next); }
  };
  if(p) $('#remove').onclick=()=>{
    dialog(tr('Remove %?',clean(p.name)),img(p.icon,'portrait')+`<p>${tr('This removes this player’s progress and all their skins from this device.')}</p><div class="stack">${button('keep','Keep player')}${button('delete','Remove permanently','danger')}</div>`,()=>edit(p));
    $('#keep').onclick=()=>edit(p); $('#delete').onclick=()=>{
      profiles.splice(profiles.indexOf(p),1);
      leaderboard=leaderboard.filter(record=>record.id!==p.id);
      last=0;save();showHome();
    };
  };
}
function details(p) {
  const stats=[['Level',p.level],['Best',p.best],['Snacks',p.snacks],['Bosses',p.wins+'/10']];
  dialog(tr('Adventure of %',clean(p.name)),img(p.icon,'portrait')+`<div class="records">${stats.map(([title,value])=>`<span>${tr(title)}<strong dir="ltr">${value}</strong></span>`).join('')}</div><div class="stack">${button('go',icon('play')+tr(p.started?'Continue':'Play'))}${button('wardrobe','New game','secondary')}${button('rename','Edit player','quiet')}</div>`,dismiss);
  $('#rename').onclick=()=>edit(p); $('#go').onclick=()=>start(p); $('#wardrobe').onclick=()=>wardrobe(p,()=>details(p),true);
}
const previews=[];
function preview(i){ if(!previews[i]) previews[i]=skinPreview(i);return previews[i]; }
function wardrobe(p,close,choosing=false) {
  let chosen=p.skin;
  const cards=skins.map(([name],i)=>{
    const locked=i>p.unlocked;
    return `<button data-skin="${i}" class="${locked?'locked':i===chosen?'chosen':''}" ${locked||!choosing?'disabled':''}><img src="${preview(i)}" alt="">${locked?tr('Level')+' '+i*100:tr(name)}</button>`;
  }).join('');
  const intro=choosing?`<p>${tr('Choose one skin for the whole game.')}</p>`:'';
  dialog(choosing?'New game':'My skins',intro+`<p id="wear">${tr('Wearing %',tr(skins[chosen][0]))}</p><div class="wardrobe">${cards}</div>`+
    (choosing?`<p>${tr('Start % at level 1? This replaces the current game but keeps skins and records.',clean(p.name))}</p>${button('begin','Start new game')}`:button('done','Done')),close);
  if(!choosing) {$('#done').onclick=close;return;}
  for(const el of sheet.querySelectorAll('[data-skin]:enabled')) el.onclick=()=>{
    chosen=+el.dataset.skin;
    $('.wardrobe .chosen').classList.remove('chosen');el.classList.add('chosen');
    $('#wear').textContent=tr('Wearing %',tr(skins[chosen][0]));
  };
  $('#begin').onclick=()=>{
    const next=freshRun(p,chosen);
    profiles[profiles.indexOf(p)]=next;start(next);
  };
}
const levelChange=$('#levelChange');
function victory(i,old) {
  stop();
  $('#toast').hidden=true;
  if(game.finished) {
    finishRun(game.p,leaderboard);
    save();hud();scene.draw(game,true);
    showFinale(game.p);
    if(audio && settings.music && !settings.muted) finaleMusic(audio);
    return;
  }
  // Persist the win before animating. Neither game time nor the leaderboard
  // clock advances until the player steers again.
  save();hud();
  play.classList.add('changing');
  levelChange.firstElementChild.textContent=tr('Moving to the next level!');
  levelChange.lastElementChild.textContent=tr(zones[game.stage]);
  levelChange.hidden=false;
  const calm=settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wave=new BiomeWave(scene,old,calm),start=performance.now();
  function sweep(now) {
    const p=clamp((now-start)/(calm?1650:3450),0,1);
    if(p<1) {
      levelChange.style.opacity=Math.min(1,p*10,(1-p)*8);
      wave.draw(game,p);
      requestAnimationFrame(sweep);
      return;
    }
    play.classList.remove('changing');
    levelChange.hidden=true;
    game.particles.length=0;game.lastBite=-Infinity;game.gape=0;
    resume();
    $('#hint').insertAdjacentHTML('afterbegin',`<div class="unlock"><img src="${preview(i)}" alt=""><div><strong>${tr(game.newUnlock?'New skin!':'Boss beaten!')} ${tr(skins[i][0])}</strong>${tr(perks[i])}${game.newUnlock?`<br><small>${tr('Available when you start a new game.')}</small>`:''}</div></div>`);
  }
  requestAnimationFrame(sweep);
}
let nextCheer=Math.floor(Math.random()*cheers.length);
function gameEvent(type,text,base) {
  if(type==='product') {
    const clip=`${text}-times-${base}`;
    game.product={factor:text,base,until:game.time+3.4};
    $('#toast').hidden=true;
    if(game.boss) announceQuestion(game.challenge,clip);
    else { silenceVoice();playVoice(clip); }
    return;
  }
  if(type==='win') {
    [523,659,784,1047,1319].forEach((f,i)=>note(f,.42,i*.12));
    victory(text,base);
    playVoice(victoryCheers[(text-1)%victoryCheers.length]);
    return;
  }
  if(type==='lostStar') { save();return; } // The hit already has its own sound.
  if(type==='star') {
    const [clip,caption]=cheers[nextCheer];
    nextCheer=(nextCheer+1)%cheers.length;
    text=caption;
    announceQuestion(game.challenge,clip);
  }
  if(type==='hurt' || type==='miss') { note(260,.15); note(183,.2,.1); }
  else if(type==='eat') { const base=[392,494,587,659,784][game.p.snacks%5]; note(base,.13);note(base*1.5,.13,.066); }
  else { note(510,.12); note(type==='jump'?950:780,.19,.09); }
  if(type==='star'||type==='boss') save();
  if(!text) return;
  $('#toast').classList.toggle('gain',type==='eat');
  $('#toast').textContent=tr(text);$('#toast').hidden=false;toastUntil=game.time+(type==='eat'?.88:1.44);
}
function start(p) {
  last=profiles.indexOf(p);p.started=true;save(); home.hidden=true;play.hidden=false;$('#toast').hidden=true;
  if(!scene) scene=new Scene($('#field')); else scene.resize();
  game=new Adventure(p,gameEvent); $('#portrait').src='art/'+p.icon+'.png';
  if(game.finished) { $('#hint').hidden=true;hud();scene.draw(game,true);showFinale(p); }
  else resume();
}
function resume() {
  stopBossMusic();
  dismiss(); playing=true;ready=true;game.hurt=Math.max(game.hurt,1.15);
  $('#hint').hidden=false;$('#hint').innerHTML=icon('drag')+tr('Drag to steer')+(game.p.snacks<4?'<br>'+tr('Eat smaller or equal numbers'):'');
  hud(); scene.draw(game,true);
}
function stop() {
  stopBossMusic();
  silenceVoice();
  cancelAnimationFrame(frame);playing=false;ready=false;steer=null;jumpId=null;$('#joystick').hidden=true;
  if(game) game.held=false;
}
function pause() {
  stop();save();
  const p=game.p;
  const next=game.finished?tr('Dragon Champion!'):tr('Next: % at #',tr(skins[game.stage+1][0]),game.target);
  dialog('Taking a break?',`<div class="pauseBody"><div>${img(p.icon,'portrait')}<p><bdi>${clean(p.name)}</bdi> · ${tr('Level')} ${p.level}<br>${next}</p></div><div class="stack">${button('resume',icon('play')+tr('Resume'))}${button('wardrobe',tr('My skins')+' · '+mathText((p.unlocked+1)+'/11'),'secondary')}<div class="pair">${button('guide','How to play','quiet')}${button('options','Settings','quiet')}</div>${button('quit','Save & home','quiet')}</div></div>`,resume);
  $('#resume').onclick=resume;$('#quit').onclick=showHome;$('#wardrobe').onclick=()=>wardrobe(p,pause);$('#guide').onclick=()=>help(pause);$('#options').onclick=()=>options(pause);
}
function setText(el,value) { if(el.textContent!==value) el.textContent=value; }
let announced=null,narrator;
function silenceVoice() {
  announced=null;
  if(narrator) narrator.pause();
  narrator=null;
}
function playVoice(clip,next) {
  if(settings.muted || !settings.sound) return;
  const line=narrator=new Audio(`voice/${language}/${clip}.ogg`);
  // A pause or another answer cancels both this line and its follow-up.
  function finish() {
    if(narrator!==line) return;
    narrator=null;
    if(next) playVoice(next);
  }
  line.onended=finish;
  line.onerror=finish;
  const playback=line.play();
  if(playback) playback.catch(error=>{
    if(error.name!=='AbortError') console.warn('Recording unavailable:',clip,error.message);
    finish();
  });
}
function announceQuestion(challenge,cheer) {
  if(!playing || challenge===announced) return;
  silenceVoice();
  announced=challenge;
  if(cheer) playVoice(cheer,challenge.clip);
  else playVoice(challenge.clip);
}
function hud() {
  const g=game,p=g.p;
  setText($('#region'),tr(zones[g.stage]));setText($('.track strong'),p.level+' / '+g.target);
  $('.track i').style.width=(p.level-g.stage*100)+'%';
  const task=$('#mission');task.hidden=!g.boss;
  play.classList.toggle('battle',!!g.boss);
  if(g.boss) {
    const prompt=bossPrompt(g.challenge)+'  '+mathText(p.stars+'/3');
    if(task.textContent!==prompt || !scene.missionBottom) {
      task.textContent=prompt;
      scene.missionBottom=task.getBoundingClientRect().bottom;
    }
    announceQuestion(g.challenge);
  }
  if(!$('#toast').hidden && g.time>toastUntil) $('#toast').hidden=true;
  const seconds=n=>Math.ceil(n)+(language==='he'?' ש׳':'s');
  const badge=$('#multiplier');
  badge.hidden=p.multi===1;
  if(!badge.hidden) setText(badge.lastElementChild,p.multi+'×');
  const result=$('#product');
  result.hidden=!g.product || g.time>=g.product.until;
  play.classList.toggle('scoring',!result.hidden);
  if(!result.hidden) {
    const {factor,base}=g.product;
    setText(result.firstElementChild,`${factor} × ${base} = ${factor*base}`);
    setText(result.lastElementChild,productText(factor,base));
  }
  let html='';
  for(const k in g.effects) html+='<span>'+tr(k)+' '+seconds(g.effects[k])+'</span>';
  const active=$('#active'); if(active.innerHTML!==html) active.innerHTML=html;
  for(const k of ['dash','jump']) {
    const el=$('#'+k),wait=g[k+'Wait'], air=k==='jump' && g.air>0;
    el.classList.toggle('cool',wait>0&&!air);
    setText(el.querySelector('span'),air?tr('Glide'):wait>0?seconds(wait):tr(k==='jump'?'Jump':'Sprint'));
  }
}
let lastHUD=0,lastSave=0;
function loop(now) {
  if(!playing || ready) return;
  const elapsed=now-prev;
  if(elapsed>=(settings.light?32:15)) {
    // Active wall time, not capped physics time. Menus and the steering prompt don't run this loop.
    if(!game.finished) game.p.run.seconds+=elapsed*.001;
    prev=now; let dt=Math.min(.09,elapsed*.001);
    while(dt>0 && playing) { const d=Math.min(dt,1/60);game.tick(d);dt-=d; }
    if(!playing) return;
    scene.adapt(elapsed);
    scene.draw(game,settings.calm);
    if(now-lastHUD>80) {lastHUD=now;hud();}
    if(now-lastSave>3500) {lastSave=now;save();}
    music();
  }
  if(playing) frame=requestAnimationFrame(loop);
}
function go() {
  if(!ready) return; ready=false;$('#hint').hidden=true;prev=performance.now();frame=requestAnimationFrame(loop);
}
const field=$('#field'),stick=$('#joystick');
field.onpointerdown=e=>{
  if(!playing || steer) return;
  field.setPointerCapture(e.pointerId);
  steer={id:e.pointerId,x:e.clientX,y:e.clientY};stick.hidden=false;stick.style.left=steer.x+'px';stick.style.top=steer.y+'px';stick.firstElementChild.style.transform='';
};
field.onpointermove=e=>{
  if(!steer || steer.id!==e.pointerId) return;
  const x=e.clientX-steer.x,y=e.clientY-steer.y,d=Math.hypot(x,y); if(d<5) return;
  game.aim=screenAngle(x,y);const k=Math.min(1,39/d);
  stick.firstElementChild.style.transform=`translate(${x*k}px,${y*k}px)`;go();
};
field.onlostpointercapture=field.onpointercancel=field.onpointerup=e=>{ if(steer && steer.id===e.pointerId) {steer=null;stick.hidden=true;} };
for(const k of ['dash','jump']) {
  const el=$('#'+k);el.innerHTML=icon(k)+'<span></span>';
  el.onpointerdown=e=>{
    if(!playing) return;el.setPointerCapture(e.pointerId);go();
    if(k==='jump') jumpId=e.pointerId;
    game[k]();
  };
  el.onpointercancel=el.onpointerup=el.onlostpointercapture=e=>{if(game && jumpId===e.pointerId){jumpId=null;game.held=false;}};
}
$('#settings').innerHTML=icon('settings');$('#settings').onclick=()=>options(dismiss);
$('#sound').onclick=()=>{
  if(!settings.music && !settings.sound) { settings.sound=true;settings.muted=false; }
  else settings.muted=!settings.muted;
  apply();save();
};
$('#addPlayer').onclick=()=>edit();
$('#leaders').onclick=()=>showLeaderboard(dismiss);
$('#android').hidden=location.protocol!=='https:' && location.protocol!=='http:';
$('#help').onclick=()=>help(dismiss);$('#pause').innerHTML=icon('pause');$('#pause').onclick=pause;$('#progress').onclick=pause;
window.gameBack=()=>{ if(!levelChange.hidden) return true;if(back) back();else if(playing) pause();else if(!shade.hidden) return true;else return false;return true; };
window.addEventListener('keydown',e=>{
  if(e.key==='Escape') { window.gameBack(); return; }
  if(!playing) return;
  const heading={ArrowLeft:screenAngle(-1,0),ArrowRight:screenAngle(1,0),ArrowUp:screenAngle(0,-1),ArrowDown:screenAngle(0,1)};
  if(e.key in heading) { game.aim=heading[e.key];go(); }
  if(e.code==='Space'||e.code==='ShiftLeft') {e.preventDefault();if(!e.repeat){go();if(e.code==='Space') game.jump();else game.dash();}}
});
window.addEventListener('keyup',e=>{ if(game && e.code==='Space') game.held=false; });
window.addEventListener('resize',()=>{if(game){scene.resize();scene.draw(game,true);}else scrollControls();});
function interrupt(){if(playing) pause();else {silenceVoice();stopBossMusic();save();}if(audio) audio.suspend();}
document.addEventListener('visibilitychange',()=>{if(document.hidden) interrupt();});
window.addEventListener('pagehide',interrupt);window.addEventListener('blur',()=>{if(playing) pause();else silenceVoice();});
window.addEventListener('contextmenu',e=>e.preventDefault());
apply();localize();
