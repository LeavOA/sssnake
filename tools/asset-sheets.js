'use strict';

// Rotate the whole scene, not just the actor's first frame. Models such as
// the mushroom grove and the snakes issue several world-space frame calls.
class Turntable extends Solids {
  frame(x=0,y=0,z=0,yaw=0,scale=1) {
    super.frame(this.cos*x-this.sin*y,this.sin*x+this.cos*y,z,yaw+this.turn,scale);
  }
  face(angle) {
    this.turn=angle;this.cos=Math.cos(angle);this.sin=Math.sin(angle);this.frame();
  }
}
const renderer=new Turntable(document.createElement('canvas'),true);
const sheet=document.querySelector('#sheet'),c=sheet.getContext('2d');
const selector=document.querySelector('#asset');
const views=['Front','Front right','Right','Back right','Back','Back left','Left','Front left'];
const gutter=178,cellWidth=286,cellHeight=236,header=110;
const width=gutter+views.length*cellWidth;

// Remember the spans of instances belonging to each cell. Project the three
// local half-axes just as the game does, so a long tail or a tiny seed fills
// its cell without clipping. All poses on a sheet share a scale and ground.
function capture(draw,angle,row,col) {
  const m=renderer;
  m.face(angle);
  const spans=Object.values(m.groups).map(group=>({group,start:group.count*stride}));
  draw(m);
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const span of spans) {
    const {group,start}=span,b=group.data;
    span.end=group.count*stride;
    const round=group.name==='ell'||group.name==='detail'||group.name==='shadow';
    for(let i=start;i<span.end;i+=stride) {
      const x=(b[i]-b[i+1])*isoX,y=(b[i]+b[i+1]-2*b[i+2])*isoY;
      const a=b[i+3],d=b[i+4],h=b[i+5],u=b[i+6],v=b[i+7],p=b[i+8],q=b[i+9];
      const ax=(u-v)*p*a,bx=-(u+v)*d,cx=(v-u)*q*h;
      const ay=((u+v)*p-2*q)*a,by=(u-v)*d,cy=(-(u+v)*q-2*p)*h;
      const rx=isoX*(round?Math.hypot(ax,bx,cx):Math.abs(ax)+Math.abs(bx)+Math.abs(cx));
      const ry=isoY*(round?Math.hypot(ay,by,cy):Math.abs(ay)+Math.abs(by)+Math.abs(cy));
      left=Math.min(left,x-rx);right=Math.max(right,x+rx);top=Math.min(top,y-ry);bottom=Math.max(bottom,y+ry);
    }
  }
  if(!Number.isFinite(left+right+top+bottom)) throw Error(`Empty or invalid pose: row ${row+1}, ${views[col]}`);
  return {row,col,spans,left,right,top,bottom};
}
function position(cell,scale,midY,offsetX=0,offsetY=0) {
  const {row,col,left,right,spans}=cell,m=renderer;
  const dx=((gutter+cellWidth*(col+.5)+offsetX-m.w*.5)/scale-(left+right)/2)/isoX;
  const dy=((cellHeight*(row+.5)+offsetY-m.h*.54)/scale-midY)/isoY;
  for(const {group,start,end} of spans) {
    const b=group.data;
    for(let i=start;i<end;i+=stride) {
      b[i]+=(dx+dy)/2;b[i+1]+=(dy-dx)/2;
    }
  }
}
function text(value,x,y,size,color,weight=600,align='left',limit=width-44) {
  c.font=`${weight} ${size}px system-ui,sans-serif`;c.textAlign=align;c.textBaseline='middle';
  c.fillStyle=color;c.fillText(value,x,y,limit);
}
function renderSheet(key) {
  const {name,detail,rows,lineup}=sheets.get(key);
  const height=cellHeight*rows.length,m=renderer;
  if(m.canvas.width!==width) m.canvas.width=width;
  if(m.canvas.height!==height) m.canvas.height=height;
  m.begin(0,0,width,height,90);
  const cells=[];
  for(const [row,poses] of rows.entries()) for(let col=0;col<views.length;col++) {
    const angle=Math.PI/4-col*tau/views.length;
    if(!lineup) {
      cells.push(capture(poses[1],angle,row,col));
      continue;
    }
    // Keep the drops directly beneath their owner at every angle.
    for(let i=1;i<poses.length;i++) {
      const cell=capture(poses[i],angle,row,col),food=i>1;
      const s=Math.min((food?68:216)/(cell.right-cell.left),(food?60:138)/(cell.bottom-cell.top))/m.scale;
      for(const {group,start,end} of cell.spans) for(let j=start;j<end;j+=stride) {
        for(let k=0;k<6;k++) group.data[j+k]*=s;
      }
      cell.left*=s;cell.right*=s;
      position(cell,m.scale,(cell.top+cell.bottom)*s/2,food?(i-1-(poses.length-1)/2)*82:0,food?75:-38);
    }
  }
  if(!lineup) {
    const w=Math.max(...cells.map(cell=>cell.right-cell.left));
    const top=Math.min(...cells.map(cell=>cell.top)),bottom=Math.max(...cells.map(cell=>cell.bottom));
    m.scale=Math.min((cellWidth-32)/w,(cellHeight-28)/(bottom-top));
    for(const cell of cells) position(cell,m.scale,(top+bottom)/2);
  }
  m.flush();
  if(m.gl?.isContextLost()) throw Error('Lost WebGL context');
  sheet.width=width;sheet.height=height+header;
  c.fillStyle='#123d46';c.fillRect(0,0,width,70);
  text(name,22,24,25,'#ffffff',700);text(detail,22,51,15,'#bce9da',500);
  c.fillStyle='#dcebea';c.fillRect(0,70,width,40);
  text(lineup?'Bonus':'Pose',20,90,16,'#2c5c61');
  views.forEach((view,i)=>text(view,gutter+cellWidth*(i+.5),90,16,'#2c5c61',650,'center'));
  for(const [i,[label]] of rows.entries()) {
    const y=header+cellHeight*i;
    c.fillStyle=i%2?'#f0f4f5':'#f9faf7';c.fillRect(0,y,width,cellHeight);
    c.fillStyle='#dfe8e6';c.fillRect(0,y,width,1);
    for(let j=0;j<views.length;j++) c.fillRect(gutter+cellWidth*j,y,1,cellHeight);
    const labelY=y+cellHeight/2-(lineup?34:0);
    text(label,20,labelY,17,'#204e57',650,'left',gutter-34);
    if(lineup) bonusCreatures[i].treats.forEach((t,j)=>text(t,20,labelY+29+j*22,15,'#3f6467',500,'left',gutter-34));
  }
  c.drawImage(m.canvas,0,header);
  selector.value=key;
  return sheet;
}

// Keep the two earlier comparison views available without mixing contact
// sheets into the default one-file-per-element export.
const modelKeys=[...sheets.keys()];
sheets.set('overview/bonus-creatures',{name:'Bonus creatures and treats',detail:'Each row pairs a creature with its drops.',rows:bonusLineup,lineup:true});
sheets.set('overview/bonus-trucks',{name:'Bonus trucks',detail:'Ice cream and Israeli snacks',rows:bonusLineup.filter(([name])=>name.endsWith('Truck'))});
for(const key of sheets.keys()) selector.add(new Option(key,key));
function sheetFilename(key) {
  return key.replaceAll('/','__')+'.png';
}
selector.onchange=()=>renderSheet(selector.value);
document.querySelector('#download').onclick=()=>{
  const link=document.createElement('a');link.download=sheetFilename(selector.value);
  link.href=sheet.toDataURL();link.click();
};
if(!location.search.includes('batch')) renderSheet('overview/bonus-trucks');
