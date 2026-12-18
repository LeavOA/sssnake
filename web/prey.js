'use strict';

function resetPrey(q) {
  q.mode='';q.age=q.z=q.signal=q.pulse=q.effort=q.tired=0;
  q.hidden=q.unreachable=q.drafting=false;
  q.flip=q.phase>2.5?1:-1;
  if(q.art==='Glowbug' || q.art==='Bubble' || q.art==='Runner' && q.rank===5) {
    if(!q.trail) q.trail=new Float64Array(28);
    q.trailHead=q.trailSize=0;
  }
}
function preyMode(q,mode) { q.mode=mode;q.age=0; }
function preyAngle(a) { return Math.atan2(Math.sin(a),Math.cos(a)); }

// Pick a lane that fits inside the perimeter before showing the destination.
function preyLane(q,a,len,fromX=q.x,fromY=q.y) {
  for(let i=0;i<4;i++) {
    const b=a+(i===3?Math.PI:escapeTurns[i]),x=fromX+len*Math.cos(b),y=fromY+len*Math.sin(b);
    if(habitatContains(q,x,y,.75)) return b;
  }
  // At a corner all four cardinal candidates can graze one of the walls.
  const inward=Math.atan2(-fromY,-fromX);
  return habitatContains(q,fromX+len*Math.cos(inward),fromY+len*Math.sin(inward),.75)?inward:null;
}
function preyWalk(q,a,len) {
  const turn=q.wallTurn;
  let heading=wallHeading(q,a,q.r);
  // After rounding a corner the original target may be directly behind us.
  // Curve back over distance instead of snapping through a half-turn.
  if(q.wallTurn) q.recoverTurn=0;
  else if(turn || q.recoverTurn) {
    const diff=preyAngle(heading-q.a),step=len*1.45;
    if(Math.abs(diff)>step) {
      const side=Math.abs(diff)>2.85?(turn || q.recoverTurn):Math.sign(diff);
      const next=q.a+side*step;
      if(habitatContains(q,q.x+len*Math.cos(next),q.y+len*Math.sin(next))) {
        heading=next;q.recoverTurn=side;
      } else q.recoverTurn=0;
    } else q.recoverTurn=0;
  }
  q.a=heading;q.x+=len*Math.cos(heading);q.y+=len*Math.sin(heading);
}
function preyToward(q,x,y,len) {
  const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy);
  if(!habitatContains(q,x,y)) {
    preyWalk(q,Math.atan2(dy,dx),len);
    return false;
  }
  // A checked waypoint is reachable along the entire straight segment.
  q.wallTurn=q.recoverTurn=0;
  if(d>0) q.a=Math.atan2(dy,dx);
  if(d<=len) {q.x=x;q.y=y;return true;}
  q.x+=dx*len/d;q.y+=dy*len/d;
  return false;
}
function preyMark(q,a,len) {
  const lane=preyLane(q,a,len);
  if(lane!==null) q.a=lane;
  else len=0;
  q.tx=q.x+len*Math.cos(q.a);q.ty=q.y+len*Math.sin(q.a);
}
// Consume the remaining distance in the remaining time. The marked lane
// has already been checked, so this also takes the final step exactly.
function preyFlight(q,dt,duration) {
  const u=Math.min(1,q.age/duration);
  if(q.age>0) {
    const step=Math.min(1,dt/(duration-q.age+dt));
    q.x+=(q.tx-q.x)*step;q.y+=(q.ty-q.y)*step;
  }
  return u;
}
function preyAhead(g,q,speed) {
  const lead=clamp(speed*.81,3.9,6.8);
  const dx=g.x+lead*Math.cos(g.angle)-q.x,dy=g.y+lead*Math.sin(g.angle)-q.y;
  preyMark(q,Math.atan2(dy,dx),Math.hypot(dx,dy));
}
function preyRoam(q,a,range) {
  const x=q.homeX-q.x,y=q.homeY-q.y;
  return x*x+y*y>range*range?Math.atan2(y,x):a;
}

// Space samples by distance so a sprint doesn't stretch or break a trail.
function preyTrack(q,spacing) {
  const b=q.trail,i=q.trailHead,dx=q.x-b[i],dy=q.y-b[i+1];
  if(q.trailSize && dx*dx+dy*dy<spacing*spacing) return;
  const j=q.trailHead=(i+2)%b.length;
  b[j]=q.x;b[j+1]=q.y;q.trailSize=Math.min(b.length,q.trailSize+2);
}
function inSlipstream(g,q) {
  for(let i=0;i<q.trailSize;i+=2) {
    const j=(q.trailHead-i+q.trail.length)%q.trail.length;
    const dx=g.x-q.trail[j],dy=g.y-q.trail[j+1];
    if(dx*dx+dy*dy<.94) return true;
  }
  return false;
}
// Courses are relative to the speed pad; the same gates draw the chevrons.
const boltTracks=[[[9,0]],[[2,0],[4,2.35],[9,2.35]],[[2,0],[4,2],[7,-2],[10,-2]]];
function runBolt(g,q,d,dt) {
  const track=boltTracks[q.rank-1];
  if(d<4.6 && q.gate<track.length) q.running=true;
  else if(d>6.5) {q.running=false;q.gate=0;}
  if(!q.running) {
    if(!q.gate && preyToward(q,q.homeX,q.homeY,dt*2.7)) q.a=q.pad.a;
    return;
  }
  const [along,side]=track[q.gate],u=Math.cos(q.pad.a),v=Math.sin(q.pad.a);
  if(preyToward(q,q.homeX+u*along-v*side,q.homeY+v*along+u*side,dt*g.pace*1.13)) {
    if(++q.gate===track.length) q.running=false;
  }
}
function paceBird(g,q,d,dt,speed) {
  q.signal=0;q.drafting=false;
  if(q.tired>0) {q.tired=Math.max(0,q.tired-dt);return;}
  if(d>=5.5) {
    q.effort=Math.max(0,q.effort-dt*2);
    if(q.rank===5) q.trailSize=0;
    if(d>=7) preyToward(q,q.homeX,q.homeY,dt*2.6);
    return;
  }
  const away=Math.atan2(q.y-g.y,q.x-g.x),following=Math.cos(away-g.angle)>.45;
  if(q.rank===5) {
    preyTrack(q,.45);q.drafting=following && inSlipstream(g,q);
  }
  q.effort=Math.max(0,q.effort+dt*(q.drafting?1.65:following?1:-.5));
  if(q.effort>=pursuitTime) {
    q.tired=restTime;q.effort=0;q.drafting=false;q.trailSize=0;return;
  }
  let bend=0;
  if(q.rank>1) {
    const triple=q.rank>=4;
    const leg=triple?Math.min(2,Math.floor(q.effort/1.14)):q.rank===3 && q.effort>=1.85?1:0;
    const side=leg===1?-q.flip:q.flip;
    const u=triple?(q.effort-leg*1.14-.42)/.72:q.effort-(leg?2.38:.82);
    if(triple && u<.32) q.signal=side;
    if(u>0 && u<1) bend=side*(triple?.81:.56)*Math.sin(Math.PI*u);
  }
  preyWalk(q,away+bend,dt*speed);
}
function steerBeetle(q,dt) {
  if(!q.mode || q.age>=1.68-.16*(q.rank-1)) {
    preyMode(q,'point');q.flip=-q.flip;
    const bend=q.rank===1?0:q.rank===2?.69:1.24;
    const a=preyRoam(q,q.a+q.flip*bend,3.2);
    const lane=preyLane(q,a,2.2);
    q.signal=preyAngle((lane===null?a:lane)-q.a);
  }
  if(q.age<.56) return;
  if(q.mode==='point') {q.a+=q.signal;q.signal=0;q.mode='scurry';}
  preyWalk(q,q.a,dt*(q.age<.9?3.5+.5*q.rank:.57));
}
// A shared polyline per rank. Travel by distance, not by angle: the bug
// doesn't slow to a crawl on a tight bend or race through the crossing.
const glowTracks=[1,2,3,4].map(rank=>{
  const points=[],rx=rank===1?4.1:rank===2?5:6,ry=2.4;
  const steps=rank===4?72:96;
  for(let i=0;i<steps;i++) {
    const t=i/steps,a=t*tau;
    const x=rx*(rank===4?2*t-1:Math.sin(a));
    const y=ry*(rank===1?Math.cos(a):Math.sin(a*(rank===2?2:rank===3?4:3)));
    points.push({x,y});
  }
  if(rank===4) points.push({x:rx,y:0}); // straight return to the first gate
  return {rx,ry,points,speed:5.1+rank*1.05};
});
function glowFlight(g,q,dt) {
  const track=glowTracks[q.rank-1],points=track.points;
  if(!q.mode) {
    preyHub(q,track.rx,track.ry);
    q.gate=Math.floor(q.phase/tau*points.length);
    preyMode(q,'enter');
  }
  let left=dt*track.speed;
  while(left>0) {
    const point=points[q.gate],x=q.hubX+point.x,y=q.hubY+point.y;
    const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy);
    if(q.mode==='enter') {
      if(!preyToward(q,x,y,left)) break;
      preyMode(q,'loop');
    } else if(d>left) {
      q.a=Math.atan2(dy,dx);q.x+=dx*left/d;q.y+=dy*left/d;
      break;
    } else { q.x=x;q.y=y; }
    left-=d;
    q.gate=(q.gate+1)%points.length;
  }
  q.z=.24+.14*Math.sin((g.time+q.phase)*4);
  preyTrack(q,.34);
}
function puffGust(q,dt) {
  if(!q.mode || q.age>1.8-q.rank*.12) {
    if(!q.mode) q.gust=0;
    const turn=q.rank===4?q.gust*Math.PI/2:q.rank===3?(q.gust%2?1:-1)*1.1:0;
    q.gust=(q.gust+1)%4;
    q.a=preyRoam(q,q.phase+turn,4);
    preyMode(q,'calm');
  }
  const u=(q.age-.44)/(1.36-q.rank*.12);
  const gust=Math.max(0,Math.sin(Math.PI*u));
  q.z=.09+.4*gust;
  if(u>0) {
    q.mode='gust';
    preyWalk(q,q.a,dt*gust*(2.5+q.rank*.74));
  }
}

// Both jumpers commit to the very shadow/leaf the player saw. Only the
// high part of the arc is out of bite range; waiting is a real opening.
function markedJump(g,q,d,dt) {
  const cricket=q.art==='Chime';
  if(q.mode==='rest') {
    if(q.age<2.3) return;
    preyMode(q,'');
  }
  if(!q.mode) {
    if(d>(cricket?8.6:5.5)) return;
    q.second=false;q.jumps=q.rank===(cricket?2:3)?2:1;
    const away=Math.atan2(q.y-g.y,q.x-g.x),side=cricket?.74:q.rank>1?1.19:.22;
    preyMark(q,away+q.flip*side,cricket?(q.jumps===2?2.1:3.65):2.65);
    if(q.jumps===2) {
      const len=cricket?4.3:3.1;
      const lane=preyLane(q,away-q.flip*(cricket?.98:1.37),len,q.tx,q.ty);
      if(lane===null) q.jumps=1;
      else {
        q.nextX=q.tx+len*Math.cos(lane);q.nextY=q.ty+len*Math.sin(lane);
      }
    }
    preyMode(q,cricket?'pulse':'crouch');
  }
  if(q.mode==='pulse') {
    q.pulse=Math.max(0,Math.sin(tau*q.age/.34));
    if(q.age<1.02) return;
    q.pulse=0;preyMode(q,q.rank===2?'pause':'hop');
  } else if(q.mode==='crouch' || q.mode==='pause') {
    if(q.age<(q.mode==='pause'?.44:q.second?.3:.66)) return;
    preyMode(q,'hop');
  }
  const u=preyFlight(q,dt,cricket?.42:.48);
  q.z=4*u*(1-u)*(cricket?1.68:1.25);q.unreachable=q.z>.72;
  if(u<1) return;
  if(--q.jumps) {
    q.second=true;
    q.a=Math.atan2(q.nextY-q.ty,q.nextX-q.tx);q.tx=q.nextX;q.ty=q.nextY;
    preyMode(q,'crouch');
  } else preyMode(q,'rest');
}
function bubbleSwim(g,q,d,dt) {
  if(q.mode==='surface') {
    if(q.age<1.85) {
      if(q.rank>=2) preyWalk(q,q.a,dt*.54);
      return;
    }
    preyMode(q,'');
  }
  q.hidden=q.unreachable=true;
  if(!q.mode || q.mode==='breathe') {
    if(!q.mode && d<=8.7) preyMode(q,'breathe');
    const hook=q.rank>=3 && q.age>=.52 && q.mode==='breathe';
    const turn=hook?q.flip*(q.rank===4?4.1:2.25):.48*Math.sin(g.time+q.phase);
    preyWalk(q,preyRoam(q,q.a+dt*turn,3.8),dt*(hook?3.1:.85+.16*q.rank));
    preyTrack(q,.29);
    if(!q.mode || q.age<(q.rank>=3?1.04:.52)) return;
    preyMode(q,'rise');preyMark(q,q.a,q.rank===1?0:1.48);
  }
  if(preyFlight(q,dt,.78)<1) return;
  q.hidden=q.unreachable=false;q.trailSize=0;preyMode(q,'surface');
}
function peekMouse(g,q,d,dt) {
  if(q.mode==='rest') {
    if(q.age<3.8) return;
    preyMode(q,'');
  }
  if(!q.mode) {
    if(d>8.8) return;
    q.hops=q.rank===1?0:q.rank;
    q.waitForApproach=false;
    preyMode(q,'hide');
  }
  if(q.mode==='hide') {
    q.hidden=q.unreachable=true;
    q.a=Math.atan2(g.y-q.y,g.x-q.x);
    const approaching=Math.cos(q.a-g.angle)<-.59;
    if(d<5.8 && approaching) q.waitForApproach=false;
    if(d>8.8 || approaching || q.waitForApproach || q.rank>1 && q.age<.18) return;
    q.hidden=false;preyMode(q,'ears');
    if(q.hops) {
      // First leap away, then circle the burrow instead of bouncing back
      // and forth between the same two holes or fleeing across the map.
      const a=q.hops===q.rank?q.a+Math.PI+q.flip*.72:
        Math.atan2(q.y-q.homeY,q.x-q.homeX)+q.flip*1.96;
      preyMark(q,a,4+q.rank*.42);
    }
  }
  if(q.mode==='ears') {
    if(q.age<.52) return;
    q.unreachable=false;preyMode(q,'out');
  }
  if(q.mode==='out') {
    if(q.age<(q.rank===1?3.4:q.rank===2?.32:.19) || q.hops && d>5.8) return;
    if(!q.hops) {preyMode(q,'hide');q.hidden=q.unreachable=true;return;}
    q.fromX=q.x;q.fromY=q.y;preyMode(q,'leap');
  }
  if(q.mode==='leap') {
    const u=preyFlight(q,dt,q.rank===2?.44:.32);
    q.z=4.4*u*(1-u);q.unreachable=q.z>.72;
    if(u<1) return;
    if(--q.hops) {preyMode(q,'hide');q.waitForApproach=q.hidden=q.unreachable=true;}
    else preyMode(q,'rest');
  }
}

// First get abreast. Reflection then preserves the midpoint on a fixed
// seam: turning toward it makes the mink turn toward it just as sharply.
function mirrorMink(g,q,d,dt,speed) {
  if(d>9.4 || !q.mode && d>7.6) {q.mode='';return;}
  if(!q.mode) {
    q.flip=(q.y-g.y)*Math.cos(g.angle)>(q.x-g.x)*Math.sin(g.angle)?1:-1;
    q.switched=false;q.lag=0;preyMode(q,'pair');
  }
  if(q.mode==='mirror') {
    if(q.rank===3 && !q.switched && (d<3.35 || q.age>=1.5)) {
      q.switched=true;q.flip=-q.flip;preyMode(q,'cross');
    } else {
      if(q.rank>1 && Math.abs(preyAngle(g.angle-q.heading))>.32 && q.lag<=0) {
        q.lag=q.rank===2?.28:.19;
      }
      if(q.lag>0) q.lag-=dt;
      if(q.lag<=0) q.heading=g.angle;
      preyWalk(q,2*q.seam-q.heading,dt*speed);
      return;
    }
  }
  if(q.mode==='cross' && q.age<.46) {
    preyToward(q,g.x+4.2*Math.cos(g.angle),g.y+4.2*Math.sin(g.angle),dt*(speed+6.5));
    return;
  }
  q.heading=g.angle;
  for(let i=0;i<2;i++) {
    const side=i?-q.flip:q.flip,seam=g.angle+(q.rank>1?side*.31:0);
    const x=g.x-side*4.1*Math.sin(seam),y=g.y+side*4.1*Math.cos(seam);
    if(!habitatContains(q,x,y,.6)) continue;
    q.flip=side;q.seam=seam;
    if(preyToward(q,x,y,dt*(speed+6.5))) preyMode(q,'mirror');
    return;
  }
  preyWalk(q,Math.atan2(-q.y,-q.x),dt*speed);
}
// Leave clearance for the entire circuit, even at a habitat corner.
function preyHub(q,rx,ry) {
  const outer=arenaRadius-q.r-1;
  q.hubX=clamp(q.homeX,rx-outer,outer-rx);
  q.hubY=clamp(q.homeY,ry-outer,outer-ry);
}
function flowerSpinner(q,dt) {
  if(!q.mode) {
    q.rx=q.rank===1?2.44:2.87;q.ry=q.rank===1?q.rx:1.85;
    preyHub(q,q.rx,q.ry);
    q.orbit=q.phase;preyMode(q,'enter');
  }
  if(q.mode==='orbit') {
    if(q.rank===3 && q.age>=2.45) {
      q.flip=-q.flip;q.orbit+=Math.PI;q.signal=0;preyMode(q,'sling');
    } else {
      q.signal=q.rank===3 && q.age>1.73?-q.flip:0;
      const end=Math.cos(q.orbit);
      q.orbit+=q.flip*dt*(q.signal?.55:.74+(q.rank===1?.61:1.65)*end*end);
    }
  }
  const x=q.hubX+q.rx*Math.cos(q.orbit),y=q.hubY+q.ry*Math.sin(q.orbit);
  if(preyToward(q,x,y,dt*(q.mode==='sling'?9:5.8)) && q.mode!=='orbit') preyMode(q,'orbit');
}
function hitchRide(g,q,d,dt,speed) {
  if(q.mode==='spill') {
    const u=preyFlight(q,dt,.49);
    q.z=4.8*u*(1-u);q.unreachable=q.z>.72;
    if(u===1) preyMode(q,'rest');
    return;
  }
  if(q.mode==='rest') {
    if(q.age<2.5) return;
    preyMode(q,'');
  }
  if(d>8.6) {q.mode='';q.signal=0;return;}
  const u=Math.cos(g.angle),v=Math.sin(g.angle);
  if(!q.mode) {
    q.flip=(q.y-g.y)*u>(q.x-g.x)*v?1:-1;
    q.heading=g.angle;q.returnTurn=false;preyMode(q,'pace');
  }
  const turn=preyAngle(g.angle-q.heading),arc=q.signal?turn*q.signal:Math.abs(turn);
  const hold=q.rank>=3?.23:0;
  const lead=q.mode==='ride'?Math.max(0,arc-hold)*2.9+(q.returnTurn?.66:0):0;
  const side=q.flip*(g.radius+q.r+.5),x=g.x+u*(lead-.62)-v*side,y=g.y+v*(lead-.62)+u*side;
  if(!habitatContains(q,x,y,.6)) {
    if(habitatContains(q,x+2*v*side,y-2*u*side,.6)) q.flip=-q.flip;
    else preyWalk(q,Math.atan2(-q.y,-q.x),dt*speed);
    q.signal=0;preyMode(q,'pace');return;
  }
  if(q.mode==='pace') {
    if(Math.abs(preyAngle(g.angle-q.heading))>.21) {q.heading=g.angle;q.age=0;}
    if(!preyToward(q,x,y,dt*(speed+5.8))) return;
    q.a=g.angle;
    if(q.age<(q.rank>=3?1.17:.58)) return;
    q.heading=g.angle;q.signal=q.rank===1?0:q.flip;preyMode(q,'ride');
  }
  q.x=x;q.y=y;q.a=g.angle;
  if(arc<0) q.heading=g.angle;
  if(arc<(q.rank===4?.48:.62) || q.age<.22) return;
  if(q.rank===4 && !q.returnTurn) {
    q.returnTurn=true;q.signal=-q.signal;q.heading=g.angle;q.age=0;return;
  }
  q.signal=0;preyAhead(g,q,speed);preyMode(q,'spill');
}
function kiteLanding(g,q) {
  if(q.rank<3) preyMark(q,q.heading,2.8+1.5*q.rank);
  else {
    // Lock the flyover once, at the bank. A wide turn can beat it to the
    // landing, and the marker never chases the player after it appears.
    let x=g.x,y=g.y;
    for(const part of g.body) {x+=part.x;y+=part.y;}
    const dx=x/(g.body.length+1)-q.x,dy=y/(g.body.length+1)-q.y;
    const a=Math.atan2(dy,dx);
    let len=Math.hypot(dx,dy)+4;
    while(len>1 && preyLane(q,a,len)!==a) len-=.5;
    preyMark(q,a,len);
  }
  preyMode(q,'land');
}
function kiteFlight(g,q,d,dt) {
  if(q.mode==='rest') {
    if(q.age<2.6+q.rank*.4) return;
    preyMode(q,'');
  }
  if(!q.mode) {
    if(d>4.1+.75*q.rank) {
      preyWalk(q,preyRoam(q,q.a+dt*Math.sin(g.time+q.phase),3.5),dt*1.16);
      return;
    }
    q.heading=Math.atan2(q.y-g.y,q.x-g.x);
    preyMode(q,'glide');
  }
  if(q.mode==='glide') {
    const u=Math.min(1,q.age/(.24+.3*q.rank));
    const bend=q.rank===1?0:q.rank===2?1.18*Math.sin(tau*u):2.6*u;
    preyWalk(q,q.heading+q.flip*bend,dt*5.7);
    q.z=2.1*Math.sin(Math.min(1,q.age/.3)*Math.PI/2);
    if(u===1) kiteLanding(g,q);
  } else {
    const u=preyFlight(q,dt,.56+.37*q.rank);
    q.z=2.1*(1-u*u);
    if(u===1) preyMode(q,'rest');
  }
  q.unreachable=q.z>.72;
}
function movePrey(g,q,d,dt,speed) {
  q.age+=dt;
  switch(q.art) {
    case 'beetle': steerBeetle(q,dt);break;
    case 'Glowbug': glowFlight(g,q,dt);break;
    case 'Puff': puffGust(q,dt);break;
    case 'Runner': paceBird(g,q,d,dt,speed);break;
    case 'Hopper': case 'Chime': markedJump(g,q,d,dt);break;
    case 'Bubble': bubbleSwim(g,q,d,dt);break;
    case 'Peek': peekMouse(g,q,d,dt);break;
    case 'Mirror': mirrorMink(g,q,d,dt,speed);break;
    case 'Spinner': flowerSpinner(q,dt);break;
    case 'Hitch': hitchRide(g,q,d,dt,speed);break;
    case 'Kite': kiteFlight(g,q,d,dt);break;
  }
}

// All gameplay tells use the encounter's simulation state, not the optional
// decorative animation clock. Keep marks on the ground in both renderers.
function preyTrail(m,q) {
  const gold=q.art==='Runner',bubble=q.art==='Bubble';
  const color=gold?(q.drafting?'#fffdd1':'#ffbe19'):bubble?'#67deff':'#ebff54';
  m.frame();
  for(let i=2;i<q.trailSize;i+=2) {
    const j=(q.trailHead-i+q.trail.length)%q.trail.length;
    const r=(gold?.23:bubble?.135:.18)*(1-i*.025);
    m.ell(q.trail[j],q.trail[j+1],bubble?.08:.13,r,r,r*.8,color);
  }
}
function preyArrow(m,x,y,a,color) {
  for(let side=-1;side<=1;side+=2) {
    const b=a+side*.67;
    m.box(x-.28*Math.cos(b),y-.28*Math.sin(b),.07,.34,.105,.05,color,b);
  }
}
function landingCue(m,q,x,y) {
  m.frame(x,y,.04,q.a);
  if(q.art==='Hopper') {
    m.ell(0,0,0,.92,.55,.067,'#168e50');m.ell(0,0,.065,.81,.46,.048,'#95ec48');
    m.box(-.09,0,.13,.82,.046,.028,'#fff9aa');
    for(let s=-1;s<=1;s+=2) m.box(.01,s*.17,.12,.28,.036,.026,'#fff9aa',s*.72);
  } else {
    m.shadow(0,0,1.2,1,.62);m.ell(0,0,0,.79,.69,.05,'#33425c');
    if(q.mode==='pause') {
      for(let s=-1;s<=1;s+=2) m.box(0,s*.19,.1,.37,.091,.045,'#ffe768');
    } else ring(m,x,y,.079,.83,'#fff28b',12);
    if(q.mode==='pulse' && x===q.tx && y===q.ty) ring(m,q.x,q.y,.09,q.r*(1.4+.68*q.pulse),'#ffe34b',12);
  }
}
function bubbleCue(m,q) {
  if(q.mode==='rise') {
    ring(m,q.tx,q.ty,.08,.74+.78*q.age,'#32c7ff');
    ring(m,q.tx,q.ty,.095,.63+.78*q.age,'#fffbea');
  }
  const breath=q.mode==='breathe'?Math.sin(Math.PI*(q.age%.52)/.52):0;
  const r=.22+.24*breath;
  m.frame(q.x,q.y,r*.58,q.a);
  m.ell(0,0,0,r,r,r,'#55dafa');m.ell(.18*r,.25*r,.83*r,.37*r,.37*r,.18*r,'#f6ffff');
  m.ell(-.39,.23,.11,.13,.13,.13,'#c6faff');
}
function mouseHole(m,x,y,r) {
  m.frame(x,y,.052,0,r);
  m.ell(0,0,0,1.11,.88,.09,'#e1a766');m.ell(0,0,.072,.89,.67,.068,'#432d45');
}
function mirrorCue(m,g,q) {
  m.frame((q.x+g.x)/2,(q.y+g.y)/2,.08,q.seam);
  const color=q.mode==='cross'?'#ffc541':'#67faff';
  for(let i=-5;i<=5;i++) {
    m.box(i*.74,0,0,.28,.072,.046,color);
    if(i%2===0) m.box(i*.74,0,.11,.102,.102,.12,'#fffcea',.78);
  }
  if(q.mode==='cross') preyArrow(m,0,q.flip*.87,q.flip*Math.PI/2,color);
}
function orbitCue(m,q) {
  m.frame(q.hubX,q.hubY,.062);
  for(let i=0;i<18;i++) {
    const a=i*tau/18;
    m.ell(Math.cos(a)*q.rx,Math.sin(a)*q.ry,0,.093,.093,.052,'#fff6a9');
    if(i%3===0) m.ell(.36*Math.cos(a),.36*Math.sin(a),.06,.39,.2,.085,'#ff83b0',a);
  }
  m.ell(0,0,.17,.32,.32,.17,'#ffca23');
  if(q.signal) {
    m.frame(q.x,q.y,.12,Math.atan2(q.hubY-q.y,q.hubX-q.x));preyArrow(m,1.68,0,0,'#ffba1c');
  }
}
function hitchCue(m,g,q) {
  m.frame(g.x,g.y,.075,g.angle);
  if(q.mode==='pace') {
    preyArrow(m,2.16,0,0,'#a6ff62');preyArrow(m,2.95,0,0,'#a6ff62');return;
  }
  for(let s=-1;s<=1;s+=2) {
    if(q.signal && q.signal!==s) continue;
    for(let i=1;i<=4;i++) m.box(1.05+i*.38,s*(.24+i*i*.061),0,.23,.087,.042,'#ffcd27',s*i*.22);
    preyArrow(m,2.91,s*1.6,s*.91,'#fff180');
  }
}
function featherCue(m,q) {
  m.frame(q.x,q.y,.44,-Math.PI/4);
  m.ell(.07,0,0,.86,.32,.13,'#22bdd4',0,.18);
  for(let s=-1;s<=1;s+=2) for(let i=-1;i<=1;i++) {
    m.ell(.18+i*.38,s*.14,.105+i*.068,.31,.13,.079,'#fffdcf',s*.47,.18);
  }
  m.rod(-.97,0,-.04,.72,0,.31,.062,'#ffad32');
}
function preyCues(m,g,q,t) {
  if(q.trailSize) preyTrail(m,q);
  switch(q.art) {
    case 'beetle':
      if(q.mode==='point') {
        m.frame(q.x,q.y,.06,q.a+q.signal);
        for(let i=0;i<3;i++) m.ell(q.r*1.4+i*.37,0,0,.11,.088,.055,'#fffaba');
      }
      break;
    case 'Bolt': {
      if(q.rank===1 || !g.inView(q.homeX,q.homeY) && !q.running) break;
      const track=boltTracks[q.rank-1];
      m.frame(q.homeX,q.homeY,.06,q.pad.a);
      for(let i=0;i<track.length-1;i++) {
        const [x,y]=track[i],[nx,ny]=track[i+1];
        preyArrow(m,x,y,Math.atan2(ny-y,nx-x),i===q.gate?'#ffb619':'#ffffd3');
      }
      break;
    }
    case 'Hopper': case 'Chime':
      if(q.mode && q.mode!=='rest') {
        landingCue(m,q,q.tx,q.ty);
        if(q.jumps===2) {
          landingCue(m,q,q.nextX,q.nextY);
          ring(m,q.nextX,q.nextY,.14,1.1,'#ffbf2b',12);
        }
      }
      break;
    case 'Bubble': if(q.hidden) bubbleCue(m,q);break;
    case 'Glowbug':
      if(q.mode) {
        const points=glowTracks[q.rank-1].points;
        m.frame(q.hubX,q.hubY,.06);
        for(let i=0;i<points.length;i+=6) m.ell(points[i].x,points[i].y,0,.1,.1,.056,'#eeff99');
        if(q.rank===4) preyArrow(m,0,0,Math.PI,'#eeff99');
      }
      break;
    case 'Peek':
      if(q.mode==='leap') mouseHole(m,q.fromX,q.fromY,q.r);
      else if(q.mode) mouseHole(m,q.x,q.y,q.r);
      if(q.hops && (q.mode==='ears' || q.mode==='out' || q.mode==='leap')) {
        mouseHole(m,q.tx,q.ty,q.r);ring(m,q.tx,q.ty,.12,q.r*1.21,'#ffdf70',12);
      }
      break;
    case 'Mirror': if(q.mode) mirrorCue(m,g,q);break;
    case 'Spinner': if(q.mode) orbitCue(m,q);break;
    case 'Puff':
      m.frame(q.x,q.y,q.z+.25,q.a);
      if(q.mode==='calm') preyArrow(m,1.75,0,0,'#fffddd');
      else for(let s=-1;s<=1;s+=2) m.box(-1.12,s*.38,0,.57+s*.13,.045,.042,'#fffddd');
      break;
    case 'Hitch':
      if(q.mode==='pace' || q.mode==='ride') hitchCue(m,g,q);
      if(q.mode==='spill') ring(m,q.tx,q.ty,.09,.93,'#a3ff61',12);
      break;
    case 'Kite':
      if(q.mode==='glide') featherCue(m,q);
      if(q.mode==='land') {
        ring(m,q.tx,q.ty,.09,.94,'#ffcd32',12);
        m.frame(q.x,q.y,.12,q.a);preyArrow(m,1.6,0,0,'#ffe476');
      }
      break;
  }
}
