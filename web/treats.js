'use strict';

// Sweep a closed cross section along local X. Keep the ring seam welded,
// but give the two cut ends their own normals for a crisp silhouette.
function sweepFood(steps,sides,point) {
  const vertices=[],indices=[];
  for(let j=0;j<=steps;j++) for(let i=0;i<sides;i++) {
    vertices.push(...point(j/steps,i*tau/sides,j,i),0,0,0);
    if(j===steps) continue;
    const a=j*sides+i,b=j*sides+(i+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  for(let j=0;j<=steps;j++) for(let i=0;i<sides;i++) {
    const k=(j*sides+i)*6,a=6*(j*sides+(i+1)%sides),b=6*(j*sides+(i+sides-1)%sides);
    const l=j===0?k:k-6*sides,r=j===steps?k:k+6*sides;
    const x=vertices[a]-vertices[b],y=vertices[a+1]-vertices[b+1],z=vertices[a+2]-vertices[b+2];
    const u=vertices[r]-vertices[l],v=vertices[r+1]-vertices[l+1],w=vertices[r+2]-vertices[l+2];
    vertices[k+3]=y*w-z*v;vertices[k+4]=z*u-x*w;vertices[k+5]=x*v-y*u;
  }
  for(const end of [0,1]) {
    const start=vertices.length/6;
    let x=0,y=0,z=0;
    for(let i=0;i<sides;i++) {
      const k=(end*steps*sides+i)*6;
      x+=vertices[k];y+=vertices[k+1];z+=vertices[k+2];
      vertices.push(vertices[k],vertices[k+1],vertices[k+2],end?1:-1,0,0);
      const a=start+i,b=start+(i+1)%sides;
      indices.push(start+sides,end?a:b,end?b:a);
    }
    vertices.push(x/sides,y/sides,z/sides,end?1:-1,0,0);
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}

// A short cylinder with hemispherical ends and a slightly uneven puffed surface.
forms.puff=()=>sweepFood(16,14,(t,a,j,i)=>{
  const angle=clamp(j-8,-4,4)*Math.PI/8;
  const dome=Math.max(0,Math.abs(j-8)-4)*.388;
  const r=Math.cos(dome)*(.965+.07*noise(i,j,14));
  return [.62*angle/(Math.PI/2)+.38*Math.sign(angle)*Math.sin(dome),r*Math.cos(a),r*Math.sin(a)];
});
forms.twist=()=>{
  // Extrude a + through four full turns, not four disconnected helices.
  const arm=[[.33,-.33],[.86,-.31],[1,0],[.86,.31]];
  return sweepFood(96,16,(t,a,j,i)=>{
    const [y,z]=arm[i%4],turn=t*tau*4+Math.floor(i/4)*Math.PI/2;
    const r=(i%8<4?1:.81)*(.96+.085*noise(i,j,17));
    return [2*t-1,r*(y*Math.cos(turn)-z*Math.sin(turn)),r*(z*Math.cos(turn)+y*Math.sin(turn))+.1*Math.sin(t*Math.PI)];
  });
};
forms.cornCone=()=>sweepFood(46,18,(t,a,j)=>{
  // Follow the ridged exterior to the rounded lip, then back down the
  // inside of the shell. Both ends of the sweep close at the narrow tip.
  const u=j<=40?j/40:1-(j-41)*.176;
  const r=j<=40?.044+u*.932+.033*Math.cos(j*Math.PI/2):.852*u;
  return [2*u-1+.022*u*Math.cos(3*a),r*Math.cos(a),r*Math.sin(a)];
});
forms.banana=()=>sweepFood(18,9,(t,a)=>{
  const x=2*t-1,r=.2+.8*Math.pow(Math.sin(Math.PI*t),.47);
  return [x,r*Math.cos(a),1.29*x*x-.66+.4*r*Math.sin(a)];
});
forms.bean=()=>sweepFood(12,12,(t,a)=>{
  const x=-Math.cos(.04+3.06*t),r=Math.sqrt(1-x*x)*(.85+.59*x*x);
  return [x,r*Math.cos(a),.65*x*x-.24+.82*r*Math.sin(a)];
});
forms.arc=()=>sweepFood(20,8,(t,a)=>{
  const r=.895+.105*Math.sin(a);
  return [-Math.cos(Math.PI*t)*r,Math.cos(a),Math.sin(Math.PI*t)*r];
});
forms.frill=()=>sweepFood(5,16,(t,a,j,i)=>{
  const r=(.27+.72*t)*(i%2?1:.67),b=a+.84*t;
  return [t*1.9-.98+(i%2?.074:0),r*Math.cos(b),r*Math.sin(b)];
});

function peanutPuffs(m) {
  m.form('puff',-.08,-.37,.419,.907,.353,.352,'#ffb132',.18,.085);
  m.form('puff',.09,.378,.504,.831,.32,.324,'#ffca4d',-.065,-.229);
}
function banana(m) {
  m.form('banana',0,0,.71,1.07,.279,.655,'#ffcf0a');
  m.rod(-1.031,0,1.063,-1.147,0,1.336,.093,'#a3bd24');
  m.rod(-1.134,0,1.313,-1.171,0,1.388,.108,'#60422c');
  m.ell(1.067,0,1.107,.084,.084,.096,'#754127',0,.95);
  for(let s=-1;s<=1;s+=2) {
    for(let i=-4;i<4;i++) {
      const x=i*.25,u=x+.25;
      m.rod(1.05*x,s*(.222-.168*x*x),.41+.716*x*x,
        1.05*u,s*(.222-.168*u*u),.41+.716*u*u,.022,'#ffe959');
    }
  }
}
function gardenCarrot(m) {
  // The tapered end points down and forward. The broad shoulder anchors the greens.
  m.cone(.183,0,.746,.516,.516,1.002,'#ff8313',0,-2.32);
  m.ell(-.49,0,1.371,.335,.523,.516,'#ff9220',0,-.75);
  for(let j=-1;j<=1;j++) {
    const a=Math.PI+j*.87;
    m.ell(-.69+.33*Math.cos(a),.33*Math.sin(a),1.768,.592,.156,.123,
      j===0?'#9fdf23':'#23b44a',a,j===0?.852:.524);
  }
  for(let i=0;i<3;i++) {
    const d=.24+i*.37,r=.517*(1-d/2),s=i===1?1:-1;
    m.ell(-.55+.733*d+.68*r*.85,s*.32*r,1.428-.68*d+.733*r*.85,.034,.4*r,.05,'#ea5016',0,-.75);
  }
}
function sundaeCone(m,x,z,k) {
  // Same waffle cone on the van roof and in its trail.
  m.cone(x,0,z+.54*k,.464*k,.464*k,.54*k,'#db8127',0,Math.PI);
  for(let j=1;j<=3;j++) {
    const r=.104*j*k;
    m.cyl(x,0,z+.244*j*k,r+.021*k,r+.021*k,.026*k,'#ffbd55');
  }
  m.cyl(x,0,z+1.038*k,.486*k,.486*k,.079*k,'#ffb047');
  m.ell(x,0,z+1.295*k,.585*k,.585*k,.468*k,'#fff1bb');
  for(let i=0;i<7;i++) {
    const a=i*tau/7;
    m.ell(x+.426*Math.cos(a)*k,.426*Math.sin(a)*k,z+1.201*k,.178*k,.18*k,.17*k,'#fff1bb');
  }
  m.ell(x,0,z+1.697*k,.498*k,.498*k,.417*k,'#ff6599');
  for(let i=0;i<9;i++) {
    const a=i*tau/9,r=(i%2?.335:.439)*k;
    m.ell(x+r*Math.cos(a),r*Math.sin(a),z+(i%2?1.996:1.884)*k,.078*k,.031*k,.034*k,
      i%3===0?'#fff460':i%3===1?'#31e8df':'#a63958',a+1.37,i%2?.4:-.53);
  }
  m.ell(x,0,z+2.136*k,.166*k,.166*k,.15*k,'#ea1545');
  m.rod(x,0,z+2.22*k,x+.118*k,0,z+2.418*k,.027*k,'#65533d');
}
function fruitPop(m) {
  m.box(0,0,.38,.107,.075,.277,'#e49c4d');m.ell(0,0,.116,.107,.075,.11,'#e49c4d');
  for(let i=0;i<3;i++) {
    const h=.764+i*.402,color=i===0?'#ffb522':i===1?'#ff6842':'#f32368';
    m.box(0,0,h,.43,.211,.202,color);
    for(let s=-1;s<=1;s+=2) m.cyl(s*.427,0,h,.122,.211,.203,color);
  }
  m.cyl(0,0,1.759,.303,.211,.427,'#f32368',0,Math.PI/2);
  for(let s=-1;s<=1;s+=2) {
    m.ell(.43*s,0,1.757,.122,.211,.303,'#f32368');
    m.ell(-.309*s,s*.211,1.533,.046,.02,.304,'#ffbcac');
    m.ell(-.309*s,s*.205,1.133,.046,.022,.058,'#fff1bd');
  }
}
function rainbow(m) {
  const colors=['#ff3155','#ff8827','#ffe331','#36d775','#388af7','#8548ee'];
  let r=1.204;
  for(const color of colors) {
    m.form('arc',0,0,.325,r,.15,r,color);r*=.8;
  }
  for(let s=-1;s<=1;s+=2) {
    m.ell(.784*s,0,.27,.571,.33,.226,'#bfeaff');
    m.ell(.79*s,0,.412,.314,.371,.305,'#fffaff');
    m.ell(1.104*s,0,.314,.259,.306,.23,'#f5fbff');
    m.ell(.474*s,0,.277,.246,.307,.206,'#fffaff');
  }
}
function bonusTreat(m,type) {
  switch(type) {
    case 'carrot': return gardenCarrot(m);
    case 'banana': return banana(m);
    case 'ice cream': return sundaeCone(m,0,0,.96);
    case 'popsicle': return fruitPop(m);
    case 'Bamba': return peanutPuffs(m);
    case 'Bisli': return m.form('twist',0,0,.657,1.164,.264,.264,'#d87524',.32,.349);
    case 'Apropo': return m.form('cornCone',0,0,.556,.97,.632,.446,'#ffa524',.26,.49);
    case 'rainbow': return rainbow(m);
    case 'jellybean':
      m.form('bean',-.098,-.397,.346,.791,.37,.369,'#ec2e67',.05,-.07);
      m.form('bean',.141,.371,.344,.743,.356,.374,'#25ccbb',.28,.04);
      m.form('bean',-.047,0,.872,.708,.357,.345,'#ffac19',.8,.053);
      break;
    case 'candy':
      m.ell(0,0,.565,.707,.531,.535,'#ff2764');
      m.ell(0,0,.565,.235,.554,.558,'#fff7cb');
      for(let s=-1;s<=1;s+=2) {
        m.form('frill',s*.932,0,.565,.33,.398,.411,'#ffba25',s===1?0:Math.PI);
        m.cyl(s*.657,0,.565,.185,.185,.057,'#8b27c5',0,Math.PI/2);
        m.ell(s*.392,0,.565,.078,.465,.465,'#ffd344');
      }
      break;
    default: giftProduce(m,type);
  }
}
