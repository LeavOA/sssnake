'use strict';
const ink='#103d4c',cream='#fffbed';
function oval(c,x,y,rx,ry,color,stroke,width=1) {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill();
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
}
function label(c,text,x,y,size,color=cream,outline=ink,line=4) {
  c.textAlign='center';c.textBaseline='middle';c.font=size+'px Club,Rubik,sans-serif';
  if(outline) {c.lineWidth=line;c.strokeStyle=outline;c.strokeText(text,x,y);}
  c.fillStyle=color;c.fillText(text,x,y);
}
function pill(c,text,x,y,size,bg,fg,stroke) {
  c.font=size+'px Club,Rubik,sans-serif';
  const w=Math.max(size*.15,c.measureText(text).width*.5-size*.27);
  c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y);c.lineCap='round';
  c.strokeStyle=stroke;c.lineWidth=size*1.44+4;c.stroke();
  c.strokeStyle=bg;c.lineWidth=size*1.44;c.stroke();
  label(c,text,x,y,size,fg,null);
}
// Menu previews use exactly the same geometry as the moving characters.
let studio;
function previewModel(skin,type) {
  if(!studio) studio=new Solids(document.createElement('canvas'),true);
  const m=studio,canvas=m.canvas;
  canvas.width=type?112:272;canvas.height=type?112:186;
  m.begin(0,0,canvas.width,canvas.height,type?63:52);
  if(type) {
    m.frame(0,0,.14,-Math.PI/4);pickupModel(m,type);
  } else {
    for(let i=0;i<5;i++) {
      m.frame(-.72+i*.3,1.57-i*.29,-.7,0,.29+.13*i);snakeScale(m,skin,i%2===0);
    }
    m.frame(.94,.26,-.72,.35,1.19);snakeHead(m,skin,0);
  }
  m.flush();return canvas.toDataURL();
}
const wildlifePortraits=new Map();
function wildlifeImage(id,rank=1) {
  const key=id+rank;
  if(wildlifePortraits.has(key)) return wildlifePortraits.get(key);
  if(!studio) studio=new Solids(document.createElement('canvas'),true);
  const m=studio,canvas=m.canvas,kind=wildlife[id].kind;
  const q={art:id,kind,rank,r:1,phase:0,a:0,effort:0,tired:0,z:id==='Kite'?2:0,surprise:0};
  canvas.width=144;canvas.height=124;
  m.begin(0,0,144,124,34);
  m.frame(0,0,-.96,-.05);
  if(kind===3) foeBody(m,q,0,false);else preyBody(m,q,0);
  m.flush();
  const src=canvas.toDataURL();
  wildlifePortraits.set(key,src);
  return src;
}
function skinPreview(skin){return previewModel(skin,null);}
const badges={};
function pickupImage(type){return badges[type]||(badges[type]=previewModel(0,type));}
function ring(m,x,y,z,r,color,count=16) {
  m.frame(x,y,z);
  for(let i=0;i<count;i++) {
    const a=tau*i/count;m.box(r*Math.cos(a),r*Math.sin(a),0,.038,r*2.5/count,.034,color,a);
  }
}
function warning(m,q,len,radius) {
  m.frame(q.x,q.y,.045,q.a);
  for(const side of [-1,1]) m.box(len*.5,side*radius,0,len*.5,.052,.038,'#fa3c46');
  for(let x=1;x<len;x+=.88) for(const sign of [-1,1]) m.box(x,sign*.24,0,.064,.31,.04,'#ff6331',sign*.62);
}
function treasureModel(m) {
  m.cyl(0,0,0,.43,.43,.12,'#f28a13',0,Math.PI/2);
  m.cyl(0,0,0,.35,.35,.136,'#ffe033',0,Math.PI/2);
}
function coinModel(m) {
  m.cyl(0,0,0,.36,.36,.091,'#ffad11',0,Math.PI/2);m.cyl(0,0,0,.265,.265,.11,'#fff241',0,Math.PI/2);
}
function answerModel(m,wrong) {
  m.cyl(0,0,.14,1,1,.17,'#fff2ab');m.ell(0,0,.93,.97,.97,.96,wrong?'#a85c75':'#227fd3');
}
function powerModel(m,type,x,y,z,a,k=1) {
  m.frame(x,y,0,0,k);m.shadow(0,0,.81,.8);
  m.cyl(0,0,.1,.67,.67,.105,gemColor[type]);m.cyl(0,0,.21,.59,.59,.03,'#fff4c6');
  m.frame(x,y,z*k,a,.94*k);pickupModel(m,type);
}
function smoothStep(t) {
  t=clamp(t,0,1);
  return t*t*(3-2*t);
}

// Both fields use the same projection and player. Keep only the unswept part
// of the old frame on the label canvas; the new field draws underneath it.
class BiomeWave {
  constructor(scene,old,calm) {
    this.scene=scene;this.old=old;this.calm=calm;
  }
  scale(x,y,encounter=false) {
    const old=this.outgoing;
    if(this.calm) return old && encounter?0:1;
    const s=this.scene,m=s.m;
    const d=Math.hypot(s.X(x,y)-this.cx,s.Y(x,y)-this.cy);
    const f=(old?d-this.front:this.front-d)/this.band;
    if(f<=0) return 0;
    const full=old && encounter?this.spread:1;
    if(f>=1) return full;
    // Old pieces lift apart into warm embers. New ones spring out of a
    // contracting ring of mint stars, then settle back to full size.
    const fade=Math.sin(Math.PI*f),r=fade*(old?.13:.105);
    m.frame(x,y);
    for(let j=0;j<7;j++) {
      const a=j*tau/7+(old?-f:f)*1.5,dist=old?1.65-f:2.2*(1-f);
      const u=dist*Math.cos(a),v=dist*Math.sin(a);
      if(old) m.box(u,v,(1-f)*(1.4+j*.32),r,r,r,j%2?'#ffb546':'#fff6ae',a,a);
      else {
        const z=.2+fade*(.6+j*.12);
        m.ell(u,v,z,r,r,2.8*r,'#fffde1');
        m.ell(u,v,z,2.8*r,r,r,'#70ffeb',-Math.PI/4);
      }
    }
    return full*(old?smoothStep(f):1+(f-1)**2*(2.6*f-1));
  }
  draw(g,p) {
    const s=this.scene,c=s.c,w=s.w,h=s.h;
    const x=this.cx=w*.5,y=this.cy=h*.54,reach=Math.hypot(x,y);
    this.band=reach*.17;
    this.spread=smoothStep(p/.21);
    this.zoom=this.calm?1:1-.67*(this.spread-smoothStep((p-.77)/.23));
    this.front=reach*(p-.21)/.5;
    c.clearRect(0,0,w,h);
    if(this.calm || this.front<reach) {
      this.outgoing=true;s.draw(g,true,this);
      if(!this.calm && this.front<=0) return;
      c.save();
      if(this.calm) c.globalAlpha=1-smoothStep(p);
      else {
        c.beginPath();c.rect(0,0,w,h);c.arc(x,y,this.front,0,tau,true);c.clip('evenodd');
      }
      c.drawImage(s.m.software?s.m.software.c.canvas:s.m.canvas,0,0,w,h);
      c.restore();
    }
    this.outgoing=false;s.draw(g,true,this);
    if(this.calm || this.front>reach+this.band) return;
    const radius=this.front,band=this.band*.46;
    c.save();
    const glow=c.createRadialGradient(x,y,Math.max(0,radius-band),x,y,radius+band);
    glow.addColorStop(0,'#ffffc000');glow.addColorStop(.5,'#fffbc589');glow.addColorStop(1,'#ffefa400');
    c.fillStyle=glow;c.fillRect(0,0,w,h);
    c.beginPath();c.arc(x,y,radius,0,tau);c.strokeStyle='#fffbd5';c.lineWidth=3;c.stroke();
    for(let j=0;j<84;j++) {
      const a=j*2.4,dist=radius+band*.76*Math.sin(j*31+p*17);
      const r=(1.5+2*Math.abs(Math.sin(j+p*26)))*Math.min(1,radius/100);
      oval(c,x+dist*Math.cos(a),y+dist*Math.sin(a),r,r,j%3?'#fffbe3':'#ffe363');
    }
    c.restore();
  }
}
class Scene {
  constructor(canvas) {
    this.m=new Solids(canvas);
    this.slowFrames=0;
    this.mission=document.getElementById('mission');
    this.c=document.getElementById('numbers').getContext('2d');
    this.m.repaint=()=>{if(this.game)this.draw(this.game,true);};
    this.visible=(x,y,margin)=>{
      const u=this.X(x,y),v=this.Y(x,y),r=margin*this.s;
      return u>-r && u<this.w+r && v>-r && v<this.h+r;
    };
    this.resize();
  }
  resize() {
    this.w=innerWidth;this.h=innerHeight;
    const ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(1450000/(this.w*this.h)));
    for(const canvas of [this.c.canvas,this.m.canvas]) {canvas.width=this.w*ratio;canvas.height=this.h*ratio;}
    if(this.m.software && this.m.gl) {
      const low=this.m.software.c.canvas;
      low.width=this.w;low.height=this.h;
    }
    this.c.setTransform(ratio,0,0,ratio,0,0);this.c.lineJoin='round';
    this.missionBottom=this.mission.getBoundingClientRect().bottom;
  }
  adapt(elapsed) {
    if(this.m.software) return;
    this.slowFrames=elapsed>63?this.slowFrames+1:0;
    if(this.slowFrames<4) return;
    // Software WebGL can be slower than painting the projected solids.
    // Leave the original input surface in place for ongoing pointer capture.
    const layer=document.createElement('canvas');
    layer.id='projected';layer.setAttribute('aria-hidden','true');
    layer.width=this.w;layer.height=this.h;
    this.m.canvas.after(layer);this.m.software=new PaintedSolids(layer);
  }
  X(x,y){return this.w*.5+((x-this.game.x)-(y-this.game.y))*isoX*this.s;}
  Y(x,y,z=0){return this.h*.54+((x-this.game.x)+(y-this.game.y)-2*z)*isoY*this.s;}
  draw(g,still,wave=null) {
    this.game=g;
    g.view=this;
    const c=this.c,w=this.w,h=this.h,t=still?0:g.time,m=this.m;
    const s=this.s=Math.min(w/12.4,h/10.7,98)/(1+g.factor*.53)*(wave?wave.zoom:1);
    const field=wave && wave.outgoing?wave.old:g;
    if(!wave) c.clearRect(0,0,w,h);
    m.begin(g.x,g.y,w,h,s);
    landscape(m,g,this.visible,field.stage,wave);
    for(const q of field.tiles) {
      if(!this.visible(q.x,q.y,3.8)) continue;
      const k=wave?wave.scale(q.x,q.y,true):1;
      if(k) tiles(m,q,q.type==='Arrows'?t:g.time,k);
    }
    for(const q of field.items) {
      if(!this.visible(q.x,q.y,2)) continue;
      const k=wave?wave.scale(q.x,q.y,true):1;
      if(!k) continue;
      if(q.type==='Treasure') {
        const rise=spike(g.time+q.pad.phase);
        if(rise<1) {
          const z=(1.02+.09*Math.sin(t*5))*(1-rise);
          m.frame(q.x,q.y,z*k,t*3,k);
          treasureModel(m);
          if(!wave && !rise) label(c,'+10',this.X(q.x,q.y),this.Y(q.x,q.y,z+.99),Math.max(17,s*.46),'#ffe95d');
        }
        continue;
      }
      const z=1+.09*Math.sin(t*3+q.phase);
      powerModel(m,q.type,q.x,q.y,z,-Math.PI/4+.31*Math.sin(t*2),k);
      if(!wave && !duration[q.type]) label(c,q.type,this.X(q.x,q.y),this.Y(q.x,q.y,z+.88),Math.max(16,s*.41));
    }
    for(const q of g.coins) {
      if(q.life<2 && Math.sin(t*14)<0) continue;
      m.frame(q.x,q.y);m.shadow(0,0,.42,.36);
      m.frame(q.x,q.y,.41,t*4);coinModel(m);
      label(c,'+'+q.value,this.X(q.x,q.y),this.Y(q.x,q.y,.92),Math.max(12,.33*s),'#ffe85b');
    }
    let nearest=null,best=Infinity;
    for(const q of field.food) {
      const safe=q.n<=g.p.level;
      if(!wave && best && safe && !q.hidden && !q.bonus) {
        const r=q.r;
        const x=this.X(q.x,q.y),y=this.Y(q.x,q.y,r);
        if(x>25 && x<w-25 && y>110 && y<h-80) best=0;
        else {
          const d=(q.x-g.x)**2+(q.y-g.y)**2;
          if(d<best) {best=d;nearest=q;}
        }
      }
      const active=q===g.hunter;
      if(!active && !this.visible(q.x,q.y,3.5)) continue;
      if(!wave && q.kind===3) {
        foeCues(m,g,q,t);
        if(active && !q.hidden) ring(m,q.x,q.y,.08,q.r*(q.alert>0?1.35+q.alert:1.28),'#f43935');
      } else if(!wave && safe && q.kind) preyCues(m,g,q,t);
      if(q.hidden) continue;
      const k=wave?wave.scale(q.x,q.y,true):1,r=q.r*k;
      if(!k) continue;
      m.frame(q.x,q.y);m.shadow(.09,-.02,r*1.38,r*1.23,.32);
      const jump=q.surprise>0 && !still?.69*Math.sin(Math.PI*q.surprise/.85):0;
      const hop=(q.z+jump+(q.art==='Bolt'?.2*Math.max(0,Math.sin(t*12)):0))*k;
      m.frame(q.x,q.y,hop,q.kind?q.a:.45,r);
      if(q.kind===3) foeBody(m,q,t,active);
      else if(q.kind) preyBody(m,q,t);
      else preyModel(m,q.art,t+q.phase,q.type,q.bonusFood);
      if(q.bonus || wave) continue;
      const x=this.X(q.x,q.y),size=Math.max(15,s*.36);
      const y=this.Y(q.x,q.y,r*(q.kind?2.94:2.55)+hop)-size*.69;
      if(q.art==='Runner' && (q.effort>0 || q.tired>0)) {
        const width=Math.max(32,r*s*1.8),top=y-size-9;
        c.fillStyle=ink;c.fillRect(x-width/2-2,top-2,width+4,9);
        c.fillStyle=q.tired>0?'#95faff':q.effort>2?'#ff973d':'#ffea5e';
        c.fillRect(x-width/2,top,width*(q.tired>0?1-q.tired/restTime:1-q.effort/pursuitTime),5);
      }
      // The large number is always the comparison. Gold +N is the bite value.
      const gain=q.value;
      if(gain>1) {
        const dx=size*(.34*String(q.n).length+(safe?1.12:1.68));
        label(c,'+'+gain,x+dx,y,Math.max(12,size*.74),'#ffe869','#623915',3.5);
      }
      if(q.surprise>0) label(c,'!',x,y-size*1.45,size*1.36,'#ffef67','#8c341d');
      if(safe) label(c,String(q.n),x,y,size,cream,'#135840',Math.max(4,size*.27));
      else {
        pill(c,String(q.n),x,y,size,q.wind>0?'#ff422c':'#c4314d',cream,'#fff3cf');
        const left=x-c.measureText(String(q.n)).width/2-size*1.11;
        c.beginPath();c.moveTo(left,y-size*.69);c.lineTo(left+size*.61,y+size*.44);c.lineTo(left-size*.61,y+size*.44);c.closePath();
        c.fillStyle='#ffea65';c.strokeStyle='#902b42';c.lineWidth=2;c.fill();c.stroke();
        label(c,'!',left,y+.03*size,size*.77,'#85213e',null);
      }
    }
    if(best && nearest) this.pointer(this.X(nearest.x,nearest.y),this.Y(nearest.x,nearest.y,nearest.r),String(nearest.n),'#a7ee64');
    if(wave) {
      if(wave.outgoing) {
        const k=wave.scale(field.x,field.y);
        if(k) this.rival(field,g.stage,(1.06+g.factor*.35)*k,t,6);
      }
      this.playerBody(g,t);
      m.flush();return;
    }
    if(g.boss) this.battle(g,t);
    this.player(g,t);
    for(const q of g.particles) {
      const r=q.life*.24;
      m.frame(q.x,q.y,.26+Math.sin(q.life/.55*Math.PI)*1.73,q.life*6);m.box(0,0,0,r,r,r,q.color,0,q.life*9);
    }
    m.flush();
  }
  rival(q,skin,r,t,count) {
    const m=this.m;
    for(let i=count;i>0;i--) {
      const u=i*r*.76,v=.33*r*Math.sin(i*.97+t*3);
      const x=q.x-u*Math.cos(q.a)-v*Math.sin(q.a),y=q.y-u*Math.sin(q.a)+v*Math.cos(q.a);
      const k=r*(.78-.48*i/count);
      m.frame(x,y);m.shadow(0,0,k*1.4,k*1.4,.24);
      m.frame(x,y,0,q.a,k);
      snakeScale(m,skin,i%2===0);
    }
    m.frame(q.x,q.y,0,q.a,r);
    snakeHead(m,skin,t);
  }
  battle(g,t) {
    const b=g.boss,m=this.m,c=this.c,s=this.s;
    if(b.mode==='warn') warning(m,b,b.remaining,chargeRadius);
    m.frame(b.x,b.y);m.shadow(0,0,1.67,1.55);
    this.rival(b,g.stage+1,1.06+g.factor*.35,t,6);
    label(c,tr(skins[g.stage+1][0])+' '+g.target,this.X(b.x,b.y),this.Y(b.x,b.y,3.25+g.factor),Math.max(15,s*.42),'#ffe862');
    for(const q of g.answers) {
      const x=this.X(q.x,q.y),y=this.Y(q.x,q.y,1.15);
      this.pointer(x,y,String(q.n),'#ffdc43',this.missionBottom+15);
      m.frame(q.x,q.y);m.shadow(0,0,1.18,1.18);
      answerModel(m,q.wrong);
      label(c,String(q.n),x,y,Math.max(19,s*.7));
    }
  }
  playerBody(g,t) {
    const m=this.m,r=g.radius,skin=g.p.skin,lift=g.height;
    const trail=g.body;
    for(let i=trail.length-1;i>=0;i--) {
      const q=trail[i];if(!this.visible(q.x,q.y,4)) continue;
      const prev=trail[i-1]||g,a=Math.atan2(prev.y-q.y,prev.x-q.x);
      let k=r*(1-.53*Math.pow((i+1)/trail.length,5));
      if(g.flash>0 && Math.abs(i-(.68-g.flash)*30)<2) k*=1.18;
      m.frame(q.x,q.y);m.shadow(.08,-.04,k*1.33,k*1.3,.2);
      m.frame(q.x,q.y,lift,a,k);snakeScale(m,skin,i%3===0);
      if(i%5===1 && (g.jumpWait<=0 || g.air)) {
        const flap=g.air?.78+.21*Math.sin(t*12+i):.035;
        wing(m,1,flap);wing(m,-1,flap);
      }
    }
    const head=r*1.38;
    m.frame(g.x,g.y);m.shadow(.1,-.04,head*1.45,head*1.27,.32,g.angle);
    const jaw=g.jaw;
    m.frame(g.x,g.y,lift+.13*head*jaw,g.angle,head);snakeHead(m,skin,t,jaw);
  }
  player(g,t) {
    const m=this.m,r=g.radius,lift=g.height,head=r*1.38;
    this.playerBody(g,t);
    m.frame();
    if(g.effects.Shield || g.dashTime>0 || g.hurt>0 && t>0) {
      ring(m,g.x,g.y,lift+r*1.1,r*1.82,g.effects.Shield?'#69eaff':'#fffaa6');
    }
    if(g.effects.Magnet) ring(m,g.x,g.y,.09,.12+(1-t%1)*g.magnetRange,'#f5c2ff',24);
    const size=Math.max(20,this.s*.48);
    pill(this.c,String(g.p.level),this.w/2,this.Y(g.x,g.y,lift+head*2.79)-size*.85,size,'#ffde38',ink,ink);
  }
  pointer(x,y,text,color='#ffdc43',top=110) {
    const w=this.w,h=this.h;
    if(x>25 && x<w-25 && y>top && y<h-80) return;
    const a=Math.atan2(y-h/2,x-w/2),r=21,c=this.c;
    x=clamp(x,36,w-36);y=clamp(y,top+20,h-91);
    c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(6,-12);c.lineTo(34,0);c.lineTo(6,12);c.fillStyle=ink;c.fill();c.restore();
    oval(c,x,y,r,r,color,ink,3);label(c,text,x,y,15,ink,null);
  }
}
