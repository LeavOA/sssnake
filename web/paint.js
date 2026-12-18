'use strict';
// Older Android WebViews may block WebGL or run it on a software GPU. Use
// the same transforms with projected faces and analytical curved silhouettes.
class PaintedSolids {
  constructor(canvas) {
    this.c=canvas.getContext('2d');this.parts=[];this.palette=new Map();
  }
  draw(m) {
    const c=this.c,s=m.scale,ratio=c.canvas.width/m.w;
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,m.w,m.h);
    let n=0;
    for(const {name,data:b,count} of Object.values(m.groups)) for(let i=0;i<count*stride;i+=stride) {
      const part=this.parts[n]||(this.parts[n]={});n++;
      part.name=name;part.b=b;part.i=i;
      part.depth=name==='ground'?-1000:name==='shadow'?-900:b[i]+b[i+1]+b[i+2]-m.x-m.y;
    }
    this.parts.length=n;this.parts.sort((a,b)=>a.depth-b.depth);
    for(const {name,b,i} of this.parts) {
      const x=m.w*.5+(b[i]-m.x-b[i+1]+m.y)*isoX*s,y=m.h*.54+(b[i]-m.x+b[i+1]-m.y-2*b[i+2])*isoY*s;
      const u=b[i+6],v=b[i+7],p=b[i+8],q=b[i+9];
      const ax=(u-v)*p*isoX*s*b[i+3],ay=((u+v)*p-2*q)*isoY*s*b[i+3];
      const bx=(-v-u)*isoX*s*b[i+4],by=(u-v)*isoY*s*b[i+4];
      const cx=(v-u)*q*isoX*s*b[i+5],cy=(-(u+v)*q-2*p)*isoY*s*b[i+5];
      if(name==='poster') {
        if(u+v>0) {
          c.save();c.transform(-bx,-by,ax,ay,x,y);
          c.drawImage(m.posterImage,-1,-1,2,2);c.restore();
        }
        continue;
      }
      const red=Math.round(255*b[i+10]),green=Math.round(255*b[i+11]),blue=Math.round(255*b[i+12]);
      const key=(red<<16)|(green<<8)|blue;
      let colors=this.palette.get(key);
      if(!colors) {
        colors=[.63,.83,1,1.18].map(k=>`rgb(${red*k|0},${green*k|0},${blue*k|0})`);this.palette.set(key,colors);
      }
      const mesh=m.groups[name].mesh;
      if(mesh) {
        this.surface(mesh,x,y,ax,ay,bx,by,cx,cy,b,i,colors);
        continue;
      }
      if(name==='shield') {
        c.beginPath();
        for(const [u,v] of shieldEdge) c.lineTo(x+u*ax+v*cx,y+u*ay+v*cy);
        c.closePath();c.fillStyle=colors[2];c.fill();
        c.beginPath();c.moveTo(x,y);
        for(let j=0;j<=5;j++) {
          const [u,v]=shieldEdge[j];c.lineTo(x+u*ax+v*cx,y+u*ay+v*cy);
        }
        c.fillStyle=colors[1];c.fill();continue;
      }
      if(name==='ground'||name==='box') {
        const a=Math.sign((u+v)*p+q),d=Math.sign(u-v),z=Math.sign(p-(u+v)*q);
        if(name==='box') {
          this.face(x+a*ax,y+a*ay,bx,by,cx,cy,colors[u*a>0?0:1]);
          this.face(x+d*bx,y+d*by,ax,ay,cx,cy,colors[-v*d>0?0:1]);
        }
        this.face(x+z*cx,y+z*cy,ax,ay,bx,by,colors[name==='ground'?2:3]);continue;
      }
      const ball=name==='ell'||name==='detail';
      const xx=ax*ax+bx*bx+(ball?cx*cx:0),yy=ay*ay+by*by+(ball?cy*cy:0),xy=ax*ay+bx*by+(ball?cx*cy:0);
      const d=Math.hypot(xx-yy,2*xy),a=Math.sqrt((xx+yy+d)/2),h=Math.sqrt(Math.max(.01,(xx+yy-d)/2)),angle=Math.atan2(2*xy,xx-yy)/2;
      if(ball||name==='shadow') {
        c.beginPath();c.ellipse(x,y,a,h,angle,0,tau);
        if(name==='shadow') {c.fillStyle='#174344';c.globalAlpha=-b[i+13]*.66;}
        else if(a>4) {
          const grad=c.createRadialGradient(x-.25*a,y-.42*h,0,x,y,a);
          grad.addColorStop(0,colors[3]);grad.addColorStop(.5,colors[2]);grad.addColorStop(1,colors[0]);c.fillStyle=grad;
        } else c.fillStyle=colors[2];
        c.fill();c.globalAlpha=1;continue;
      }
      // Project the tangents and end caps instead of filling tiny triangles.
      const cone=name==='cone',r=Math.hypot(cx,cy)||1,dx=-a*cy/r,dy=a*cx/r;
      c.fillStyle=colors[1];c.beginPath();c.ellipse(x-cx,y-cy,a,h,angle,0,tau);c.fill();
      c.beginPath();c.moveTo(x-cx-dx,y-cy-dy);c.lineTo(x-cx+dx,y-cy+dy);
      if(cone) c.lineTo(x+cx,y+cy);
      else {c.lineTo(x+cx+dx,y+cy+dy);c.lineTo(x+cx-dx,y+cy-dy);}
      c.fill();
      if(!cone) {
        const sign=Math.sign(p-(u+v)*q);
        c.fillStyle=colors[2];c.beginPath();c.ellipse(x+sign*cx,y+sign*cy,a,h,angle,0,tau);c.fill();
      }
    }
  }
  // Project the same swept surfaces as WebGL. Cull back faces and paint
  // the visible facets far-to-near so the inside of a curl stays hollow.
  surface({vertices,indices},x,y,ax,ay,bx,by,cx,cy,b,i,colors) {
    const c=this.c,u=b[i+6],v=b[i+7],p=b[i+8],q=b[i+9];
    const dx=((u+v)*p+q)*b[i+3],dy=(u-v)*b[i+4],dz=(p-(u+v)*q)*b[i+5];
    const lx=(-.49*u+.32*v)*p+.81*q,ly=.49*v+.32*u,lz=(.49*u-.32*v)*q+.81*p;
    if(!this.points || this.points.length<vertices.length) this.points=new Float32Array(vertices.length);
    const a=this.points,faces=this.faces||(this.faces=[]),pool=this.facePool||(this.facePool=[]);
    for(let j=0;j<vertices.length;j+=6) {
      const X=vertices[j],Y=vertices[j+1],Z=vertices[j+2];
      a[j]=x+ax*X+bx*Y+cx*Z;a[j+1]=y+ay*X+by*Y+cy*Z;a[j+2]=dx*X+dy*Y+dz*Z;
      const nx=vertices[j+3]/b[i+3],ny=vertices[j+4]/b[i+4],nz=vertices[j+5]/b[i+5];
      a[j+3]=(lx*nx+ly*ny+lz*nz)/(Math.hypot(nx,ny,nz)||1);
    }
    let n=0;
    for(let j=0;j<indices.length;j+=3) {
      const l=indices[j]*6,r=indices[j+1]*6,t=indices[j+2]*6;
      if((a[r]-a[l])*(a[t+1]-a[l+1])<=(a[t]-a[l])*(a[r+1]-a[l+1])) continue;
      const face=pool[n]||(pool[n]={});faces[n++]=face;
      face.l=l;face.r=r;face.t=t;face.depth=a[l+2]+a[r+2]+a[t+2];
    }
    faces.length=n;faces.sort((a,b)=>a.depth-b.depth);
    c.save();c.lineWidth=.7;c.lineJoin='round';
    for(const {l,r,t} of faces) {
      c.beginPath();c.moveTo(a[l],a[l+1]);c.lineTo(a[r],a[r+1]);c.lineTo(a[t],a[t+1]);c.closePath();
      const light=a[l+3]+a[r+3]+a[t+3];
      c.fillStyle=c.strokeStyle=colors[light<-.6?0:light<.6?1:light<2?2:3];c.fill();c.stroke();
    }
    c.restore();
  }
  face(x,y,ax,ay,bx,by,color) {
    const c=this.c;c.beginPath();c.moveTo(x-ax-bx,y-ay-by);c.lineTo(x-ax+bx,y-ay+by);
    c.lineTo(x+ax+bx,y+ay+by);c.lineTo(x+ax-bx,y+ay-by);c.closePath();
    c.fillStyle=c.strokeStyle=color;c.lineWidth=.75;c.fill();c.stroke();
  }
}
