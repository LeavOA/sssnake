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

// Choose the lane before showing a destination. At an inside corner both
// ends must share a safe half-plane, not just be legal points on the map.
function preyLane(q,a,len) {
  for(let i=0;i<4;i++) {
    const b=a+(i===3?Math.PI:escapeTurns[i]),x=q.x+len*Math.cos(b),y=q.y+len*Math.sin(b);
    if(!habitatContains(q,x,y)) continue;
    if(q.zone) {
      const edge=rims[q.zone-1]+q.r;
      if(!(q.x>=edge && x>=edge || q.x<=-edge && x<=-edge ||
           q.y>=edge && y>=edge || q.y<=-edge && y<=-edge)) continue;
    }
    return b;
  }
  return null;
}
function preyWalk(q,a,len) {
  const lane=preyLane(q,a,len);
  if(lane===null) return;
  q.a=lane;q.x+=len*Math.cos(lane);q.y+=len*Math.sin(lane);
}
function preyToward(q,x,y,len) {
  const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy);
  if(d>0) preyWalk(q,Math.atan2(dy,dx),Math.min(len,d));
  return d<=len && Math.abs(x-q.x)+Math.abs(y-q.y)<.001;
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
    const second=q.rank>=3 && q.effort>=1.85,side=second?-q.flip:q.flip;
    const u=q.effort-(second?2.38:.82);
    if(q.rank>=4 && u>=-.53 && u<.3) q.signal=side;
    if(u>0 && u<1) bend=side*.56*Math.sin(Math.PI*u);
  }
  preyWalk(q,away+bend,dt*speed);
}
function steerBeetle(q,dt) {
  if(!q.mode || q.age>=1.68) {
    preyMode(q,'point');q.flip=-q.flip;
    const bend=q.rank===1?0:q.rank===2?.69:1.24;
    const a=preyRoam(q,q.a+q.flip*bend,3.2);
    const lane=preyLane(q,a,2);
    q.signal=preyAngle((lane===null?a:lane)-q.a);
  }
  if(q.age<.56) return;
  if(q.mode==='point') {q.a+=q.signal;q.signal=0;q.mode='scurry';}
  preyWalk(q,q.a,dt*(1.1+.18*q.rank));
}
function driftPrey(g,q,dt) {
  const t=g.time+q.phase;
  if(q.art==='Glowbug') {
    const bend=Math.sin(t*(q.rank===3?2.25:1.65))*(q.rank===1?1.1:2.1);
    q.z=.24+.14*Math.sin(t*4);
    preyWalk(q,preyRoam(q,q.a+dt*bend,4),dt*(1.12+.26*q.rank));
    preyTrack(q,.28);
  } else {
    const gust=.5+.5*Math.sin(t*(1+.28*q.rank));
    q.z=.09+.31*gust;
    const wind=q.phase+1.6*Math.sin(t*(.48+.14*q.rank));
    preyWalk(q,preyRoam(q,wind,5),dt*(.5+gust*(1+.46*q.rank)));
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
    preyMark(q,away+q.flip*side,cricket?3.65:2.65);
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
    preyMark(q,g.angle-q.flip*(cricket?.65:.85),cricket?3.5:2.35);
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
    const turn=q.rank===4?q.flip*1.65:.48*Math.sin(g.time+q.phase);
    preyWalk(q,preyRoam(q,q.a+dt*turn,3.8),dt*(.85+.16*q.rank));
    preyTrack(q,.29);
    if(!q.mode || q.age<(q.rank>=3?1.04:.52)) return;
    preyMode(q,'rise');preyMark(q,q.a,q.rank===1?0:1.48);
  }
  if(preyFlight(q,dt,.78)<1) return;
  q.hidden=q.unreachable=false;q.trailSize=0;preyMode(q,'surface');
}
function peekMouse(g,q,d,dt) {
  if(!q.mode && d>8.8) return;
  const toMouse=Math.atan2(q.y-g.y,q.x-g.x);
  if(!q.mode || q.mode==='hide') {
    q.hidden=q.unreachable=true;q.a=toMouse+Math.PI;
    if(Math.cos(toMouse-g.angle)>.59) {q.mode='hide';return;}
    q.hidden=false;preyMode(q,'ears');
  }
  if(q.mode==='ears') {
    if(q.age<.52) return;
    q.unreachable=false;preyMode(q,'out');
    if(q.rank>1) preyMark(q,preyRoam(q,g.angle+q.flip*.68,2.4),3.9);
  }
  if(q.mode==='out') {
    if(q.age<(q.rank===1?3.4:q.rank===2?1.65:1.04)) return;
    preyMode(q,q.rank===1?'hide':'run');
    if(q.mode==='hide') q.hidden=q.unreachable=true;
  }
  if(q.mode==='run' && preyToward(q,q.tx,q.ty,dt*3.65)) preyMode(q,'hole');
  if(q.mode==='hole' && q.age>.72) preyMode(q,'hide');
}

// First get abreast. Reflection then preserves the midpoint on a fixed
// seam: turning toward it makes the mink turn toward it just as sharply.
function mirrorMink(g,q,d,dt,speed) {
  if(d>9.4 || !q.mode && d>7.6) {q.mode='';return;}
  if(!q.mode) {
    q.flip=(q.y-g.y)*Math.cos(g.angle)>(q.x-g.x)*Math.sin(g.angle)?1:-1;
    q.switched=false;preyMode(q,'pair');
  }
  if(q.mode==='mirror') {
    if(q.rank===3 && !q.switched && (d<3.35 || q.age>=1.5)) {
      q.switched=true;q.flip=-q.flip;preyMode(q,'cross');
    } else {
      preyWalk(q,2*q.seam-g.angle,dt*speed);
      return;
    }
  }
  if(q.mode==='cross' && q.age<.46) {
    preyToward(q,g.x+4.2*Math.cos(g.angle),g.y+4.2*Math.sin(g.angle),dt*(speed+6.5));
    return;
  }
  q.seam=g.angle+(q.rank>1?q.flip*.31:0);
  const x=g.x-q.flip*4.1*Math.sin(q.seam),y=g.y+q.flip*4.1*Math.cos(q.seam);
  if(!habitatContains(q,x,y)) {q.flip=-q.flip;return;}
  if(preyToward(q,x,y,dt*(speed+6.5))) preyMode(q,'mirror');
}
function flowerSpinner(q,dt) {
  if(!q.mode) {
    q.rx=q.rank===1?2.44:2.87;q.ry=q.rank===1?q.rx:1.85;
    // Leave clearance for the entire orbit, even at a habitat corner.
    const outer=rims[q.zone]-q.r;
    q.hubX=clamp(q.homeX,q.rx-outer,outer-q.rx);
    q.hubY=clamp(q.homeY,q.ry-outer,outer-q.ry);
    if(q.zone) {
      const inner=rims[q.zone-1]+q.r;
      if(Math.abs(q.hubX)<inner+q.rx && Math.abs(q.hubY)<inner+q.ry) {
        if(Math.abs(q.hubX)>Math.abs(q.hubY)) q.hubX=Math.sign(q.hubX)*(inner+q.rx);
        else q.hubY=Math.sign(q.hubY)*(inner+q.ry);
      }
    }
    q.orbit=q.phase;preyMode(q,'enter');
  }
  if(q.mode==='orbit') {
    if(q.rank===3 && q.age>=2.45) {q.flip=-q.flip;q.age=0;}
    q.signal=q.rank===3 && q.age>1.73?-q.flip:0;
    q.orbit+=q.flip*dt*(q.signal?.55:1.19);
  }
  const x=q.hubX+q.rx*Math.cos(q.orbit),y=q.hubY+q.ry*Math.sin(q.orbit);
  if(preyToward(q,x,y,dt*4.1) && q.mode==='enter') preyMode(q,'orbit');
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
  const side=q.flip*(g.radius+q.r+.5),x=g.x-u*.62-v*side,y=g.y-v*.62+u*side;
  if(!habitatContains(q,x,y)) {
    q.flip=-q.flip;q.signal=0;preyMode(q,'pace');return;
  }
  if(q.mode==='pace') {
    if(Math.abs(preyAngle(g.angle-q.heading))>.21) {q.heading=g.angle;q.age=0;}
    if(!preyToward(q,x,y,dt*(speed+5.8))) return;
    q.a=g.angle;
    if(q.age<(q.rank>=3?1.17:.58)) return;
    q.heading=g.angle;q.signal=q.rank===1?0:q.flip;preyMode(q,'ride');
  }
  q.x=x;q.y=y;q.a=g.angle;
  const turn=preyAngle(g.angle-q.heading),arc=q.signal?turn*q.signal:Math.abs(turn);
  if(arc<0) q.heading=g.angle;
  if(arc<(q.rank===4?.48:.62) || q.age<.22) return;
  if(q.rank===4 && !q.returnTurn) {
    q.returnTurn=true;q.signal=-q.signal;q.heading=g.angle;q.age=0;return;
  }
  q.signal=0;preyAhead(g,q,speed);preyMode(q,'spill');
}
function kiteFlight(g,q,d,dt,speed) {
  if(q.mode==='rest') {
    if(q.age<2.45) return;
    preyMode(q,'');
  }
  if(!q.mode) {q.unreachable=true;q.z=2.2;preyMode(q,'glide');}
  if(q.mode==='glide') {
    const turn=q.rank===2?1.65*Math.sin(g.time+q.phase):0;
    preyWalk(q,preyRoam(q,q.a+turn*dt,4.2),dt*1.78);
    if(d>=g.radius+.74 || g.height<.65) return;
    q.carry=true;preyMode(q,'land');
  }
  // A held glide may outlast an entire landing. Stay in front until the
  // snake starts to come down so it needn't double back over its own tail.
  if(q.carry) {
    if(g.held && (g.air<.34 || g.height>1) && q.age<2.35) {
      preyToward(q,g.x+2.65*Math.cos(g.angle),g.y+2.65*Math.sin(g.angle),dt*(speed+4));
      q.z=1.36;return;
    }
    q.carry=false;q.age=0;q.dropHeight=q.z;preyAhead(g,q,speed);
  }
  q.z=q.dropHeight*(1-preyFlight(q,dt,.56));q.unreachable=q.z>.72;
  if(!q.z) preyMode(q,'rest');
}
function movePrey(g,q,d,dt,speed) {
  q.age+=dt;
  switch(q.art) {
    case 'beetle': steerBeetle(q,dt);break;
    case 'Glowbug': case 'Puff': driftPrey(g,q,dt);break;
    case 'Runner': paceBird(g,q,d,dt,speed);break;
    case 'Hopper': case 'Chime': markedJump(g,q,d,dt);break;
    case 'Bubble': bubbleSwim(g,q,d,dt);break;
    case 'Peek': peekMouse(g,q,d,dt);break;
    case 'Mirror': mirrorMink(g,q,d,dt,speed);break;
    case 'Spinner': flowerSpinner(q,dt);break;
    case 'Hitch': hitchRide(g,q,d,dt,speed);break;
    case 'Kite': kiteFlight(g,q,d,dt,speed);break;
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
function landingCue(m,q) {
  m.frame(q.tx,q.ty,.04,q.a);
  if(q.art==='Hopper') {
    m.ell(0,0,0,.92,.55,.067,'#168e50');m.ell(0,0,.065,.81,.46,.048,'#95ec48');
    m.box(-.09,0,.13,.82,.046,.028,'#fff9aa');
    for(let s=-1;s<=1;s+=2) m.box(.01,s*.17,.12,.28,.036,.026,'#fff9aa',s*.72);
  } else {
    m.shadow(0,0,1.2,1,.62);m.ell(0,0,0,.79,.69,.05,'#33425c');
    if(q.mode==='pause') {
      for(let s=-1;s<=1;s+=2) m.box(0,s*.19,.1,.37,.091,.045,'#ffe768');
    } else ring(m,q.tx,q.ty,.079,.83,'#fff28b',12);
    if(q.mode==='pulse') ring(m,q.x,q.y,.09,q.r*(1.4+.68*q.pulse),'#ffe34b',12);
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
    m.frame(q.x,q.y,.12,q.a+Math.PI);preyArrow(m,2.04,0,0,'#ffba1c');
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
    case 'Hopper': case 'Chime':
      if(q.mode && q.mode!=='rest') landingCue(m,q);
      break;
    case 'Bubble': if(q.hidden) bubbleCue(m,q);break;
    case 'Peek':
      if(q.mode && q.mode!=='run') mouseHole(m,q.x,q.y,q.r);
      if(q.rank>1 && (q.mode==='out' || q.mode==='run')) {
        mouseHole(m,q.tx,q.ty,q.r);ring(m,q.tx,q.ty,.12,q.r*1.21,'#ffdf70',12);
      }
      break;
    case 'Mirror': if(q.mode) mirrorCue(m,g,q);break;
    case 'Spinner': if(q.mode) orbitCue(m,q);break;
    case 'Puff':
      m.frame(q.x,q.y,q.z+.25,q.a);
      for(let s=-1;s<=1;s+=2) m.box(-1.12,s*.38,0,.57+s*.13,.045,.042,'#fffddd');
      break;
    case 'Hitch':
      if(q.mode==='pace' || q.mode==='ride') hitchCue(m,g,q);
      if(q.mode==='spill') ring(m,q.tx,q.ty,.09,.93,'#a3ff61',12);
      break;
    case 'Kite':
      if(q.mode==='glide') featherCue(m,q);
      if(q.mode==='land' && !q.carry) ring(m,q.tx,q.ty,.09,.94,'#ffcd32',12);
      break;
  }
}
