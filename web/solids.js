'use strict';
// World X and Y run along the two diagonals. Z is true height; the camera
// looks straight down (1,1,1), so all three unit axes project equally long.
const isoX=Math.SQRT1_2, isoY=1/Math.sqrt(6), isoZ=2*isoY;
const stride=14;
const solidVertex=`
attribute vec3 position, normal, center, radii;
attribute vec4 angles, tint;
uniform vec4 camera;
varying vec4 shade;
varying vec2 local;
void main(){
  float c=angles.x, s=angles.y, p=angles.z, q=angles.w;
  mat3 basis=mat3(c*p,s*p,q, -s,c,0., -c*q,-s*q,p);
  vec3 pos=center+basis*(position*radii)-vec3(camera.xy,0.);
  vec2 xy=vec2((pos.x-pos.y)*0.70710678,(pos.x+pos.y-2.*pos.z)*0.40824829);
  gl_Position=vec4(xy*camera.zw+vec2(0.,-.08),-(pos.x+pos.y+pos.z)*.008,1.);
  vec3 n=normalize(basis*(normal/radii));
  float diffuse=dot(n,vec3(-.49,.32,.81));
  float rim=1.-max(0.,dot(n,vec3(.57735)));
  float gloss=max(0.,dot(n,normalize(vec3(.09,.90,1.39))));
  vec3 light=vec3(.72,.76,.83)+.38*diffuse+.08*n.z;
  vec3 rgb=tint.rgb*light+vec3(.18,.17,.12)*pow(gloss,18.)+.065*rim*rim;
  shade=vec4(tint.a>0.?rgb:tint.rgb,abs(tint.a));
  local=position.xy;
}`;
const solidFragment=`
precision mediump float;
varying vec4 shade;
void main(){gl_FragColor=shade;}`;
const posterFragment=`
precision mediump float;
uniform sampler2D artwork;
varying vec2 local;
void main(){gl_FragColor=texture2D(artwork,.5+.5*vec2(-local.y,local.x));}`;
const shadowFragment=`
precision mediump float;
varying vec4 shade;
varying vec2 local;
void main(){gl_FragColor=vec4(shade.rgb,shade.a*(1.-smoothstep(.3,1.,dot(local,local))));}`;

// Convex kite outline in the shield's local XZ plane.
const shieldEdge=[[0,1],[1,.68],[.93,-.12],[.73,-.53],[.43,-.78],[0,-1],[-.43,-.78],[-.73,-.53],[-.93,-.12],[-1,.68]];
// Additional mesh builders run only on the first appearance of that shape.
const forms={};
// Unit meshes are shared by every model, including its small details.
function geometry(kind) {
  const vertices=[],indices=[];
  const add=(x,y,z,nx=x,ny=y,nz=z)=>vertices.push(x,y,z,nx,ny,nz);
  const quad=(a,b,c,d)=>indices.push(a,b,c,c,b,d);
  if(kind==='box'||kind==='ground'||kind==='poster'||kind==='shadow') {
    for(let i=kind==='box'?0:5;i<6;i++) {
      const axis=i>>1,sign=i%2?1:-1,n=[0,0,0];n[axis]=sign;
      const first=vertices.length/6;
      for(const a of [-1,1]) for(const b of [-1,1]) {
        const v=n.slice(); v[(axis+1)%3]=a;v[(axis+2)%3]=b;add(...v,...n);
      }
      quad(first,first+1,first+2,first+3);
    }
  } else if(kind==='shield') {
    add(0,1,0);add(0,-1,0);
    for(let i=0;i<=shieldEdge.length;i++) {
      const [x,z]=shieldEdge[i%shieldEdge.length],j=2+2*i;
      add(x,.44,z,x,.9,z);add(x,-.44,z,x,-.9,z);
      if(i) {indices.push(0,j-2,j,1,j-1,j+1);quad(j-2,j-1,j,j+1);}
    }
  } else if(kind==='cone'||kind==='cylinder') {
    const cone=kind==='cone';
    add(0,0,-1);add(0,0,1);
    for(let i=0;i<=12;i++) {
      const a=tau*i/12,x=Math.cos(a),y=Math.sin(a),j=2+4*i;
      add(x,y,-1,x,y,cone?.5:0);add(cone?0:x,cone?0:y,1,x,y,cone?.5:0);
      add(x,y,-1,0,0,-1);add(x,y,1,0,0,1);
      if(i) {
        indices.push(0,j-2,j+2,j-4,j-3,j);
        if(!cone) indices.push(1,j-1,j+3,j,j-3,j+1);
      }
    }
  } else {
    const slices=kind==='detail'?8:12,rings=slices/2+1;
    for(let j=0;j<=rings;j++) {
      const v=Math.PI*(j/rings-.5),r=Math.cos(v);
      for(let i=0;i<slices;i++) {
        const u=tau*i/slices;add(Math.cos(u)*r,Math.sin(u)*r,Math.sin(v));
        if(j) { const k=j*slices+i,l=j*slices+(i+1)%slices;quad(k,l,k-slices,l-slices); }
      }
    }
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
const colors=new Map();
function rgb(hex) {
  if(!colors.has(hex)) {
    const n=parseInt(hex.length===4?hex.slice(1).replace(/./g,'$&$&'):hex.slice(1),16);
    colors.set(hex,[(n>>16)/255,((n>>8)&255)/255,(n&255)/255]);
  }
  return colors.get(hex);
}
class Solids {
  constructor(canvas,preview=false) {
    this.canvas=canvas;
    this.gl=canvas.getContext('webgl',{alpha:preview,antialias:true,depth:true,powerPreference:'low-power'});
    this.groups={};
    for(const name of ['ground','box','cone','cylinder','shield','detail','ell',...Object.keys(forms),'poster','shadow']) {
      this.groups[name]={name,count:0,data:new Float32Array(stride*(forms[name]?4:128))};
    }
    if(this.gl) this.init(); else this.software=new PaintedSolids(canvas);
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{ this.init();if(this.repaint) this.repaint(); });
  }
  init() {
    const gl=this.gl;
    const shader=(type,src)=>{
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));return s;
    };
    const vs=shader(gl.VERTEX_SHADER,solidVertex);
    const program=src=>{
      const p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,shader(gl.FRAGMENT_SHADER,src));
      ['position','normal','center','radii','angles','tint'].forEach((key,i)=>gl.bindAttribLocation(p,i,key));
      gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      return {p,cam:gl.getUniformLocation(p,'camera')};
    };
    this.lit=program(solidFragment); this.shadowProgram=program(shadowFragment);
    this.posterProgram=program(posterFragment);this.posterTexture=null;
    this.instanced=gl.getExtension('ANGLE_instanced_arrays');
    for(const group of Object.values(this.groups)) group.vertex=null;
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    // Match the water around the island in the transparent canvas fallback.
    if(gl.getContextAttributes().alpha) gl.clearColor(0,0,0,0);
    else gl.clearColor(88/255,215/255,223/255,1);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
    if(this.instanced) for(let i=2;i<=5;i++) { gl.enableVertexAttribArray(i);this.instanced.vertexAttribDivisorANGLE(i,1); }
  }
  upload(group) {
    const gl=this.gl,mesh=group.mesh||geometry(group.name);
    group.vertex=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,group.vertex);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
    group.index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,group.index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
    group.size=mesh.indices.length;group.instances=gl.createBuffer();
  }
  form(name,x,y,z,a,b,c,color,yaw,pitch) {
    const group=this.groups[name];
    if(!group.mesh) group.mesh=forms[name]();
    this.put(group,x,y,z,a,b,c,color,yaw,pitch);
  }
  begin(x,y,w,h,s) {
    this.x=x;this.y=y;this.w=w;this.h=h;this.scale=s;
    for(const group of Object.values(this.groups)) group.count=0;
    this.frame();
  }
  frame(x=0,y=0,z=0,yaw=0,scale=1) {
    this.tx=x;this.ty=y;this.tz=z;this.yaw=yaw;this.k=scale;this.c=Math.cos(yaw);this.s=Math.sin(yaw);
  }
  put(group,x,y,z,rx,ry,rz,color,yaw=0,pitch=0,light=1) {
    const i=group.count++*stride;
    if(i===group.data.length) { const next=new Float32Array(i*2);next.set(group.data);group.data=next; }
    const b=group.data,k=this.k,col=rgb(color);yaw+=this.yaw;
    b[i]=this.tx+k*(x*this.c-y*this.s); b[i+1]=this.ty+k*(x*this.s+y*this.c); b[i+2]=this.tz+k*z;
    b[i+3]=k*rx;b[i+4]=k*ry;b[i+5]=k*rz;
    b[i+6]=Math.cos(yaw);b[i+7]=Math.sin(yaw);b[i+8]=Math.cos(pitch);b[i+9]=Math.sin(pitch);
    b[i+10]=col[0];b[i+11]=col[1];b[i+12]=col[2];b[i+13]=light;
  }
  ell(x,y,z,a,b,c,color,yaw,pitch) {this.put(Math.max(a,b,c)*this.k*this.scale<15?this.groups.detail:this.groups.ell,x,y,z,a,b,c,color,yaw,pitch);}
  shield(y,width,height,thickness,color) {this.put(this.groups.shield,0,y,0,width,thickness,height,color);}
  cone(x,y,z,a,b,c,color,yaw,pitch) {this.put(this.groups.cone,x,y,z,a,b,c,color,yaw,pitch);}
  box(x,y,z,a,b,c,color,yaw,pitch) {this.put(this.groups.box,x,y,z,a,b,c,color,yaw,pitch);}
  cyl(x,y,z,a,b,c,color,yaw,pitch) {this.put(this.groups.cylinder,x,y,z,a,b,c,color,yaw,pitch);}
  rod(x,y,z,u,v,w,r,color) {
    const dx=u-x,dy=v-y,dz=w-z,d=Math.hypot(dx,dy,dz);
    if(d>.0001) this.cyl((x+u)/2,(y+v)/2,(z+w)/2,r,r,d/2,color,Math.atan2(dy,dx),-Math.acos(dz/d));
  }
  // One shared print per batch. Local X points down, local -Y reads left to right.
  poster(x,y,z,w,h,yaw,image) {
    this.posterImage=image;
    this.put(this.groups.poster,x,y,z,h,w,.001,'#fff',yaw,-Math.PI/2);
  }
  floor(x,y,a,b,color){this.put(this.groups.ground,x,y,-.01,a,b,.01,color,0,0,-1);}
  shadow(x,y,a,b,opacity=.29,yaw=0) {this.put(this.groups.shadow,x,y,.009,a,b,.001,'#174344',yaw,0,-opacity);}
  flush() {
    if(this.software) {this.software.draw(this);return;}
    const gl=this.gl, inst=this.instanced;
    gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const use=({p,cam})=>{gl.useProgram(p);gl.uniform4f(cam,this.x,this.y,2*this.scale/this.w,-2*this.scale/this.h);};
    use(this.lit);
    for(const group of Object.values(this.groups)) {
      if(!group.count) continue;
      if(!group.vertex) this.upload(group);
      if(group===this.groups.poster) {
        use(this.posterProgram);
        if(!this.posterTexture) {
          this.posterTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.posterTexture);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.posterImage);
          gl.generateMipmap(gl.TEXTURE_2D);
        }
      }
      if(group===this.groups.shadow) { use(this.shadowProgram);gl.enable(gl.BLEND);gl.depthMask(false); }
      gl.bindBuffer(gl.ARRAY_BUFFER,group.vertex);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,group.index);
      gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
      const b=group.data;
      if(inst) {
        gl.bindBuffer(gl.ARRAY_BUFFER,group.instances);
        gl.bufferData(gl.ARRAY_BUFFER,b.subarray(0,group.count*stride),gl.STREAM_DRAW);
        gl.vertexAttribPointer(2,3,gl.FLOAT,false,56,0); gl.vertexAttribPointer(3,3,gl.FLOAT,false,56,12);
        gl.vertexAttribPointer(4,4,gl.FLOAT,false,56,24);gl.vertexAttribPointer(5,4,gl.FLOAT,false,56,40);
        inst.drawElementsInstancedANGLE(gl.TRIANGLES,group.size,gl.UNSIGNED_SHORT,0,group.count);
      } else {
        for(let i=0;i<group.count*stride;i+=stride) {
          gl.vertexAttrib3f(2,b[i],b[i+1],b[i+2]);gl.vertexAttrib3f(3,b[i+3],b[i+4],b[i+5]);
          gl.vertexAttrib4f(4,b[i+6],b[i+7],b[i+8],b[i+9]);gl.vertexAttrib4f(5,b[i+10],b[i+11],b[i+12],b[i+13]);
          gl.drawElements(gl.TRIANGLES,group.size,gl.UNSIGNED_SHORT,0);
        }
      }
    }
    gl.depthMask(true);gl.disable(gl.BLEND);
  }
}
