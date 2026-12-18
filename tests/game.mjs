import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './foes.mjs';

const code=['words','game','prey','foes'].map(name=>readFileSync(new URL(`../web/${name}.js`,import.meta.url),'utf8')).join('\n');
const {Adventure,newPlayer,freshRun,finishRun,spike,skins,sizeAt,screenAngle,cellSize,restoreLayout,askBoss,habitats,cheers,victoryCheers,translate,productText}=runInNewContext(`
  let seed=123;
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
  ${code}
  function askBoss(lang,stage,round=0) {
    language=lang;
    const q=question(stage,round);
    return {display:bossPrompt(q),clip:q.clip};
  }
  ;({Adventure,newPlayer,freshRun,finishRun,spike,skins,sizeAt,screenAngle,cellSize,restoreLayout,askBoss,habitats,cheers,victoryCheers,productText,
    translate(lang,text) { language=lang;return tr(text); }})
`);
const events=[];
const track=(...e)=>events.push(e);
function arena(level=1,zone=0) {
  const p=newPlayer('Player','fox'); p.level=level;p.wins=zone;
  if(zone) p.pos={x:-10,y:-20,angle:0};
  const g=new Adventure(p,track);
  g.cells.clear();
  g.food.length=g.items.length=g.tiles.length=0;g.hurt=0;
  return g;
}
function advance(g,frames) { for(let i=0;i<frames;i++) g.tick(1/60); }
function creature(g,id,n,x=0,y=0) {
  const q={i:0,j:0,x:g.x+x,y:g.y+y,zone:g.stage,phase:0};
  g.place(q,id,0);
  q.n=n;q.scouted=true;q.stronger=n>g.p.level;q.r=sizeAt(n,q.kind);
  return q;
}
function food(g,n,kind=0,offset=0) {
  g.food.length=0;
  return creature(g,['apple','beetle','Hopper','snake'][kind],n,offset);
}
const player=newPlayer('Kid','panda');
let game=new Adventure(player,track);
const firstRadius=game.radius,firstCount=game.body.length;
advance(game,52);
assert.equal(player.level,2,'one introductory bite, not an automatic chain');
game.grow(9);advance(game,12);
assert.ok(game.radius>firstRadius && game.body.length>firstCount);
for(const [kind,value] of [1,3,5,9].entries()) {
  const g=arena(30); food(g,30,kind);g.field(1/60); assert.equal(g.p.level,30+value,'equal is safe');
}
{
  const g=arena();
  food(g,1,0,3);
  assert.equal(g.jaw,0);
  advance(g,12);const far=g.jaw;
  advance(g,12);const near=g.jaw;
  advance(g,12);
  assert.ok(far>0 && near>far && g.jaw>near && g.jaw<1,'jaw opens progressively on approach');
  advance(g,2);assert.equal(g.p.snacks,1);assert.ok(g.jaw>.75);
  advance(g,6);assert.ok(g.jaw<0,'chomp closes past the resting smile');
  advance(g,9);assert.equal(g.jaw,0,'jaw relaxes');
  for(const [n,offset] of [[2,1.5],[1,-1.5]]) {
    const a=arena();food(a,n,0,offset);advance(a,1);
    assert.equal(a.jaw,0,'ignore larger targets and food behind the head');
  }
  const power=arena();
  power.items.push({type:'Shield',x:power.x+1.5,y:power.y});
  advance(power,1);assert.ok(power.jaw>0);
  advance(power,17);assert.ok(power.effects.Shield>0 && power.jaw<0);
}
for(const m of [2,3]) {
  const g=arena(10);g.pickup({type:'×'+m});food(g,9,2);g.field(.01);assert.equal(g.p.level,10+5*m);assert.equal(g.p.multi,1);
}
for(const [first,last] of [[2,3],[3,2],[3,3],[2,2]]) {
  const g=arena(950,9);
  g.pickup({type:'×'+first});g.pickup({type:'×'+last});
  creature(g,'Runner',949);g.eat(0);
  assert.deepEqual(events.at(-1),['product',last,12]);
  assert.equal(g.p.level,950+12*last);
  assert.equal(g.p.multi,1);
  creature(g,'berry',949);g.eat(0);
  assert.equal(g.p.level,951+12*last);
  assert.equal(g.p.run.counts.Runner,1);
  assert.equal(g.p.run.counts['×'+last],first===last?2:1);
}
{
  const g=arena(99);
  g.pickup({type:'×2'});food(g,91);g.eat(0);
  assert.equal(g.p.level,100);assert.ok(g.boss);
  assert.deepEqual(events.at(-1),['product',2,1]);
}
{
  const g=arena(70);food(g,90);g.field(.01);assert.ok(g.p.level<70 && !g.p.snacks);
  const lost=70-g.p.level,total=g.coins.reduce((s,q)=>s+q.value,0);
  assert.ok(total>0 && total<lost);g.food=[];
  while(g.coins.length) { const {x,y}=g.coins[0];g.x=x;g.y=y;g.field(.01); }
  assert.equal(g.p.level,70-lost+total);
  food(g,1,0,3);g.field(.01);assert.equal(g.food[0].n,1,'nearby numbers stay stable');
}
{
  const g=arena(99);
  for(let i=1;i<6;i++) Object.assign(g.body[i],{x:g.x,y:g.y});
  advance(g,1);assert.equal(g.body.length,5);assert.equal(g.p.level,74);
  assert.ok(g.coins.reduce((sum,q)=>sum+q.value,0)<25);
  advance(g,500);assert.equal(g.coins.length,0);
}
{
  const g=arena(74);g.x=g.limit-g.radius-.23;g.angle=g.aim=0;
  for(let i=0;i<g.body.length;i++) Object.assign(g.body[i],{x:g.x-(i+1)*g.radius*.87,y:g.y});
  advance(g,85);assert.ok(g.x<g.limit-1);assert.equal(g.p.level,74,'wall deflection avoids a forced self-cut');
}
{
  // Keep pushing outward, even as the runner moves. Tiny alternating changes
  // in bearing must not make it change its mind about which way to bank.
  for(const [sx,sy] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]) {
    for(const id of ['Runner','Ram','Bonus']) {
      const g=arena(50),a=Math.atan2(sy,sx);
      if(id==='Bonus') g.updateBonus(.01);
      const q=id==='Bonus'?g.bonus:creature(g,id,45);
      if(q.bonus) q.mode='escape';
      const edge=g.limit-q.r;
      q.x=sx*edge;q.y=sy*edge;
      const x=q.x,y=q.y;
      for(let i=0;i<90;i++) {
        const angle=a+(i%2?.015:-.015);
        g.x=q.x-3*Math.cos(angle);g.y=q.y-3*Math.sin(angle);g.angle=angle;
        const before=q.a;
        g.field(1/60);
        assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y))<=edge,`${id} stays inside the wall`);
        if(i) assert.ok(Math.cos(q.a-before)>.8,`${id} holds its turn at ${sx},${sy} frame ${i}`);
      }
      assert.ok(Math.hypot(q.x-x,q.y-y)>3,`${id} keeps moving out of a corner`);
    }
  }
}
{
  const g=arena(50),q=creature(g,'Runner',45);
  q.x=g.limit-q.r-2;q.y=0;g.x=q.x-3;g.y=0;
  g.field(1/60);
  assert.ok(q.x>g.limit-q.r-2 && Math.abs(q.y)>.01,'banks before reaching the wall');
}
{
  const g=arena(50),q=creature(g,'Runner',45);
  q.x=g.limit-q.r;q.y=q.x-3;
  for(let i=0;i<180;i++) {
    const a=Math.PI/9+(i%2?.018:-.018),before=q.a;
    g.x=q.x-3*Math.cos(a);g.y=q.y-3*Math.sin(a);g.angle=a;
    g.field(1/60);
    if(i) assert.ok(Math.cos(q.a-before)>.8,'a glancing approach curves back without reversing on exit');
  }
}
{
  const g=arena(100),b=g.boss;
  g.x=g.y=g.limit-1.1;b.x=b.y=g.limit-6;b.t=3;
  g.fight(1/60);
  const x=b.x+b.remaining*Math.cos(b.a),y=b.y+b.remaining*Math.sin(b.a);
  g.x=g.y=0;
  for(let i=0;i<180 && b.mode!=='rest';i++) g.fight(1/60);
  assert.ok(Math.hypot(b.x-x,b.y-y)<.001 && x<g.limit-1 && y<g.limit-1,'charge stops at the advertised point inside the corner');
  g.fight(.1);
  assert.ok(b.x<x && b.y<y,'boss backs clear before the next warning');
}
{
  const g=arena(15);g.pickup({type:'Shield'});g.damage(0,'hit');assert.equal(g.p.level,15);
  advance(g,550);g.damage(0,'hit');assert.ok(g.p.level<15,'shield expires');
  const m=arena(10);m.pickup({type:'Magnet'});food(m,8,0,3);m.field(.05);assert.ok(m.food[0].x<m.x+3);
  food(m,11,0,3);m.field(.05);assert.equal(m.food[0].x,m.x+3);
  const b=arena(10); b.tiles=[{type:'Arrows',phase:0,x:b.x,y:b.y,cool:0}];b.field(.01);assert.ok(b.effects.Speed>0);
  b.pickup({type:'Speed'});assert.ok(b.effects.Speed>2);
  assert.equal(spike(2.9),0);assert.equal(spike(3.7),1);assert.equal(spike(5),0);
  const s=arena(50);s.tiles=[{type:'Spikes',phase:3.8,x:s.x,y:s.y,cool:0}];s.field(.01);assert.ok(s.p.level<50);
  const d=arena(10),start=d.x;d.dash();advance(d,15);assert.ok(d.x-start>3);d.damage(0,'hit');assert.equal(d.p.level,10);
  const j=arena(20);j.jump();advance(j,60);assert.ok(j.height>1);j.damage(0,'hit');assert.equal(j.p.level,20);
  j.held=false;advance(j,20);assert.equal(j.height,0);
  const k=arena(20);k.jump();advance(k,150);assert.equal(k.height,0,'holding cannot glide forever');
}
{
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1],[1,-1]]) {
    const a=screenAngle(dx,dy),u=Math.cos(a),v=Math.sin(a);
    const sx=u-v,sy=(u+v)/Math.sqrt(3);
    assert.ok(Math.abs(sx*dy-sy*dx)<1e-6 && sx*dx+sy*dy>0,'steer in screen direction');
  }
  for(let kind=0;kind<4;kind++) {
    for(const n of [1,45,230,850]) assert.ok(sizeAt(n,kind)<sizeAt(n+50,kind));
  }
  const rival=arena(12);rival.time=5;
  const prey=food(rival,39,2,3);
  for(let j=0;j<120;j++) rival.field(1/60);
  assert.equal(rival.p.level,12,'oversized prey no longer ambush the player');
  assert.ok(prey.n>rival.p.level);
  const idle=new Adventure(newPlayer('Drift','fox'),track);
  const objects=[...idle.food,...idle.items,...idle.tiles];
  assert.equal(objects.length,52,'twice as many encounters without shrinking the zone');
  assert.equal(idle.limit,60);
  for(const q of objects) assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y))<idle.limit);
  advance(idle,30*60);
  assert.ok(idle.p.best<25,'hands off is not a winning strategy');
}
{
  const vault=(phase,height=0)=>{
    const g=new Adventure(newPlayer('Gold','fox'),track);
    const bonus=g.items.find(q=>q.type==='Treasure' && q.zone===0);
    g.x=bonus.x;g.y=bonus.y;g.height=height;g.p.level=30;
    bonus.pad.phase=phase;
    g.field(.01);g.field(.01);return g;
  };
  assert.equal(vault(1).p.level,40,'safe crossing awards the treasure once');
  assert.equal(vault(3.9).p.level,24,'raised spikes damage instead of paying out');
  assert.equal(vault(1,1.2).p.level,30,'cannot collect treasure from the air');
  assert.equal(vault(3.9,1.2).p.level,30,'can jump over raised spikes');
}
{
  for(const boost of [true,false]) {
    const g=new Adventure(newPlayer('Runner','fox'),track);
    const q=g.food.find(q=>q.art==='Bolt' && q.zone===0),pad=q.pad;
    g.x=pad.x;g.y=pad.y;g.angle=g.aim=pad.a;
    g.body.length=0;g.populateBody(true);
    if(!boost) pad.cool=5;
    advance(g,35);
    assert.ok(Math.hypot(q.x-q.homeX,q.y-q.homeY)>1,'bunny sprints away');
    advance(g,85);
    assert.equal(g.p.level,boost?13:1,'catch needs a good burst of speed');
  }
}
{
  for(const boost of ['normal','sprint','arrows','mud']) {
    const g=arena(25);
    g.place({i:0,j:0,x:g.x+4,y:g.y,zone:0},'Runner',0);
    const bird=g.food[0];
    if(boost==='sprint') g.dash();
    if(boost==='arrows') g.effects.Speed=3.2;
    if(boost==='mud') g.effects.Slow=.7;
    for(let i=0;i<204;i++) {
      advance(g,1);
      assert.ok(Math.abs(bird.x-g.x-4)<1e-8,boost+' keeps exactly the same lead');
    }
    advance(g,9);assert.ok(bird.tired>0);
    const restX=bird.x;
    advance(g,12);assert.equal(bird.x,restX,'winded prey stops');
    advance(g,55);assert.equal(g.p.level,35,'sustained chase earns a catch');
  }
  const g=arena(15);
  g.place({i:0,j:0,x:g.x+4,y:g.y,zone:0},'Runner',0);
  advance(g,100);const bird=g.food[0];
  g.angle=g.aim=Math.PI;g.tailGrace=3;advance(g,100);
  assert.equal(bird.effort,0);assert.ok(!bird.tired,'abandoned chases do not exhaust the bird');
}
{
  const lines=new Map(readFileSync(new URL('../tools/voices.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).map(row=>{
    const [key,en,he]=row.split('\t');
    assert.ok(en && he,`Incomplete narration for ${key}`);
    return [key,{en,he}];
  }));
  const clips=new Set();
  for(let stage=0;stage<10;stage++) for(let round=0;round<3;round++) {
    const {clip,display}=askBoss('en',stage,round);
    clips.add(clip);
    assert.equal(askBoss('he',stage,round).clip,clip);
    if(display.includes('=')) {
      const [,n,op,m]=display.match(/(\d+) ([+×]) (\d+)/);
      assert.equal(clip,`${n}-${op==='+'?'plus':'times'}-${m}`);
    }
  }
  for(const [clip,caption] of cheers) {
    for(const lang of ['he','en']) assert.equal(lines.get(clip)[lang],translate(lang,caption));
    clips.add(clip);
  }
  for(const clip of victoryCheers) clips.add(clip);
  for(const m of [2,3]) for(let n=1;n<=12;n++) clips.add(`${m}-times-${n}`);
  for(const lang of ['he','en']) {
    translate(lang,'Level');
    assert.equal(productText(2,12),lang==='he'?'2 כפול 12 שווה 24':'2 times 12 equals 24');
  }
  assert.deepEqual(clips,new Set(lines.keys()));
  assert.equal(lines.get(askBoss('en',0).clip).en,'Eat the smaller number!');
  assert.equal(lines.get(askBoss('he',1).clip).he,'אכלו את המספר הגדול!');
  assert.equal(askBoss('he',2).display,'מצאו את 15');
  assert.equal(lines.get(askBoss('he',2).clip).he,'מצאו את חמש עשרה!');
  assert.equal(lines.get(askBoss('he',3).clip).he,'כמה זה עשרים ועוד חמש?');
  assert.equal(lines.get(askBoss('en',4).clip).en,'What is twenty-five times two?');
  assert.equal(lines.get(askBoss('he',7).clip).he,'כמה זה ארבעים כפול שלוש?');
  assert.equal(askBoss('he',7).display,'\u206640 × 3 = ?\u2069');
  assert.equal(lines.get(askBoss('en',9,2).clip).en,'What is sixty times three?');
}
{
  function encounter() {
    const g=arena(20);g.time=4;food(g,28,3,-4);
    g.field(.01);
    assert.equal(g.hunter,g.food[0]);return g;
  }
  const g=encounter(),q=g.hunter;
  assert.ok(q.alert>0);const x=q.x;
  for(let i=0;i<60;i++) g.field(1/60);
  assert.equal(q.x,x,'warn before moving');
  for(let i=0;i<40;i++) g.field(1/60);
  assert.ok(q.x>x,'approaches the player');
  g.grow(8);g.field(.01);assert.equal(g.hunter,null,'matching the number ends the chase');
  const escape=encounter();advance(escape,135);
  assert.equal(escape.p.level,20);assert.equal(escape.hunter,null,'escape at ordinary speed');
  const guard=encounter();guard.pickup({type:'Shield'});guard.field(.01);
  assert.equal(guard.hunter,null);
  const tree=encounter();
  tree.tiles=[{type:'Grove',x:tree.x-2,y:tree.y,cool:0}];
  for(let i=0;i<130;i++) tree.field(1/60);
  assert.equal(tree.hunter,null,'a tree interrupts pursuit');
  const late=arena(325,3);late.time=5;
  const h=food(late,330,3,-4);
  for(let i=0;i<420 && !(h.wind>0);i++) {
    late.field(1/60);
    // Kite in a circle to stay near its territory until it commits.
    const a=i*.025;late.x=h.x+4*Math.cos(a);late.y=h.y+4*Math.sin(a);
  }
  assert.ok(h.wind>0,'late hunters warn before lunging');
  const aim=h.a;
  late.x=h.x-4*Math.sin(aim);late.y=h.y+4*Math.cos(aim);
  for(let i=0;i<115;i++) late.field(1/60);
  assert.equal(late.hunter,null);assert.equal(late.p.level,325,'sidestepping evades the committed lunge');
  const hit=encounter();
  for(let i=0;i<165;i++) hit.field(1/60);
  assert.ok(hit.p.level<20 && !hit.hunter,'hunter can bite but stops after a hit');
}
{
  const g=arena(434,4);g.time=4;
  const clock=creature(g,'Clock',441,-4);
  g.field(.01);assert.equal(g.hunter,clock);
  const glow=creature(g,'Glowbug',431,0);
  assert.equal(glow.value,6);
  g.field(.01);
  assert.equal(g.p.level,440);assert.equal(clock.n,441);
  creature(g,'berry',433);
  g.field(.01);assert.equal(g.hunter,null);
  assert.equal(g.p.level,441);
  g.field(.01);assert.ok(clock.surprise>0,'equal rival is startled');
  g.x=clock.x;g.y=clock.y;g.field(.01);
  assert.equal(g.p.level,451,'catch the former predator for its own payout');
}
{
  const g=new Adventure(newPlayer('Scout','frog'),track);
  const ram=g.food.find(q=>q.art==='Ram' && q.zone===g.stage);
  g.p.level=31;g.x=ram.x-5;g.y=ram.y;g.field(.01);
  assert.ok(ram.n>31 && ram.n<=34);
  g.grow(7);g.checkpoint();
  const resume=new Adventure(JSON.parse(JSON.stringify(g.p)),track);
  const familiar=resume.cells.get(ram.key);
  assert.equal(familiar.n,ram.n,'reopening does not strengthen a spotted foe');
  resume.x=familiar.x;resume.y=familiar.y;resume.field(.01);
  assert.ok(familiar.eaten,'the stronger player can return for the catch');
  assert.equal(resume.p.sightings[ram.key],undefined);
}
{
  // The single arena must contain the entire guide roster for its stage.
  for(let zone=0;zone<10;zone++) {
    const p=newPlayer('Tracker','frog');p.wins=zone;p.level=zone*100+35;
    const g=new Adventure(p,track),found=new Set(),roster=habitats[zone];
    assert.equal(g.limit,60);
    for(const q of g.cells.values()) {
      assert.equal(q.zone,zone);
      assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y))+(q.r||0)<g.limit);
      if(!q.kind) continue;
      found.add(q.art);
      assert.ok(q.value>=3 && q.value<=12 && q.n<g.target);
      if(q.art==='Bolt') assert.equal(q.pad.type,'Arrows');
      if(q.kind===3) assert.ok(q.n>p.level && q.n<=p.level+12);
    }
    assert.ok(roster.wild.length>=2 && roster.wild.length<=5);
    assert.deepEqual([...roster.prey],[...roster.wild,'Bolt']);
    assert.equal(roster.foes.length,3);
    assert.deepEqual([...found].sort(),[...roster.prey,...roster.foes].sort(),'zone '+(zone+1));
  }
}
{
  const g=arena(35);g.time=4;
  const ram=creature(g,'Ram',38,0,4),crab=creature(g,'Crab',39,0,-4);
  g.field(.01);
  const attacker=g.hunter,bystander=attacker===ram?crab:ram;
  assert.ok(attacker && attacker.alert>=1.2);
  const x=bystander.x,y=bystander.y;
  for(let i=0;i<60;i++) g.field(1/60);
  assert.equal(g.hunter,attacker);
  assert.ok(!bystander.alert && bystander.x===x && bystander.y===y,'no overlapping attacks');
  g.pickup({type:'Shield'});g.field(.01);assert.equal(g.hunter,null);
}
{
  const g=arena(955,9);
  g.pickup({type:'×3'});
  const bird=creature(g,'Runner',954,4);
  assert.equal(bird.rank,5);
  for(let t=0;t<200 && !bird.tired && !bird.eaten;t++) {
    g.aim=Math.atan2(bird.y-g.y,bird.x-g.x);
    g.tick(1/60);
  }
  assert.ok(bird.tired>0 || bird.eaten,'drafting a royal bird beats the usual fatigue time');
  for(let t=0;t<100 && !bird.eaten;t++) {
    g.aim=Math.atan2(bird.y-g.y,bird.x-g.x);
    g.tick(1/60);
  }
  assert.equal(g.p.level,991,'a triple on the royal catch awards 36');
  assert.equal(g.p.multi,1);
}
{
  const g=arena(150,1);
  const bubble=creature(g,'Bubble',150,5);
  g.field(.01);
  assert.ok(bubble.hidden);
  g.pickup({type:'Magnet'});g.x=bubble.x;g.y=bubble.y;g.field(.01);
  assert.equal(g.p.snacks,0,'a submerged animal is out of reach');
  for(let i=0;i<100 && bubble.hidden;i++) g.field(1/60);
  assert.equal(g.p.snacks,1,'magnet can catch it after it surfaces');
}
{
  const g=arena(350,3);
  const mouse=creature(g,'Peek',350,5);
  g.field(.01);assert.ok(mouse.hidden,'approaching head-on scares the mouse');
  g.angle=Math.PI/2;
  for(let i=0;i<35;i++) g.field(1/60);
  g.angle=0;advance(g,68);
  assert.ok(mouse.eaten,'a mouse stays out long enough to turn back');
}
{
  const g=arena(450,4);
  const mink=creature(g,'Mirror',450,0,4.1);
  advance(g,15);
  const before=mink.y;
  g.aim=Math.PI/2;advance(g,12);
  assert.ok(mink.y<before && g.y>before-4.1,'turning toward the seam brings both animals closer');
  advance(g,24);
  assert.ok(mink.eaten);
}
{
  const g=arena(950,9);
  const gecko=creature(g,'Hitch',950,0,3);
  advance(g,80);
  assert.ok(gecko.signal,'steady steering earns a ride');
  g.aim=gecko.signal*.65;
  advance(g,20);
  assert.ok(gecko.signal*g.aim<0 && !gecko.eaten,'final gecko asks for the opposite turn');
  g.aim=0;advance(g,75);
  assert.ok(gecko.eaten,'S-turn spills the gecko into reach');
}
{
  let previous=0;
  for(let zone=3;zone<=6;zone++) {
    const g=arena(zone*100+50,zone),q=creature(g,'Glowbug',g.p.level,10);
    for(let i=0;i<90 && q.mode!=='loop';i++) g.field(1/60);
    assert.equal(q.mode,'loop');
    let length=0,frames=0,crossings=0,side=0,straight=0;
    do {
      const x=q.x,y=q.y;
      g.field(1/60);frames++;
      length+=Math.hypot(x-q.x,y-q.y);
      if(Math.abs(q.y-q.hubY)>.05) {
        const next=Math.sign(q.y-q.hubY);
        if(side && next!==side) crossings++;
        side=next;
      } else if(q.x<x) straight+=x-q.x;
      assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y))+q.r<=g.limit);
    } while(q.gate!==0 && frames<600);
    assert.ok(frames<600,'repeats its track');
    const speed=60*length/frames;
    assert.ok(speed>g.pace && speed>previous);previous=speed;
    assert.equal(crossings,[2,3,7,5][zone-3]);
    if(zone===6) {
      for(let i=0;i<90 && q.gate===0;i++) {
        const x=q.x;g.field(1/60);
        if(q.gate===0) {assert.ok(Math.abs(q.y-q.hubY)<.001);straight+=x-q.x;}
      }
      assert.ok(straight>11,'slalom has a straight return leg');
    }
    g.x=q.x;g.y=q.y;g.field(.01);assert.ok(q.eaten,'intercept the circuit');
  }
}
for(const zone of [4,5]) {
  const g=arena(zone*100+50,zone),q=creature(g,'Peek',g.p.level,4);
  for(let hop=0;hop<zone-2;hop++) {
    g.x=q.x-4;g.y=q.y;g.angle=0;g.field(.02);
    assert.ok(q.hidden);g.angle=Math.PI;
    for(let i=0;i<70 && q.mode!=='leap';i++) g.field(1/60);
    assert.equal(q.mode,'leap');
    const {tx,ty}=q;
    let high=false,frames=0;
    while(q.mode==='leap' && frames++<32) {g.field(1/60);high||=q.z>1;}
    assert.ok(high && frames<=(zone===4?28:21));
    assert.ok(Math.hypot(q.x-tx,q.y-ty)<.001);
    if(q.hops) {
      for(let i=0;i<50;i++) g.field(1/60);
      assert.ok(q.hidden,'it waits for pursuit at the new hole');
    }
  }
  assert.equal(q.mode,'rest');
  g.x=q.x;g.y=q.y;g.field(.01);assert.ok(q.eaten);
}
{
  let previous=0;
  for(const zone of [7,8,9]) {
    const g=arena(zone*100+50,zone),q=creature(g,'Kite',g.p.level,8);
    const origin=q.x;g.field(.1);assert.ok(q.x>origin && !q.z,'walks before being spooked');
    g.x=q.x-4;g.y=q.y;g.body.length=0;g.populateBody(true);
    const center=[g,...g.body].reduce((sum,p)=>sum+p.x,0)/(1+g.body.length);
    let frames=0,bent=false;
    do {
      g.field(1/60);frames++;
      if(Math.abs(q.y-g.y)>.36) bent=true;
    } while(q.mode!=='land' && frames<90);
    assert.ok(q.unreachable && q.z>2);assert.equal(bent,zone>7);
    assert.equal(q.mode,'land');
    if(zone===9) assert.ok(q.tx<center,'doubles back past the center of the snake');
    const {tx,ty}=q;
    g.x=tx;g.y=ty;
    while(!q.eaten && frames<200) {g.field(1/60);frames++;}
    assert.ok(q.eaten && frames>previous,'longer flights with predictable landings');
    previous=frames;
  }
  const g=arena(850,8),q=creature(g,'Kite',849,4);
  for(let i=0;i<24;i++) g.field(1/60);
  g.x=q.x;g.y=q.y;g.field(.01);assert.ok(!q.eaten && q.unreachable);
  g.height=q.z;g.field(.01);assert.ok(q.eaten,'midair interception');
}
{
  const g=arena(550,5);g.time=4;
  const clock=creature(g,'Clock',555,0,5);
  g.field(.01);assert.equal(g.hunter,clock);
  for(let i=0;i<120;i++) g.field(1/60);
  const x=clock.x,y=clock.y;
  assert.equal(y,g.y+5,'the clock cannot advance during straight travel');
  g.aim=.9;advance(g,7);
  assert.ok(clock.x!==x || clock.y!==y,'steering powers the clock');
  g.aim=g.angle;advance(g,2);
  assert.ok(clock.frozen,'releasing the turn freezes it again');
}
{
  const g=arena(448,4);g.time=4;
  const viper=creature(g,'Viper',453,0,5);
  g.field(.01);assert.equal(g.hunter,null,'no vibration without food');
  creature(g,'apple',440);g.field(.01);
  assert.equal(g.hunter,viper);assert.ok(viper.hidden);
  const spot=g.x;
  g.x+=4;
  for(let i=0;i<132;i++) g.field(1/60);
  assert.equal(viper.x,spot,'a later movement does not drag a marked strike');
  assert.equal(g.p.level,449);
}
{
  const g=arena(755,7);g.time=4;
  const magpie=creature(g,'Magpie',760,0,5);
  const apple=creature(g,'apple',750,0,3);
  const spinner=creature(g,'Spinner',752,7,0);
  g.field(.01);
  assert.equal(magpie.snack,spinner,'the second magpie values a harder catch over a closer fruit');
  for(let i=0;i<190;i++) g.field(1/60);
  assert.ok(g.food.includes(apple) && g.food.includes(spinner),'guarding never steals food');
}
{
  const g=arena(748,7);g.time=4;
  const echo=creature(g,'Echo',754,0,5);
  advance(g,2);
  const origin=g.x;
  g.aim=.6;advance(g,48);
  assert.ok(echo.alert>1.2);
  const end=echo.path[echo.path.length-1];
  assert.ok(end.x-echo.x>2 && end.y-echo.y>1 && end.x-echo.x<=g.x-origin+.2,'drake reproduces the actual bend from its own position');
}
{
  const g=arena(850,8);g.time=4;
  const toad=creature(g,'Ripple',856,0,5);
  g.field(.01);assert.ok(toad.alert>1.2);
  const gap=toad.gap;
  for(let i=0;i<132;i++) g.field(1/60);
  assert.equal(g.p.level,850,'visible gap permits a grounded crossing');
  assert.equal(toad.gap,gap,'the opening stays where it was advertised');
}
{
  // Telegraph a real intercept, not the spot the player was standing on.
  function crossLane(turn) {
    const g=arena(135,1);g.time=4;
    const ram=creature(g,'Ram',138,5,3);
    advance(g,20);
    assert.ok(ram.alert>0);
    const end=ram.path[1],x=end.x,y=end.y;
    g.aim=turn;
    advance(g,30);
    assert.equal(ram.path[1].x,x);assert.equal(ram.path[1].y,y);
    advance(g,90);
    return g.p.level;
  }
  assert.ok(crossLane(0)<135,'a lead charge punishes an ignored warning');
  assert.equal(crossLane(-1.3),135,'steering alone avoids the locked charge');
}
{
  const p=newPlayer('Returning','fox');
  p.pos={x:-5,y:7,angle:.6};
  restoreLayout([p],10);restoreLayout([p],cellSize);
  assert.equal(p.pos.x,-10);assert.equal(p.pos.y,14);
}
for(const exit of [true,false]) {
  const p=newPlayer('Explorer','bear');
  p.wins=5;p.level=exit?500:545;p.exit=exit;p.pos={x:285,y:5,angle:1};
  p.holes=[{wall:60,axis:'x',center:7}];p.sightings={'0,0':25};
  restoreLayout([p],cellSize);
  const g=new Adventure(p,track);
  assert.equal(g.stage,5);assert.equal(g.target,600);assert.ok(!g.boss);
  assert.ok(Math.max(Math.abs(g.x),Math.abs(g.y))<g.limit);
  assert.ok(!('holes' in p) && !('exit' in p));assert.ok(g.food.every(q=>q.n>=500));
}
for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1],[1,-1]]) {
  const g=arena(950,9);
  g.x=x*(g.limit-1.4);g.y=y*(g.limit-1.4);g.aim=g.angle=Math.atan2(y,x);
  g.dash();g.jump();
  for(let j=0;j<60;j++) {
    const before=g.angle;
    g.aim=Math.atan2(y,x);
    g.tick(1/60);
    if(j) assert.ok(Math.cos(g.angle-before)>.85,'holding outward does not reverse the snake at the wall');
    assert.ok(Math.max(Math.abs(g.x),Math.abs(g.y))+g.radius<g.limit,'even gliding sprints stay inside');
    assert.equal(g.stage,9);
  }
  assert.ok([...g.food,...g.items,...g.tiles].every(q=>Math.max(Math.abs(q.x),Math.abs(q.y))<g.limit));
  g.checkpoint();
  const saved=JSON.parse(JSON.stringify(g.p));restoreLayout([saved],cellSize);
  const resume=new Adventure(saved,track);
  assert.equal(resume.x,g.x);assert.equal(resume.y,g.y);
}
{
  const g=arena(100);
  g.p.stars=1;
  const start=events.length;
  g.damage(0,'Dodge the charge!');
  assert.equal(g.p.stars,0);
  assert.ok(!events.slice(start).some(([event])=>event==='star'),'losing a star must not trigger praise');
}
for(let i=1;i<=10;i++) {
  game.p.level=i*100-2; game.pickup({type:'+5'});
  assert.equal(game.p.level,i*100);assert.ok(game.boss,'no milestone skipped');
  for(let round=0;round<3;round++) {
    game=new Adventure(JSON.parse(JSON.stringify(game.p)),track);
    assert.equal(game.p.stars,round);assert.ok(game.boss,'resume pending encounter');
    const correct=game.answers.find(q=>q.n===game.challenge.answer),wrong=game.answers.find(q=>q!==correct);
    game.x=wrong.x;game.y=wrong.y;game.fight(.01);assert.equal(game.p.stars,round);
    assert.equal(events.at(-1)[0],'miss');
    game.x=correct.x;game.y=correct.y;
    const tail=game.body[2];
    game.fight(.01);assert.equal(game.p.stars,(round+1)%3);
    assert.equal(game.x,correct.x);assert.equal(game.y,correct.y);assert.equal(game.body[2],tail);
    if(round<2) assert.equal(events.at(-1)[0],'star');
  }
  assert.equal(game.p.wins,i);assert.equal(events.at(-1)[0],'win');assert.equal(events.at(-1)[1],i);
  assert.equal(game.p.skin,0,'winning does not change the current skin');
  assert.equal(game.p.unlocked,i);
  if(i<10) {
    assert.equal(game.stage,i);assert.equal(game.target,(i+1)*100);
    assert.ok(game.food.length>0 && game.food.every(q=>q.zone===i));
    assert.ok(!game.bonus && !game.p.bonusSpawned);
    const saved=JSON.parse(JSON.stringify(game.p));restoreLayout([saved],cellSize);
    game=new Adventure(saved,track);
    assert.equal(game.stage,i);assert.ok(!game.boss);
    game.hurt=0;game.damage(0,'hit');assert.equal(game.p.level,i*100,'unlocked milestone stays banked');
  }
}
assert.equal(game.stage,9);assert.ok(game.food.length && game.food.every(q=>q.zone===9));
game.grow(24);assert.equal(game.p.level,1000);assert.ok(!game.boss && game.finished);
{
  const board=[],run=game.p.run;
  assert.equal(run.correct,30);assert.equal(run.misses,30);assert.equal(run.counts['+5'],10);
  run.seconds=452.234;finishRun(game.p,board);
  assert.equal(board[0].seconds,452.23);assert.equal(board[0].skin,0);assert.equal(board[0].name,'Kid');
  assert.ok(board[0].date>0);
  const snapshot=JSON.stringify(run);
  game.pickup({type:'+5'});finishRun(game.p,board);
  assert.equal(JSON.stringify(run),snapshot,'free roam cannot change the finish');
  const fast=freshRun(game.p,10);fast.wins=10;fast.run.seconds=425;finishRun(fast,board);
  assert.deepEqual(board.map(row=>row.skin),[10,0]);
  const legacy={...fast,run:undefined,started:true};
  new Adventure(legacy,track);finishRun(legacy,board);
  assert.equal(board.length,2,'incomplete times cannot win');
}
assert.throws(()=>freshRun(newPlayer('Kid','fox'),1),/Locked/);
const replay=freshRun(game.p,10);
assert.equal(skins[replay.skin][0],'Black Dragon');
assert.equal(replay.best,1000);assert.equal(replay.level,1);assert.equal(replay.wins,0);
assert.equal(replay.unlocked,10);assert.equal(replay.name,game.p.name);assert.equal(replay.icon,game.p.icon);
assert.equal(replay.snacks,game.p.snacks);assert.equal(replay.pos,undefined);
assert.equal(replay.run.seconds,0);assert.deepEqual(Object.keys(replay.run.counts),[]);
const restarted=new Adventure(JSON.parse(JSON.stringify(replay)),track);
assert.equal(restarted.p.skin,10);assert.equal(restarted.stage,0);
{
  const g=arena(50);g.p.id=1234;g.field(.01);
  assert.ok(g.bonus && g.bonus.bonusName,'the halfway threshold spawns a bonus creature');
  assert.equal(g.bonus.drops,0);
  g.bonus.mode='escape';g.bonus.dropTime=2.99;g.bonus.x=g.x+2;g.bonus.y=g.y;
  g.field(.02);
  assert.equal(g.bonus.drops,1,'bonus drops food on a three-second cadence');
  const snack=g.food.find(q=>q.bonusFood);
  assert.ok(snack && snack.value===5,'bonus trail food is worth five');
  const drop=[g.bonus.x,g.bonus.y,0];
  assert.deepEqual([snack.x,snack.y,snack.z],drop,'the trail starts on the ground at the drop point');
  advance(g,12);
  assert.deepEqual([snack.x,snack.y,snack.z],drop,'food stays put as the creature moves away');
  snack.x=g.x;snack.y=g.y;g.field(.01);
  assert.equal(g.p.level,55,'eating bonus food adds five levels');
  const creature=g.bonus;
  creature.x=g.x;creature.y=g.y;g.field(.01);
  assert.equal(g.bonus,null,'eating the bonus creature ends its trail');
  assert.equal(g.p.level,55,'eating the creature gives no growth');
  const next=arena(49);next.field(.01);
  assert.ok(!next.bonus,'no bonus appears before halfway');
}
console.log('Passed: comparisons, growth, powers, hazards, cuts, recovery, saved battles, ten boss rewards, fixed perimeter, stage changes, cap and bonus trail.');
