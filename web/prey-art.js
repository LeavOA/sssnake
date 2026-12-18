'use strict';

// The caller supplies position, heading, flight height and scale. Poses and
// turn signals come from the simulation; only the secondary motion uses t.
function preyBody(m,q,t) {
  if(q.bonus) return bonusBody(m,q,t);
  t+=q.phase;
  switch(q.art) {
    case 'beetle':return ladybird(m,q,t);
    case 'Hopper':return leafFrog(m,q,t);
    case 'Runner':return runnerBird(m,q,t);
    case 'Bolt':return boltBunny(m,q,t);
    case 'Bubble':return bubbleSkipper(m,q,t);
    case 'Glowbug':return lanternBug(m,q,t);
    case 'Peek':return mouseModel(m,q,t);
    case 'Mirror':return minkModel(m,q,t);
    case 'Spinner':return spinnerMoth(m,q,t);
    case 'Puff':return puffSeed(m,q,t);
    case 'Hitch':return hitchGecko(m,q,t);
    case 'Chime':return chimeCricket(m,q,t);
    case 'Kite':return kiteSquirrel(m,q,t);
  }
}

// Paint once at print size. The same artwork wraps the two sides of the box.
let snackPrint;
function snackPoster() {
  if(snackPrint) return snackPrint;
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const c=canvas.getContext('2d'),orange=c.createLinearGradient(0,0,0,256);
  orange.addColorStop(0,'#ff8014');orange.addColorStop(.56,'#ffcd31');orange.addColorStop(1,'#f34619');
  c.fillStyle=orange;c.fillRect(0,0,512,256);
  oval(c,256,304,370,116,'#e73019','#fff6ac',7);
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  c.direction='rtl';

  function puff(x,y,angle) {
    c.save();c.translate(x,y);c.rotate(angle);
    oval(c,0,0,30,14,'#f59b1a','#ac4610',3);
    oval(c,-1,-4,25,9,'#ffdc59');c.restore();
  }
  puff(43,33,-.4);puff(467,35,.44);
  function packet(x,y,tilt,color,word,ink) {
    c.save();c.translate(x,y);c.rotate(tilt);
    c.fillStyle=color;c.strokeStyle='#fff6dc';c.lineWidth=5;
    c.beginPath();c.moveTo(-74,-78);c.lineTo(74,-78);c.quadraticCurveTo(62,-22,74,79);
    c.lineTo(-74,79);c.quadraticCurveTo(-62,-22,-74,-78);c.closePath();c.fill();c.stroke();
    c.fillStyle='#ffffff66';c.fillRect(-70,-73,140,7);c.fillRect(-70,65,140,6);
    c.font='900 50px sans-serif';c.lineWidth=9;c.strokeStyle=ink;c.fillStyle='white';
    c.strokeText(word,0,-34,128);c.fillText(word,0,-34,128);
  }
  packet(98,146,-.23,'#1742a1','בוטנים','#09265b');
  puff(-26,21,-.7);puff(25,14,.5);puff(12,43,-.12);c.restore();
  packet(414,146,.23,'#008763','תירס','#064836');
  for(const x of [-27,27]) {
    c.beginPath();c.moveTo(x-23,42);c.lineTo(x+14,-6);c.lineTo(x+22,44);
    c.fillStyle='#ffb52b';c.fill();oval(c,x,42,22,10,'#b45113','#ffe071',5);
  }
  c.restore();
  packet(256,174,0,'#ff6815','גריל','#7d2414');
  for(let j=-1;j<=1;j++) for(let i=0;i<5;i++)
    oval(c,40*j+12-i*6,4+i*11,17,9,'#ffbe45','#9b3a09',4);
  c.restore();
  c.font='900 73px sans-serif';c.lineWidth=10;c.strokeStyle='#fff9d7';c.fillStyle='#20366f';
  c.strokeText('חטיפים',256,41,242);c.fillText('חטיפים',256,41,242);
  snackPrint=canvas;
  return canvas;
}

function snackTruck(m) {
  const yellow='#ffce18',gold='#f29815',rubber='#202638',steel='#b9c9d4',glass='#195073';
  // One rigid chassis runs under the cab and the box, with a single rear axle.
  m.box(-.05,0,.41,1.65,.61,.14,rubber);
  m.box(-.69,0,1.41,1.11,.79,.73,'#fff8e0');
  m.box(-.69,0,.665,1.13,.816,.056,steel);
  m.box(-.69,0,2.14,1.13,.814,.032,'#e5e9e7');
  m.box(-1.82,0,1.41,.027,.74,.67,'#e4ebea');
  m.box(-1.856,0,1.41,.017,.018,.67,'#667783');
  m.box(-1.76,0,.428,.114,.77,.103,rubber);
  m.box(-1.885,0,.42,.014,.197,.063,yellow);

  // Cab-over: the wide windscreen sits directly above the grille.
  m.box(1.04,0,.81,.565,.73,.303,yellow);
  m.box(.988,0,1.477,.512,.729,.398,yellow);
  m.box(.995,0,1.91,.548,.761,.092,yellow);
  m.box(.95,0,2.019,.434,.676,.066,yellow);
  m.box(1.538,0,1.477,.049,.663,.35,rubber,0,.12);
  m.box(1.553,0,1.487,.048,.627,.31,glass,0,.12);
  m.box(1.526,0,1.734,.049,.625,.046,'#4284a0',0,.12);
  m.box(1.622,0,.825,.035,.557,.213,rubber);
  for(let i=0;i<3;i++) m.box(1.664,0,.71+i*.108,.02,.524,.022,'#627480');
  m.box(1.69,0,.935,.022,.132,.044,steel);
  m.box(1.551,0,.43,.13,.754,.139,yellow);
  m.box(1.689,0,.431,.021,.431,.088,rubber);

  for(let s=-1;s<=1;s+=2) {
    m.poster(-.69,s*.795,1.41,1.065,.672,s*Math.PI/2,snackPoster());
    for(const x of [-1.79,.41]) m.box(x,s*.798,1.41,.03,.022,.699,steel);
    m.box(-1.859,s*.442,1.41,.025,.022,.608,'#8096a6');
    m.box(-1.88,s*.589,.445,.024,.132,.062,'#fe3338');
    m.box(-.13,s*.654,.418,.383,.105,.135,'#8397a8');
    m.box(.975,s*.738,1.473,.395,.019,.334,rubber);
    m.box(.975,s*.76,1.485,.346,.012,.288,glass);
    m.box(.975,s*.774,1.714,.345,.01,.048,'#4284a0');
    m.box(.988,s*.74,.836,.511,.015,.044,'#fff1a8');
    m.box(.687,s*.747,1.014,.096,.023,.023,rubber);
    m.box(1.419,s*.809,1.699,.031,.127,.036,rubber);
    m.box(1.417,s*.923,1.546,.083,.054,.171,rubber);
    m.box(1.69,s*.59,.466,.028,.109,.066,'#fffee6');
    m.box(1.69,s*.59,.373,.028,.11,.029,gold);
    for(const x of [-1.13,1.028]) {
      m.cyl(x,s*.687,.331,.332,.332,.142,rubber,Math.PI/2,Math.PI/2);
      m.cyl(x,s*.842,.331,.197,.197,.024,steel,Math.PI/2,Math.PI/2);
      m.cyl(x,s*.874,.331,.105,.105,.019,'#52667b',Math.PI/2,Math.PI/2);
    }
  }
}

function iceCreamTruck(m) {
  const pink='#ff5185',cream='#fff4d9',mint='#31d5c1',dark='#27304a',chrome='#c5e2ea';
  // A vintage step van, with a short bonnet below the raked split screen.
  m.box(-.06,0,.41,1.61,.645,.103,dark);
  m.box(-.097,0,.696,1.585,.777,.31,mint);
  m.box(-.68,0,1.38,.99,.79,.59,cream);
  m.box(-.68,0,1.956,1.046,.84,.091,pink);
  m.box(-.68,0,2.048,.977,.776,.036,cream);
  m.box(.765,0,1.273,.455,.741,.465,cream);
  m.box(.764,0,1.755,.514,.789,.084,pink);
  m.box(1.221,0,1.373,.076,.678,.324,dark,0,.21);
  for(let s=-1;s<=1;s+=2) {
    m.box(1.246,s*.317,1.373,.065,.298,.278,'#3983a3',0,.21);
    m.box(1.22,s*.317,1.546,.064,.295,.074,'#65c8d6',0,.21);
  }
  m.box(1.433,0,.846,.243,.77,.236,cream);
  m.box(1.58,0,1.045,.131,.746,.041,pink);
  m.box(1.68,0,.759,.042,.342,.172,dark);
  for(let j=-1;j<=1;j++) m.box(1.729,0,.759+j*.091,.018,.32,.019,chrome);
  m.box(1.662,0,.426,.132,.82,.093,chrome);
  m.box(-1.67,0,.424,.084,.823,.088,chrome);
  m.box(-1.693,0,1.34,.026,.569,.48,mint);
  m.box(-1.73,0,1.34,.027,.516,.426,cream);
  m.box(-1.764,0,1.34,.016,.016,.414,pink);
  for(let s=-1;s<=1;s+=2) {
    m.cyl(1.681,s*.555,.801,.147,.147,.044,pink,0,Math.PI/2);
    m.cyl(1.727,s*.555,.801,.1,.1,.028,'#fff8a3',0,Math.PI/2);
    m.box(-1.76,s*.269,1.495,.022,.198,.174,'#33758c');
    m.box(-1.701,s*.673,.713,.04,.066,.108,'#f53b45');
    m.box(.79,s*.758,1.394,.315,.019,.271,dark);
    m.box(.79,s*.784,1.394,.272,.014,.231,'#3888a4');
    m.box(.577,s*.778,1.023,.085,.033,.026,dark);
    m.box(1.117,s*.85,1.499,.033,.123,.028,dark);
    m.box(1.117,s*.969,1.394,.07,.044,.133,mint);
    m.box(-.08,s*.791,.932,1.579,.021,.048,pink);
    // Recessed serving hatch, three tubs, striped canopy and scalloped valance.
    m.box(-.677,s*.802,1.404,.788,.035,.388,pink);
    m.box(-.677,s*.843,1.404,.73,.019,.341,'#363050');
    m.box(-.677,s*.869,1.57,.717,.014,.129,'#55537a');
    for(let j=-1;j<=1;j++) {
      const x=-.677+j*.418;
      m.ell(x,s*.906,1.264,.155,.115,.128,j===0?mint:j===1?'#ff82a8':'#ffca53');
      m.box(x,s*.908,1.169,.173,.119,.074,cream);
    }
    m.box(-.677,s*1.01,1.047,.856,.237,.061,'#f09a42');
    m.box(-.677,s*1.01,1.103,.872,.247,.035,cream);
    for(let j=-3;j<=3;j++) {
      const x=-.677+j*.245,color=j%2?pink:cream;
      m.box(x,s*1.028,1.838,.252,.123,.042,color,s*Math.PI/2,-.24);
      m.cyl(x,s*1.253,1.764,.122,.115,.049,color,Math.PI/2,Math.PI/2);
    }
    for(const x of [-1.08,1.008]) {
      m.cyl(x,s*.73,.341,.347,.347,.133,dark,Math.PI/2,Math.PI/2);
      m.cyl(x,s*.871,.341,.231,.231,.023,cream,Math.PI/2,Math.PI/2);
      m.cyl(x,s*.902,.341,.154,.154,.024,pink,Math.PI/2,Math.PI/2);
      m.cyl(x,s*.931,.341,.072,.072,.017,chrome,Math.PI/2,Math.PI/2);
    }
  }
  m.cyl(-.61,0,2.109,.328,.328,.061,pink);
  sundaeCone(m,-.61,2.066,.625);
}

const bonusModels=[giftBunny,giftSquirrel,giftBird,giftMole,giftMonkey,giftBear,iceCreamTruck,snackTruck,giftDragon,giftUnicorn];
function bonusBody(m,q,t) {
  bonusModels[q.creature](m,t);
}

function ladybird(m,q,t) {
  const rank=q.rank,shell=rank===3?'#fa2872':'#ff3244',dark='#292641';
  const step=.09*Math.sin(t*14),reach=.63+.11*rank;
  m.ell(-.14,0,.54,.93,.88,.5,dark);
  m.ell(.62,0,.71,.55,.647,.56,dark);
  m.ell(-.24,0,.79,.85,.094,.616,dark);
  for(let s=-1;s<=1;s+=2) {
    m.ell(-.24,.36*s,.796,.836,.55,.656,shell);
    m.ell(-.54,.47*s,1.387,.166,.155,.073,dark,s*2.56,-.347);
    m.ell(.031,.717*s,1.233,.163,.172,.082,dark,s*1.302,-.858);
    if(rank>1) m.ell(-.94,s*.57,.79,rank===3?.65:.43,.253,.117,'#fff0a1',-s*.54,-.37);
    if(rank===3) m.ell(-.845,s*.865,.65,.455,.195,.093,'#ff8f31',-s*.93,-.25);
    for(let j=-1;j<=1;j++) m.ell(-.09+.55*j+s*(j?step:-step),.71*s,.212,.16,.32,.166,dark,-.34*s*j);
    m.ell(.979,.302*s,1.002,.213,.207,.23,'#fffde8');
    toyEye(m,1.105,.342*s,1.096,s,.137);
    const a=(q.signal||0)+s*.265,x=.675+reach*Math.cos(a),y=.28*s+reach*Math.sin(a);
    m.rod(.675,.28*s,1.158,x,y,1.655,.055,dark);
    m.ell(x,y,1.655,.153,.153,.153,'#ffae15');
  }
}

function leafFrog(m,q,t) {
  const rank=q.rank,hop=q.mode==='hop',low=q.mode==='crouch';
  const h=low?-.285:hop?.107:.035*Math.sin(5*t),green=rank===3?'#1cde85':'#65e144';
  m.ell(-.249,0,.61+h*.5,.725,.74,low?.443:.598,'#37b960');
  m.ell(.327,0,.56+h*.5,.597,.755,low?.38:.484,'#e6ff92');
  m.ell(.249,0,1.062+h,.739,.935,.643,green);
  if(rank>=2) m.ell(-.417,0,1.66+h,.59,.226,.119,'#148655',Math.PI,.651);
  for(let s=-1;s<=1;s+=2) {
    if(rank===3) m.ell(-.414,s*.325,1.53+h,.554,.201,.112,'#ffce25',s*2.55,.465);
    m.ell(hop?-.752:-.411,.73*s,.452+h*.3,.584,.353,.392,'#34b948',.35*s,low?.14:.48);
    m.ell(hop?-1.27:-.66,.854*s,hop?.215:.154,.421,.245,.137,green,s*.245,hop?.18:0);
    m.ell(hop?.61:.275,.644*s,.344+h*.37,.469,.162,.18,green,-.36*s,hop?-.23:low?-.35:-.735);
    m.ell(hop?.983:.665,.496*s,hop?.277:.121,.303,.262,.121,'#a7f047');
    m.ell(.363,.506*s,1.514+h,.387,.364,.383,'#43cb4c');
    m.ell(.515,.508*s,1.561+h,.295,.296,.31,'#fffde4');
    toyEye(m,.697,.569*s,1.698+h,s,.19);
    m.ell(.791,.601*s,1.162+h,.078,.167,.09,'#ff8d74',s*.72,.188);
    m.rod(.968,0,.912+h,.937,.286*s,1.016+h,.037,'#185956');
  }
}

function bubbleSkipper(m,q,t) {
  const rank=q.rank,fin=rank>2?'#ff507e':'#ff783c',sway=.4*Math.sin(t*8);
  const z=.757+.05*Math.sin(t*5);
  m.ell(-.342,0,z,.821,.581,.59,'#217dde');
  m.ell(.233,0,z,.874,.844,.821,'#21bce9');
  m.ell(.482,0,z-.242,.662,.701,.48,'#bafff5');
  m.ell(-1.152,sway*.51,z,.542,.245,.252,'#1e88d7',-sway);
  if(rank>=2) m.ell(-.211,0,z+.722,.53,.145,.292,fin,0,-.71);
  for(let s=-1;s<=1;s+=2) {
    m.ell(-1.407,sway*.84,z+.205*s,.497,.137,.235,fin,-sway,-s*.6);
    if(rank===4) m.ell(-1.588,sway*.94,z+.427*s,.434,.1,.145,'#ffe26c',-sway,-s*.94);
    m.ell(-.097,.841*s,z-.055,.471,.225,.143,fin,s*2.21,.27*Math.sin(t*9));
    if(rank>=3) m.ell(.044,.77*s,z+.309,.455,.194,.127,fin,s*2.28,.529);
    m.ell(.793,s*.473,z+.33,.255,.246,.268,'#fffeee');
    toyEye(m,.949,s*.56,z+.427,s,.178);
    m.ell(.805,.614*s,z+.018,.097,.153,.091,'#ff8d97',s*.72);
  }
  m.ell(1.121,0,z+.048,.108,.184,.171,'#ffae48');
  m.ell(1.202,0,z+.078,.054,.109,.107,'#612855');
}

function lanternBug(m,q,t) {
  const rank=q.rank,z=.87+.083*Math.sin(t*5),glow=.635+.069*Math.sin(8*t);
  const dark='#39275c',lamp=rank===4?'#78faff':rank===3?'#7aff97':'#fff139';
  m.ell(-.726,0,z,.817,glow,glow,lamp);
  m.ell(-1.034,-.235,z+.53,.293,.175,.091,'#ffffe2',.22,.42);
  m.ell(-.196,0,z,.376,.654,.648,dark);
  m.ell(.472,0,z+.093,.682,.713,.662,'#8842bd');
  const beat=.515+.406*Math.sin(t*19),y=Math.cos(beat),h=Math.sin(beat);
  for(let s=-1;s<=1;s+=2) {
    m.ell(-.255,s*(.29+.567*y),z+.426+.567*h,.764,.372,.12,'#d6fbff',s*1.875,beat);
    if(rank>=2) m.ell(-.667,s*(.286+.49*y),z+.307+.49*h,.733,.259,.11,'#79dafa',s*2.35,beat*.65);
    m.ell(.896,.352*s,z+.422,.227,.242,.232,'#fffae4');
    toyEye(m,1.021,.416*s,z+.509,s,.155);
    m.ell(.841,.567*s,z+.159,.081,.134,.079,'#ff88b2',s*.91);
    const tip=rank>=3?.742:.459;
    m.rod(.457,.256*s,z+.588,.559,tip*s,z+1.022,.043,dark);
    m.ell(.559,tip*s,z+1.022,.124,.124,rank>=3?.234:.124,lamp,s*1.57,-.69);
    if(rank===4) m.ell(-.979,.56*s,z+.32,.23,.15,.16,'#fff8a1');
    m.ell(.115,.395*s,z-.51,.147,.14,.188,dark);
  }
}

function mouseModel(m,q,t) {
  const rank=q.rank,ears=q.mode==='ears',step=q.mode==='leap'?.25*Math.sin(t*18):0;
  const fur=rank===3?'#ac6fbc':'#be778e',inner='#ffafac';
  const rise=ears?Math.min(1,q.age/.52):1;
  const z=ears?.09+rise*.641:1.468+.055*Math.sin(t*6),r=(.422+.05*rank)*(.6+.4*rise);
  for(let s=-1;s<=1;s+=2) {
    m.ell(-.087,.661*s,z,.237,r,r,fur,s*.34,-.15);
    m.ell(.085,.72*s,z+.024,.128,r*.732,r*.73,inner,s*.34,-.15);
    if(rank>=2) m.ell(-.21,.924*s,z+.324,.334,.121,.123,fur,s*2.232,.687);
    if(rank===3) m.ell(-.224,.839*s,z+.442,.28,.117,.111,'#ffe1b0',s*2.454,.956);
  }
  if(ears) {
    if(rise>.4) {
      const h=(rise-.4)/.6;
      m.ell(.174,0,.136*h,.687*h,.73*h,.468*h,fur);
      m.ell(.657,0,.169*h,.377*h,.444*h,.276*h,'#fff1d0');
      m.ell(.657+.303*h,0,.379*h,.155*h,.151*h,.117*h,'#ff5679');
    }
    return;
  }
  const tail=.395+.162*Math.sin(t*6);
  m.ell(-.384,0,.571,.704,.642,.538,fur);
  m.ell(-1.181,tail*.56,.477,.535,.082,.091,inner,-tail,-.343);
  m.ell(-1.533,tail,.77,.273,.084,.091,inner,tail,1.07);
  m.ell(.32,0,z-.477,.76,.807,.715,fur);
  m.ell(.857,0,z-.634,.403,.502,.337,'#fff1d0');
  m.ell(1.229,0,z-.493,.147,.144,.108,'#ff5679');
  for(let s=-1;s<=1;s+=2) {
    toyEye(m,.95,.414*s,z-.29,s,.168);
    m.ell(.821,.581*s,z-.494,.089,.156,.088,'#ff8d96',.74*s);
    m.ell(.356+step*s,.412*s,.203,.303,.179,.171,inner);
    m.ell(-.532-step*s,.469*s,.195,.335,.204,.182,inner);
  }
}

function minkModel(m,q,t) {
  const rank=q.rank,step=.184*Math.sin(14*t),sway=.187*Math.sin(5*t);
  const silver='#b8d6ee',slate='#55599b',frost='#f6ffff';
  const bend=.28*rank+sway,h=.907+.061*Math.cos(14*t);
  m.ell(-.225,0,.555,1.016,.513,.483,silver,0,.106);
  m.ell(-1.221,0,.58,.648,.252,.253,slate,0,-bend);
  const x=-1.221-.47*Math.cos(bend),z=.58+.47*Math.sin(bend);
  m.ell(x,0,z,.491,.252,.25,silver,0,-bend);
  m.ell(x-.24*Math.cos(bend),0,z+.24*Math.sin(bend),.282,.22,.207,frost,0,-bend);
  m.ell(.624,0,h,.671,.708,.617,silver);
  m.ell(1.022,0,h-.166,.421,.534,.316,frost);
  m.ell(1.398,0,h-.039,.105,.149,.096,slate);
  for(let s=-1;s<=1;s+=2) {
    m.ell(.559+step*s,.37*s,.163,.354,.185,.147,slate);
    m.ell(-.754-step*s,.371*s,.156,.331,.175,.141,slate);
    m.ell(.34,.443*s,h+.422,.181,.24,.27,slate,s*.324,-.27);
    m.ell(.458,.473*s,h+.463,.109,.155,.179,'#ffb8bb',s*.324,-.27);
    m.ell(1.018,.449*s,h+.157,.185,.31,.222,slate,s*.739,.27);
    toyEye(m,1.144,.54*s,h+.231,s,.151);
    if(rank>=2) m.ell(.469,.699*s,h-.058,.383,.177,.149,frost,s*2.588,.128);
    if(rank===3) m.ell(.311,.645*s,h+.118,.496,.151,.118,'#5ab7ef',s*2.491,.391);
  }
}

function spinnerMoth(m,q,t) {
  const rank=q.rank,z=.953+.075*Math.sin(6*t),beat=.415+.343*Math.sin(15*t);
  const rim='#4f267e',petal=rank===3?'#ff4e95':'#ff833b';
  m.ell(-.322,0,z,.742,.32,.338,rim);
  m.ell(.414,0,z+.082,.58,.597,.558,'#ffcc46');
  for(let s=-1;s<=1;s+=2) {
    // Keep each eyespot in its wing's rotating frame.
    const signal=q.signal===s,a=signal?.98:beat,c=Math.cos(a),u=Math.sin(a);
    const y=.218+.635*c,w=z+.152+.635*u;
    m.ell(.176,s*y,w,.831,.48,.142,rim,s*1.413,a);
    m.ell(.176,s*(y-.104*u),w+.104*c,.67,.379,.098,signal?'#fff746':petal,s*1.413,a);
    m.ell(.213,s*(y+.289*c-.193*u),w+.289*u+.193*c,.216,.204,.064,'#fff9bf',s*1.413,a);
    m.ell(-.469,s*(.257+.506*c),z+.088+.506*u,.704,.422,.143,rim,s*2.149,a);
    m.ell(-.485,s*(.257+.51*c-.099*u),z+.088+.51*u+.099*c,.555,.312,.093,'#b877fb',s*2.149,a);
    if(rank>=2) m.ell(-1.06,s*(.492+.41*c),z+.066+.52*u,.596,.134,.105,petal,s*2.657,.075);
    if(rank===3) m.ell(-.928,s*(.755+.425*c),z+.12+.52*u,.476,.142,.115,'#ffbf20',s*2.266,.356);
    toyEye(m,.883,s*.306,z+.249,s,.154);
    m.rod(.532,s*.213,z+.519,.705,s*.448,z+.92,.046,rim);
    m.ell(.705,s*.448,z+.92,.097,.097,.123,rim);
  }
}

function puffSeed(m,q,t) {
  const rank=q.rank,count=5+rank,z=.733+.076*Math.sin(t*4),lean=.155*Math.sin(t*3);
  const fluff=rank===4?'#fff1aa':'#fffef0';
  m.ell(0,0,z,.697,.724,.682,'#ff9a29');
  m.ell(.418,0,z,.377,.611,.532,'#ffe789');
  m.rod(-.09,0,z+.542,-.36,lean,z+.979,.073,'#61a535');
  m.ell(-.36,lean,z+.979,.388,.414,.214,'#ffbd28');
  // A parachute of down, tilted back into the wind.
  for(let i=0;i<count;i++) {
    const a=tau*i/count+t*.67,c=Math.cos(a),s=Math.sin(a),pitch=.323-c*.222;
    const x=-.36+.473*c,y=lean+.473*s,w=z+1.136-.106*c;
    m.ell(x,y,w,.526+.031*rank,.257,.201,fluff,a,pitch);
    if(rank>=3) m.ell(x+.48*c,y+.48*s,w+.151-.104*c,.224,.205,.218,fluff);
  }
  for(let s=-1;s<=1;s+=2) {
    toyEye(m,.694,.314*s,z+.156,s,.145);
    m.ell(.638,.458*s,z-.035,.077,.121,.073,'#ff8962',s*.731);
    m.ell(-.281,.263*s,z-.53,.244,.156,.147,'#9d522c',0,.37);
    if(rank>=2) m.ell(-.473,.551*s,z+.249,.533,.183,.12,'#72cc4c',s*2.567,.291);
  }
  m.ell(.785,0,z-.021,.046,.082,.072,'#8f413b');
}

function hitchGecko(m,q,t) {
  const rank=q.rank,ride=q.mode==='ride',spill=q.mode==='spill';
  const step=spill?0:.164*Math.sin(t*14),green='#24ca88',gold='#ffcd31';
  const h=spill?.209:ride?-.079:0,tail=.386+.223*Math.sin(t*6);
  m.ell(-.228,0,.425+h,.82,.493,.399,green);
  m.ell(-1.122,.129,.436+h,.642,.236,.209,'#169e84',0,-tail);
  m.ell(-1.575,.129,.702+h,.32,.169,.156,green,0,-1.094);
  if(rank>=3) m.ell(-1.46,.129,1+h,.29,.153,.142,gold,0,.318);
  m.ell(.579,0,.61+h,.723,.807,.52,'#78e841');
  m.ell(.87,0,.504+h,.488,.647,.283,'#edff9b');
  for(let i=0;i<rank;i++) m.ell(-.154-.247*i,0,.816-.042*i+h,.115,.19,.071,gold,0,.13);
  for(let s=-1;s<=1;s+=2) {
    if(rank>=2) m.ell(.103,.605*s,.791+h,.375,.189,.15,'#13aa87',s*2.374,.496);
    if(rank===4) m.ell(-.029,.52*s,1.01+h,.43,.167,.127,gold,s*2.413,.68);
    for(let j=-1;j<=1;j+=2) {
      const point=j===1 && q.signal===s,x=.568*j-.147+s*j*step;
      const y=point?1.333:spill?1.037:ride?.716:.886,z=point?.761:spill?.466:.16;
      m.rod(.314*j-.162,.309*s,.413+h,x,y*s,z,point?.147:.119,point?gold:green);
      m.ell(x,y*s,z,.231,.215,.133,point?'#fff34c':'#ff9a36');
    }
    m.ell(.773,.484*s,1.009+h,.321,.302,.315,'#fff7b1');
    toyEye(m,.983,.546*s,1.132+h,s,.201);
    m.rod(1.345,0,.554+h,1.263,.364*s,.63+h,.036,'#215455');
  }
}

function chimeCricket(m,q,t) {
  const hop=q.mode==='hop',pause=q.mode==='pause';
  const pulse=q.mode==='pulse'?q.pulse:pause?0:.29,flash=pulse>.57;
  const z=hop?.758:pause?.434:.566,dark='#104e60',jade='#25d69a';
  m.ell(-.407,0,z,.828,.437,.409,dark,0,-.143);
  m.ell(.446,0,z+.365,.61,.665,.606,jade);
  for(let s=-1;s<=1;s+=2) {
    const x=hop?-1.37:-.948,h=hop?.37:1.009;
    m.rod(-.33,.284*s,z,x,.696*s,h,.144,jade);
    m.rod(x,.696*s,h,hop?-1.716:-.577,.837*s,.151,.081,dark);
    m.ell(.318,.434*s,z-.321,.351,.137,.125,dark,s*.31,hop?.23:-.5);
    const lift=.208+.674*pulse,span=.285+.443*pulse;
    m.ell(-.616,s*span,z+lift,.845,.325,.159,flash?'#fffac4':'#faac24',s*(2.876-.633*pulse),lift*.76);
    if(q.rank===2) m.ell(-.677,s*(span+.181),z+lift-.209,.727,.205,.124,flash?'#fff742':'#f67346',s*(2.581-.639*pulse),lift*.54);
    m.ell(.841,.396*s,z+.57,.249,.225,.241,'#fffae5');
    toyEye(m,.983,.462*s,z+.68,s,.163);
    const y=.61+.066*Math.sin(6*t);
    m.rod(.416,.28*s,z+.827,.157,y*s,z+1.548,.047,dark);
    m.ell(.157,y*s,z+1.548,.131,.131,.148,flash?'#ffffb1':'#ffb021');
  }
}

function kiteSquirrel(m,q,t) {
  const open=Math.min(1,q.z/1.2),step=q.mode?0:.17*Math.sin(13*t);
  const fur=q.rank===3?'#bd4538':'#d96b30',cream='#ffeaba',dark='#823e35',h=.768+.056*Math.sin(4*t);
  const y=.469+.813*open,z=.205+.525*open;
  m.ell(-.322,0,h-.145,.786,.561,.522,fur);
  m.ell(-1.041,0,h+.119,.674,.367,.398,dark,0,-.801);
  m.ell(-1.186,0,h+.697,.586,.437,.417,fur,0,.346);
  m.ell(-.813,0,h+.839,.317,.365,.322,cream,0,.447);
  m.ell(.461,0,h+.217,.731,.774,.66,fur);
  m.ell(.927,0,h+.047,.399,.605,.356,cream);
  m.ell(1.266,0,h+.202,.138,.144,.109,dark);
  for(let s=-1;s<=1;s+=2) {
    // The sail stretches between the wrists and ankles, then folds to land.
    m.ell(-.197,s*(y*.59),z+.181,.83,.341+.33*open,.156,dark,0,.09);
    m.ell(-.197,s*(y*.54),z+.226,.69,.333+.27*open,.152,'#ffa941',0,.09);
    m.ell(.388+s*step,s*y,z+.071,.352,.17,.155,fur,s*1.064,.172);
    m.ell(-.776-s*step,s*(y-.068),z,.306,.173,.153,fur,-s*1.02,-.13);
    m.ell(.193,.502*s,h+.643,.208,.197,.313,dark,s*.34,.422);
    if(q.rank>=2) m.ell(.051,.605*s,h+.88,.395,.131,.128,fur,s*2.562,.625);
    if(q.rank===3) m.ell(-.038,.68*s,h+.992,.265,.098,.103,cream,s*2.562,.625);
    m.ell(.906,.444*s,h+.398,.211,.283,.265,cream,s*.675,.358);
    toyEye(m,1.031,.536*s,h+.47,s,.183);
    m.ell(.879,.601*s,h+.178,.087,.14,.088,'#fa856b',s*.81);
  }
}
