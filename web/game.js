'use strict';
const depth=1/Math.sqrt(3), tau=Math.PI*2, chargeRadius=1.45;
const screenAngle=(x,y)=>Math.atan2(y/depth,x)-Math.PI/4;
const cellSize=20, streamRadius=4;
const escapeTurns=[0,Math.PI/2,-Math.PI/2],pursuitTime=3.5,restTime=3;
const rims=[3,7,12,17,23,29,36,43,51,59].map(n=>n*cellSize);
function restoreLayout(profiles,oldSize=4) {
  if(oldSize===cellSize) return;
  const scale=cellSize/oldSize;
  for(const p of profiles) {
    if(p.pos) {p.pos.x*=scale;p.pos.y*=scale;}
    for(const h of p.holes||[]) {
      h.wall*=scale;
      h.center=Math.floor(h.center*scale/2)*2+1;
    }
  }
}
function region(x,y) {
  const d=Math.max(Math.abs(x),Math.abs(y));
  let i=0; while(i<9 && d>=rims[i]) i++;
  return i;
}
// A cell's contents depend on its address, never on the direction of entry.
function noise(x,y,salt=0) {
  let k=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(salt+1,1442695041);
  k=Math.imul(k^(k>>>13),1274126177);
  return ((k^(k>>>16))>>>0)/4294967296;
}
function sizeAt(n,kind) {
  return [.5,.54,.62,.88][kind]*(.74+.36*(1-Math.exp(-n/26))+.64*Math.sqrt(n/1000));
}
function inGap(holes,wall,axis,along) {
  return holes.some(h=>h.wall===wall && h.axis===axis && Math.abs(along-h.center)<3);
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
const foods=[['apple','carrot','berry'],['beetle','bee','snail'],['bunny','frog','chick'],['snake']];
const powers = ['+5','×2','×3','Shield','Speed','Magnet'];
const duration={Shield:5,Speed:4,Magnet:5};
const opening={
  '-2,-1':'clear','-3,-1':'clear','-3,-2':'clear','-2,-2':'clear',
  '-1,-1':'apple','0,-1':'beetle','-1,0':'chick','0,0':'Spikes',
  '-2,0':'Grove','-1,-2':'+5','0,-2':'bunny','-2,1':'Arrows',
  '-3,0':'berry','-2,-3':'Grove','-1,-3':'snake','1,-1':'Grove',
  '-3,1':'Magnet','1,-3':'×2','2,0':'Shield','2,-1':'snake','2,1':'Spikes','0,2':'frog'
};
const perks=['','Sprint recharges faster','Glide farther','Bigger magnet range','Longer shields','Sprint farther','Jump recharges faster','Longer magnet power','Extra recovery time','Stronger suction','Free roam at level 1000'];
function newPlayer(name, icon) {
  return {name,icon,level:1,best:1,wins:0,unlocked:0,skin:0,snacks:0,rescued:0,exit:false,stars:0,multi:1,started:false};
}
function freshRun(p,skin) {
  if(!Number.isInteger(skin) || skin<0 || skin>p.unlocked) throw new RangeError('Locked skin');
  const next=newPlayer(p.name,p.icon);
  next.best=p.best;next.unlocked=p.unlocked;next.snacks=p.snacks;next.rescued=p.rescued;
  next.skin=skin;
  return next;
}
function question(stage,round) {
  const mode = stage===9 ? [1,3,5][round] : [0,1,2,3,4,0,3,5,4][stage];
  const n = stage===0 ? 2+round*2 : (stage+round+1)*5;
  let prompt,answer,other;
  switch(mode) {
    case 0: prompt='Eat the smaller number'; answer=n; other=n+3; break;
    case 1: prompt='Eat the bigger number'; answer=n+7; other=n; break;
    case 2: prompt='Find'; answer=n; other=n+10; break;
    case 3: prompt=n+' + 5 = ?'; answer=n+5; other=n+10; break;
    case 4: prompt=n+' × 2 = ?'; answer=n*2; other=n+2; break;
    case 5: prompt=n+' × 3 = ?'; answer=n*3; other=n+3; break;
  }
  return {prompt,answer,other};
}
// A flat bed, then a filling warning ring, then visibly raised spikes.
function spike(time) { const t=time%5; return clamp(Math.min((t-3.25)*5,(5-t)*3),0,1); }
class Adventure {
  constructor(player, event) {
    this.p=player; this.event=event; this.time=0;
    this.level=player.level; this.effects={}; this.particles=[]; this.coins=[];
    this.dashTime=this.dashWait=this.air=this.jumpWait=this.height=this.hurt=this.flash=0;
    this.held=false;this.tailGrace=0;
    this.gape=0;this.lastBite=-Infinity;
    this.hunter=null;this.peaceUntil=3;
    this.stage=Math.min(9,player.wins-(player.exit?1:0));
    this.holes=player.holes||(player.holes=[]);
    const start=player.pos;
    this.x=start?start.x:this.stage?0:-cellSize/2-3;
    this.y=start?start.y:this.stage?6-this.limit:-cellSize/2;
    this.aim=this.angle=start?start.angle:0;
    this.body=[];this.food=[];this.tiles=[];this.items=[];this.boss=null;
    this.cells=new Map();this.populateBody(true);
    this.stream();
    if(player.level===this.target && !player.exit && !this.finished) this.startBoss();
  }
  get factor() { return Math.sqrt((this.level-1)/999); }
  get radius() { return .53+.48*this.factor; }
  get pace() { return 3.7+this.factor*1.7; }
  get speed() { return this.pace*(this.dashTime>0?3.6:this.effects.Speed?1.75:this.effects.Slow?.55:1); }
  get limit() { return rims[this.stage]; }
  get target() { return (this.stage+1)*100; }
  get magnetRange() { return this.p.wins>=3?4.3:3.3; }
  get finished() { return this.p.wins===10; }
  checkpoint() {
    this.p.pos={x:this.x,y:this.y,angle:this.angle};
  }
  // Only simulate the neighbourhood around the camera. The next band is
  // already populated across the wall; crossing never resets this window.
  stream() {
    const cx=Math.floor(this.x/cellSize),cy=Math.floor(this.y/cellSize);
    if(cx===this.cx && cy===this.cy) return;
    this.cx=cx;this.cy=cy;
    for(const [key,q] of this.cells) {
      if(Math.abs(q.i-cx)<=streamRadius && Math.abs(q.j-cy)<=streamRadius) continue;
      this.cells.delete(key);
      if(q.list && !q.eaten) q.list.splice(q.list.indexOf(q),1);
    }
    for(let i=cx-streamRadius;i<=cx+streamRadius;i++) for(let j=cy-streamRadius;j<=cy+streamRadius;j++) {
      const key=i+','+j;
      if(this.cells.has(key)) continue;
      const q={i,j,x:(i+.5)*cellSize,y:(j+.5)*cellSize,phase:noise(i,j,2)*5,cool:0};
      this.cells.set(key,q);
      const zone=region(q.x,q.y), roll=noise(i,j), variety=noise(i,j,1);
      q.zone=zone;
      let type=opening[key];
      if(!type) {
        if(roll<.34) {
          const kind=variety<.31?0:variety<.55?1:variety<.82?2:3;
          type=foods[kind][Math.floor(noise(i,j,3)*foods[kind].length)];
        } else if(roll<.405) type=powers[Math.floor(variety*powers.length)];
        else if(roll<.48+zone*.005) type=variety<.46?'Spikes':variety<.79?'Arrows':variety<.89?'Spring':'Mud';
        else if(roll<.65) type='Grove';
        else continue;
      }
      if(type==='clear') continue;
      this.place(q,type,variety);
      // Two encounters per occupied cell. The second stays inside its source
      // zone and streams out with the first, even if it has moved.
      const extra={i,j,zone,x:q.x+6,y:q.y+6,phase:noise(i,j,21)*5,cool:0};
      this.cells.set(key+':pair',extra);
      const pick=noise(i,j,22),variant=noise(i,j,23);
      let second;
      if(type==='Spikes') {
        second='Treasure';extra.x=q.x;extra.y=q.y;extra.pad=q;
      } else if(type==='Arrows') {
        // Run parallel to the closest boundary so there is room to race.
        q.a=Math.abs(q.x)>Math.abs(q.y)?-Math.sign(q.y)*Math.PI/2:q.x>0?Math.PI:0;
        extra.x=q.x+4.4*Math.cos(q.a);extra.y=q.y+4.4*Math.sin(q.a);
        second='Bolt';extra.pad=q;
      } else if(type==='+5' || pick>=.61 && pick<.69) second='Runner';
      else if(pick<.07+zone*.024) second='snake';
      else if(pick<.71) {
        const group=foods[Math.floor(noise(i,j,24)*3)];
        second=group[Math.floor(variant*group.length)];
      } else if(pick<.86) second=powers[Math.floor(variant*powers.length)];
      else second=variant<.35?'Spring':variant<.65?'Mud':'Grove';
      this.place(extra,second,variant);
    }
  }
  place(q,type,variety) {
    q.homeX=q.x;q.homeY=q.y;q.type=type;
    const kind=type==='Bolt'||type==='Runner'?2:foods.findIndex(group=>group.includes(type));
    if(kind>=0) {
      q.kind=kind;q.art=type;q.a=variety*tau;
      q.list=this.food;this.stock(q);
    } else {
      q.list=type==='Treasure'||powers.includes(type)?this.items:this.tiles;
      q.list.push(q);
    }
  }
  stock(q) {
    const {i,j,zone,kind}=q;
    const base=clamp(this.p.level,zone*100+1,(zone+1)*100);
    const roll=noise(i,j,5+(q.cycle||0));
    if(kind===3) {
      q.lead=2+zone+Math.floor(roll*(4+zone));
      q.n=Math.min((zone+1)*100,Math.max(6,base)+q.lead);
      q.cool=0;q.scouted=false;
    } else if(q.art==='Bolt') {
      q.n=Math.max(1,zone*100);q.a=q.pad.a;q.running=false;
    } else if(q.art==='Runner') {
      q.n=Math.max(1,base-1);q.effort=q.tired=0;
    } else {
      const offset=kind===0?-5:roll<.45?-Math.floor(roll*18):Math.ceil((roll-.45)*35);
      q.n=clamp(base+offset,Math.max(1,zone*100),(zone+1)*100);
      if(zone===0 && base<8 && !q.cycle) {
        if(q.art==='chick') q.n=2;
        if(q.art==='beetle') q.n=9;
        if(q.art==='bunny') q.n=5;
      }
    }
    q.r=sizeAt(q.n,kind);q.eaten=false;q.x=q.homeX;q.y=q.homeY;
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
      body.push({x:prev.x-Math.cos(a)*this.radius*.87,y:prev.y-Math.sin(a)*this.radius*.87});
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
  grow(value, label) {
    const p=this.p, before=p.level;
    p.level=Math.min(this.target,p.level+value); p.best=Math.max(p.best,p.level);
    this.flash=.68;
    this.event('eat',before+value>this.target ? (this.finished?tr('1000 MAX'):tr('Level')+' '+p.level) : mathText(label || '+'+value));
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
  eat(i) {
    const q=this.food[i], p=this.p;
    this.burst(q,'#fff499'); this.food.splice(i,1); p.snacks++;
    this.consume(q);
    const value=q.art==='Bolt'?12:q.art==='Runner'?10:q.zone<this.stage?1:[1,3,6,9][q.kind], m=p.multi;
    p.multi=1;
    this.grow(value*m,m>1?value+' × '+m+' = +'+value*m:null);
  }
  pickup(q) {
    const t=q.type;
    this.burst(q,'#7bffff');
    if(t==='Treasure') { this.grow(10);return; }
    if(t==='+5') { this.grow(5); return; }
    if(t[0]==='×') {
      this.p.multi=Math.max(+t[1],this.p.multi);
      this.event('power',tr('Next bite')+' '+mathText('×'+this.p.multi));
    } else {
      const extended=(t==='Shield' && this.p.wins>=4) || (t==='Magnet' && this.p.wins>=7);
      this.effects[t]=duration[t]+(extended?3:0); this.event('power',tr(t)+'!');
    }
  }
  damage(cut,why) {
    if(this.hurt>0 || this.effects.Shield || this.dashTime>0 || this.height>.12 || this.p.exit) return;
    this.hurt=1.45; const p=this.p;
    this.endHunt();
    this.peaceUntil=this.time+3;
    if(this.boss && !cut && p.stars) { p.stars--;this.round();this.event('star'); }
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
    this.coins.length=0;this.effects={};this.p.multi=1;
    this.boss={x:this.x+(this.x>0?-5:5),y:this.y+(this.y>0?-5:5),a:0,t:1,mode:'rest'};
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
    if(b.mode==='rest' && b.t>2.8-this.stage*.1) {
      b.mode='warn'; b.a=Math.atan2(this.y-b.y,this.x-b.x); b.t=0;
      const u=Math.cos(b.a),v=Math.sin(b.a);
      const edge=this.limit-1;
      b.remaining=Math.min(13.5,u?(Math.sign(u)*edge-b.x)/u:Infinity,v?(Math.sign(v)*edge-b.y)/v:Infinity);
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
        q.wrong=true; this.event('miss','Try the other one!'); return;
      }
      this.lastBite=this.time;
      p.stars++; this.burst(q,'#fff245',25); this.burst(b,'#ffca2c',18);
      if(p.stars<3) { this.round(); this.event('star','Great!'); return; }
      p.stars=0; p.wins++; this.boss=null; p.exit=!this.finished; this.hurt=2;
      this.newUnlock=p.wins>p.unlocked;
      p.unlocked=Math.max(p.unlocked,p.wins);
      this.checkpoint();
      this.event('win',p.wins); return;
    }
  }
  runBolt(q,d,dt) {
    const home=Math.hypot(q.x-q.homeX,q.y-q.homeY);
    // Separate start and stop distances prevent rapid about-faces at the
    // edge of the chase. Rest at the end of the course until the player passes.
    if(d<4.6) q.running=true;
    else if(d>6.5) q.running=false;
    if(q.running) {
      if(home>9) return;
      q.a=Math.atan2(q.y-this.y,q.x-this.x);
    } else if(home>.08) q.a=Math.atan2(q.homeY-q.y,q.homeX-q.x);
    else { q.a=q.pad.a;return; }
    const step=dt*(q.running?this.pace*1.13:2.7);
    const x=q.x+step*Math.cos(q.a),y=q.y+step*Math.sin(q.a);
    if(region(x,y)===q.zone && Math.max(Math.abs(x),Math.abs(y))<=rims[q.zone]-1) {
      q.x=x;q.y=y;
    }
  }
  runBird(q,d,dt,speed) {
    if(q.tired>0) {q.tired-=dt;return;}
    if(d<5.5) {
      q.a=Math.atan2(q.y-this.y,q.x-this.x);
      // Brief steering corrections cost less stamina than abandoning the chase.
      if(Math.cos(q.a-this.angle)>.45) q.effort+=dt;
      else q.effort=Math.max(0,q.effort-dt*.5);
      if(q.effort>=pursuitTime) {q.tired=restTime;q.effort=0;return;}
      const step=dt*speed;
      // Run parallel to a wall when the direct escape route is blocked.
      for(const turn of escapeTurns) {
        const a=q.a+turn,x=q.x+step*Math.cos(a),y=q.y+step*Math.sin(a);
        const edge=Math.max(Math.abs(x),Math.abs(y));
        if(edge>rims[q.zone]-q.r || q.zone && edge<rims[q.zone-1]+q.r) continue;
        q.x=x;q.y=y;q.a=a;return;
      }
    } else {
      q.effort=Math.max(0,q.effort-dt*2);
      if(d<7 || Math.hypot(q.homeX-q.x,q.homeY-q.y)<.1) return;
      q.a=Math.atan2(q.homeY-q.y,q.homeX-q.x);
      q.x+=dt*2.6*Math.cos(q.a);q.y+=dt*2.6*Math.sin(q.a);
    }
  }
  endHunt() {
    const q=this.hunter;
    if(!q) return;
    q.cool=6;q.wind=q.rush=q.alert=0;this.hunter=null;this.peaceUntil=this.time+2;
  }
  hunt(q,d,dt) {
    const home=Math.hypot(q.x-q.homeX,q.y-q.homeY);
    q.cool-=dt;
    if(!this.hunter && this.time>=this.peaceUntil && q.cool<=0 && d<5.5 && d>1.6 &&
       this.p.level>=5 && this.hurt<=0 && q.zone===this.stage && !this.effects.Shield) {
      this.hunter=q;q.alert=1.2;q.chase=3+q.zone*.12;
    }
    if(this.hunter!==q) {
      if(home>.1) {
        q.a=Math.atan2(q.homeY-q.y,q.homeX-q.x);
        const step=dt*2.2;q.x+=Math.cos(q.a)*step;q.y+=Math.sin(q.a)*step;
      }
      return;
    }
    if(d>8 || home>14 || this.effects.Shield || region(this.x,this.y)!==q.zone) {
      this.endHunt();return;
    }
    if(q.alert>0) {q.a=Math.atan2(this.y-q.y,this.x-q.x);q.alert-=dt;return;}
    let speed=this.pace*(.84+.012*q.zone);
    if(q.wind>0) {
      q.wind-=dt;
      if(q.wind<=0) q.rush=.48;
      return;
    }
    if(q.rush>0) {
      q.rush-=dt;speed=10;
      if(q.rush<=0) {this.endHunt();return;}
    } else {
      q.a=Math.atan2(this.y-q.y,this.x-q.x);
      q.chase-=dt;
      if(q.chase<=0) {
        if(q.zone>=3 && d<5) q.wind=1;
        else this.endHunt();
        return;
      }
    }
    const x=q.x+Math.cos(q.a)*speed*dt,y=q.y+Math.sin(q.a)*speed*dt;
    if(region(x,y)!==q.zone || Math.max(Math.abs(x),Math.abs(y))>this.limit-q.r) {this.endHunt();return;}
    for(const tile of this.tiles) {
      if((tile.type==='Grove'||tile.type==='Mud'||tile.type==='Spikes' && spike(this.time+tile.phase)>.45) &&
         (x-tile.x)**2+(y-tile.y)**2<(q.r+.55)**2) {
        this.burst(q,'#ffdf60');this.endHunt();return;
      }
    }
    q.x=x;q.y=y;
  }
  movePrey(q,d,safe,dt) {
    const dx=this.x-q.x,dy=this.y-q.y;
    const home=Math.hypot(q.x-q.homeX,q.y-q.homeY);
    q.cool-=dt;
    let speed=.5;
    if(safe && q.wind>0) q.wind=0;
    if(q.wind>0) {
      q.wind-=dt;
      if(q.wind<=0) q.rush=.43;
      return;
    }
    if(q.rush>0) { q.rush-=dt;speed=8.2; }
    else if(home>2.4 || (home>1.2 && d>5)) {
      q.a=Math.atan2(q.homeY-q.y,q.homeX-q.x);speed=1.65;
    } else if(!safe && d<5 && q.kind>=2 && q.cool<=0) {
      q.wind=.84;q.cool=4.8;q.a=Math.atan2(dy,dx);return;
    } else if(safe && q.kind>=2 && d<3.8 && home<2.1) {
      // A slight sideways feint leaves an opening for an intercept or dash.
      q.a=Math.atan2(-dy,-dx)+(q.phase>2.5?.56:-.56);
      speed=(q.kind===3?3.8:2.65)+this.factor*1.1;
    } else if(!safe && d<4.5) {
      q.a=Math.atan2(dy,dx);speed=q.kind===1?1.2:1.75;
    } else q.a+=dt*Math.sin(this.time*1.4+q.phase);
    const step=dt*speed,limit=rims[q.zone]-q.r-.25;
    q.x=clamp(q.x+step*Math.cos(q.a),-limit,limit);
    q.y=clamp(q.y+step*Math.sin(q.a),-limit,limit);
  }
  field(dt,speed=this.speed) {
    const p=this.p,r=this.radius;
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
      if(q.zone>this.stage) continue;
      const d=distance(q,this);
      // Set a hunter's number once, before it comes into view. Never move
      // the goalposts after the child has spotted a number to beat.
      if(q.lead && !q.scouted && d<32 && q.zone===this.stage) {
        q.scouted=true;
        q.n=Math.min(this.target,Math.max(6,p.level)+q.lead);q.r=sizeAt(q.n,3);
      }
      const safe=q.n<=p.level;
      if(this.hunter===q && (safe || d>8)) this.endHunt();
      if(d>14 && q.art!=='Bolt' && q.art!=='Runner' && (q.kind!==3 || safe)) continue;
      if(safe && this.effects.Magnet && d<this.magnetRange && d>.2) {
        const pull=dt*(p.wins>=9?12:8)/d;
        q.x+=(this.x-q.x)*pull;q.y+=(this.y-q.y)*pull;
      } else if(q.art==='Bolt') this.runBolt(q,d,dt);
      else if(q.art==='Runner') this.runBird(q,d,dt,speed);
      else if(q.kind===3 && !safe) this.hunt(q,d,dt);
      else if(q.kind) this.movePrey(q,d,safe,dt);
      if(this.height>=.9) continue;
      const reach=r*.78+q.r*.72;
      if(d<reach) {
        if(safe) {this.lastBite=this.time;this.eat(i);}
        else this.damage(0,mathText(q.n+' > '+p.level));
      } else if(safe) this.anticipate(q,d,reach);
      if(this.boss) return;
    }
    for(let i=this.coins.length-1;i>=0;i--) {
      const q=this.coins[i]; q.life-=dt;
      const d=distance(q,this);
      if(d<r+.46) {
        this.lastBite=this.time;
        this.coins.splice(i,1); p.rescued+=q.value; this.grow(q.value); if(this.boss) return;
      } else if(q.life<=0) this.coins.splice(i,1);
      else {
        this.anticipate(q,d,r+.46);
        if(this.effects.Magnet && d<this.magnetRange) { q.x+=(this.x-q.x)*dt*4; q.y+=(this.y-q.y)*dt*4; }
      }
    }
  }
  walls() {
    const limit=this.limit;
    // Each two-unit wall section can be the middle of a six-unit breach.
    // Old breaches persist, and returning through another section opens it too.
    for(let i=0;i<Math.min(this.p.wins,9);i++) {
      const rim=rims[i];
      if(Math.abs(Math.max(Math.abs(this.x),Math.abs(this.y))-rim)>this.radius+.34) continue;
      for(const axis of ['x','y']) {
        const wall=Math.sign(this[axis])*rim,along=axis==='x'?this.y:this.x;
        if(Math.abs(this[axis]-wall)>this.radius+.34 || inGap(this.holes,wall,axis,along)) continue;
        const center=clamp(Math.floor(along/2)*2+1,1-rim,rim-1);
        this.holes.push({wall,axis,center});
        const origin=axis==='x'?{x:wall,y:center}:{y:wall,x:center};
        this.burst(origin,'#ffcf58',28);this.event('break','Smash!');
      }
    }
    if(this.p.exit && Math.max(Math.abs(this.x),Math.abs(this.y))>=limit) {
      this.stage++;this.p.exit=false;this.hurt=1.6;this.checkpoint();
      this.event('zone',zones[this.stage]);return;
    }
    if(this.p.exit) return;
    const edge=limit-this.radius-.22;
    if(Math.abs(this.x)<=edge && Math.abs(this.y)<=edge) return;
    let u=Math.cos(this.angle),v=Math.sin(this.angle);
    if(Math.abs(this.x)>edge) {u=-Math.sign(this.x)*.28;v=Math.sign(v||1);}
    if(Math.abs(this.y)>edge) {v=-Math.sign(this.y)*.28;u=Math.sign(u||1);}
    this.aim=this.angle=Math.atan2(v,u);this.tailGrace=.95;
    this.x=clamp(this.x,-edge,edge);this.y=clamp(this.y,-edge,edge);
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
    this.angle+=clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-turn,turn);
    const speed=this.speed,step=dt*speed;
    this.x+=Math.cos(this.angle)*step; this.y+=Math.sin(this.angle)*step;
    this.walls();this.stream();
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
    if(this.boss) this.fight(dt); else if(!this.p.exit) this.field(dt,speed);
  }
}
