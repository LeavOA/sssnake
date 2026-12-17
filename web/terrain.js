'use strict';
// Ground, foliage, obstacles and the masonry all share the actors' XYZ space.
const biomes=[
  ['#98dc66','#a1e16b','#93d962','#50ae4a','#309768','#93d83c'],
  ['#71daca','#7bdcca','#6bd4c0','#2ba89c','#108c7c','#9de571'],
  ['#c8de64','#d3e970','#c5dd62','#80b543','#df4067','#ffa462'],
  ['#cbb0f9','#c4a6f1','#d3b5f6','#9980d1','#9654d4','#fa87bf'],
  ['#ffdc90','#ffe19b','#f8d382','#dc9749','#28aa86','#7dda80'],
  ['#bde8f2','#c7eff8','#b5e1f0','#68bbd9','#348fb0','#efffff'],
  ['#dce0fe','#e7e8ff','#d2dbfb','#96aedc','#aad0ef','#ffffff'],
  ['#ffa476','#ffa978','#ff9a6a','#d56e48','#7e4557','#ff6230'],
  ['#86abc9','#8fb4d4','#7ea4c6','#417daf','#6653bf','#52ede7'],
  ['#9684b6','#a08bbf','#8d7fac','#604b83','#4d4468','#fbaf39']
];
const gemColor={Shield:'#5084ed',Magnet:'#9e60ef',Speed:'#ff921a','+5':'#219658','×2':'#f56f17','×3':'#a654de'};
function sprig(m,x,y,s,hue) {
  m.frame(x,y,0,0,s);
  m.ell(0,0,.14,.08,.08,.23,hue);
  m.ell(-.12,0,.12,.2,.082,.065,hue,Math.PI,.77);
  m.ell(.12,.045,.12,.2,.073,.06,hue,.35,.79);
}
function blossom(m,x,y,s,color) {
  m.frame(x,y,0,0,s);
  m.ell(.08,0,.08,.31,.098,.075,'#3f9f4d',.75,.15);
  for(let j=0;j<5;j++) {
    const a=j*tau/5;m.ell(.14*Math.cos(a),.14*Math.sin(a),.17,.115,.1,.08,color);
  }
  m.ell(0,0,.225,.1,.1,.07,'#ffb52a');
}
function grove(m,q) {
  const zone=q.zone,[,,,,a,b]=biomes[zone];
  m.frame(q.x,q.y,0,q.phase*.27,1);
  m.shadow(.26,-.06,1.68,1.21,.32);
  if(zone===1) {
    m.cyl(0,0,.05,1.19,1.17,.055,'#499eb5');
    m.cyl(.06,.04,.12,.87,.95,.076,'#33b779');
    for(let i=0;i<7;i++) {const angle=i*tau/7;m.ell(.38*Math.cos(angle),.38*Math.sin(angle),.48,.47,.21,.15,'#ff95c6',angle,.51);}
    m.ell(0,0,.62,.4,.36,.31,'#ffd061');
    for(const v of [-.46,.14]) {m.rod(-.58,v,.1,-.68,v,1.58,.046,'#54873e');m.ell(-.68,v,1.46,.105,.105,.37,'#ae5528');}
  } else if(zone===3) {
    for(let i=0;i<2;i++) {
      m.frame(q.x+i*.86,q.y+i*.48,0,0,i?.53:1);
      m.ell(0,0,.65,.53,.54,.74,'#ffefbd');m.ell(0,0,1.36,1.1,1.07,.69,i?a:b);
      for(let j=0;j<4;j++) m.ell(.71*Math.cos(j*1.57),.71*Math.sin(j*1.57),1.86,.19,.18,.105,'#fff5cc');
    }
  } else if(zone===4) {
    m.ell(0,0,1.13,.49,.49,1.43,a);
    for(const side of [-1,1]) {m.ell(side*.48,0,.79,.47,.21,.24,b);m.ell(side*.82,0,1.11,.21,.21,.56,b);}
    m.ell(.08,0,2.52,.27,.28,.24,'#ff537d');
  } else if(zone===7||zone===8||zone===9) {
    for(let i=-1;i<2;i++) {
      m.ell(i*.57,0,.3,.62,.74,.45,a);
      m.cone(i*.56,0,.97,.47,.52,1.56-Math.abs(i)*.49,b,0,-i*.36);
    }
  } else {
    m.cyl(0,0,.69,.43,.44,.7,'#9b5834');
    for(let i=0;i<3;i++) m.ell(.46*Math.cos(i*2.1),.46*Math.sin(i*2.1),.14,.45,.2,.2,'#b5723d',i*2.1,-.25);
    if(zone===5) {
      m.cone(0,0,1.84,1.26,1.26,1.32,a);m.cone(0,0,2.6,1.02,1.02,1.17,b);
    } else {
      m.ell(0,0,1.81,1.15,1.1,.98,a);
      m.ell(.65,.13,1.87,.74,.79,.76,a);m.ell(-.63,.3,1.86,.86,.81,.81,b);
      m.ell(-.08,-.14,2.57,1.05,1.02,.9,b);
      if(zone===2) for(let j=0;j<5;j++) m.ell(1.1*Math.cos(j*1.3),1.1*Math.sin(j*1.3),2.26,.22,.22,.22,'#ed244a');
    }
  }
  sprig(m,q.x+.7,q.y+.62,1.4,biomes[zone][3]);
  blossom(m,q.x+.53,q.y+.75,1.24,'#fffddf');
}
function tiles(m,q,time) {
  if(q.type==='Grove') { grove(m,q);return; }
  m.frame(q.x,q.y,0,q.type==='Arrows'?q.a:-Math.PI/4);
  m.shadow(.05,0,1.3,1.13);
  if(q.type==='Spikes') {
    const phase=(time+q.phase)%5,amount=spike(phase);
    m.cyl(0,0,.07,.95,.95,.085,'#414460');m.cyl(0,0,.16,.81,.81,.09,'#788199');
    for(let j=0;j<10;j++) {
      const a=tau*j/10;
      m.box(.84*Math.cos(a),.84*Math.sin(a),.22,.085,.18,.049,j<phase*3?(phase>2.35?'#ff452d':'#ffdf42'):'#434059',a);
    }
    for(let j=-1;j<=1;j++) {
      const rise=.13+amount*1.16+(phase>2.35&&phase<3.25?.066*Math.sin(phase*39):0);
      m.cone(j*.43,0,.24+rise*.5,.23,.23,rise*.5,amount>.44?'#ff473b':'#eef5ff');
    }
  } else if(q.type==='Arrows') {
    m.box(0,0,.085,.98,.76,.09,'#d2701f');m.box(0,0,.18,.94,.73,.04,'#ffaf13');
    for(let i=-1;i<=1;i++) for(const side of [-1,1]) m.box(i*.52,side*.22,.265,.285,.083,.044,'#fff9cf',-side*.93);
    for(let i=0;i<3;i++) {
      const pulse=(time*3+3-i)%3;
      for(const s of [-1,1]) m.box(1.5+i*.8,s*.13,.056,.19,.052,.03,pulse<1?'#fffbe4':'#ffb617',-s*.84);
    }
  } else if(q.type==='Spring') {
    m.cyl(0,0,.21,.51,.51,.22,'#ffebac');m.ell(0,0,.57,.85,.83,.39,'#f23850');
    for(const a of [0,2.09,4.19]) m.ell(.48*Math.cos(a),.48*Math.sin(a),.88,.16,.16,.067,'#fff0cb');
  } else {
    m.ell(0,0,.03,1.13,.98,.074,'#965934');m.ell(.58,.42,.035,.66,.71,.06,'#b37248');
    m.ell(-.5,-.35,.106,.24,.074,.021,'#eab178');
  }
}
function landscape(m,g,visible) {
  const span=Math.ceil((m.w*.71+m.h*1.23)/m.scale)+4;
  const half=cellSize/2;
  for(let i=Math.floor((g.x-span)/cellSize);i<=(g.x+span)/cellSize;i++) for(let j=Math.floor((g.y-span)/cellSize);j<=(g.y+span)/cellSize;j++) {
    const x=(i+.5)*cellSize,y=(j+.5)*cellSize;if(!visible(x,y,half*1.42)) continue;
    const zone=region(x,y),color=biomes[zone],n=noise(i,j,11);
    m.frame();m.floor(x,y,half+.002,half+.002,color[Math.floor(n*3)]);
    const u=x+(noise(i,j,13)-.5)*cellSize*.84,v=y+(noise(i,j,19)-.5)*cellSize*.84;
    if(n<.23) blossom(m,u,v,.64+n,n<.11?'#fffde5':'#ffdd46');
    else if(n<.76) sprig(m,u,v,.77+n*.4,color[3]);
    if(zone===1 || zone===5) {
      m.frame(x-3.2,y+2.4,0,.4);m.cyl(0,0,.009,.49,.19,.015,zone===1?'#90ebd9':'#faffff');
    } else if(n>.55) {
      m.frame(x+2.7,y-3.1);m.ell(0,0,.04,.14,.13,.09,'#e5dba7');m.ell(.28,.07,.02,.08,.09,.06,'#fbefbf');
    }
  }
  for(let i=0;i<rims.length;i++) {
    const rim=rims[i];if(Math.abs(Math.max(Math.abs(g.x),Math.abs(g.y))-rim)>span) continue;
    for(const axis of ['x','y']) for(const sign of [-1,1]) {
      const wall=sign*rim,along=axis==='x'?g.y:g.x;
      if(Math.abs(g[axis]-wall)>span) continue;
      for(let j=Math.max(1-rim,Math.floor((along-span)/2)*2+1);j<rim && j<=along+span;j+=2) {
        const x=axis==='x'?wall:j,y=axis==='x'?j:wall;
        if(!visible(x,y,2.8)||inGap(g.holes,wall,axis,j)) continue;
        m.frame(x,y,0,axis==='x'?Math.PI/2:0);
        const open=i<g.p.wins&&i<9, high=(j+rim)%8===1;
        const face=open?'#ffc43a':i%2?'#80a5ae':'#bda68c';
        const cap=open?'#fff47b':i%2?'#c6ebdc':'#f1dbb4';
        m.shadow(0,.04,1.53,.94,.32);
        m.box(0,0,.3,.986,.39,.3,face);
        for(const s of [-1,1]) m.box(s*.5,0,.83,.486,.36,.226,face);
        m.box(0,0,1.126,.98,.43,.095,cap);
        if(high) {
          m.box(0,0,.83,.42,.52,.83,face);m.box(0,0,1.68,.5,.59,.12,cap);
          if(open) m.ell(0,0,1.99,.23,.23,.23,'#ffaf1a');
        }
        if(open) for(const s of [-1,1]) m.box(.16*s,0,1.25,.2,.062,.044,'#ff7c21',s*.75);
      }
    }
  }
}
// Swept ears and golden streaks tie the racer to the chevrons on its pad.
function boltBunny(m,t) {
  const hop=Math.sin(t*16);
  m.ell(-.25,0,.72,.91,.61,.62,'#ffa621');
  m.ell(-1.12,0,.88,.32,.32,.32,'#fffde1');
  m.ell(.42,0,1.07,.77,.7,.72,'#ffca35');
  m.ell(.8,0,.91,.47,.55,.39,'#fff4d8');
  m.ell(1.22,0,1.02,.116,.145,.11,'#b43b32');
  for(const s of [-1,1]) {
    m.ell(-.15,s*.34,1.89,.94,.2,.25,'#ffb521',Math.PI-s*.14,.56+.07*hop);
    m.ell(-.08,s*.34,2.01,.74,.145,.14,'#fff5b6',Math.PI-s*.14,.56+.07*hop);
    m.ell(.92,s*.4,1.27,.16,.15,.225,'#3f2533',s*.6);
    m.ell(1.026,s*.46,1.38,.056,.06,.063,'#fffefe');
    m.ell(-.55,s*.44,.27,.48,.236,.205,'#fff5de',0,-.26*hop);
    m.ell(.45,s*.33,.32,.31,.18,.195,'#fff5de',0,.22*hop);
    m.box(-1.66,s*.52,.62,.58,.055,.07,'#ffe831');
    m.box(-1.43,s*.43,1.04,.38,.047,.057,'#fff6b6');
  }
}
function runnerBird(m,q,t) {
  const resting=q.tired>0,breath=Math.sin(t*11);
  const stride=resting?0:Math.sin(t*18);
  const z=resting?1.22+.1*breath:1.73-.1*q.effort;
  m.ell(-.16,0,z*.55,.82,.6,.61,'#1576cf');
  m.ell(.28,0,z*.5,.48,.49,.47,'#ddfcfe');
  m.ell(-1.02,0,z*.72,.67,.23,.19,'#293e92',0,-.48);
  m.ell(.32,0,z,.663,.651,.637,'#27c7f6');
  m.ell(.925,0,z-.075,.49,.32,.154,'#ffae34',0,resting?-.2:0);
  m.ell(.89,0,z-(resting?.35:.2),.4,.265,.104,'#f47923',0,resting?-.42:0);
  if(resting) m.ell(1.19,0,z-.48,.25,.16,.1,'#ff5679',0,-.96);
  for(const s of [-1,1]) {
    m.ell(-.14,s*.2,z+.56,.54,.141,.143,'#2654a3',s*.2,resting?.38:-.42);
    m.ell(-.34,s*.52,z*.52,.65,.18,.37,'#23b6f1',0,resting?.63:.17*stride);
    m.ell(.74,s*.38,z+.11,.217,.198,resting?.065:.26,'#fffaf2');
    m.ell(.86,s*.471,z+.1,.126,.113,resting?.047:.174,'#19234e');
    m.ell(.08+s*.35*stride,s*.265,.155,.35,.16,.15,'#ff9828');
    if(resting || q.effort>1.6) {
      const f=(t*2+(s>0?.5:0))%1;
      m.ell(.14,s*(.7+f*.52),z+.24+.35*Math.sin(Math.PI*f),.105,.119,.181,'#dbfdff',s*1.57,-.6);
    }
  }
  if(resting) for(let i=0;i<3;i++) {
    const f=(t*1.7+i/3)%1,r=.21*(1-f);
    m.ell(1.43+.73*f,0,z-.34+f*.5,r,r,r,'#f7ffff');
  }
}
function hunterHead(m,alert) {
  m.ell(-.25,0,1,.95,1.06,.85,'#a62855');
  m.ell(.38,0,.71,.89,.88,.48,'#ffbf68');
  m.ell(.48,0,.86,.9,.86,.29,'#571e40');
  m.ell(.38,0,1.17,1.05,.91,.51,'#ec5350');
  for(const s of [-1,1]) {
    m.ell(-.39,s*.88,1.1,.37,.47,.88,'#8b2645',s*.31,-.28);
    m.ell(.42,s*.59,1.52,.405,.334,.39,alert?'#fff774':'#fffcda');
    m.ell(.67,s*.77,1.62,.153,.128,.253,'#321632',s*.5);
    m.ell(.75,s*.84,1.74,.064,.065,.064,'#fffef2');
    m.ell(.48,s*.54,1.83,.515,.161,.15,'#532038',s*1.77,.36);
    m.ell(1.21,s*.24,1.395,.055,.075,.108,'#8d2b44',0,.6);
    m.cone(1.15,s*.41,.82,.097,.106,.19,'#fffcdf',0,Math.PI);
  }
}
function pickupModel(m,type) {
  const color=gemColor[type],ivory='#fffbe1';
  if(type==='Magnet') {
    for(const s of [-1,1]) {
      m.cyl(s*.38,0,.19,.15,.16,.32,'#fa3756');m.box(s*.38,0,.62,.14,.14,.13,ivory);
      m.rod(s*.38,0,-.12,s*.2,0,-.39,.155,'#fb4257');
    }
    m.rod(-.26,0,-.38,.26,0,-.38,.16,'#fb4257');
  } else if(type==='Shield') {
    m.shield(-.06,.69,.88,.21,'#97522c');
    m.shield(.04,.66,.84,.2,'#ffcf3e');
    m.shield(.16,.525,.675,.19,'#1975ce');
    m.shield(.24,.36,.46,.15,'#52d4ff');
  } else if(type==='Speed') {
    for(const side of [-1,1]) m.box(side*.12,0,side*.28,.39,.18,.14,'#ffe432',0,.87);
    m.box(0,0,0,.37,.21,.114,'#ffb20a');
  } else {
    m.cone(0,0,-.26,.65,.65,.31,color,0,Math.PI);m.cone(0,0,.21,.65,.65,.19,color);
    m.ell(0,0,.34,.27,.27,.15,ivory);
  }
}
