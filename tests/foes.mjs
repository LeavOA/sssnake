import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const code=['words','game','prey','foes'].map(name=>readFileSync(new URL(`../web/${name}.js`,import.meta.url),'utf8')).join('\n');
const {Adventure,newPlayer,rims,distance,recordBite,recordTrail,hunt}=runInNewContext(`
  let seed=123;
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
  ${code}
  ;({Adventure,newPlayer,rims,distance,recordBite,recordTrail,hunt})
`);
const dt=1/60;
function place(g,id,x,y) {
  const q={i:0,j:0,x:g.x+x,y:g.y+y,zone:g.stage,phase:0};
  g.place(q,id,0);
  if(q.kind!==3) q.n=g.p.level;
  q.scouted=true;
  return q;
}
function arena(zone,id,x=0,y=5) {
  const p=newPlayer('Scout','frog');
  p.wins=zone;p.level=zone*100+35;p.pos={x:0,y:40-rims[zone],angle:0};
  const g=new Adventure(p,()=>{});
  g.food.length=g.tiles.length=g.items.length=0;
  g.time=4;g.hurt=0;
  return [g,place(g,id,x,y)];
}
// Keep the head still while the opponent follows the actual hunt clock.
function frames(g,n=1) {
  for(let i=0;i<n;i++) {g.time+=dt;g.field(dt);}
}
function until(g,q,ready) {
  for(let i=0;i<300;i++) {
    if(ready()) return;
    frames(g);
  }
  assert.fail(q.art+' did not reach the expected move');
}
function travel(g,q,n) {
  const from={x:q.x,y:q.y};
  frames(g,n);return distance(from,q);
}
{
  const [g,q]=arena(1,'snake',-4,0);
  until(g,q,()=>q.acting);
  const y=q.y;
  g.y+=3;frames(g,24);
  assert.equal(q.y,y,'the striped hunter holds its line through a baited turn');
  g.y-=6;frames(g,14);
  assert.ok(q.y>y,'it takes the advertised turn even after a last-second dodge');
}
{
  const [g,q]=arena(1,'Ram',5,3);
  until(g,q,()=>q.acting);
  const start=travel(g,q,9);
  frames(g,20);
  assert.ok(travel(g,q,9)>start*1.3,'a lead ram accelerates beyond the notch');
}
{
  const [g,q]=arena(2,'Crab',0,4);
  frames(g);
  const [a,b]=q.path;
  until(g,q,()=>q.leg===1);
  const [turn,corner,end]=q.path;
  assert.ok(q.alert>1.2 && distance(turn,b)<1e-8,'a fresh warning before changing lanes');
  assert.ok(end.x>a.x && distance(end,a)>2,'the return lane lies ahead of the first one');
  assert.ok(Math.hypot((corner.x-end.x)-(b.x-a.x),(corner.y-end.y)-(b.y-a.y))<1e-8,'parallel return');
  g.pickup({type:'Shield'});frames(g);
  assert.equal(g.hunter,null,'a shield cancels the return too');
}
for(const blocked of [false,true]) {
  const [g,q]=arena(4,'Viper');
  const y=g.y+3;
  recordBite(g,-4,y);recordBite(g,4,y);frames(g);
  assert.equal(q.second.x,0,'the middle eruption is advertised from the first bite');
  recordBite(g,6,y);recordBite(g,7,y);
  if(blocked) g.tiles.push({type:'Grove',x:0,y,cool:0});
  until(g,q,()=>!g.hunter || q.leg===1);
  if(blocked) {
    assert.equal(g.hunter,null,'a blocked intermediate landing cancels the chain');
  } else {
    assert.ok(q.alert>1.2 && q.path[1].x===0,'later bites cannot move the middle mark');
    until(g,q,()=>q.leg===2);
    assert.ok(q.alert>1.2 && q.path[1].x===-4,'the oldest meal is still last');
  }
}
{
  const [g,q]=arena(5,'Leaper',4,3);
  frames(g);
  const [a,b]=q.path,{x,y}=q.second;
  assert.ok(x>b.x && Math.abs((b.x-a.x)*(y-b.y)-(b.y-a.y)*(x-b.x))<1e-8,'a straight follow-through');
  g.angle=Math.PI/2;
  until(g,q,()=>q.leg===1);
  assert.ok(q.alert>1.2 && q.path[1].x===x && q.path[1].y===y,'turning cannot drag the second landing');
}
{
  const [g,q]=arena(6,'Clock');
  until(g,q,()=>q.acting);
  g.turnRate=6.3;
  const slow=travel(g,q,4);
  until(g,q,()=>q.next===2);
  g.turnRate=0;assert.equal(travel(g,q,7),0,'straight travel freezes the fast gear');
  g.turnRate=6.3;assert.ok(travel(g,q,4)>slow*1.5,'fast between bends');
  until(g,q,()=>q.next===3);
  assert.ok(Math.abs(travel(g,q,4)-slow)<1e-8,'the final bend shifts back down');
}
{
  const [g,q]=arena(7,'Swing');
  until(g,q,()=>q.acting);
  const end=travel(g,q,15);
  frames(g,57);
  assert.ok(travel(g,q,15)>end*2,'the pendulum sweeps fastest in the middle');
}
{
  const [g,q]=arena(9,'Magpie');
  const rich=place(g,'Hitch',0,3),behind=place(g,'Puff',-3,3),ahead=place(g,'apple',4,0);
  // Only advance the hunter so the three snacks stay in their chosen lanes.
  hunt(g,q,distance(g,q),dt);
  assert.equal(q.snack,rich);
  for(let i=0;i<240 && !q.leg;i++) hunt(g,q,distance(g,q),dt);
  assert.ok(q.alert>1.2 && q.snack===ahead && behind.value>ahead.value,'the ambush favors the lane ahead over richer food behind');
  assert.ok(g.food.includes(rich),'guarding does not consume the first prize');
}
{
  const [g,q]=arena(9,'Echo',0,6);
  frames(g);
  for(const [dx,dy] of [[1,0],[0,1],[2,0]]) {
    g.x+=dx;g.y+=dy;recordTrail(g,dt,0);
  }
  until(g,q,()=>q.alert>0);
  assert.deepEqual(Array.from(q.path,p=>[p.x-q.x,p.y-q.y]),[[0,0],[-2,0],[-2,-1],[-3,-1]],'rewind starts at the last sample without rotating the bend');
}
for(const stayInOverlap of [true,false]) {
  const [g,q]=arena(9,'Ripple');
  frames(g);
  const next=q.nextGap,level=g.p.level;
  until(g,q,()=>q.leg===1);
  assert.ok(q.alert>1.2 && q.gap===next,'the second warning matches the preview');
  if(!stayInOverlap) g.x+=2;
  until(g,q,()=>!g.hunter);
  assert.equal(g.p.level===level,stayInOverlap,'only the shared corridor is safe for both waves');
}
