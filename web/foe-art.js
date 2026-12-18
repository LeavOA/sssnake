'use strict';

// +X is forward, including on the crab (which travels along local Y).
// Only secondary motion uses t. The silhouettes also tell the attack with
// reduced motion on, and the guide needs no hunt state to pose a model.
function foeBody(m,q,t,active) {
  const lock=q.wind>0?q.wind:q.alert;
  const brace=lock>0?1-.55*Math.min(1,lock/1.4):0;
  const beat=t?t*(q.surprise>0?16:q.acting?11:4)+q.phase:0;
  switch(q.art) {
    case 'snake':case 'Viper':case 'Swing':serpentFoe(m,q,beat,brace,active);break;
    case 'Ram':ramFoe(m,q,beat,brace);break;
    case 'Crab':crabFoe(m,q,beat,brace);break;
    case 'Leaper':leaperFoe(m,q,beat,brace);break;
    case 'Clock':clockFoe(m,q,t,brace);break;
    case 'Magpie':magpieFoe(m,q,beat,brace);break;
    case 'Echo':echoFoe(m,q,beat,brace);break;
    case 'Ripple':rippleFoe(m,q,beat,brace);break;
  }
}

// Snapped-up brows and little pin pupils when the tables turn.
function foeEye(m,q,s,x,y,z,r,brow) {
  const pop=q.surprise>0,ready=q.alert>0||q.wind>0||q.acting;
  const w=pop?r*1.22:r,p=pop?r*.32:r*.58;
  m.ell(x,s*y,z,w,w,w,ready?'#fff59a':'#fffdf1');
  x+=w*.68;y+=w*.46;z+=w*.36;
  m.ell(x,s*y,z,p*.83,p,p*1.23,'#211731',s*.6,.46);
  m.ell(x+p*.43,s*y+p*.43,z+p*.75,p*.32,p*.32,p*.32,'#ffffff');
  m.ell(x-w*.26,s*(y-w*.46),z+w*(pop?.93:.46),w*1.23,w*.39,w*.39,brow,s*2.04,pop?-.34:q.cool>5?-.12:ready?.49:.26);
}

// The roaming hunters have a short undulating tail; the burrower sits in
// a tight coil, and the swingtail trades its tucked tail for the tether.
const hunterCoats=[
  ['#32b544','#10684a','#ffdf43'],['#209ce2','#243e8f','#79fbf6'],
  ['#ad4be3','#582281','#ff93c3'],['#f6464f','#781d50','#fff5cb']
];
function serpentFoe(m,q,b,brace,active) {
  const n=q.rank,digger=q.art==='Viper',swing=q.art==='Swing';
  const [skin,shade,trim]=hunterCoats[n-1];
  const body=digger?'#f28a25':swing?'#16c4ae':skin;
  const dark=digger?'#8e3441':swing?'#185184':shade;
  const accent=digger?'#fff1af':swing?'#ffb637':foeTurning(q)?'#ffcd50':trim;
  if(digger) {
    m.ell(-.21,0,.3,.98,1.04,.34,dark);
    m.ell(-.4,0,.53,.84,.98,.27,body);
    m.ell(-.84,.21,.69,.6,.24,.21,accent,1.82,.21);
    for(let i=0;i<n;i++) m.cone(-1.06,-.34+.33*i,.93,.18,.2,.34,dark,0,.57);
  } else if(swing) {
    m.ell(-.16,0,.55,.82,.87,.52,dark);
    m.ell(-.26,0,.53,.81,.9,.24,accent);
    if(!active) {
      m.ell(-.8,.22,.28,.65,.29,.28,body,-.32);
      m.ell(-1.26,.43,.28,.27,.28,.28,accent);
    }
  } else {
    for(let i=1;i<=5;i++) {
      const r=.74-.104*i,x=-.32*i,y=.073*i*Math.sin(i*1.16-b);
      m.ell(x,y,r,r*1.13,r,r,n===2&&i%2?dark:body);
      if(n!==2||!(i%2)) m.ell(x,y,1.86*r,.5*r,.7*r,.23*r,accent);
    }
  }
  const jaw=q.surprise>0?.56:brace*.8+(q.acting?.36+.14*Math.sin(b):0);
  m.ell(-.13,0,1,.76,.78,.72,body);
  snakeMuzzle(m,b*.17,jaw,1.19,.79,body,'#ffeaac',dark,digger?.29:.18);
  for(let s=-1;s<=1;s+=2) {
    if(digger) {
      // A shovel-shaped wedge, shovel teeth and a progressively higher ridge.
      m.ell(-.15,s*.68,1.16,.68,.31,.33,dark,s*2.8,.18);
      m.cone(-.21,s*.67,1.61,.19,.17,.19+.094*n,accent,s*-.6,.46);
      if(n>1) m.cone(.91,s*.21,1.46,.12,.12,.22,dark,0,-.54);
    } else if(swing) {
      for(let i=0;i<n;i++) {
        const a=.08+.48*i+.46*brace;
        m.ell(-.59,s*(.73+.1*brace),1.1+.27*i,.78,.19,.21,i%2?accent:dark,s*2.65,a);
      }
      m.ell(-.1,s*.78,1.19,.25,.17,.31,accent);
    } else if(n===1) {
      m.ell(-.36,s*.6,1.21,.22,.2,.44,trim,s*.44,-.38);
    } else if(n===2) {
      m.ell(-.46,s*.65,1.28,.17,.27,.51,dark,0,-.44);
      m.ell(-.65,s*.71,1.37,.55,.18,.17,trim,s*2.64,.48);
    } else if(n===3) {
      m.ell(-.28,s*.72,1.2,.61,.26,.35,dark,s*2.67,.24);
      m.cone(-.03,s*.64,1.69,.17,.19,.38,trim,-s*.63,.66);
    } else {
      const y=.7+brace*.16,h=.9+brace*.17;
      m.ell(-.42,s*y,1.16,.36,.56,h,dark,s*.4,-.36);
      m.ell(-.25,s*y,1.26,.3,.52,h*.89,body,s*.4,-.36);
      m.ell(-.14,s*(y+.27),1.59,.17,.18,.23,trim);
      m.ell(-.08,s*(y+.39),1.16,.11,.13,.12,trim);
    }
    foeEye(m,q,s,.38,.5,1.56+jaw*.14,.313,dark);
  }
}

function ramFoe(m,q,b,brace) {
  const lead=q.rank===2,wool=lead?'#ffd8a5':'#fff5d8',face=lead?'#572e43':'#854332';
  const fast=lead && q.acting && q.elapsed>=q.path[1].at*ramShift;
  const run=q.acting||q.surprise>0,step=Math.sin(b),dip=fast?1.35:q.acting?1:brace;
  const x=.44+.14*dip,z=1.13-.41*dip+(run?.11*Math.abs(step):.045*step);
  m.ell(-.31,0,.85,.79,.7,.68,wool);
  m.ell(-1.01,0,1.05,.26,.28,.26,wool);
  m.ell(x,0,z,.62,.64,.66,face,0,-.56*dip);
  m.ell(x+.42,0,z-.24,.35,.43,.33,lead?'#d39278':'#ffb49a');
  m.ell(x+.7,0,z-.16,.133,.209,.114,'#462439');
  for(let s=-1;s<=1;s+=2) {
    for(let d=-1;d<=1;d+=2) {
      const paw=run?s*d*step*.23:s===1&&d===1?brace*step*.16:0;
      m.ell(d*.47-.12+paw,s*.39,.29+Math.max(0,paw),.186,.17,.29,face,0,-paw);
    }
    m.ell(-.34,s*.47,1.05,.53,.36,.49,wool);
    m.ell(x-.22,s*.71,z,.43,.22,.135,face,s*2.14,.27);
    // Nested curls with an open return at the front of each horn.
    const r=lead?.56:.44,y=lead?.74:.67,u=x-.23+.25*dip,v=z+.34;
    m.ell(u,s*y,v,r,.25,r,'#b7551b');
    m.ell(u,s*(y+.08),v,r*.94,.23,r*.94,lead?'#ffae22':'#f3ab62');
    m.ell(u+.06,s*(y+.25),v-.04,r*.52,.09,r*.52,'#a4431e');
    m.ell(u+.15,s*(y+.3),v+.04,.22,.126,.119,'#ffda78',0,.53);
    if(lead) m.cone(u+.44,s*(y+.04),v-.14,.18,.18,fast?.49:.34,fast?'#fffad6':'#ffe18a',0,-1.9);
    foeEye(m,q,s,x+.41,.347,z+.12,.227,'#452638');
  }
  m.ell(x+.035,0,z+.55,.43,.5,.26,wool);
  if(lead) m.ell(x+.32,0,z+.59,.26,.17,.17,'#e36730',0,-.61);
}

function crabFoe(m,q,b,brace) {
  const n=q.rank,shell=n===1?'#ff6433':n===2?'#ed374d':'#d42b70';
  const z=.66+(q.acting?.09:.036)*Math.sin(b*2);
  m.ell(0,0,z-.14,.69,.83,.37,'#ffcb72');
  m.ell(-.07,0,z,.71,.9,.52,shell);
  m.ell(.66,0,z,.052,.23,.09,'#74223f');
  for(let s=-1;s<=1;s+=2) {
    for(let i=-1;i<=1;i++) {
      const a=i*.58+(q.acting?.23:.04)*Math.sin(b+i*2);
      m.ell(.39*i-.13,s*.79,z*.48,.48,.124,.146,'#b42b46',s*(1.57-a),-.58);
    }
    const big=n===3||n===2&&s===1,r=big?.396:.304;
    const reach=s===q.flip||q.surprise>0?brace:0;
    const h=z+.13+reach*.54+(q.acting?.19*Math.sin(b*s):0);
    const y=.93+.12*reach,open=.36+brace*.49+(q.acting?.22*Math.sin(b):0);
    m.rod(.2,s*.51,z,.59,s*y,h,.149,'#ad2947');
    m.ell(.62,s*y,h,r,r*.87,r,shell);
    m.ell(.89,s*(y+.11),h+.12,r,.16,.16,shell,0,open);
    m.ell(.91,s*(y-.08),h-.12,r*.85,.143,.13,'#ff9a5a',0,-open);
    m.ell(.28,s*.34,z+.44,.14,.155,.33,shell);
    foeEye(m,q,s,.32,.346,z+.72,.258,'#822441');
    if(n===3) m.cone(-.46,s*.49,z+.4,.19,.19,.26,'#ffb632',-s*.83,.65);
  }
}

function leaperFoe(m,q,b,brace) {
  const n=q.rank,skin=n===1?'#66bd26':n===2?'#19b971':'#0e9c97';
  const leap=q.z>0?1:0,z=.69-.25*brace+.14*leap;
  const x=.49+.13*leap,h=z+.35+.12*leap+.041*Math.sin(b);
  m.ell(-.18,0,z,.76,.51,.47,skin,0,.19);
  m.ell(-.96,.08,z*.67,.69,.236,.217,skin,-.23,-.12);
  m.ell(-1.41,.32,z*.67,.36,.137,.133,'#f49029',-.94,-.19);
  for(let i=0;i<=n;i++) {
    m.cone(.31-.38*i,0,h+.53-.17*i,.22,.127,.17+n*.055,i%2?'#fecc34':'#ef5434',0,.61);
  }
  m.ell(x,0,h,.64,.63,.52,skin);
  m.ell(x+.24,0,h-.21,.55,.5,.246,'#ffe17c');
  m.ell(x+.35,0,h-.09,.48,.51,.22,skin);
  for(let s=-1;s<=1;s+=2) {
    // Fold the broad thighs beside the body, then throw all four feet out.
    const rear=-.47-.52*leap,front=.51+.42*leap;
    m.ell(rear,s*.56,z*.72,.486,.281,.31,skin,s*.41,.17+.24*leap);
    m.ell(front-.21,s*.55,z*.59,.374,.144,.139,skin,s*.69,-.68+.71*leap);
    m.ell(rear-.23,s*.75,.124+.23*leap,.37,.18,.126,'#ffab23',s*.25);
    m.ell(front,s*.76,.115+.37*leap,.24,.177,.12,'#ffab23',s*.53);
    m.ell(x+.69,s*.155,h+.015,.058,.049,.064,'#205348');
    foeEye(m,q,s,x+.19,.419,h+.29,.268,'#175c58');
  }
}

function clockFoe(m,q,t,brace) {
  const n=q.rank,roll=q.acting||q.frozen,turn=t&&q.winding?q.winding:0;
  const brass='#ffb323',metal=n===1?'#bc5830':n===2?'#3386a8':'#7148ad';
  const rim=q.frozen?'#9bfaff':q.acting && !(q.next%2)?'#ff7843':n===1?'#f89733':n===2?'#74d7df':'#ffca42';
  const x=roll?.5:.74,z=.68+.17*brace+(roll?.24:0);
  m.ell(-.18,0,.78,.854,.745,.776,'#422844');
  if(!roll) {
    m.ell(-.95,.035,.39,.62,.374,.29,metal,0,.45);
    m.ell(-1.31,.035,.264,.31,.239,.18,rim,0,.16);
  }
  // Segmented armor rotates with actual travel, not the animation clock.
  for(let i=0;i<8;i++) {
    const a=i*tau/8-(roll?turn*.42:0),u=Math.cos(a),v=Math.sin(a);
    m.ell(.655*u-.18,0,.78+.56*v,.404,.78,.26,i%2?metal:rim,0,a-1.36);
    if(n>1&&i%2) for(let s=-1;s<=1;s+=2) m.ell(.49*u-.18,s*.702,.78+.43*v,.13,.11,.113,n===3?brass:'#b3edff');
    if(n===3&&!(i%2)) m.cone(.92*u-.18,0,.78+.79*v,.167,.249,.19,brass,0,a-1.57);
  }
  m.ell(x,0,z,.487,.506,.472,'#ffc481');
  m.cone(x+.42,0,z-.075,.299,.32,.32,'#ffb76a',0,-1.79);
  m.ell(x+.697,0,z-.14,.143,.159,.127,'#422844');
  for(let s=-1;s<=1;s+=2) {
    if(!roll) for(let i=-1;i<=1;i+=2) m.ell(i*.52,s*.46,.19,.234,.185,.19,'#6f3750');
    m.ell(x-.18,s*.39,z+.29,.19,.152,.198,metal);
    foeEye(m,q,s,x+.248,.315,z+.137,.19,'#533044');
  }
  // A double-loop key stands clear above the plates. Both sockets turn
  // about the same spindle, stopping exactly in place on straightaways.
  const a=turn-.26,h=1.997+brace*.143,r=.204+.021*n;
  m.cyl(-.19,0,1.74,.096,.096,.35,brass);
  m.cyl(-.19,0,1.56,.225,.225,.09,'#7b402a');
  for(let s=-1;s<=1;s+=2) {
    const u=-.19+s*r*.84*Math.cos(a),v=s*r*.84*Math.sin(a);
    if(n>1) m.box(u+s*r*Math.cos(a),v+s*r*Math.sin(a),h,.105,.09,.103,brass,a);
    m.cyl(u,v,h,r,r,.093,brass,a+1.57,-1.57);
    m.cyl(u,v,h,r*.5,r*.5,.1,q.frozen?'#9bfaff':'#69384c',a+1.57,-1.57);
  }
}

function magpieFoe(m,q,b,brace) {
  const n=q.rank,jet='#232045',blue=n<3?'#0d81b5':'#5e47bf';
  const airborne=q.z>0,spread=airborne?1:brace,z=.74-.16*brace;
  const flap=airborne?.58*Math.sin(b):.56*brace;
  m.ell(-.15,0,z,.75,.608,.666,jet,0,.33);
  m.ell(.21,0,z-.036,.52,.558,.567,'#f3faff');
  m.ell(.356,0,z+.58,.561,.582,.54,jet);
  m.cone(1.02,0,z+.51,.171,.212,.309,'#ffab25',0,-1.67);
  m.ell(.94,0,z+.393,.235,.139,.074,'#ea6125',0,-.14-.22*brace);
  m.ell(-.989,0,z+.23,.62+.055*n,.165,.124,jet,0,-.46);
  if(n===4) m.ell(.164,0,z+1.207,.473,.135,.111,'#ffde55',0,q.leg && brace?-.28:-.95);
  for(let s=-1;s<=1;s+=2) {
    m.ell(-.91,s*(.13+spread*.126),z+.18,.611,.121,.097,blue,s*(2.98-.32*spread),.31);
    if(n>=3) m.ell(-.96,s*.35,z+.26,.51,.116,.097,'#7cf1ec',s*2.7,.39);
    m.ell(.09-.25*spread,s*.244,.15,.26,.13,.118,'#f79227',0,-.39*spread);
    const a=2.91-spread*1.39,u=.61*Math.cos(a),v=.61*Math.sin(a);
    m.ell(-.13+u*.43,s*(.506+v*.43),z+.144,.636,.219,.316,blue,s*a,flap);
    m.ell(-.05+u*.26,s*(.611+v*.26),z+.22,.34,.17,.242,'#f4fffd',s*a,flap);
    for(let i=0;i<3;i++) {
      const d=(i-1)*(.17+.18*spread);
      m.ell(-.125+u-d*Math.sin(a),s*(.485+v+d*Math.cos(a)),z+.154+.58*Math.sin(flap),.528,.127,.172,i===1?blue:jet,s*(a+d),flap);
    }
    if(n>1) m.ell(.087,s*.154,z+1.04,.21+.065*n,.112,.11,n===4?'#ffca36':blue,s*2.76,.26+.106*n);
    foeEye(m,q,s,.669,.387,z+.66,.214,'#433465');
  }
}

function echoFoe(m,q,b,brace) {
  const n=q.rank,body=n===1?'#207cad':n===2?'#503ace':'#9028a7';
  const glow=q.recording?'#ff3f52':'#60fff0',gold='#ffbf39';
  const listen=q.recording?1:0,fly=q.acting?1:0;
  const z=.75+.12*listen-.11*brace+.043*Math.sin(b),x=.427+.14*fly;
  m.ell(-.216,0,z,.716,.584,.626,body);
  m.ell(-.948,0,.482,.573,.248,.206,body,0,.39);
  m.cone(-1.404,0,.46,.211,.209,.295,glow,0,.92);
  m.ell(x,0,z+.389,.627,.644,.598,body);
  m.ell(x+.33,0,z+.175,.484,.503,.238,'#a0fbf0');
  m.ell(x+.395,0,z+.326,.47,.489,.247,body);
  m.ell(x+.29,0,z+.899,.19,.175,.15,gold);
  const gem=.112+.052*listen;
  m.ell(x+.363,0,z+.979,gem,gem,gem,glow);
  for(let s=-1;s<=1;s+=2) {
    const flap=.38+.61*brace-.39*fly+.16*Math.sin(b);
    m.ell(-.51,s*.431,.234,.339,.24,.237,body,0,.23*fly);
    m.ell(.365,s*.441,z*.54,.195,.171,.353,body,0,-.55*fly);
    // Scalloped bat wings swept back around a gold leading spar.
    for(let i=0;i<3;i++) {
      const a=1.79+.43*i+.31*fly;
      m.ell(-.286+.484*Math.cos(a),s*(.35+.51*Math.sin(a)),z+.325+.34*flap,.694,.238,.099,i===0?gold:i===1?'#fc5c95':body,s*a,flap);
    }
    m.ell(x-.29,s*.58,z+.56+.247*listen,.42,.129,.183,body,s*2.32,.43+.59*listen);
    m.cone(x-.189,s*.393,z+.933,.164,.18,.235+.086*n,gold,-s*.61,.62);
    if(n>1) m.cone(x-.28,s*.57,z+.73,.135,.155,.285,glow,-s*.87,1.14);
    if(n===3) m.cone(-.721,s*.503,z+.637,.135,.159,.317,gold,-s*.72,.85);
    m.ell(x+.74,s*.152,z+.424,.064,.059,.051,'#32235a');
    foeEye(m,q,s,x+.274,.442,z+.609,.24,'#2a225f');
  }
}

function rippleFoe(m,q,b,brace) {
  const royal=q.rank===2,skin=royal?'#f5a224':'#34c997',dark=royal?'#983551':'#16607a';
  const puff=brace||.052+.044*Math.sin(b),z=.69+.16*puff;
  const cheek=.31+.344*puff;
  m.ell(-.225,0,z,.724,.84,.626,skin);
  m.ell(.302,0,z-.162,.554,.686,.487,'#fff1be');
  m.ell(.259,0,z+.284,.726,.822,.473,skin);
  m.ell(.96,0,z+.083,.091,q.acting?.237:.331,q.acting?.224:.069,dark);
  if(q.acting) m.ell(1.031,0,z+.011,.052,.143,.088,'#ff7284');
  for(let s=-1;s<=1;s+=2) {
    m.ell(-.517,s*.641,.398,.584,.423,.336,dark,s*.72);
    m.ell(.482,s*.511,.143,.356,.194,.144,skin,s*.51);
    m.ell(.134,s*.488,z+.561,.371,.363,.391,skin);
    if(royal) {
      m.ell(-.115,s*.679,z+.855,.44,.136,.157,dark,s*2.037,.651);
      m.ell(-.201,s*.753,z+.691,.383,.121,.134,'#ff7042',s*2.22,.164);
    }
    foeEye(m,q,s,.31,.505,z+.692,.288,dark);
    m.ell(.748,s*.221,z+.52,.068,.062,.043,dark);
    const y=.652+.156*puff;
    m.ell(.498,s*y,z,cheek,cheek,cheek,royal?'#fe4574':'#ff962e');
    m.ell(.498+.43*cheek,s*(y+.433*cheek),z+.732*cheek,.29*cheek,.204*cheek,.132*cheek,'#fffbb1',s*.747,-.65);
  }
}
