'use strict';

// All parts share the actor's ground origin. +X is the nose, +Z the crown.
// Keep the nostrils and teeth in the upper lip's rotating frame, including
// during the little negative-jaw squash at the end of a bite.
function snakeMuzzle(m,t,jaw,length,width,lip,chin,nose,fang=0) {
  const x=.5+.6*(length-1.4),r=length-x,z=1.13+.23*jaw;
  const a=-.07+.34*jaw,c=Math.cos(a),u=Math.sin(a);
  m.ell(x-.025+.07*jaw,0,.64-.19*jaw,.94*r,.93*width,.46-.07*jaw,chin,0,-.26*jaw);
  m.ell(x+.025+.03*jaw,0,.86+.015*jaw,.91*r,.96*width,.21+.39*jaw,'#552039',0,-.17+.12*jaw);
  m.ell(x,0,z,r,width,.48,lip,0,a);

  const flick=Math.sin(6*t),tongue=Math.max(0,1-3*Math.abs(jaw));
  const root=length-.17,fork=root+(.39+.09*flick)*tongue,lift=.79+.06*flick;
  if(tongue>0) m.ell((root+fork)/2,0,(.73+lift)/2,(fork-root+.09)/2,.108,.063,'#ff4072',0,.15+.12*flick);
  if(jaw>.2) m.ell(length-.25,0,.55,.25,.51*width,.125*jaw,'#ff6180',0,-.21);
  for(let s=-1;s<=1;s+=2) {
    if(tongue>0) m.ell(fork+.09*tongue,s*.077,lift+.017,.17*tongue,.055,.049,'#ff4072',s*.56,.13);
    m.ell(x+.75*r*c-.31*u,s*.217*width,z+.75*r*u+.31*c,.059,.065,.095,nose,s*.24,.96+a);
    if(fang) m.cone(x+.83*r*c+fang*u,s*.49*width,z+.83*r*u-fang*c,.06+.29*fang,.094,fang,'#fffbe4',0,-3.04+a);
  }
}

// Oval sockets face up and out; pupils look forward together. Both eyes
// catch the light on the same side rather than mirroring the highlights.
function snakeEye(m,s,x,y,z,w,h,white,iris,pupil=.54) {
  m.ell(x,s*y,z,.72*w,w,h,white,s*.35,.56);
  m.ell(x+.55*w,s*(y+.045*w),z+.33*w,.36*w,.77*w,.8*h,iris,s*.35,.56);
  m.ell(x+.765*w,s*(y+.086*w),z+.47*w,.2*w,pupil*w,.68*h,'#101936',s*.35,.56);
  m.ell(x+(.9-.07*s)*w-.15*h,s*(y+.136*w-.054*h)+.19*w,z+.56*w+.25*h,.21*w,.21*w,.21*w,'#ffffff');
}

function happyLid(m,s,color) {
  m.ell(.74,s*.369,1.837,.192,.064,.072,color,s*1.94,.46);
  m.ell(.65,s*.616,1.837,.191,.064,.072,color,s*1.94,-.46);
}

// The two slanted lids meet in a V above the nose. A narrow pupil stays
// vertical in the face even though the outer corners sweep up and back.
function viperEye(m,s,x,z,rim,iris,brow,pupil) {
  m.ell(x,s*.54,z,.477,.265,.295,rim,s*1.98,.29);
  m.ell(x+.122,s*.583,z+.084,.402,.197,.216,iris,s*1.98,.29);
  m.ell(x+.286,s*.604,z+.171,.082,pupil,.212,'#180f29',s*.35,.56);
  m.ell(x+.303,s*.604+.065,z+.253,.056,.056,.056,'#fffed3');
  m.ell(x+.178,s*.57,z+.33,.571,.16,.14,brow,s*2.05,.37);
}

function snakeHead(m,skin,t,jaw=0) {
  const [,light,dark,accent]=skins[skin];
  switch(skin) {
    case 0: // Sprout: curious, with one brow raised
      m.ell(-.08,0,1.07,.97,1.04,.97,light);
      snakeMuzzle(m,t,jaw,1.4,.99,light,'#fff198','#225747',.115);
      for(let s=-1;s<=1;s+=2) {
        m.ell(.31,s*.469,1.687,.422,.465,.55,dark,s*.35,.56);
        snakeEye(m,s,.39,.462,1.738,.434,.503,'#fffef6','#167977');
        m.ell(.29,s*.462,2.195+s*.044,.232,.079,.071,'#238645',s*1.94,-.22*s);
        m.ell(.668,s*.94,1.22,.192,.08,.099,'#ff9273',s*1.82);
        m.ell(.2,s*.997,1.31,.096,.069,.102,dark);
      }
      m.ell(-.57,-.13,2.025,.35,.164,.092,'#42c854',-2.62,.53);
      m.ell(-.53,.18,2.01,.316,.15,.091,'#d3fc51',2.42,.44);
      break;
    case 1: // Bumble: round honey cheeks and glossy button eyes
      m.ell(-.06,0,1.06,.98,1.105,1.01,light);
      m.ell(-.5,0,1.09,.23,1.065,.957,accent,0,-.21);
      snakeMuzzle(m,t,jaw,1.28,1.045,light,'#fff0ba',accent);
      for(let s=-1;s<=1;s+=2) {
        m.ell(.37,s*.806,1.23,.45,.367,.36,dark);
        m.ell(.56,s*.582,1.7,.295,.307,.361,accent,s*.35,.56);
        m.ell(.793,s*.63,1.858,.087,.095,.1,'#ffffff');
        m.ell(.635,s*.766,1.903,.044,.044,.044,'#ffed89');
        m.ell(.36,s*.565,2.053,.163,.061,.063,accent,s*1.91,-.18);
        m.rod(-.23,s*.45,1.81,-.47,s*.78,2.217,.059,accent);
        m.ell(-.47,s*.78,2.217,.145,.145,.145,accent);
      }
      break;
    case 2: // Ripple: streamlined blue mask and swept-back fins
      m.ell(-.08,0,1,.997,1.06,.9,light);
      snakeMuzzle(m,t,jaw,1.495,.895,light,accent,'#164877');
      for(let s=-1;s<=1;s+=2) {
        m.ell(.18,s*.624,1.502,.485,.64,.438,dark,s*.58,.39);
        snakeEye(m,s,.432,.538,1.606,.409,.33,accent,'#2087da',.447);
        m.ell(.365,s*.611,1.91,.384,.092,.077,dark,s*2.19,.195);
        m.ell(.552,s*.868,1.213,.115,.097,.117,accent);
        m.ell(.306,s*.981,1.128,.069,.067,.067,accent);
        m.ell(-.53,s*.88,1.56,.535,.145,.209,dark,s*2.48,.64);
        m.ell(-.6,s*.926,1.33,.472,.127,.175,accent,s*2.48,.27);
        m.ell(-.54,s*.905,1.13,.39,.105,.148,dark,s*2.48,-.12);
      }
      break;
    case 3: // Cherry: laughing eyes, lashes and berry-red cheeks
      m.ell(-.09,0,1.04,.96,1.078,.94,light);
      snakeMuzzle(m,t,jaw,1.29,1.048,light,'#ffe4c3','#992652',.127);
      for(let s=-1;s<=1;s+=2) {
        m.ell(.33,s*.475,1.55,.447,.494,.524,'#ff9991');
        happyLid(m,s,'#55203e');
        m.ell(.578,s*.801,1.786,.142,.049,.051,'#55203e',s*1.98,.37);
        m.ell(.71,s*.906,1.296,.22,.103,.153,'#ed3157',s*1.99);
        m.ell(.82,s*.91,1.384,.05,.05,.046,accent);
        m.ell(-.43,s*.267,1.994,.288,.28,.29,'#eb1755');
        m.rod(-.44,s*.27,2.13,-.59,0,2.461,.044,'#653448');
      }
      m.ell(-.762,.172,2.437,.306,.14,.068,'#75d938',2.34,-.17);
      break;
    case 4: // Spore: sleepy, half-lidded violet eyes
      m.ell(-.115,0,1,.975,1.071,.93,light);
      snakeMuzzle(m,t,jaw,1.31,.96,light,accent,'#612b89');
      for(let s=-1;s<=1;s+=2) {
        snakeEye(m,s,.355,.472,1.572,.435,.424,accent,dark,.398);
        m.ell(.547,s*.552,1.864,.216,.445,.297,dark,s*.35,.56);
        m.ell(.692,s*.574,1.793,.069,.388,.069,'#4d216e',s*.35,.56);
        m.ell(.41,s*.962,1.216,.149,.077,.144,accent);
        m.ell(.115,s*1.015,1.354,.088,.075,.09,dark);
      }
      m.ell(-.415,0,1.923,.283,.271,.33,accent,0,.36);
      m.ell(-.473,0,2.159,.562,.736,.303,dark,0,.26);
      m.ell(-.4,0,2.446,.175,.198,.057,accent,0,.26);
      for(let s=-1;s<=1;s+=2) m.ell(-.531,s*.435,2.368,.127,.108,.071,accent);
      break;
    case 5: // Sol: gold-rimmed mirrored shades
      m.ell(-.064,0,1.04,.957,1.08,.97,light);
      snakeMuzzle(m,t,jaw,1.418,.986,light,'#fff4be','#8d3933',.14);
      m.ell(.682,0,1.795,.116,.375,.093,'#452454');
      for(let s=-1;s<=1;s+=2) {
        m.ell(.457,s*.546,1.632,.316,.54,.437,dark,s*.31,.55);
        m.ell(.585,s*.579,1.719,.25,.499,.387,'#211b4b',s*.31,.55);
        m.ell(.78,s*.645,1.85,.222,.064,.048,'#68deff',2+s*.36,.62);
        m.ell(.744-.06*s,s*.64+.169,1.88,.132,.034,.039,'#fbffff',2+s*.36,.62);
      }
      for(let j=-3;j<=3;j++) {
        const a=.48*j;
        m.cone(-.44,Math.sin(a),1.03+Math.cos(a),.231,.246,.376,accent,Math.PI/2,-a);
      }
      break;
    case 6: // Flurry: wide-eyed snow owl, scalloped white mask
      m.ell(-.085,0,1.02,.951,1.045,.965,light);
      snakeMuzzle(m,t,jaw,1.235,.865,light,accent,'#385181');
      for(let s=-1;s<=1;s+=2) {
        m.ell(.292,s*.501,1.548,.482,.544,.579,dark,s*.35,.56);
        snakeEye(m,s,.425,.493,1.657,.472,.494,accent,'#46c7fa',.61);
        m.ell(.852,s*.541,1.921,.048,.051,.158,accent,0,.53);
        m.ell(.852,s*.541,1.921,.047,.139,.049,accent,s*.35,.53);
        m.ell(.235,s*.981,1.16,.342,.147,.193,accent,s*2.5,.28);
        m.ell(.063,s*.96,.97,.279,.124,.153,accent,s*2.65,-.13);
      }
      for(let j=-1;j<=1;j++) {
        const h=j===0?.399:.294;
        m.cone(-.417,j*.465,1.74+h,.212,.208,h,accent,-.92*j,.58);
      }
      break;
    case 7: // Nimbus: a wink under a curly cloud fringe
      m.ell(-.05,0,1.023,1.01,1.06,.966,light);
      snakeMuzzle(m,t,jaw,1.339,.986,light,'#ffedb5','#576594');
      m.ell(.33,-.475,1.55,.447,.494,.524,light);
      happyLid(m,-1,'#383161');
      snakeEye(m,1,.408,.509,1.657,.39,.442,'#e1ebff','#a66cbf',.616);
      m.ell(.283,.5,2.063,.247,.086,.075,'#62538c',1.99,.213);
      for(let s=-1;s<=1;s+=2) {
        m.ell(.621,s*.945,1.24,.201,.079,.113,accent,s*1.93);
        m.ell(-.397,s*.794,1.584,.382,.361,.37,light);
        m.ell(-.324,s*.496,1.855,.416,.412,.415,light);
        m.ell(-.51,s*.928,1.867,.411,.155,.132,accent,s*2.19,.69);
      }
      m.ell(-.103,0,1.995,.445,.424,.374,light);
      break;
    case 8: // Cinder: hot-headed, with a flame-red scowl
      m.ell(-.079,0,.984,1.034,1.022,.937,light);
      snakeMuzzle(m,t,jaw,1.43,.934,light,'#ffda7a',accent,.163);
      for(let s=-1;s<=1;s+=2) {
        viperEye(m,s,.427,1.499,accent,'#ffed69',dark,.129);
        m.cone(.075,s*.953,1.858,.184,.161,.424,dark,-s*.63,.94);
        m.ell(.458,s*.904,1.178,.302,.088,.095,dark,s*2.16,.46);
      }
      for(let j=0;j<3;j++) {
        m.cone(-.288-.321*j,0,2.014-.2*j,.319,.224,.469,'#ff4526',0,.61+.23*j);
        m.ell(-.169-.321*j,0,1.882-.2*j,.295,.245,.183,'#ffe032',0,-.96+.23*j);
      }
      break;
    case 9: // Prism: jewel-green cat eyes and winged violet liner
      m.ell(-.08,0,1.026,.99,1.036,.969,light);
      snakeMuzzle(m,t,jaw,1.338,.892,light,'#ffe2fa',dark);
      m.cone(-.123,0,2.204,.258,.255,.462,accent,0,.23);
      m.ell(.546,0,1.844,.139,.128,.203,dark,0,.55);
      for(let s=-1;s<=1;s+=2) {
        m.ell(.294,s*.582,1.597,.41,.496,.448,dark,s*.35,.56);
        snakeEye(m,s,.439,.565,1.68,.388,.395,'#fbeaff',accent,.21);
        m.cone(.112,s*.973,1.821,.142,.156,.34,dark,-s*.72,1.07);
        m.ell(.586,s*.851,1.266,.184,.087,.078,accent,s*2.14,.6);
        m.cone(-.458,s*.647,1.798,.253,.215,.463,dark,-s*.88,.87);
        m.ell(-.359,s*.743,1.718,.17,.138,.262,accent,-s*.88,.87);
      }
      break;
    case 10: // Black Dragon: armored snout, molten eyes and saber teeth
      m.ell(-.098,0,1.021,1.064,1.124,.964,dark);
      snakeMuzzle(m,t,jaw,1.582,.856,dark,light,'#ff5531',.253);
      m.ell(.163,0,1.818,.705,.288,.215,light,0,-.38);
      m.cone(-.253,0,2.076,.327,.251,.461,dark,0,.73);
      for(let s=-1;s<=1;s+=2) {
        viperEye(m,s,.454,1.456,'#ed3223','#ffb521',dark,.078);
        m.ell(.416,s*.68,1.897,.52,.149,.131,light,s*2.15,.34);
        m.ell(.416,s*.932,1.134,.496,.154,.201,light,s*2.16,.44);
        m.ell(.515,s*.977,1.078,.35,.075,.076,accent,s*2.16,.44);
        m.cone(-.5,s*1.03,1.337,.24,.267,.551,dark,-s*.65,1.137);
        m.cone(-.28,s*.864,1.973,.315,.291,.523,accent,-s*.74,.935);
        m.ell(.006,s*.612,1.759,.369,.324,.292,dark);
      }
      break;
  }
}

function snakeScale(m,skin,marked) {
  const [,light,dark,accent]=skins[skin];
  m.ell(0,0,.96,1,.99,.96,skin===10?dark:light);
  if(skin===10) {
    m.cone(-.158,0,1.947,.37,.34,.465,marked?accent:light,0,.59);
  } else if(marked) {
    switch(skin) {
      case 0: m.ell(0,0,1.826,.332,.514,.154,dark,.56);break;
      case 1: m.ell(0,0,.99,.341,1.03,1.01,accent);break;
      case 2: m.ell(0,0,1,.201,1.025,1,dark,0,-.28);break;
      case 3: m.ell(0,0,1.806,.35,.36,.214,dark);break;
      case 4: m.ell(0,0,1.804,.445,.48,.178,accent);break;
      case 5: m.ell(0,0,1,.209,1.018,1.008,dark);break;
      case 6: m.cone(-.076,0,1.94,.232,.31,.346,accent,0,.35);break;
      case 7: m.ell(0,0,1.808,.268,.51,.163,accent,-.52);break;
      case 8: m.cone(-.16,0,1.92,.35,.256,.457,dark,0,.69);break;
      case 9: m.cone(-.065,0,1.953,.305,.305,.346,accent,0,.25);break;
    }
  }
}

function wing(m,side,flap) {
  // Three overlapping flight feathers fan away from the shoulder together.
  for(let j=0;j<3;j++) {
    const yaw=side*(2.69-.056*j-flap*(1.19-.371*j));
    const pitch=.26+.31*flap-.069*j, length=.718+.372*flap-.114*j;
    const reach=length*Math.cos(pitch);
    m.ell(.38-.24*j+reach*Math.cos(yaw),side*(.722+.127*j)+reach*Math.sin(yaw),
      1.315+length*Math.sin(pitch)-.096*j,length+.13,.329,.141,
      j===0?'#fffef3':j===1?'#def8ff':'#a4d9ff',yaw,pitch);
  }
}

function toyEye(m,x,y,z,s,r) {
  m.ell(x,y,z,r,r,r*1.13,'#24213f');
  m.ell(x+.66*r,y+(.28*s-.22)*r,z+.73*r,.34*r,.34*r,.34*r,'#ffffff');
}

function preyModel(m,art,t) {
  switch(art) {
    case 'apple':
      m.ell(0,0,.715,.815,.826,.702,'#ee1f46');
      for(let s=-1;s<=1;s+=2) m.ell(0,.292*s,.946,.847,.659,.787,'#ff3341');
      m.rod(0,0,1.31,-.16,0,2.036,.079,'#69312e');
      m.ell(-.34,.244,1.944,.457,.228,.085,'#5ccd31',2.278,.258);
      m.ell(.521,-.465,1.545,.145,.209,.048,'#ffac8b',-.409,-.67);
      break;
    case 'carrot':
      m.cone(.22,0,.525,.59,.59,.885,'#ff831c',0,-2.17);
      m.ell(-.511,0,1.024,.364,.59,.59,'#ff831c',0,-.599);
      m.ell(.223,0,.986,.053,.204,.039,'#db5016',0,-.92);
      m.ell(.542,0,.563,.045,.132,.034,'#db5016',0,-.92);
      for(let j=-1;j<=1;j++) m.ell(-.948,.298*j,1.53-.121*j*j,.521,.181,.16,
        j===0?'#9be122':'#39bf38',Math.PI-.903*j,.848-.28*j*j);
      break;
    case 'berry':
      for(let s=-1;s<=1;s+=2) {
        m.ell(.178,.425*s,.549,.582,.543,.545,'#514bdc');
        m.ell(.647,.482*s,.831,.067,.209,.194,'#35217b',s*.15,.525);
        m.ell(-.51,s*.298,1.406,.589,.216,.129,'#47c93d',s*2.61,.67);
      }
      m.ell(-.385,0,.628,.59,.633,.614,'#6930c8');
      m.ell(.085,0,1.235,.591,.575,.566,'#7065ff');
      m.ell(.34,0,1.735,.22,.227,.075,'#3c2895',0,-.48);
      m.ell(.514,-.311,1.447,.084,.129,.076,'#baaaff');
      break;
    case 'beetle':
      m.ell(-.137,0,.544,.933,.879,.496,'#28213e');
      m.ell(.615,0,.684,.491,.596,.498,'#292641');
      for(let s=-1;s<=1;s+=2) {
        m.ell(-.237,.358*s,.796,.836,.551,.656,'#ff3244');
        m.ell(-.541,.468*s,1.387,.164,.152,.071,'#27203b',s*2.56,-.347);
        m.ell(.031,.717*s,1.233,.163,.172,.082,'#27203b',s*1.302,-.858);
        m.ell(.928,.268*s,.986,.16,.166,.184,'#fffdee');
        toyEye(m,1.033,.311*s,1.056,s,.096);
        m.rod(.71,.263*s,.99,.78,.485*s,1.456,.04,'#28213e');
        m.ell(.78,.485*s,1.456,.096,.096,.096,'#28213e');
        for(let j=-1;j<=1;j++) m.ell(-.09+.548*j,.711*s,.213,.155,.29,.174,'#322846',-.336*s*j);
      }
      m.ell(-.237,0,.795,.84,.076,.598,'#28213e');
      break;
    case 'bee': {
      const z=1+.093*Math.sin(t*6), beat=.558+.362*Math.sin(t*21);
      m.cone(-1.091,0,z,.169,.17,.234,'#352345',0,Math.PI/2);
      m.ell(-.216,0,z,.842,.726,.691,'#ffcc1b');
      m.ell(-.687,0,z,.194,.634,.601,'#47243c',0,.459);
      m.ell(-.11,0,z,.171,.742,.718,'#47243c',0,-.084);
      m.ell(.539,0,z+.044,.644,.682,.641,'#ffdc32');
      for(let s=-1;s<=1;s+=2) {
        m.ell(-.27,s*(.286+.561*Math.cos(beat)),z+.46+.561*Math.sin(beat),.702,.355,.123,'#d6fbff',s*1.824,beat);
        m.ell(.991,.337*s,z+.312,.18,.201,.21,'#fffbea');
        toyEye(m,1.093,.392*s,z+.39,s,.128);
        m.ell(.91,.519*s,z+.09,.079,.128,.092,'#ff8053',s*.837);
        m.rod(.521,.27*s,z+.53,.53,.423*s,z+.897,.043,'#47243c');
        m.ell(.53,.423*s,z+.897,.09,.09,.09,'#47243c');
        m.ell(.054,.417*s,z-.526,.144,.14,.174,'#47243c');
      }
      break;
    }
    case 'snail':
      m.ell(-.094,0,.277,1.087,.581,.273,'#81e1ab');
      m.ell(-.316,0,.993,.788,.634,.819,'#ff962f');
      m.ell(.695,0,.608,.482,.551,.521,'#96f4b2');
      for(let s=-1;s<=1;s+=2) {
        m.ell(-.306,.521*s,1.011,.549,.167,.561,'#b64446');
        m.ell(-.341,.596*s,1.084,.393,.134,.401,'#ffbb44');
        m.ell(-.269,.659*s,1.054,.215,.09,.215,'#ce5544');
        const tip=.784+.058*Math.sin(t*3+s);
        m.rod(.681,.232*s,.889,tip,.366*s,1.521,.098,'#73e8a1');
        m.ell(tip,.366*s,1.521,.233,.231,.236,'#fffef2');
        toyEye(m,tip+.151,.423*s,1.629,s,.135);
        m.ell(1.036,.338*s,.659,.068,.114,.067,'#ff8489',.64*s);
      }
      m.ell(1.161,0,.635,.035,.106,.062,'#4a2643');
      break;
    case 'frog':
      m.ell(-.249,0,.618,.715,.74,.604,'#41c36b');
      m.ell(.327,0,.569,.597,.755,.484,'#e6ff92');
      m.ell(.249,0,1.062,.739,.935,.643,'#65e144');
      for(let s=-1;s<=1;s+=2) {
        m.ell(-.411,.73*s,.452,.584,.353,.392,'#4bcb49',.35*s,.48);
        m.ell(.275,.644*s,.344,.469,.162,.18,'#65e144',-.36*s,-.735);
        m.ell(.665,.496*s,.121,.303,.262,.121,'#92f044');
        m.ell(.363,.506*s,1.514,.387,.364,.383,'#5fdd39');
        m.ell(.515,.508*s,1.561,.295,.296,.31,'#fffde4');
        toyEye(m,.697,.569*s,1.698,s,.19);
        m.ell(.791,.601*s,1.162,.078,.167,.09,'#ff8d74',s*.72,.188);
        m.rod(.968,0,.912,.937,.286*s,1.016,.035,'#185956');
      }
      break;
    case 'bunny': {
      const lean=.412+.065*Math.sin(4*t);
      m.ell(-.392,0,.654,.673,.724,.645,'#eee5ff');
      m.ell(-1.013,0,.942,.299,.311,.299,'#fffaff');
      m.ell(.275,0,1.137,.731,.769,.683,'#fff9fa');
      for(let s=-1;s<=1;s+=2) {
        m.ell(-.083,.423*s,1.916,.221,.225,.689,'#fff9fa',-.667*s,lean);
        m.ell(.068,.356*s,1.984,.086,.14,.513,'#ff90b2',-.667*s,lean);
        m.ell(-.421,.551*s,.284,.428,.286,.276,'#f5ebff');
        m.ell(.48,.373*s,.245,.303,.234,.239,'#fff9fa');
        toyEye(m,.903,.321*s,1.306,s,.119);
        m.ell(.786,.521*s,1.135,.062,.139,.083,'#ffabc2',s*.792);
        m.ell(.954,.127*s,1.056,.13,.155,.13,'#fffdf1');
      }
      m.ell(1.067,0,1.165,.081,.106,.069,'#ff6485');
      break;
    }
    case 'chick':
      m.ell(-.142,0,.784,.818,.815,.719,'#ffbf19');
      m.ell(.212,0,1.226,.803,.837,.741,'#ffdf29');
      m.ell(-.15,-.111,1.936,.334,.111,.126,'#ff9b17',-2.821,.572);
      m.ell(-.053,.123,1.968,.297,.122,.142,'#ffbb19',2.726,.86);
      m.ell(.991,0,1.16,.251,.248,.117,'#ec5d19');
      m.ell(1.017,0,1.237,.283,.269,.122,'#ff9319');
      for(let s=-1;s<=1;s+=2) {
        m.ell(.154,.378*s,.145,.374,.258,.14,'#ff7617',s*.21);
        m.ell(-.157,.744*s,.848,.535,.252,.348,'#ffad15',-.34*s,-.29+.206*Math.sin(7*t));
        toyEye(m,.901,.364*s,1.408,s,.131);
        m.ell(.784,.588*s,1.215,.062,.129,.076,'#ff8856',.83*s);
      }
      break;
  }
}
