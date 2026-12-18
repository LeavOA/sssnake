'use strict';

// A hunt owns the only attack slot, including recording, warnings and repeats.
function initHunts(g) {
  g.hunter=null;g.peaceUntil=3;g.turnRate=0;
  g.meal=g.previousMeal=null;
}
function recordBite(g,x,y) {
  const mark=g.previousMeal||{};
  mark.x=x;mark.y=y;mark.time=g.time;
  g.previousMeal=g.meal;g.meal=mark;
}
function recordTrail(g,dt,turn) {
  g.turnRate=turn/dt;
  const q=g.hunter;
  if(!q || !q.recording) return;
  const trail=q.trace,last=trail[trail.length-1];
  // Sample actual displacement, not desired heading: boosts and turns count.
  if(distance(last,g)>=.34) trail.push({x:g.x,y:g.y});
  const sign=Math.abs(g.turnRate)>.65?Math.sign(turn):0;
  if(sign && sign!==q.lastTurn) q.bends++;
  q.lastTurn=sign;
}
function resetFoe(q) {
  q.cool=q.z=q.alert=q.wind=q.rush=q.wave=q.winding=q.hold=q.leg=q.chase=0;
  q.hidden=q.unreachable=q.acting=q.frozen=q.recording=false;
  q.path=q.post=q.trace=q.second=q.snack=null;
  q.flip=q.phase>2.5?-1:1;
}
function endHunt(g) {
  const q=g.hunter;
  if(!q) return;
  resetFoe(q);q.cool=6;g.hunter=null;g.peaceUntil=g.time+2;
}

function foeSegmentDistance(x,y,a,b) {
  const u=b.x-a.x,v=b.y-a.y,dx=x-a.x,dy=y-a.y;
  const t=clamp((dx*u+dy*v)/(u*u+v*v||1),0,1);
  return (dx-u*t)**2+(dy-v*t)**2;
}
// Both endpoints can be legal while a diagonal clips the inner rim. The
// smallest square radius along the segment occurs at an end or a diagonal.
function foeInside(q,a,b) {
  if(!habitatContains(q,b.x,b.y)) return false;
  if(!q.zone) return true;
  for(let s=-1;s<=1;s+=2) {
    const u=a.x+s*a.y,v=b.x+s*b.y;
    if(u*v<0 && Math.abs(a.x+(b.x-a.x)*u/(u-v))<rims[q.zone-1]+q.r) return false;
  }
  return true;
}
function foeObstacle(g,q,a,b) {
  for(const tile of g.tiles) {
    if(tile.type!=='Grove' && tile.type!=='Mud' && tile.type!=='Spikes') continue;
    if(foeSegmentDistance(tile.x,tile.y,a,b)<(q.r+.55)**2) return true;
  }
  return false;
}
function foeLanding(q) {return q.art==='Leaper'||q.art==='Magpie'||q.art==='Viper';}
const waveHalfGap=1.05,waveLimit=11,waveSpeed=8;
function waveHits(q,x,y,r,wave) {
  const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy);
  return Math.abs(d-wave)<r*.72+.19 && dx*Math.cos(q.gap)+dy*Math.sin(q.gap)<d*Math.cos(waveHalfGap);
}

// Try simple steering inputs, never pathfinding. Allow reaction time, apply the
// game's turn limit, and require head clearance all the way through the tell
// and attack. A stationary point outside the danger paint isn't an escape.
const foeDodges=[0,1.12,-1.12,1.65,-1.65];
const lockSeconds=1.4,flightSeconds=.68;
function foeEscape(g,q,turn) {
  const r=g.radius,reach=r*.78+q.r*.72+.2,pace=g.pace,warning=q.alert+q.wind;
  const path=q.path,landing=foeLanding(q),wave=q.art==='Ripple';
  const time=warning+(wave?waveLimit/waveSpeed:1.05);
  let x=g.x,y=g.y;
  for(let t=.09;t<time+.09;t+=.09) {
    const a=g.angle+Math.sign(turn)*Math.min(Math.abs(turn),Math.max(0,t-.27)*6.3);
    const step=.09*pace*(g.effects.Speed>t?1.75:g.effects.Slow>t?.55:1);
    x+=step*Math.cos(a);y+=step*Math.sin(a);
    const edge=Math.max(Math.abs(x),Math.abs(y));
    if(edge>g.limit-r-.42 || q.zone && edge<rims[q.zone-1]+r+.2) return false;
    if((x-q.x)**2+(y-q.y)**2<reach*reach) return false;
    for(let i=5;i<g.body.length;i++) {
      const b=g.body[i];
      if((x-b.x)**2+(y-b.y)**2<(1.38*r+.2)**2) return false;
    }
    for(const tile of g.tiles) if((x-tile.x)**2+(y-tile.y)**2<(r+.78)**2) return false;
    for(const f of g.food) {
      if(f===q || f.n<=g.p.level || f.hidden || f.unreachable) continue;
      if((x-f.x)**2+(y-f.y)**2<(r*.78+f.r*.72+.25)**2) return false;
    }
    if(t<warning) continue;
    if(wave && waveHits(q,x,y,r+.4,(t-warning)*waveSpeed+q.r)) return false;
    // An unlocked pursuit needs a head start that a slower hunter cannot close.
    if(q.art==='snake' && !path && (x-q.x)**2+(y-q.y)**2<(reach+pace*.84*(t-warning))**2) return false;
    if(!path || q.art==='Clock' && !turn) continue;
    for(let i=1;i<path.length;i++) {
      const b=path[i];
      if(foeSegmentDistance(x,y,landing?b:path[i-1],b)<reach*reach) return false;
    }
  }
  return true;
}
function foeLock(g,q,cobra=false) {
  if(!g.inView(q.x,q.y)) return false;
  const path=q.path;
  if(path) {
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i];
      // A stripe can run off the screen beyond the crossing. Requiring the
      // far end on screen disabled almost every crossing on narrow phones.
      if(!foeInside(q,a,b) || Math.hypot(b.x-q.homeX,b.y-q.homeY)>15) return false;
      if(foeLanding(q) && !g.inView(b.x,b.y)) return false;
      if(foeObstacle(g,q,foeLanding(q)?b:a,b)) return false;
    }
    q.next=1;
    q.a=Math.atan2(path[1].y-q.y,path[1].x-q.x);
    if(q.art==='Crab') q.a-=q.flip*Math.PI/2;
  }
  q.acting=false;q.hold=0;
  const lead=g.effects.Speed?.35:0;
  if(cobra) q.wind=1.25+lead;
  else q.alert=lockSeconds+lead;
  for(const turn of foeDodges) {
    if(foeEscape(g,q,turn)) return true;
    if(q.art==='Clock') break; // lifting the finger must suffice
  }
  return false;
}

function foePoint(q) {return {x:q.x,y:q.y};}
function foeAhead(g,seconds) {
  const a=g.angle+clamp(g.turnRate*.24,-.65,.65),d=seconds*g.pace;
  return {x:g.x+d*Math.cos(a),y:g.y+d*Math.sin(a)};
}
function foeLine(q,target,extra) {
  const a=Math.atan2(target.y-q.y,target.x-q.x);
  return [foePoint(q),{x:target.x+extra*Math.cos(a),y:target.y+extra*Math.sin(a)}];
}
function foeRail(g,q) {
  const path=[foePoint(q)],dx=g.x-q.x,dy=g.y-q.y;
  for(let i=1;i<q.rank;i++) {
    const side=(i===1?.36:-.36)*q.flip;
    path.push({x:q.x+dx*i/q.rank-dy*side,y:q.y+dy*i/q.rank+dx*side});
  }
  path.push(foePoint(g));return path;
}
function foeSwing(g,q) {
  if(!q.leg) {
    // Swing across the path, not through the spot the moving player has left.
    const target=foeAhead(g,lockSeconds+.9),length=distance(q,target);
    // Bound the diameter to the home leash even when approaching side-on.
    const d=Math.min(10.5,length),dx=(target.x-q.x)*d/length,dy=(target.y-q.y)*d/length;
    const r=Math.max(4.4,d*.68),offset=q.flip*Math.sqrt(r*r-d*d*.25)/d;
    q.post={x:q.x+dx/2-dy*offset,y:q.y+dy/2+dx*offset};
    q.arc=q.flip*(2*Math.asin(d/(2*r))+.74);
  }
  const post=q.post,a=Math.atan2(q.y-post.y,q.x-post.x),path=[foePoint(q)];
  const r=distance(q,post)*(q.leg===2?.71:1),sweep=q.leg===1?-q.arc:q.arc;
  const count=Math.ceil(Math.abs(sweep)*6);
  for(let i=q.leg===2?0:1;i<=count;i++) {
    const angle=a+sweep*i/count;
    path.push({x:post.x+r*Math.cos(angle),y:post.y+r*Math.sin(angle)});
  }
  return path;
}
function foeSnack(g,q,from,skip) {
  let best=null,score=-Infinity;
  for(const f of g.food) {
    if(f===skip || f.kind===3 || f.zone!==q.zone || f.n>g.p.level || f.hidden || f.unreachable) continue;
    const d=distance(from,f);
    if(d<.5 || d>14 || !g.inView(f.x,f.y) || !foeInside(q,from,f) || foeObstacle(g,q,f,f)) continue;
    const value=(q.rank===1?0:f.value*16)-d;
    if(value>score) {score=value;best=f;}
  }
  return best;
}
function foeMeal(g,q,mark) {
  return mark && g.time-mark.time<7 && distance(q,mark)<14 && g.inView(mark.x,mark.y) && foeInside(q,q,mark);
}
// All targets are copied at lock. A fleeing snack or another bite never moves
// the aim of an attack whose marks have already appeared on the ground.
function foePlan(g,q) {
  const rank=q.rank;
  q.a=Math.atan2(g.y-q.y,g.x-q.x);
  switch(q.art) {
    case 'snake':
      q.chase=rank===1?3:4;
      break;
    case 'Ram':
      q.path=foeLine(q,rank===1?g:foeAhead(g,lockSeconds+.48),2.1);
      break;
    case 'Crab': {
      if(q.leg) {q.path.reverse();q.flip*=-1;break;}
      const u=Math.cos(g.angle),v=Math.sin(g.angle);
      const side=((q.x-g.x)*v-(q.y-g.y)*u>=0?1:-1)*(rank===1?2.35:4);
      const crossing=foeAhead(g,lockSeconds+Math.abs((q.x-g.x)*v-(q.y-g.y)*u)/7.1);
      q.path=[foePoint(q),{x:crossing.x-v*side,y:crossing.y+u*side}];
      break;
    }
    case 'Viper': {
      const mark=q.leg?q.second:g.meal;
      if(!q.leg && !foeMeal(g,q,mark)) return false;
      if(!q.leg && rank>1 && foeMeal(g,q,g.previousMeal) && distance(mark,g.previousMeal)>1) {
        const meal=g.previousMeal;
        q.second={x:meal.x,y:meal.y,time:meal.time};
      }
      q.path=[foePoint(q),foePoint(mark)];q.hidden=q.unreachable=true;
      break;
    }
    case 'Leaper':
      q.path=[foePoint(q),rank===1?foePoint(g):foeAhead(g,lockSeconds+flightSeconds)];
      break;
    case 'Clock':
      q.path=foeRail(g,q);q.frozen=true;
      break;
    case 'Swing':
      q.path=foeSwing(g,q);
      break;
    case 'Magpie': {
      let snack;
      if(q.leg && rank===3) snack=q.second;
      else {
        q.snack=foeSnack(g,q,q,q.snack);
        if(q.snack) snack=foePoint(q.snack);
      }
      if(!snack) {
        if(q.leg) return false;
        // With nothing left to guard, patrol the approach to the nest.
        snack={x:(q.homeX+g.x)*.5,y:(q.homeY+g.y)*.5};
      } else if(!q.leg && rank===3) {
        const next=foeSnack(g,q,snack,q.snack);
        if(next) q.second=foePoint(next);
      }
      q.path=[foePoint(q),snack];
      break;
    }
    case 'Echo':
      q.recording=true;q.trace=[foePoint(g)];q.bends=q.lastTurn=0;
      q.chase=rank===1?.78:rank===2?1.2:1.85;
      return true;
    case 'Ripple':
      if(!q.leg) q.gap=q.a+q.flip*.48;
      else q.gap-=q.flip*.38;
      q.wave=0;
      break;
  }
  return foeLock(g,q);
}
function foeReplay(g,q,dt) {
  q.chase-=dt;
  if(q.chase>0 && !(q.bends>=2 && q.rank===3 && q.chase<.65)) return;
  q.recording=false;
  const trace=q.trace,start=trace[0];
  if(distance(trace[trace.length-1],g)>.05) trace.push(foePoint(g));
  if(trace.length<2) {endHunt(g);return;}
  // Translate, never rotate or mirror. Reuse the sampled polyline for replay.
  const dx=q.x-start.x,dy=q.y-start.y;
  for(const p of trace) {p.x+=dx;p.y+=dy;}
  q.path=trace;q.trace=null;
  if(!foeLock(g,q)) endHunt(g);
}
function foePursue(g,q,d,dt) {
  q.chase-=dt;
  if(q.chase<=0) {
    if(q.rank===4 && d<5) {
      q.path=foeLine(q,g,4.8-d);
      if(foeLock(g,q,true)) return;
    }
    endHunt(g);return;
  }
  const ahead=q.rank>=3?Math.min(d*.52,g.pace*.58):0;
  const angle=g.angle+clamp(g.turnRate*.2,-.55,.55);
  const aim=Math.atan2(g.y-q.y+ahead*Math.sin(angle),g.x-q.x+ahead*Math.cos(angle));
  const turn=(q.rank===1?2.6:4.8)*dt;
  q.a+=clamp(Math.atan2(Math.sin(aim-q.a),Math.cos(aim-q.a)),-turn,turn);
  const step=g.pace*.84*dt,x=q.x+step*Math.cos(q.a),y=q.y+step*Math.sin(q.a);
  if(!habitatContains(q,x,y)) {endHunt(g);return;}
  for(const tile of g.tiles) {
    if((tile.type==='Grove'||tile.type==='Mud'||tile.type==='Spikes' && spike(g.time+tile.phase)>.45) &&
       (x-tile.x)**2+(y-tile.y)**2<(q.r+.55)**2) {
      g.burst(q,'#ffdf60');endHunt(g);return;
    }
  }
  q.x=x;q.y=y;
}
function foeFinishLeg(g,q) {
  const repeat=q.art==='Swing'?q.leg+1<q.rank:!q.leg && (
    q.art==='Crab' && q.rank===3 || q.art==='Viper' && q.second || q.art==='Leaper' && q.rank===3 ||
    q.art==='Magpie' && (q.second || q.rank===4) || q.art==='Ripple' && q.rank===2);
  if(repeat) {
    q.leg++;
    if(foePlan(g,q)) return;
  }
  endHunt(g);
}
function foeAdvance(g,q,d,dt) {
  if(q.art==='Ripple') {
    q.wave+=waveSpeed*dt;
    if(waveHits(q,g.x,g.y,g.radius,q.wave)) g.damage(0,mathText(q.n+' > '+g.p.level));
    if(q.wave>=waveLimit) foeFinishLeg(g,q);
    return;
  }
  if(!q.path) {foePursue(g,q,d,dt);return;}
  const path=q.path;
  let speed=9;
  if(q.art==='Clock') {
    const rate=Math.abs(g.turnRate);
    q.frozen=rate<=.65;
    if(q.frozen) return;
    speed=3+Math.min(6,rate);
  } else if(q.art==='snake') {speed=10;q.rush=Math.max(0,q.rush-dt);}
  else if(q.art==='Echo') speed=g.pace*1.28;
  else if(q.art==='Swing') speed=6.4;
  else if(q.art==='Crab') speed=7.1;
  else if(foeLanding(q)) {
    q.unreachable=true;
    const len=distance(path[0],path[1]);
    // The last viper's linked burrows form a shortcut between marked meals.
    speed=q.art==='Viper' && q.rank===3 && q.leg?len/.32:Math.min(13,len/flightSeconds);
    if(q.art!=='Viper' && len>0) q.z=2.6*Math.sin(Math.PI*Math.min(1,(distance(q,path[0])+dt*speed)/len));
  }
  let step=speed*dt;
  while(q.next<path.length) {
    const p=path[q.next],left=distance(q,p);
    q.a=Math.atan2(p.y-q.y,p.x-q.x);
    if(q.art==='Crab') q.a-=q.flip*Math.PI/2;
    if(q.art==='Clock') q.winding+=Math.min(step,left)*4;
    if(step<left) {
      q.x+=(p.x-q.x)*step/left;q.y+=(p.y-q.y)*step/left;return;
    }
    q.x=p.x;q.y=p.y;step-=left;q.next++;
  }
  if(foeLanding(q)) {
    q.z=0;q.hidden=q.unreachable=q.acting=false;
    q.hold=q.art==='Magpie'?1.25:.58;
  } else foeFinishLeg(g,q);
}
function hunt(g,q,d,dt) {
  q.cool-=dt;
  const home=Math.hypot(q.x-q.homeX,q.y-q.homeY),art=q.art;
  if(g.hunter!==q) {
    const range=art==='Viper'?12:art==='Magpie'?9:art==='snake'?5.5:7;
    if(!g.hunter && g.time>=g.peaceUntil && q.cool<=0 && d<range && d>g.radius+q.r+.7 &&
       g.p.level>=5 && g.hurt<=0 && g.dashTime<=0 && q.zone===g.stage && region(g.x,g.y)===q.zone &&
       !g.effects.Shield && g.inView(q.x,q.y) && (art!=='Viper'||g.meal)) {
      if(foePlan(g,q)) {g.hunter=q;q.timeout=art==='Clock'?6:11;return;}
      resetFoe(q);q.cool=.42;
    }
    // A returning animal never walks into the player after its warning ends.
    if(art!=='Clock' && home>.1 && d>5) {
      const a=Math.atan2(q.homeY-q.y,q.homeX-q.x),step=dt*2.2;
      const x=q.x+step*Math.cos(a),y=q.y+step*Math.sin(a);
      if(habitatContains(q,x,y)) {q.a=a;q.x=x;q.y=y;}
    }
    return;
  }
  q.timeout-=dt;
  if(q.timeout<=0 || d>(art==='snake'?8:14) || home>15 || g.effects.Shield || region(g.x,g.y)!==q.zone ||
     !g.inView(q.x,q.y)) {endHunt(g);return;}
  if(q.recording) {foeReplay(g,q,dt);return;}
  if(q.hold>0) {
    q.hold-=dt;
    if(q.hold<=0) foeFinishLeg(g,q);
    return;
  }
  if(q.alert>0 || q.wind>0) {
    if(art==='snake' && !q.wind) q.a=Math.atan2(g.y-q.y,g.x-q.x);
    q.alert=q.alert>dt+1e-9?q.alert-dt:0;q.wind=q.wind>dt+1e-9?q.wind-dt:0;
    if(!q.alert && !q.wind) {
      q.acting=true;
      if(art==='snake' && q.path) q.rush=.48;
      if(art==='Ripple') q.wave=q.r;
    }
    return;
  }
  foeAdvance(g,q,d,dt);
}

// Warning geometry uses the very same points as motion and collision. No
// animation clock is required to read the arrows, landing rings or safe gap.
const foeRed='#ee344a',foeGold='#ffcd50',foeMint='#55ffe1';
function foeArrow(m,x,y,a,color) {
  m.frame(x,y,.092,a);
  for(let s=-1;s<=1;s+=2) m.box(-.17,s*.14,0,.245,.075,.04,color,-s*.68);
}
function foePaintLine(m,a,b,width,color,arrow) {
  const angle=Math.atan2(b.y-a.y,b.x-a.x),len=distance(a,b);
  m.frame(a.x,a.y,.05,angle);
  if(width) {
    for(let s=-1;s<=1;s+=2) m.box(len*.5,s*width,0,len*.5,.067,.035,color);
  } else m.box(len*.5,0,0,len*.5+.025,.075,.034,color);
  if(arrow) foeArrow(m,b.x,b.y,angle,foeGold);
}
function foeRipple(m,q) {
  const r=q.wave||q.r+.65,start=q.gap+waveHalfGap,arc=tau-2*waveHalfGap;
  const n=Math.ceil(arc*r/.67);
  m.frame(q.x,q.y,.11);
  for(let i=0;i<n;i++) {
    const a=start+(i+.5)*arc/n;
    m.box(r*Math.cos(a),r*Math.sin(a),0,q.wave?.17:.095,r*arc*.52/n,q.wave?.13:.065,foeRed,a);
  }
  for(let s=-1;s<=1;s+=2) {
    m.frame(q.x,q.y,.08,q.gap+s*waveHalfGap);
    for(let x=r;x<waveLimit;x+=.96) m.box(x,0,0,.31,.08,.052,foeMint);
  }
  for(let x=r+.28;x<waveLimit;x+=1.9)
    foeArrow(m,q.x+x*Math.cos(q.gap),q.y+x*Math.sin(q.gap),q.gap,foeMint);
}
function foeCues(m,g,q,t) {
  if(g.hunter!==q) return;
  if(q.recording) {
    const trail=q.trace;
    for(let i=1;i<trail.length;i++) {
      const p=trail[i];m.frame(p.x,p.y,g.height+g.radius*2.55);
      m.ell(0,0,0,.15,.15,.135,foeMint);
    }
    return;
  }
  if(q.art==='Ripple') {foeRipple(m,q);return;}
  const path=q.path;
  if(!path) {
    if(q.alert>0) foeArrow(m,q.x+q.r*1.9*Math.cos(q.a),q.y+q.r*1.9*Math.sin(q.a),q.a,foeGold);
    return;
  }
  const reach=g.radius*.78+q.r*.72,last=path[path.length-1];
  if(q.post) {
    m.frame(q.post.x,q.post.y);
    m.cyl(0,0,.52,.34,.34,.52,'#8b5036');m.cyl(0,0,1.07,.38,.38,.1,foeGold);
    m.rod(0,0,.68,q.x-q.post.x,q.y-q.post.y,.55*q.r,.1,'#bd813f');
  }
  if(foeLanding(q)) {
    ring(m,last.x,last.y,.08,reach,foeRed,20);
    if(q.alert>0) {
      const radius=q.art==='Viper'?1.5-q.alert*.28:1+q.alert*.45;
      ring(m,last.x,last.y,.09,reach*radius,foeGold);
    }
    if(q.second && !q.leg) {
      ring(m,q.second.x,q.second.y,.07,reach,foeGold);
      if(q.art==='Magpie' || q.rank===3) foePaintLine(m,last,q.second,0,foeGold,true);
    }
    if(q.art==='Viper') {
      if(q.hidden) {
        m.frame(q.x,q.y);
        m.ell(0,0,.06,q.r*.72,q.r*.72,.24,'#875333');
        ring(m,q.x,q.y,.14,q.r*.88,foeGold,12);
      }
      if(q.rank===3 && q.leg) foePaintLine(m,path[0],last,0,foeRed,true);
    } else if(!q.hold) foePaintLine(m,q,last,0,foeGold,true);
    return;
  }
  const stripe=q.art==='Ram'||q.art==='Crab'||q.art==='snake';
  for(let i=q.next;i<path.length;i++) {
    const a=i===q.next?q:path[i-1],b=path[i];
    foePaintLine(m,a,b,stripe?reach:0,foeRed,!stripe && (i%5===0 || i===path.length-1 || q.art==='Clock'));
    if(stripe) {
      const angle=Math.atan2(b.y-a.y,b.x-a.x),len=distance(a,b);
      for(let s=.9;s<len;s+=1.05) foeArrow(m,a.x+s*Math.cos(angle),a.y+s*Math.sin(angle),angle,foeRed);
    }
  }
}
