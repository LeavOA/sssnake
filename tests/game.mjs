import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const code=['words','game'].map(name=>readFileSync(new URL(`../web/${name}.js`,import.meta.url),'utf8')).join('\n');
const {Adventure,newPlayer,freshRun,spike,skins,rims,region,sizeAt,screenAngle,cellSize,restoreLayout,askBoss}=runInNewContext(`
  let seed=123;
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
  ${code}
  function askBoss(lang,stage,round=0) {
    language=lang;
    const q=question(stage,round);
    return {display:bossPrompt(q),speech:spokenPrompt(q)};
  }
  ;({Adventure,newPlayer,freshRun,spike,skins,rims,region,sizeAt,screenAngle,cellSize,restoreLayout,askBoss})
`);
const events=[];
const track=(...e)=>events.push(e);
function arena(level=1) {
  const p=newPlayer('Player','fox'); p.level=level;
  const g=new Adventure(p,track);
  // Keep the surrounding cells loaded but empty so the scenario has no
  // unrelated encounters when movement crosses a streaming boundary.
  for(const q of g.cells.values()) q.list=null;
  g.food.length=g.items.length=g.tiles.length=0;g.hurt=0;
  return g;
}
function advance(g,frames) { for(let i=0;i<frames;i++) g.tick(1/60); }
function food(g,n,kind=0,offset=0) {
  g.food=[{n,kind,zone:0,r:sizeAt(n,kind),x:g.x+offset,y:g.y,homeX:g.x+offset,homeY:g.y,phase:0,a:0,cool:0}];
}
const player=newPlayer('Kid','panda');
let game=new Adventure(player,track);
const firstRadius=game.radius,firstCount=game.body.length;
advance(game,52);
assert.equal(player.level,2,'one introductory bite, not an automatic chain');
game.grow(9);advance(game,12);
assert.ok(game.radius>firstRadius && game.body.length>firstCount);
for(const [kind,value] of [1,3,6,9].entries()) {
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
  const g=arena(10);g.pickup({type:'×'+m});food(g,9,2);g.field(.01);
  assert.equal(g.p.level,10+6*m);assert.equal(g.p.multi,1);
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
  const fleeing=arena(40);food(fleeing,25,2,2);fleeing.field(.05);
  assert.ok(fleeing.food[0].x>fleeing.x+2,'valuable prey evades approach');
  const rival=arena(12);food(rival,39,2,3);rival.field(.05);
  assert.ok(rival.food[0].wind>0);
  for(let j=0;j<80;j++) rival.field(1/60);
  assert.ok(rival.p.level<12,'telegraphed charge connects if not dodged');
  const idle=new Adventure(newPlayer('Drift','fox'),track);
  const objects=[...idle.food,...idle.items,...idle.tiles].filter(q=>q.zone===0);
  assert.equal(objects.length,52,'twice as many encounters without shrinking the zone');
  assert.equal(idle.limit,60);
  for(const q of objects) assert.equal(region(q.x,q.y),0);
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
  assert.equal(askBoss('en',0).speech,'Eat the smaller number');
  assert.equal(askBoss('he',1).speech,'אכלו את המספר הגדול');
  assert.equal(askBoss('he',2).speech,'מצאו את 15');
  assert.equal(askBoss('he',3).speech,'כמה זה 20 ועוד 5?');
  assert.equal(askBoss('en',4).speech,'What is 25 times 2?');
  assert.equal(askBoss('he',7).speech,'כמה זה 40 כפול 3?');
  assert.equal(askBoss('he',7).display,'\u206640 × 3 = ?\u2069');
  assert.equal(askBoss('en',9,2).speech,'What is 60 times 3?');
}
{
  function encounter() {
    const g=arena(20);g.time=4;food(g,28,3,-3);
    g.field(.01);
    assert.equal(g.hunter,g.food[0]);return g;
  }
  const g=encounter(),q=g.hunter;
  assert.ok(q.alert>0);const x=q.x;
  for(let i=0;i<60;i++) g.field(1/60);
  assert.equal(q.x,x,'warn before moving');
  for(let i=0;i<25;i++) g.field(1/60);
  assert.ok(q.x>x,'approaches the player');
  g.grow(8);g.field(.01);assert.equal(g.hunter,null,'matching the number ends the chase');
  const escape=encounter();advance(escape,135);
  assert.equal(escape.p.level,20);assert.equal(escape.hunter,null,'escape at ordinary speed');
  const guard=encounter();guard.pickup({type:'Shield'});guard.field(.01);
  assert.equal(guard.hunter,null);
  const tree=encounter();
  tree.tiles=[{type:'Grove',x:tree.x-2,y:tree.y,cool:0}];
  for(let i=0;i<90;i++) tree.field(1/60);
  assert.equal(tree.hunter,null,'a tree interrupts pursuit');
  const late=arena(925);late.time=5;late.stage=9;late.x=rims[9]-30;
  food(late,940,3,-4);const h=late.food[0];h.zone=9;
  for(let i=0;i<420 && !(h.wind>0);i++) {
    late.field(1/60);
    // Kite in a circle to stay near its territory until it commits.
    const a=i*.025;late.x=h.x+4*Math.cos(a);late.y=h.y+4*Math.sin(a);
  }
  assert.ok(h.wind>0,'late hunters warn before lunging');
  const aim=h.a;
  late.x=h.x-4*Math.sin(aim);late.y=h.y+4*Math.cos(aim);
  for(let i=0;i<95;i++) late.field(1/60);
  assert.equal(late.hunter,null);assert.equal(late.p.level,925,'sidestepping evades the committed lunge');
  const hit=encounter();
  for(let i=0;i<135;i++) hit.field(1/60);
  assert.ok(hit.p.level<20 && !hit.hunter,'hunter can bite but stops after a hit');
}
{
  const p=newPlayer('Returning','fox');
  p.wins=1;p.level=113;p.pos={x:-14,y:5,angle:.6};p.holes=[{wall:-12,axis:'x',center:5}];
  restoreLayout([p]);restoreLayout([p],cellSize);
  const g=new Adventure(p,track);
  assert.equal(region(g.x,g.y),1);assert.equal(g.holes[0].wall,-rims[0]);
  assert.ok(Math.abs(g.holes[0].center-g.y)<=1,'saved breach stays opposite player after upgrade and reload');
}
{
  const p=newPlayer('Explorer','bear');
  p.wins=1;p.level=135;p.pos={x:35,y:7,angle:1};p.holes=[{wall:30,axis:'x',center:7}];
  restoreLayout([p],10);
  const g=new Adventure(p,track);
  assert.equal(g.x,70);assert.equal(g.y,14);assert.equal(g.holes[0].wall,rims[0]);
  assert.ok(Math.abs(g.holes[0].center-g.y)<=1,'breach remains aligned after doubling distances');
}
for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1]]) {
  const p=newPlayer('Explorer','bear');p.level=100;p.exit=true;p.wins=1;
  const inner=rims[0]-2,outer=rims[0]+2;
  p.pos={x:x*inner,y:y*inner,angle:Math.atan2(y,x)};
  const g=new Adventure(p,track),behind=g.body[2];
  const outside=g.cells.get(Math.floor(x*outer/cellSize)+','+Math.floor(y*outer/cellSize));
  assert.equal(outside.zone,1);
  for(let j=0;j<34;j++) {
    const before={x:g.x,y:g.y};g.tick(1/60);
    assert.ok(Math.hypot(g.x-before.x,g.y-before.y)<.08,'no teleport or pause');
  }
  assert.equal(g.stage,1);assert.equal(region(g.x,g.y),1);assert.equal(g.body[2],behind);
  assert.equal(g.cells.get(outside.i+','+outside.j),outside,'same outside terrain and actors survive crossing');
  assert.ok(p.holes.length>0);g.checkpoint();
  const resume=new Adventure(JSON.parse(JSON.stringify(p)),track);
  assert.equal(resume.x,g.x);assert.equal(resume.y,g.y);assert.equal(resume.holes.length,g.holes.length);
}
for(let i=1;i<=10;i++) {
  game.p.level=i*100-2; game.pickup({type:'+5'});
  assert.equal(game.p.level,i*100);assert.ok(game.boss,'no milestone skipped');
  for(let round=0;round<3;round++) {
    game=new Adventure(JSON.parse(JSON.stringify(game.p)),track);
    assert.equal(game.p.stars,round);assert.ok(game.boss,'resume pending encounter');
    const correct=game.answers.find(q=>q.n===game.challenge.answer),wrong=game.answers.find(q=>q!==correct);
    game.x=wrong.x;game.y=wrong.y;game.fight(.01);assert.equal(game.p.stars,round);
    game.x=correct.x;game.y=correct.y;game.fight(.01);assert.equal(game.p.stars,(round+1)%3);
  }
  assert.equal(game.p.wins,i);assert.equal(events.at(-1)[0],'win');assert.equal(events.at(-1)[1],i);
  assert.equal(game.p.skin,0,'winning does not change the current skin');
  assert.equal(game.p.unlocked,i);
  if(i<10) {
    game=new Adventure(game.p,track); assert.ok(game.p.exit && !game.boss);
    game.x=0;game.y=1-rims[i-1];game.angle=game.aim=-Math.PI/2;
    advance(game,18);assert.equal(game.stage,i);assert.equal(game.p.exit,false);
    game.hurt=0;game.damage(0,'hit');assert.equal(game.p.level,i*100,'unlocked milestone stays banked');
  }
}
game.grow(24);assert.equal(game.p.level,1000);assert.ok(!game.boss && game.finished);
assert.throws(()=>freshRun(newPlayer('Kid','fox'),1),/Locked/);
const replay=freshRun(game.p,10);
assert.equal(skins[replay.skin][0],'Black Dragon');
assert.equal(replay.best,1000);assert.equal(replay.level,1);assert.equal(replay.wins,0);
assert.equal(replay.unlocked,10);assert.equal(replay.name,game.p.name);assert.equal(replay.icon,game.p.icon);
assert.equal(replay.snacks,game.p.snacks);assert.equal(replay.pos,undefined);
const restarted=new Adventure(JSON.parse(JSON.stringify(replay)),track);
assert.equal(restarted.p.skin,10);assert.equal(restarted.stage,0);assert.equal(restarted.holes.length,0);
console.log('Passed: comparisons, growth, powers, hazards, cuts, recovery, saved battles, ten boss rewards, gates and cap.');
