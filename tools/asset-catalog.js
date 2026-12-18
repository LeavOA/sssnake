'use strict';

// Each row draws one pose at the origin, facing +X. Use real game state and
// renderers, including the replacement geometry for a hidden animal.
const sheets = new Map();
const slug = text => text.toLowerCase().replace(/×/g,'times-').replace(/\+/g,'plus-').replace(/[^a-z0-9]+/g,'-');
const numbered = (i,name) => `${String(i+1).padStart(2,'0')}-${slug(name)}`;
function addSheet(file,name,detail,rows) {
  if(sheets.has(file)) throw Error(`Duplicate sheet: ${file}`);
  sheets.set(file,{name,detail,rows});
}
function single(file,name,detail,draw) {
  addSheet(file,name,detail,[['Model',draw]]);
}

const familyNames = {
  beetle:'Beetle', Hopper:'Hopper', Runner:'Pace Bird', Bolt:'Bolt Bunny', Bubble:'Bubble Skipper',
  Glowbug:'Glowbug', Peek:'Peekaboo Mouse', Mirror:'Mirror Mink', Spinner:'Spinner', Puff:'Puffball',
  Hitch:'Hitchhiker Gecko', Chime:'Chime Cricket', Kite:'Kite Squirrel', snake:'Hunter Snake',
  Ram:'Ram', Crab:'Sideways Crab', Viper:'Burrowing Viper', Leaper:'Leaping Lizard', Clock:'Clockwork Pangolin',
  Swing:'Swingtail Serpent', Magpie:'Greedy Magpie', Echo:'Echo Drake', Ripple:'Ripple Toad'
};

function animalRows(art,rank,zone,kind) {
  const rows=[],foe=kind===3;
  function pose(label,state={},time=.13) {
    rows.push([label,m=>{
      const q={art,rank,zone,kind,x:0,y:0,a:0,r:1,phase:0,surprise:0};
      if(foe) resetFoe(q); else resetPrey(q);
      Object.assign(q,state);
      if(q.hidden && foe) foeCues(m,{hunter:q,radius:.65},q,time);
      if(art==='Peek' && q.mode && q.mode!=='leap') mouseHole(m,0,0,1);
      if(art==='Bubble' && q.hidden) bubbleCue(m,q);
      if(q.hidden) return;
      if(q.post) swingPost(m,q);
      if(art==='Kite' && q.mode==='glide') featherCue(m,q);
      if(art==='Puff' || art==='beetle') preyCues(m,{},q,time);
      if(art==='Chime' && q.mode==='pulse') ring(m,0,0,.09,1.4+.68*q.pulse,'#ffe34b',12);
      m.frame();m.shadow(.09,-.02,1.38,1.23,.32);
      const lift=q.z+(q.surprise?.69:0)+(art==='Bolt'?.2*Math.max(0,Math.sin(time*12)):0);
      m.frame(0,0,lift);
      if(foe) foeBody(m,q,time,!!(q.acting||q.alert||q.wind||q.hold||q.recording));
      else preyBody(m,q,time);
    }]);
  }
  if(foe) {
    pose('Patrol');
    if(art==='Echo') pose('Listening',{recording:true});
    if(art==='Viper') {
      const burrow={hidden:true,path:[{x:0,y:0},{x:2.6,y:0}]};
      pose('Burrowed',{...burrow,alert:1});
      pose('Tunnelling',{...burrow,acting:true});
      pose('Surfaced',{hold:.5});
    } else {
      const brace={alert:.3};
      if(art==='Clock') brace.frozen=true;
      if(art==='Swing') brace.post={x:-2.4,y:0};
      pose('Warning',brace);
      if(art==='Crab') pose('Other claw',{...brace,flip:-1});
      if(art==='Magpie' && rank===4) pose('Next target',{...brace,leg:1});
      const attack={acting:true};
      switch(art) {
        case 'snake':
          pose('Chasing',attack);
          if(rank>1) pose('Turning',{...attack,chase:1,beat:.05});
          if(rank===4) {pose('Windup',{wind:.15});pose('Dashing',{...attack,rush:.4},.4);}
          break;
        case 'Ram': {
          const charge={...attack,path:[{at:0},{at:1}],elapsed:.25};
          pose('Charging',charge);
          if(rank===2) pose('Full speed',{...charge,elapsed:.8},.38);
          break;
        }
        case 'Leaper': case 'Magpie':
          pose(art==='Magpie'?'Wings up':'Jumping',{...attack,z:2.6});
          if(art==='Magpie') pose('Wings down',{...attack,z:2.1},.42);
          pose('Landed',{hold:.5});break;
        case 'Clock':
          pose('Frozen',{...attack,frozen:true,winding:1.4});
          pose('Rolling',{...attack,winding:2,next:1});
          if(rank>1) pose('Fast roll',{...attack,winding:4,next:2});
          break;
        case 'Swing': pose('Swinging',{...attack,post:brace.post});break;
        case 'Ripple': pose('Calling',{...attack,wave:2});break;
        case 'Echo': pose('Replaying',attack);break;
        case 'Crab': pose('Scuttling',attack);break;
        default: throw Error(`Missing attack: ${art}`);
      }
    }
    pose('Recovering',{cool:5.8});
    pose('Startled',{surprise:.425});
    return rows;
  }
  switch(art) {
    case 'beetle':
      pose('Scurrying',{mode:'scurry'});
      pose('Pointing',{mode:'point',signal:[0,.69,1.24][rank-1]});
      if(rank>1) pose('Other turn',{mode:'point',signal:rank===2?-.69:-1.24});
      break;
    case 'Hopper':
      pose('Resting');pose('Crouching',{mode:'crouch'});pose('Jumping',{mode:'hop',z:1.25});break;
    case 'Runner':
      pose('Running');
      if(rank>=4) for(const signal of [1,-1]) pose(signal===1?'Right signal':'Left signal',{signal,effort:1});
      pose('Panting',{effort:2.8});pose('Exhausted',{tired:1});break;
    case 'Bolt': pose('Waiting',{},0);pose('Racing',{running:true},.1);break;
    case 'Bubble':
      pose('Submerged',{hidden:true});pose('Breathing',{mode:'breathe',hidden:true,age:.26});
      pose('Rising',{mode:'rise',hidden:true,age:.4,tx:rank===1?0:.74,ty:0});
      pose('Surfaced',{mode:'surface'});break;
    case 'Glowbug':
      pose('Wings up',{mode:'enter',z:.3},.08);pose('Wings down',{mode:'loop',z:.36},.25);break;
    case 'Peek':
      pose('Burrowed',{mode:'hide',hidden:true});pose('Ears only',{mode:'ears',age:.16});
      pose('Peeking',{mode:'ears',age:.49});pose('Out of hole',{mode:'out'});
      if(rank>1) pose('Leaping',{mode:'leap',z:1.1},.09);
      pose('Resting',{},0);break;
    case 'Mirror':
      pose('Pairing',{mode:'pair'},0);pose('Mirroring',{mode:'mirror'},.34);
      if(rank===3) pose('Crossing',{mode:'cross'},.96);break;
    case 'Spinner':
      pose('Wings up',{mode:'orbit'},.105);pose('Wings down',{mode:'orbit'},.314);
      if(rank===3) {
        pose('Right signal',{mode:'orbit',signal:1});pose('Left signal',{mode:'orbit',signal:-1});
        pose('Slingshot',{mode:'sling'},.42);
      }
      break;
    case 'Puff': pose('Calm',{mode:'calm',z:.09});pose('Gust',{mode:'gust',z:.49},.62);break;
    case 'Hitch':
      pose('Pacing',{mode:'pace'});
      if(rank===1) pose('Riding',{mode:'ride'});
      else {pose('Ride right',{mode:'ride',signal:1});pose('Ride left',{mode:'ride',signal:-1});}
      pose('Tossed',{mode:'spill',z:1.2});pose('Resting',{mode:'rest'},0);break;
    case 'Chime':
      pose('Resting');pose('Pulse low',{mode:'pulse',pulse:0});pose('Flashing',{mode:'pulse',pulse:1});
      if(rank===2) pose('Paused',{mode:'pause'});
      pose('Jumping',{mode:'hop',z:1.68});break;
    case 'Kite':
      pose('Walking');pose('Gliding',{mode:'glide',z:2.1});pose('Landing',{mode:'land',z:.6});
      pose('Resting',{mode:'rest'});break;
    default: throw Error(`Missing poses: ${art}`);
  }
  return rows;
}

for(const [art,{kind,values}] of Object.entries(wildlife)) {
  const group=kind===3?'foes':'prey';
  for(let rank=1;rank<=values.length;rank++) {
    const zone=zones.findIndex((_,i)=>rankOf(art,i)===rank);
    if(zone<0 || !familyNames[art]) throw Error(`Unknown wildlife: ${art} ${rank}`);
    addSheet(`${group}/${slug(art)}/rank-${rank}`,familyNames[art],
      `${group==='foes'?'Foe':'Prey'}   /   Rank ${rank}   /   First seen in ${zones[zone]}`,animalRows(art,rank,zone,kind));
  }
}

const bonusLineup=[];
bonusCreatures.forEach(({name,treats},creature)=>{
  const folder=`bonus/${numbered(creature,name)}`;
  function bonusPose(mode,zone,z) {
    return m=>{
      // The ground occludes wheels and paws as the model sinks below z=0.
      if(z<0) m.floor(0,0,1.18,1.18,biomes[zone][0]);
      m.shadow(.09,-.02,1.38,1.23,.32);m.frame(0,0,z);
      preyBody(m,{bonus:true,creature,zone,mode,bonusName:name,type:name,treats,z,phase:0},.18);
    };
  }
  const ground=bonusPose('escape',0,0),rows=[['On ground',ground],['Emerging',bonusPose('arrive',3,.25)],
    ['Burrowing',bonusPose('depart',3,-.25)],['Flying',bonusPose('escape',8,1.05)],['Flying away',bonusPose('depart',8,1.95)]];
  addSheet(`${folder}/creature`,name,`Bonus   /   Drops: ${treats.join(', ')}`,rows);
  const lineup=[name,ground];
  for(const treat of treats) {
    const draw=m=>preyModel(m,'bonusSnack',0,treat,true);
    single(`${folder}/food/${slug(treat)}`,treat,`Bonus food   /   Dropped by ${name}   /   +5`,draw);
    lineup.push(draw);
  }
  bonusLineup.push(lineup);
});
for(const type of fruits) single(`food/${type}`,type,'Ordinary food',m=>preyModel(m,type,0,type));
for(const type of powers) single(`pickups/${slug(type)}`,type,'Power-up',m=>powerModel(m,type,0,0,1,0));
single('pickups/gold','Recoverable gold','Dropped after damage or a tail cut',m=>{m.frame(0,0,.41);coinModel(m);});
addSheet('pickups/treasure','Treasure','Spike pad reward   /   +10',[
  ['Raised',m=>{m.shadow(0,0,.5,.5);m.frame(0,0,1.02);treasureModel(m);}],
  ['Lowering',m=>{m.shadow(0,0,.5,.5);m.frame(0,0,.51);treasureModel(m);}]
]);

skins.forEach(([name],skin)=>{
  const body=Array.from({length:6},(_,i)=>({x:-(i+1)*.87,y:.32*Math.sin(i*.95)}));
  const draw=(state,t=.1)=>m=>Scene.prototype.playerBody.call({m,visible:()=>true},
    {p:{skin},body,radius:1,x:0,y:0,angle:0,height:0,jaw:0,jumpWait:0,...state},t);
  addSheet(`player/${numbered(skin,name)}`,name,'Playable snake',[
    ['Cruising',draw({})],['Biting',draw({jaw:1})],['Snap shut',draw({jaw:-.2})],
    ['Jumping',draw({air:.34,height:1.8},.05)],['Gliding',draw({air:1.54,height:1.2},.31)],
    ['Recharging',draw({jumpWait:1})],['Growing',draw({flash:.58})]
  ]);
  if(skin) {
    const rival=(t,warn=false)=>m=>{
      const b={x:0,y:0,a:0};
      if(warn) warning(m,b,3,chargeRadius);
      Scene.prototype.rival.call({m},b,skin,1,t,6);
    };
    addSheet(`bosses/${numbered(skin-1,name)}`,name,`Boss   /   ${zones[skin-1]}`,
      [['Resting',rival(0)],['Warning',rival(.6,true)],['Charging',rival(1.1)]]);
  }
});

addSheet('structures/answer','Answer pedestal','Boss battle',[
  ['Available',m=>answerModel(m,false)],['Wrong answer',m=>answerModel(m,true)]
]);
for(const type of ['Spikes','Arrows','Spring','Mud']) {
  const phases=type==='Spikes'?[['Lowered',0],['Warning',2.9],['Rising',3.35],['Raised',4],['Retracting',4.9]]:
    type==='Arrows'?[['First pulse',0],['Second pulse',.4],['Third pulse',.8]]:[['Model',0]];
  addSheet(`structures/${slug(type)}`,type,'Field tile',phases.map(([label,t])=>[label,m=>tiles(m,{type,x:0,y:0,a:0,phase:0},t)]));
}
for(const high of [false,true]) {
  addSheet(`structures/${high?'tower':'wall'}`,high?'Boundary tower':'Boundary wall','Zone boundary',[
    ['Sandstone',m=>wallSection(m,high,0)],['Blue stone',m=>wallSection(m,high,1)]
  ]);
}
single('structures/swing-post','Swing post','Swingtail Serpent',m=>swingPost(m,{post:{x:0,y:0},x:1.8,y:0,r:1}));
single('structures/mouse-hole','Burrow','Peekaboo Mouse',m=>mouseHole(m,0,0,1));
single('structures/landing-leaf','Landing leaf','Hopper',m=>landingCue(m,{art:'Hopper',a:0},0,0));
single('structures/feather','Feather','Kite Squirrel',m=>featherCue(m,{x:0,y:0}));
single('structures/orbit-flower','Orbit flower','Spinner',m=>orbitCue(m,{hubX:0,hubY:0,rx:2.44,ry:2.44}));
zones.forEach((zone,i)=>{
  single(`structures/grove/${numbered(i,zone)}`,zone,'Grove obstacle',m=>grove(m,{x:0,y:0,zone:i,phase:0}));
  single(`environment/sprig/${numbered(i,zone)}`,zone,'Grass sprig',m=>sprig(m,0,0,1,biomes[i][3]));
});
for(const [name,zone] of [['Pebbles',0],['Water',1],['Ice',5]]) single(`environment/${slug(name)}`,name,'Ground detail',m=>groundAccent(m,zone));
addSheet('environment/blossom','Blossom','Ground flowers',[
  ['White',m=>blossom(m,0,0,1,'#fffde5')],['Yellow',m=>blossom(m,0,0,1,'#ffdd46')],['Grove',m=>blossom(m,0,0,1,'#fffddf')]
]);
