'use strict';
const depth=1/Math.sqrt(3), tau=Math.PI*2, chargeRadius=1.45;
const screenAngle=(x,y)=>Math.atan2(y/depth,x)-Math.PI/4;
const cellSize=20,arenaRadius=3*cellSize;
const escapeTurns=[0,Math.PI/2,-Math.PI/2],pursuitTime=3.5,restTime=3;
function restoreLayout(profiles,oldSize=4) {
  for(const p of profiles) {
    // Old outer bands used unrelated coordinates and reused the same cell keys.
    if(p.wins && ('exit' in p || 'holes' in p)) {
      delete p.pos;delete p.sightings;
    } else if(p.pos && oldSize!==cellSize) {
      p.pos.x*=cellSize/oldSize;p.pos.y*=cellSize/oldSize;
    }
    delete p.exit;delete p.holes;
  }
}
function noise(x,y,salt=0) {
  let k=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(salt+1,1442695041);
  k=Math.imul(k^(k>>>13),1274126177);
  return ((k^(k>>>16))>>>0)/4294967296;
}
function sizeAt(n,kind) {
  return [.5,.54,.62,.88][kind]*(.74+.36*(1-Math.exp(-n/26))+.64*Math.sqrt(n/1000));
}
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
const skins = [
  ['Sprout','#a9ef43','#31ad49','#fff07a'],['Bumble','#ffdb35','#e37a19','#452d44'],
  ['Ripple','#5cefe6','#2088d3','#d6ffff'],['Cherry','#ff757d','#c63166','#fff4ac'],
  ['Spore','#dc99ff','#7e46cd','#ffe7ed'],['Sol','#fff365','#f88f2d','#ff572e'],
  ['Flurry','#ccffff','#619de9','#fff'],['Nimbus','#fff','#a2bdea','#ffc960'],
  ['Cinder','#ffac3f','#e03b3b','#732749'],['Prism','#fb88ea','#6548b2','#6effef'],
  ['Black Dragon','#505071','#141735','#ffc74a']
];
const zones = ['Buttercup Bowl','Lily Lagoon','Berry Orchard','Mushroom Hollow','Sunstone Sands','Frostberry Falls','Cloudtop Gardens','Ember Springs','Moonlit Ruins','Dragon Peak'];
const fruits=['apple','carrot','berry'];
// A payout per appearance. The same rank drives movement, model and field guide.
const wildlife={
  beetle:{first:0,kind:1,values:[3,4,4]},
  Hopper:{first:0,kind:2,values:[5,6,8]},
  Runner:{first:0,kind:2,values:[10,11,12,12,12]},
  Bubble:{first:1,kind:2,values:[5,7,9,11]},
  Glowbug:{first:3,kind:1,values:[4,6,8,10]},
  Peek:{first:3,kind:2,values:[7,9,11]},
  Mirror:{first:4,kind:2,values:[8,10,12]},
  Spinner:{first:5,kind:2,values:[6,8,11]},
  Puff:{first:6,kind:1,values:[3,4,4,5]},
  Hitch:{first:6,kind:2,values:[8,10,11,12]},
  Chime:{first:7,kind:2,values:[8,12]},
  Kite:{first:7,kind:2,values:[7,9,12]},
  Bolt:{first:0,kind:2,values:[12,12,12]},
  snake:{first:0,kind:3,values:[9,10,11,12]},
  Ram:{first:0,kind:3,values:[8,10]},
  Crab:{first:0,kind:3,values:[8,9,11]},
  Viper:{first:2,kind:3,values:[9,10,12]},
  Leaper:{first:3,kind:3,values:[9,11,12]},
  Clock:{first:4,kind:3,values:[10,11,12]},
  Swing:{first:5,kind:3,values:[10,11,12]},
  Magpie:{first:6,kind:3,values:[9,10,11,12]},
  Echo:{first:7,kind:3,values:[10,11,12]},
  Ripple:{first:8,kind:3,values:[11,12]}
};
function rankOf(id,zone) {
  if(id==='Bolt') return zone<3?1:zone<6?2:3;
  if(id==='Runner' && zone>=4) return zone===9?5:0;
  const f=wildlife[id],rank=zone-f.first+1;
  return rank>=1 && rank<=f.values.length?rank:0;
}
const habitats=zones.map((_,zone)=>{
  const prey=[],foes=[];
  for(const id of Object.keys(wildlife)) {
    if(rankOf(id,zone) && id!=='Bolt') (wildlife[id].kind===3?foes:prey).push(id);
  }
  return {prey:prey.concat('Bolt'),wild:prey,foes};
});
const advantage=[[2,3],[3,5],[4,6],[6,9],[6,12]];
function habitatContains(q,x,y,margin=0) {
  return Math.max(Math.abs(x),Math.abs(y))<=arenaRadius-q.r-margin;
}
// Round off the corners of the steering boundary, not the physical wall.
// Limit outward speed as clearance runs out. Keep the same way around the
// perimeter when a moving target crosses the normal or pushes into a corner.
function wallHeading(q,a,r,player=false,fromX=q.x,fromY=q.y) {
  const inset=arenaRadius-r-4;
  const x=fromX-clamp(fromX,-inset,inset),y=fromY-clamp(fromY,-inset,inset);
  if(!x && !y) {q.wallTurn=0;return a;}
  const d=Math.hypot(x,y),gap=4-d;
  const limit=player?(gap-.52)/.96:(gap-1.05)/1.65;
  if(limit>=1) {q.wallTurn=0;return a;}
  const u=Math.cos(a),v=Math.sin(a),out=(x*u+y*v)/d,side=(x*v-y*u)/d;
  if(out<=limit && (!q.wallTurn || side*q.wallTurn>=0 || out<-.35)) {
    if(out<-.35) q.wallTurn=0;
    return a;
  }
  if(!q.wallTurn) q.wallTurn=side<0?-1:1;
  // If the old target is now behind us, peel away before following it.
  const cap=limit-clamp(-side*q.wallTurn*2,0,1)*Math.max(0,limit+.36);
  return Math.atan2(y,x)+q.wallTurn*Math.acos(Math.max(-.92,cap));
}
// The race lane always supplies its own Bolt; don't roll one away from a pad.
function inhabitant(zone,roll,pick) {
  const h=habitats[zone];
  if(roll<.28) return fruits[Math.floor(pick*fruits.length)];
  // Buttercup Bowl already has one hand-placed encounter for each foe.
  if(zone && roll<.39+Math.min(.10,zone*.014)) return h.foes[Math.floor(pick*h.foes.length)];
  return h.wild[Math.floor(pick*h.wild.length)];
}
const powers = ['+5','×2','×3','Shield','Speed','Magnet'];
// The same index selects the silhouette and its drops, independent of the zone.
const bonusCreatures=[
  {name:'Bunny',treats:['carrot','bell pepper']},
  {name:'Squirrel',treats:['acorn','peanut']},
  {name:'Bird',treats:['sunflower seed','pumpkin seed']},
  {name:'Mole',treats:['lettuce','cabbage','broccoli']},
  {name:'Monkey',treats:['banana','mango','coconut']},
  {name:'Berry Bear',treats:['strawberry','blueberry','blackberry']},
  {name:'Ice Cream Truck',treats:['ice cream','popsicle']},
  {name:'Israeli Snack Truck',treats:['Bamba','Bisli','Apropo']},
  {name:'Dragon',treats:['dragon fruit','jellybean']},
  {name:'Unicorn',treats:['rainbow','candy']}
];
const duration={Shield:5,Speed:4,Magnet:5};
const opening={
  '-2,-1':'clear','-3,-1':'clear','-3,-2':'clear','-2,-2':'clear',
  '-1,-1':'apple','0,-1':'beetle','-1,0':'Hopper','0,0':'Spikes',
  '-2,0':'Grove','-1,-2':'+5','0,-2':'Hopper','-2,1':'Arrows',
  '-3,0':'berry','-2,-3':'Grove','-1,-3':'snake','1,-1':'Grove',
  '-3,1':'Magnet','1,-3':'×2','2,0':'Shield','2,-1':'Ram','2,1':'Spikes','0,2':'Crab'
};
const perks=['','Sprint recharges faster','Glide farther','Bigger magnet range','Longer shields','Sprint farther','Jump recharges faster','Longer magnet power','Extra recovery time','Stronger suction','Free roam at level 1000'];
function runStats(partial=false) {
  return {seconds:0,counts:{},correct:0,misses:0,rescued:0,date:0,partial};
}
function newPlayer(name, icon) {
  return {name,icon,id:Date.now(),run:runStats(),level:1,best:1,wins:0,unlocked:0,skin:0,snacks:0,rescued:0,stars:0,multi:1,started:false};
}
function finishRun(p,board) {
  const run=p.run;
  if(run.date || p.wins!==10) return;
  run.date=Date.now();
  run.seconds=Math.round(run.seconds*100)/100;
  if(run.partial) return;
  board.push({id:p.id,name:p.name,icon:p.icon,skin:p.skin,seconds:run.seconds,date:run.date});
  board.sort((a,b)=>a.seconds-b.seconds || a.date-b.date);
  if(board.length>20) board.length=20;
}
function freshRun(p,skin) {
  if(!Number.isInteger(skin) || skin<0 || skin>p.unlocked) throw new RangeError('Locked skin');
  const next=newPlayer(p.name,p.icon);
  next.best=p.best;next.unlocked=p.unlocked;next.snacks=p.snacks;next.rescued=p.rescued;
  next.id=p.id;next.skin=skin;
  return next;
}
function question(stage,round) {
  const mode = stage===9 ? [1,3,5][round] : [0,1,2,3,4,0,3,5,4][stage];
  const n = stage===0 ? 2+round*2 : (stage+round+1)*5;
  switch(mode) {
    case 0: return {prompt:'Eat the smaller number',clip:'smaller',answer:n,other:n+3};
    case 1: return {prompt:'Eat the bigger number',clip:'bigger',answer:n+7,other:n};
    case 2: return {prompt:'Find',clip:'find-'+n,answer:n,other:n+10};
    case 3: return {prompt:n+' + 5 = ?',clip:n+'-plus-5',answer:n+5,other:n+10};
    case 4: return {prompt:n+' × 2 = ?',clip:n+'-times-2',answer:n*2,other:n+2};
    case 5: return {prompt:n+' × 3 = ?',clip:n+'-times-3',answer:n*3,other:n+3};
  }
}
// A flat bed, then a filling warning ring, then visibly raised spikes.
function spike(time) { const t=time%5; return clamp(Math.min((t-3.25)*5,(5-t)*3),0,1); }
class Adventure {
  constructor(player, event) {
    this.p=player; this.event=event; this.time=0;
    if(!player.run) player.run=runStats(!!player.started);
    this.level=player.level; this.effects={}; this.particles=[]; this.coins=[];
    this.dashTime=this.dashWait=this.air=this.jumpWait=this.height=this.hurt=this.flash=0;
    this.held=false;this.tailGrace=0;
    this.gape=0;this.lastBite=-Infinity;
    // A spotted animal keeps its threshold after resuming.
    if(!player.sightings) player.sightings={};
    const start=player.pos;
    this.x=start?start.x:this.stage?0:-cellSize/2-3;
    this.y=start?start.y:this.stage?0:-cellSize/2;
    this.aim=this.angle=start?start.angle:0;
    initHunts(this);
    this.body=[];this.food=[];this.tiles=[];this.items=[];this.boss=this.bonus=null;
    this.cells=new Map();this.populateBody(true);
    this.populateArena();
    if(player.level===this.target && !this.finished) this.startBoss();
  }
  get factor() { return Math.sqrt((this.level-1)/999); }
  get radius() { return .53+.48*this.factor; }
  get pace() { return 3.7+this.factor*1.7; }
  get speed() { return this.pace*(this.dashTime>0?3.6:this.effects.Speed?1.75:this.effects.Slow?.55:1); }
  get limit() { return arenaRadius; }
  get stage() { return Math.min(this.p.wins,zones.length-1); }
  get target() { return (this.stage+1)*100; }
  get magnetRange() { return this.p.wins>=3?4.3:3.3; }
  get finished() { return this.p.wins===10; }
  inView(x,y) { return !this.view || this.view.visible(x,y,-.45); }
  checkpoint() {
    this.p.pos={x:this.x,y:this.y,angle:this.angle};
  }
  populateArena() {
    const zone=this.stage,half=arenaRadius/cellSize,span=half*2,seed=zone*37;
    // Guarantee a home for each guide entry, even in the smallest habitat.
    // A stride coprime to the 36 cells spreads them across the arena.
    const h=habitats[zone],featured=zone && [...h.wild,...h.foes,'Arrows','Spikes','Grove','Mud','Spring',...fruits,...powers];
    for(let i=-half;i<half;i++) for(let j=-half;j<half;j++) {
      const key=i+','+j;
      const q={i,j,zone,key,x:(i+.5)*cellSize,y:(j+.5)*cellSize,phase:noise(i,j,seed+2)*5,cool:0};
      const roll=noise(i,j,seed),variety=noise(i,j,seed+1);
      const slot=(((i+half)*span+j+half)*13+zone*7)%(span*span);
      let type=zone?featured[slot]:opening[key];
      if(!type) {
        if(roll<.34) type=inhabitant(zone,variety,noise(i,j,seed+3));
        else if(roll<.405) type=powers[Math.floor(variety*powers.length)];
        else if(roll<.48+zone*.005) type=variety<.46?'Spikes':variety<.79?'Arrows':variety<.89?'Spring':'Mud';
        else if(roll<.65) type='Grove';
        else continue;
      }
      if(type==='clear') continue;
      this.cells.set(key,q);this.place(q,type,variety);
      const extra={i,j,zone,key:key+':pair',pair:true,x:q.x+6,y:q.y+6,phase:noise(i,j,seed+21)*5,cool:0};
      this.cells.set(extra.key,extra);
      const pick=noise(i,j,seed+22),variant=noise(i,j,seed+23);
      let second;
      if(type==='Spikes') {
        second='Treasure';extra.x=q.x;extra.y=q.y;extra.pad=q;
      } else if(type==='Arrows') {
        // Run parallel to the closest boundary so there is room to race.
        q.a=Math.abs(q.x)>Math.abs(q.y)?-Math.sign(q.y)*Math.PI/2:q.x>0?Math.PI:0;
        extra.x=q.x+4.4*Math.cos(q.a);extra.y=q.y+4.4*Math.sin(q.a);
        second='Bolt';extra.pad=q;
      } else if(type==='+5' && rankOf('Runner',zone)) second='Runner';
      else if(pick<.71) second=inhabitant(zone,noise(i,j,seed+24),variant);
      else if(pick<.86) second=powers[Math.floor(variant*powers.length)];
      else second=variant<.35?'Spring':variant<.65?'Mud':'Grove';
      this.place(extra,second,variant);
    }
  }
  place(q,type,variety) {
    q.homeX=q.x;q.homeY=q.y;q.type=type;
    const family=wildlife[type];
    if(family || fruits.includes(type)) {
      q.kind=family?family.kind:0;q.art=type;q.a=variety*tau;
      q.rank=family?rankOf(type,q.zone):1;
      q.value=family?family.values[q.rank-1]:1;
      q.list=this.food;this.stock(q);
    } else {
      q.list=type==='Treasure'||powers.includes(type)?this.items:this.tiles;
      q.list.push(q);
    }
  }
  number(q) {
    const {zone,kind}=q,base=clamp(this.p.level,zone*100+1,(zone+1)*100);
    const roll=noise(q.i,q.j,(q.cycle||0)+(q.pair?36:5));
    const floor=Math.max(1,zone*100);
    if(kind===3) {
      const [min,max]=advantage[Math.floor(zone/2)];
      const gap=min+Math.floor(roll*(max-min+1));
      // The boss takes over on the hundred. Leave a chance to eat this rival first.
      q.n=Math.min((zone+1)*100-1,Math.max(6,base)+gap);
    } else if(!kind || q.art==='Bolt') q.n=Math.max(floor,base-5);
    else if(q.art==='Runner') q.n=Math.max(floor,base-1);
    else {
      const offset=roll<.18?0:roll<.64?-Math.ceil((roll-.18)*16):Math.ceil((roll-.64)*27);
      q.n=clamp(base+offset,floor,(zone+1)*100-1);
      if(!zone && base<8 && !q.cycle) {
        if(q.art==='Hopper') q.n=q.j===0?2:5;
        if(q.art==='beetle' && q.i===0 && q.j===-1) q.n=9;
      }
    }
    q.r=sizeAt(q.n,kind);
  }
  stock(q) {
    q.eaten=false;q.x=q.homeX;q.y=q.homeY;q.cool=q.z=q.surprise=q.wallTurn=q.recoverTurn=0;
    q.hidden=q.unreachable=q.scouted=q.stronger=false;
    const seen=this.p.sightings[q.key];
    if(seen) {
      q.n=seen;q.r=sizeAt(seen,q.kind);q.scouted=true;q.stronger=seen>this.p.level;
    } else this.number(q);
    if(q.kind===3) resetFoe(q);
    else if(q.art==='Bolt') {q.a=q.pad.a;q.running=false;q.gate=0;}
    else if(q.kind) resetPrey(q);
    q.list.push(q);
  }
  consume(q) {
    q.eaten=true;q.ready=this.time+(q.list===this.food?13:32);
    q.cycle=(q.cycle||0)+1;
  }
  populateBody(initial=false) {
    const count=6+Math.floor(30*this.factor), body=this.body;
    if(body.length>count) body.length=count;
    // Wrap a long starting tail inside the island. After cuts it trails back
    // out from the actual stump as the snake moves, never across its head.
    while(body.length<count) {
      const prev=body[body.length-1]||this;
      if(!initial) { body.push({x:prev.x,y:prev.y}); return; }
      const a=this.angle+Math.max(0,body.length-4)*.132;
      const r=this.radius,edge=this.limit-r-.22;
      body.push({x:clamp(prev.x-Math.cos(a)*r*.87,-edge,edge),y:clamp(prev.y-Math.sin(a)*r*.87,-edge,edge)});
    }
  }
  burst(q,color,n=9) {
    for(let i=0;i<n;i++) {
      const a=Math.random()*tau, speed=1+Math.random()*3;
      this.particles.push({x:q.x,y:q.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,color,life:.55});
    }
  }
  dash() {
    if(this.dashWait>0) return;
    this.dashTime=this.p.wins>=5?.39:.32; this.dashWait=this.p.wins>=1?2.5:3; this.event('dash');
  }
  jump() {
    if(this.jumpWait>0) return;
    this.air=.001; this.held=true; this.jumpWait=this.p.wins>=6?3:4; this.event('jump');
  }
  grow(value) {
    const p=this.p, before=p.level;
    p.level=Math.min(this.target,p.level+value); p.best=Math.max(p.best,p.level);
    this.flash=.68;
    if(this.hunter && this.hunter.n<=p.level) this.endHunt();
    this.event('eat',before+value>this.target ? (this.finished?tr('1000 MAX'):tr('Level')+' '+p.level) : mathText('+'+value));
    if(p.level===this.target && !this.finished) { this.startBoss(); this.event('boss',tr(skins[this.stage+1][0])+'!'); }
  }
  // Measure from the actual pickup boundary, not the item's center. A large
  // animal and a berry should both fill the mouth just before contact.
  anticipate(q,d,reach) {
    const gap=d-reach;
    if(gap>=2.2 || this.gape>=1) return;
    const forward=(q.x-this.x)*Math.cos(this.angle)+(q.y-this.y)*Math.sin(this.angle);
    if(forward>0) this.gape=Math.max(this.gape,(1-gap/2.2)*Math.min(1,2*forward/d));
  }
  get jaw() {
    const age=this.time-this.lastBite;
    // Snap shut, briefly press the lips together, then relax.
    if(age<.1) return 1-12*age;
    if(age<.22) return (age-.22)/.6;
    return this.gape;
  }
  count(type) {
    if(this.finished) return;
    const counts=this.p.run.counts;
    counts[type]=(counts[type]||0)+1;
  }
  eat(i) {
    const q=this.food[i], p=this.p;
    this.burst(q,'#fff499'); this.food.splice(i,1); p.snacks++;
    this.count(q.type);
    this.consume(q);
    delete p.sightings[q.key];
    recordBite(this,q.x,q.y);
    const value=q.value,m=p.multi;
    p.multi=1;
    this.grow(value*m);
    if(m>1) this.event('product',m,value);
  }
  pickup(q) {
    const t=q.type;
    this.burst(q,'#7bffff');
    this.count(t);
    if(t==='Treasure') { this.grow(10);return; }
    if(t==='+5') { this.grow(5); return; }
    if(t[0]==='×') {
      this.p.multi=+t[1];
      this.event('power');
    } else {
      const extended=(t==='Shield' && this.p.wins>=4) || (t==='Magnet' && this.p.wins>=7);
      this.effects[t]=duration[t]+(extended?3:0); this.event('power',tr(t)+'!');
    }
  }
  damage(cut,why) {
    if(this.hurt>0 || this.effects.Shield || this.dashTime>0 || this.height>.12) return;
    this.hurt=1.45; const p=this.p;
    this.endHunt();
    this.peaceUntil=this.time+3;
    if(this.boss && !cut && p.stars) { p.stars--;this.round();this.event('lostStar'); }
    const loose=this.boss || this.finished ? 0 : p.level-Math.max(1,this.stage*100);
    const lost=Math.min(loose,25,cut ? Math.ceil(loose*(1-cut/this.body.length)) : Math.max(4,Math.ceil(loose*.18)));
    if(cut) {
      for(let i=cut;i<this.body.length;i++) this.burst(this.body[i],'#d9fc60',3);
      this.body.length=cut;
    } else {
      this.aim=this.angle+=Math.PI*.72;
    }
    p.level-=lost;
    let coins=Math.floor(lost*.55);
    const max=this.limit-.6;
    for(let i=0,n=Math.min(coins,7);i<n;i++) {
      const a=this.angle+(i-(n-1)/2)*.48, d=2.6+Math.random()*1.4, value=Math.ceil(coins/(n-i));
      this.coins.push({x:clamp(this.x+Math.cos(a)*d,-max,max),y:clamp(this.y+Math.sin(a)*d,-max,max),life:p.wins>=8?12:8,value});
      coins-=value;
    }
    this.burst(this,'#ff805a'); this.event('hurt',tr(why)+(lost?'  '+mathText('−'+lost):''));
  }
  startBoss() {
    this.endHunt();
    // Freeze the outgoing field for the victory sweep. Only the boss and
    // answers participate in the battle; no encounter timers keep running.
    this.boss={x:this.x+(this.x>0?-5:5),y:this.y+(this.y>0?-5:5),a:0,t:1,mode:'rest',
      stage:this.stage,tiles:this.tiles,items:this.items,food:this.food};
    this.cells.clear();this.food=[];this.tiles=[];this.items=[];this.coins.length=0;
    this.bonus=null;this.effects={};this.p.multi=1;
    this.round();
  }
  round() {
    const q=question(this.stage,this.p.stars);
    this.challenge=q;
    const lim=this.limit-3.3,x=clamp(this.x+(this.x>0?-3.6:3.6),-lim,lim);
    const y=clamp(this.y+(this.y>0?-3.6:3.6),-lim,lim);
    const left=Math.random()<.5;
    this.answers=[{x:x-2.1,y:y+2.1,n:left?q.answer:q.other},{x:x+2.1,y:y-2.1,n:left?q.other:q.answer}];
  }
  fight(dt) {
    const b=this.boss,p=this.p;
    b.t+=dt;
    if(b.mode==='rest') {
      // Back off during the pause, never while a charge is marked or underway.
      const clear=this.limit-4;
      b.x+=clamp(clamp(b.x,-clear,clear)-b.x,-dt*2,dt*2);
      b.y+=clamp(clamp(b.y,-clear,clear)-b.y,-dt*2,dt*2);
      if(b.t>2.8-this.stage*.1) {
        b.mode='warn'; b.a=Math.atan2(this.y-b.y,this.x-b.x); b.t=0;
        const u=Math.cos(b.a),v=Math.sin(b.a),edge=this.limit-1.8;
        b.remaining=Math.min(13.5,u?(Math.sign(u)*edge-b.x)/u:Infinity,v?(Math.sign(v)*edge-b.y)/v:Infinity);
      }
    } else if(b.mode==='warn' && b.t>1.55-this.stage*.055) {
      b.mode='charge'; b.t=0;
    } else if(b.mode==='charge') {
      const step=Math.min(dt*10,b.remaining);
      b.x+=Math.cos(b.a)*step; b.y+=Math.sin(b.a)*step; b.remaining-=step;
      if(distance(b,this)<chargeRadius) this.damage(0,'Dodge the charge!');
      if(b.remaining<=0) {b.t=0; b.mode='rest';}
    }
    for(const q of this.answers) {
      if(q.wrong) continue;
      const d=distance(q,this);
      if(d>=1.36) {this.anticipate(q,d,1.36);continue;}
      if(q.n!==this.challenge.answer) {
        p.run.misses++;q.wrong=true; this.event('miss','Try the other one!'); return;
      }
      this.lastBite=this.time;
      p.run.correct++;
      p.stars++; this.burst(q,'#fff245',25); this.burst(b,'#ffca2c',18);
      if(p.stars<3) { this.round(); this.event('star'); return; }
      p.stars=0;p.wins++;this.boss=this.challenge=this.answers=null;
      p.sightings={};p.bonusSpawned=this.finished;
      this.hurt=2;this.peaceUntil=this.time+3;
      this.meal=this.previousMeal=this.product=null;
      this.dashTime=this.air=this.height=0;this.held=false;
      this.populateArena();
      this.newUnlock=p.wins>p.unlocked;
      p.unlocked=Math.max(p.unlocked,p.wins);
      this.checkpoint();
      this.event('win',p.wins,b); return;
    }
  }
  endHunt() { endHunt(this); }
  flee(q,d,dt) {
    if(q.surprise>0) {q.surprise=Math.max(0,q.surprise-dt);return;}
    if(d<4.8) preyWalk(q,Math.atan2(q.y-this.y,q.x-this.x),this.pace*.77*dt);
  }
  drift(q,dt) {
    if(!q.stronger && q.art!=='Bolt') resetPrey(q);
    const dx=q.homeX-q.x,dy=q.homeY-q.y;
    const a=dx*dx+dy*dy>1.5?Math.atan2(dy,dx):q.a+dt*Math.sin(this.time+q.phase);
    preyWalk(q,a,dt*.6);
  }
  updateBonus(dt) {
    const stage=this.stage,threshold=stage*100+50;
    if(!this.p.bonusSpawned && this.p.level>=threshold && !this.finished && !this.boss) {
      this.p.bonusSpawned=true;
      const pick=noise(Math.floor(this.p.id)%997,stage,331),index=Math.floor(pick*bonusCreatures.length);
      const creature=bonusCreatures[index];
      const distance=13+noise(stage,Math.floor(this.p.id)%991,347)*4;
      const q={x:this.x,y:this.y,
        homeX:this.x,homeY:this.y,zone:stage,art:'Bonus',kind:1,type:creature.name,
        bonus:true,bonusName:creature.name,creature:index,treats:creature.treats,n:this.p.level,
        r:sizeAt(this.p.level,1),phase:pick*tau,age:0,dropTime:0,drops:0,
        mode:'arrive',scouted:true,hidden:false,unreachable:false,z:0};
      q.a=preyLane(q,noise(stage,Math.floor(this.p.id)%991,339)*tau,distance);
      q.x+=Math.cos(q.a)*distance;q.y+=Math.sin(q.a)*distance;
      q.list=this.food;this.food.push(q);this.bonus=q;
    }
    const q=this.bonus;
    if(!q) return;
    q.age+=dt;q.dropTime+=dt;
    const dx=this.x-q.x,dy=this.y-q.y,d=Math.hypot(dx,dy);
    const toward=Math.atan2(dy,dx);
    const rank=this.stage/9,erratic=rank*1.05;
    const wobble=Math.sin(q.age*(1.1+rank*3)+q.phase)*erratic+
      Math.sin(q.age*(.43+rank*2)+q.phase*1.7)*erratic*.65;
    if(q.mode==='arrive' && d<5.4) {q.mode='escape';q.dropTime=0;}
    if(q.mode==='escape' && d>20) q.mode='depart';
    if(q.mode==='depart') {
      const fly=this.stage>=8,burrow=this.stage>=3&&this.stage<7;
      preyWalk(q,Math.atan2(-dy,-dx)+wobble,this.pace*dt);
      q.z=fly?1.5+.45*Math.sin(q.age*5):burrow?-.25:0;
      if(d>25 || q.age>48) {this.food.splice(this.food.indexOf(q),1);this.bonus=null;return;}
    } else {
      const heading=q.mode==='arrive'?toward+wobble*.28:toward+Math.PI+wobble;
      const fly=this.stage>=8,burrow=this.stage>=3&&this.stage<7;
      q.z=fly?1.05+.28*Math.sin(q.age*5):burrow&&q.mode==='arrive'?.25*Math.sin(q.age*4):0;
      const speed=this.pace*(q.mode==='arrive'?1.05:1.22)*(1+rank*.38);
      preyWalk(q,heading,speed*dt);
      if(q.mode==='escape' && q.dropTime>=3 && q.drops<10) {
        q.dropTime%=3;q.drops++;
        const type=q.treats[Math.floor(noise(q.drops,this.stage,Math.floor(this.p.id)%997)*q.treats.length)];
        const art=type==='carrot'?'carrot':type==='rainbow'?'rainbow':type==='Apropo'?'apropo':type==='Bisli'?'bisli':type==='Bamba'?'bamba':'bonusSnack';
        const food={x:q.x,y:q.y,z:0,homeX:q.x,homeY:q.y,zone:this.stage,art,type,
          kind:0,n:this.p.level,r:sizeAt(this.p.level,0),value:5,a:0,phase:q.phase,
          scouted:true,bonusFood:true,hidden:false,unreachable:false};
        food.list=this.food;this.food.push(food);
      }
      if(q.drops>=10) q.mode='depart';
    }
  }
  field(dt,speed=this.speed) {
    const p=this.p,r=this.radius;
    this.updateBonus(dt);
    if(Math.floor(this.time*2)!==this.respawnTick) {
      this.respawnTick=Math.floor(this.time*2);
      for(const q of this.cells.values()) if(q.eaten && q.ready<this.time && Math.hypot(q.homeX-this.x,q.homeY-this.y)>9) {
        if(q.list===this.food) this.stock(q);
        else {q.eaten=false;this.items.push(q);}
      }
    }
    for(const q of this.tiles) {
      q.cool-=dt;const d=distance(q,this);
      if(q.type==='Grove') {
        if(d<r+.57 && this.height<1.1 && q.cool<=0) {
          const a=Math.atan2(this.y-q.y,this.x-q.x);
          this.aim=this.angle=a;this.tailGrace=.8;q.cool=.65;
          this.burst(q,'#eaff77',5);
        }
        continue;
      }
      if(d>r+.43) continue;
      if(q.type==='Spikes' && spike(this.time+q.phase)>.45) this.damage(0,'Spikes!');
      if(this.height>.1 || q.cool>0) continue;
      if(q.type==='Arrows') { this.effects.Speed=Math.max(this.effects.Speed||0,3.2);q.cool=3.5;this.event('power','Whoosh!'); }
      if(q.type==='Mud') this.effects.Slow=.7;
      if(q.type==='Spring') {this.jumpWait=0;this.jump();this.held=false;q.cool=2;}
    }
    for(let i=this.items.length-1;i>=0;i--) {
      const q=this.items[i];
      if(this.height>=1 || q.pad && (this.height>.1 || spike(this.time+q.pad.phase)>0)) continue;
      const d=distance(q,this),reach=r+.29;
      if(d>=reach) {this.anticipate(q,d,reach);continue;}
      this.lastBite=this.time;
      this.items.splice(i,1);this.consume(q);this.pickup(q);if(this.boss) return;
    }
    for(let i=this.food.length-1;i>=0;i--) {
      const q=this.food[i];
      const dx=q.x-this.x,dy=q.y-this.y,d2=dx*dx+dy*dy;
      if(q.bonus) {
        if(d2<(r*.78+q.r*.72)**2) {
          this.food.splice(i,1);this.bonus=null;
        }
        continue;
      }
      if(!q.scouted && (d2<225 || this.view && this.view.visible(q.x,q.y,3.5))) {
        this.number(q);
        q.scouted=true;q.stronger=q.n>p.level;
        if(q.kind && q.key) p.sightings[q.key]=q.n;
      }
      // Finish a committed flight even if the snake turns away. A circuit
      // must not freeze at its far edge while its near edge is in reach.
      if(d2>225 && q!==this.hunter && !(q.art==='Glowbug' && d2<27*27) &&
         !(q.art==='Kite' && (q.mode==='glide'||q.mode==='land'))) continue;
      const safe=q.n<=p.level,d=Math.sqrt(d2);
      if(q.kind===3 && safe && q.stronger) {
        if(this.hunter===q) this.endHunt();
        q.surprise=.85;
        q.a=Math.atan2(q.y-this.y,q.x-this.x);
      }
      if(!safe && q.kind===3) hunt(this,q,d,dt);
      else if(!safe && q.kind) this.drift(q,dt);
      else if(safe && this.effects.Magnet && !q.hidden && !q.unreachable && d<this.magnetRange && d>.2) {
        const pull=Math.min(1,dt*(p.wins>=9?12:8)/d);
        q.x-=dx*pull;q.y-=dy*pull;
      } else if(q.art==='Bolt') runBolt(this,q,d,dt);
      else if(safe && q.kind===3) this.flee(q,d,dt);
      else if(q.kind) movePrey(this,q,d,dt,speed);
      q.stronger=!safe;
      const glideCatch=q.art==='Kite' && q.unreachable && Math.abs(this.height-q.z)<.65;
      if(q.hidden || !glideCatch && (q.unreachable || this.height>=.9)) continue;
      // Use the final position: a landing, launch or magnet can move the target.
      const reach=r*.78+q.r*.72,after=distance(q,this);
      if(after<reach) {
        if(safe) {this.lastBite=this.time;this.eat(i);}
        else this.damage(0,mathText(q.n+' > '+p.level));
      } else if(safe) this.anticipate(q,after,reach);
      if(this.boss) return;
    }
    for(let i=this.coins.length-1;i>=0;i--) {
      const q=this.coins[i]; q.life-=dt;
      const d=distance(q,this);
      if(d<r+.46) {
        this.lastBite=this.time;
        this.coins.splice(i,1); p.rescued+=q.value;p.run.rescued+=q.value;
        this.grow(q.value); if(this.boss) return;
      } else if(q.life<=0) this.coins.splice(i,1);
      else {
        this.anticipate(q,d,r+.46);
        if(this.effects.Magnet && d<this.magnetRange) { q.x+=(this.x-q.x)*dt*4; q.y+=(this.y-q.y)*dt*4; }
      }
    }
  }
  tick(dt) {
    this.time+=dt; this.hurt-=dt; this.flash-=dt; this.tailGrace-=dt;
    for(let i=this.particles.length-1;i>=0;i--) {
      const q=this.particles[i]; q.life-=dt; q.x+=q.vx*dt; q.y+=q.vy*dt;
      if(q.life<=0) this.particles.splice(i,1);
    }
    for(const k in this.effects) if((this.effects[k]-=dt)<=0) delete this.effects[k];
    this.dashTime-=dt; this.dashWait-=dt; this.jumpWait-=dt;
    if(this.air) {
      this.air+=dt;
      if(this.air<.34) this.height=Math.sin(this.air/.34*Math.PI/2)*1.8;
      else if(this.held && this.air<(this.p.wins>=2?2.45:1.85)) this.height=1.8-(this.air-.34)*.5;
      else if((this.height-=dt*5)<=0) { this.air=this.height=0; this.burst(this,'#fff5c8'); }
    }
    const diff=this.aim-this.angle, turn=dt*(this.effects.Speed?8:6.3);
    const steering=clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-turn,turn);
    const requested=this.angle+steering,r=this.radius+.22,banking=this.wallTurn;
    this.angle=wallHeading(this,requested,r,true);
    if(this.angle!==requested) {
      this.aim=this.angle;
      if(!banking) this.tailGrace=.95;
    }
    const speed=this.speed,step=dt*speed,edge=this.limit-r;
    this.x=clamp(this.x+Math.cos(this.angle)*step,-edge,edge);
    this.y=clamp(this.y+Math.sin(this.angle)*step,-edge,edge);
    this.level+=(this.p.level-this.level)*Math.min(1,dt*4);
    if(Math.abs(this.p.level-this.level)<.01) this.level=this.p.level;
    if(this.hurt<.6) this.populateBody();
    let prev=this;
    for(let i=0;i<this.body.length;i++) {
      const q=this.body[i], d=distance(prev,q), gap=this.radius*.87;
      if(d>gap) { q.x=prev.x+(q.x-prev.x)*gap/d; q.y=prev.y+(q.y-prev.y)*gap/d; }
      if(i>=5 && this.tailGrace<=0 && distance(this,q)<this.radius*1.38) this.damage(i,'Tail cut!');
      prev=q;
    }
    this.gape=0;
    if(this.boss) this.fight(dt);
    else {
      recordTrail(this,dt,steering);
      this.field(dt,speed);
    }
  }
}
