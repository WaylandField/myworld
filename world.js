"use strict";

const canvas = document.querySelector("#world");
const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
if (!gl) document.querySelector("#error").hidden = false;
else {
  try {
    createWorld();
  } catch (error) {
    console.error(error);
    document.querySelector("#error").hidden = false;
  }
}

function createWorld() {
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  let seed = 12779;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rgb = hex => [hex >> 16, hex >> 8 & 255, hex & 255].map(x => x / 255);
  const tint = (color, factor) => color.map(x => x * factor);
  const sub = (a, b) => a.map((value, i) => value - b[i]);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = v => {
    const l = Math.hypot(...v) || 1;
    return v.map(x => x / l);
  };
  const dot = (a,b) => a.reduce((sum,x,i) => sum + x*b[i], 0);
  const light = unit([-0.55, 0.84, 0.38]);

  function islandHeight(x,z) {
    const angle = Math.atan2(z,x);
    const edge = 67 + 5*Math.sin(angle*3+0.6) + 4*Math.cos(angle*5-0.4);
    const r = Math.hypot(x,z);
    const base = 46 * Math.max(0, 1-r/edge) ** 1.43 + (edge-r)*0.095 - 1.2;
    const crater = Math.hypot((x+1)*0.91,(z+4)*1.12);
    const summit = 35.2 + 0.7*Math.sin(x*0.3) + 0.8*Math.cos(z*0.36);
    const basin = mix(28.8, summit, smooth(8,14,crater));
    const ridges = (1.9*Math.sin(x*.22+z*.11) + 1.2*Math.cos(z*.29-x*.12) +
      .8*Math.sin(x*.42+z*.33)) * smooth(0,14,edge-r);
    const outcrop = 9*Math.exp(-((x+25)**2+(z+17)**2)/150) +
      7*Math.exp(-((x-26)**2+(z+13)**2)/190);
    return mix(basin, base + ridges + outcrop, smooth(14,23,crater));
  }

  // Select the western third of the land footprint, including its beach.
  const plainEdgeOffset=z=>2.4*Math.sin(z*.094)+1.15*Math.sin(z*.21+.8);
  const landColumns=[];
  for(let z=-78;z<=78;z++) for(let x=-78;x<=78;x++){
    if(islandHeight(x,z)>0) landColumns.push(x-plainEdgeOffset(z));
  }
  landColumns.sort((a,b)=>a-b);
  const plainCut=landColumns[Math.floor(landColumns.length/3)];
  const plainSide=(x,z)=>x-plainCut-plainEdgeOffset(z);
  function terrain(x,z){
    const hill=islandHeight(x,z);
    const plain=Math.min(hill,4.7+.11*Math.sin(x*.17)*Math.cos(z*.19));
    return mix(plain,hill,smooth(0,4.1,plainSide(x,z)));
  }

  // Each point gives the center, water level, and half-width of the channel.
  const stream=[
    [-7,-3.6,31.505,.82],[-10,-2.9,31.48,.95],[-12.5,-1.7,31.38,1.05],
    [-15,-.3,31.18,1.17],[-17.4,.7,30.6,1.35],[-19.2,1.8,25.8,1.64],
    [-20.4,2.5,16.4,1.75],[-21.9,3.3,5.05,1.92],[-24.5,4.7,3.93,2.45],
    [-28,5.4,3.67,1.54],[-33,7.8,3.43,1.10],[-40,7.3,3.19,1.02],
    [-47,5.1,2.90,1.08],[-53,6.1,2.49,1.19],[-57,8.3,1.52,1.34],
    [-59,9.1,.49,1.52],[-60.6,9.4,.025,1.81],[-62,9.7,-.28,1.9]
  ];
  function streamNear(x,z){
    let best=Infinity, level=0, width=0, fall=false;
    for(let i=1;i<stream.length;i++){
      const [ax,az,ay,aw]=stream[i-1], [bx,bz,by,bw]=stream[i];
      const dx=bx-ax,dz=bz-az;
      const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
      const distance=(x-ax-t*dx)**2+(z-az-t*dz)**2;
      if(distance>=best) continue;
      best=distance;
      level=mix(ay,by,t);
      width=mix(aw,bw,t);
      fall=i>=4&&i<=8;
    }
    return [Math.sqrt(best),level,width,fall];
  }

  const turns = [[13,63],[17,55],[25,49],[26,43],[19,39],[10,40],
    [2,39],[-4,35],[-2,30],[6,28],[13,27],[18,22],[16,17],[10,15],[4,13],[-1,10],[-1,6]];
  const route = [];
  let walked = 0;
  for (let i=0;i<turns.length-1;i++) {
    const a=turns[Math.max(i-1,0)], b=turns[i], c=turns[i+1], d=turns[Math.min(i+2,turns.length-1)];
    for(let j=0;j<12;j++) {
      const t=j/12;
      const [x,z]=b.map((v,k)=>0.5*((2*v)+(-a[k]+c[k])*t+
        (2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t));
      const prev=route.at(-1);
      if(prev) walked+=Math.hypot(x-prev.x,z-prev.z);
      route.push({x,z,y:terrain(x,z),s:walked});
    }
  }
  for (let pass=0;pass<8;pass++) {
    const heights = route.map(p=>p.y);
    route.forEach((p,i)=>{
      if(i>0 && i<route.length-1) p.y=(heights[i-1]+2*heights[i]+heights[i+1])/4;
    });
  }
  function pathNear(x,z) {
    let distance=Infinity, height=0;
    for(let i=1;i<route.length;i++){
      const a=route[i-1], b=route[i];
      const dx=b.x-a.x, dz=b.z-a.z;
      const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
      const d=(x-a.x-t*dx)**2+(z-a.z-t*dz)**2;
      if(d<distance){distance=d;height=mix(a.y,b.y,t);}
    }
    return [Math.sqrt(distance),height];
  }
  function ground(x,z) {
    const raw=terrain(x,z);
    const [distance,level,width,fall]=streamNear(x,z);
    const bed=fall?level-1.48:Math.min(raw,level-.76);
    const carved=mix(bed,raw,smooth(width+.43,width+(fall?3.8:2.4),distance));
    const [dist, height]=pathNear(x,z);
    return mix(height-.13,carved,smooth(1.12,3.8,dist));
  }

  const terrainMesh=[], detail=[], lake=[], runningWater=[], ocean=[], obstacles=[];
  const nearHabitat=(x,z)=>islandCharacters.some(unit=>Math.hypot(x-unit.x,z-unit.z)<unit.radius+2.35);
  function tri(mesh,a,b,c,color,kind=0) {
    let normal=unit(cross(sub(b,a),sub(c,a)));
    if((kind===1 || kind===2) && normal[1]<0) normal=normal.map(x=>-x);
    const illumination = kind===0 ? 0.69+0.35*Math.max(0,dot(normal,light)) : 1;
    const shaded=tint(color,illumination);
    for(const p of [a,b,c]) mesh.push(...p,...shaded,kind);
  }
  function quad(mesh,a,b,c,d,color,kind=0) {
    tri(mesh,a,b,c,color,kind);
    tri(mesh,a,c,d,color,kind);
  }
  function rock(mesh,x,y,z,sx,sy,sz,color,angle=0,n=7) {
    const rings=[];
    for(const [height,scale] of [[0,.78],[.36,1],[.82,.7],[1,.36]]){
      const ring=[];
      for(let k=0;k<n;k++){
        const a=TAU*k/n+angle, r=scale*(.83+random()*.26);
        ring.push([x+Math.cos(a)*sx*r,y+sy*(height+(random()-.5)*.15),z+Math.sin(a)*sz*r]);
      }
      rings.push(ring);
    }
    for(let i=1;i<rings.length;i++) for(let j=0;j<n;j++){
      const k=(j+1)%n;
      quad(mesh,rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k],tint(color,.89+random()*.18));
    }
    for(let j=0;j<n;j++) tri(mesh,rings[3][j],[x,y+sy,z],rings[3][(j+1)%n],color);
  }
  function cone(x,y,z,r,h,color,n=7,lean=0) {
    const tip=[x+lean,y+h,z];
    for(let i=0;i<n;i++) {
      const a=TAU*i/n,b=TAU*(i+1)/n;
      tri(detail,[x+r*Math.cos(a),y,z+r*Math.sin(a)],tip,
        [x+r*Math.cos(b),y,z+r*Math.sin(b)],tint(color,.9+random()*.19));
    }
  }

  const sand=rgb(0xe4c98a), grass=rgb(0x7aab4e), yellowGrass=rgb(0xabc960);
  const cliff=rgb(0x627768), shoreRock=rgb(0x9f9676), trail=rgb(0xb8a478);
  function surface(a,b,c) {
    const [x,y,z]=a.map((v,i)=>(v+b[i]+c[i])/3);
    const slope=unit(cross(sub(b,a),sub(c,a)))[1];
    const patch=smooth(-.55,.7,Math.sin(x*.15+z*.12)*Math.cos(z*.21-x*.08));
    let color=grass.map((v,i)=>mix(v,yellowGrass[i],patch*.81));
    if(slope<.79 && y>3.4) color=color.map((v,i)=>mix(cliff[i],v,smooth(.43,.79,slope)));
    if(y<4.4) {
      const coast=sand.map((v,i)=>mix(shoreRock[i],v,smooth(.52,.88,slope)));
      color=color.map((v,i)=>mix(coast[i],v,smooth(1.1,4.4,y)));
    }
    const [channel,,width,fall]=streamNear(x,z);
    if(fall && channel<width+1.8 && slope<.8) color=cliff.map(v=>v*.82);
    if(pathNear(x,z)[0]<1.45 && y>1) color=trail;
    tri(terrainMesh,a,b,c,tint(color,.92+random()*.15));
  }
  const grid=[], size=135, spacing=1.22;
  for(let j=0;j<size;j++){
    const row=[];
    for(let i=0;i<size;i++){
      const x=(i-(size-1)/2)*spacing+(random()-.5)*.56;
      const z=(j-(size-1)/2)*spacing+(random()-.5)*.56;
      row.push([x,ground(x,z),z]);
    }
    grid.push(row);
  }
  for(let j=0;j<size-1;j++) for(let i=0;i<size-1;i++){
    const a=grid[j][i], b=grid[j+1][i], c=grid[j+1][i+1], d=grid[j][i+1];
    if(Math.max(a[1],b[1],c[1],d[1])<-2.5) continue;
    surface(a,b,c);surface(a,c,d);
  }

  function slab(p, angle) {
    const stone=rgb(random()<.25?0xcab99a:0xe0d0a5);
    const points=[[-1.05,-.29],[.83,-.36],[1.07,-.16],[.94,.31],[-.89,.36],[-1.13,.13]];
    const center=[p.x,p.y+.24,p.z];
    const top=points.map(([a,b])=>[
      p.x+a*Math.cos(angle)-b*Math.sin(angle),p.y+.21+random()*.065,
      p.z+a*Math.sin(angle)+b*Math.cos(angle)]);
    top.forEach((v,i)=>{
      const next=top[(i+1)%top.length];
      tri(detail,v,center,next,stone);
      quad(detail,v,next,[next[0],next[1]-.42,next[2]],[v[0],v[1]-.42,v[2]],tint(stone,.68));
    });
  }
  let nextStep=1.6;
  for(let i=1;i<route.length-1;i++){
    const p=route[i], prev=route[i-1];
    if(p.s<nextStep) continue;
    const ratio=(nextStep-prev.s)/(p.s-prev.s);
    const step={x:mix(prev.x,p.x,ratio),z:mix(prev.z,p.z,ratio),y:mix(prev.y,p.y,ratio)};
    if(step.y>.8) slab(step, Math.atan2(p.z-prev.z,p.x-prev.x)+Math.PI/2);
    nextStep+=.79;
  }

  // Tree crowns and botanical details are baked into a single static draw buffer.
  function tree(x,y,z,s) {
    const wood=rgb(0x70543d);
    cone(x,y-.16,z,.21*s,2.9*s,wood,6,.1*s);
    const foliage=[0x3d7d58,0x528e57,0x79a754,0x90b75c];
    for(let i=0;i<4;i++){
      const spread=s*(1.62-i*.32);
      cone(x+i*.09*s,y+s*(1.05+i*.71),z,spread,s*(2.15-i*.17),rgb(foliage[i]),8,.22*s);
    }
  }
  const flowers=[0xf994a4,0xf7cf60,0xa397e7,0xf9e9c8,0xe477a9,0x88d8db];
  function blossom(x,y,z,h,color) {
    const stem=rgb(0x537f3b);
    const top=[x+.12*h,y+h,z+.08*h];
    tri(detail,[x-.036,y,z],[x+.035,y,z],top,stem);
    tri(detail,[x,y,z-.035],top,[x,y,z+.035],stem);
    for(let i=0;i<5;i++){
      const a=i*TAU/5, r=h*.29;
      const tip=[top[0]+Math.cos(a)*r,top[1]+r*.55,top[2]+Math.sin(a)*r];
      const left=[top[0]+Math.cos(a-.67)*r*.81,top[1]+r*.28,top[2]+Math.sin(a-.67)*r*.81];
      const right=[top[0]+Math.cos(a+.67)*r*.81,top[1]+r*.28,top[2]+Math.sin(a+.67)*r*.81];
      quad(detail,top,right,tip,left,color);
    }
    cone(top[0],top[1],top[2],h*.09,h*.13,rgb(0xffd064),5);
  }
  function fern(x,y,z,s,color) {
    const start=random()*TAU;
    for(let i=0;i<7;i++){
      const a=start+i*TAU/7, r=s*(.65+random()*.38);
      const dx=Math.cos(a),dz=Math.sin(a);
      const root=[x,y,z], bend=[x+dx*r*.53,y+r*.63,z+dz*r*.53];
      const tip=[x+dx*r,y+r*.39,z+dz*r];
      const left=[bend[0]+dz*r*.145,bend[1]-.15*r,bend[2]-dx*r*.145];
      const right=[bend[0]-dz*r*.145,bend[1]-.15*r,bend[2]+dx*r*.145];
      quad(detail,root,left,tip,bend,color);
      quad(detail,root,bend,tip,right,tint(color,.83));
    }
  }
  for(let i=0;i<310;i++){
    const x=(random()-.5)*144,z=(random()-.5)*144;
    const y=ground(x,z);
    const [channel,,channelWidth]=streamNear(x,z);
    if(nearHabitat(x,z) || channel<channelWidth+1.7 || y<1.7 || pathNear(x,z)[0]<2.05 || Math.hypot(x+1,z+4)<11.5) continue;
    const s=.75+random()*1.42;
    if(random()<.62 && y>5) {
      tree(x,y,z,s);
      obstacles.push({x,z,r:.25*s+.19});
    } else {
      rock(detail,x,y-.48,z,s*1.28,s*1.03,s*.95,rgb(random()<.5?0x839286:0xa49f81),random()*TAU);
      obstacles.push({x,z,r:.85*s+.15});
    }
  }
  for(let i=0;i<1050;i++){
    const p=route[Math.floor(random()*route.length)];
    const near=i<720, radius=1.55+random()*5.6, angle=random()*TAU;
    const x=near?p.x+Math.cos(angle)*radius:(random()-.5)*142;
    const z=near?p.z+Math.sin(angle)*radius:(random()-.5)*142;
    const y=ground(x,z);
    if(streamNear(x,z)[0]<2.3 || y<2.5 || pathNear(x,z)[0]<1.36 || Math.hypot(x+1,z+4)<10) continue;
    if(i%5===0) fern(x,y-.11,z,.43+random()*.75,rgb(i%2?0x3e9667:0x8fc762));
    else {
      const c=rgb(flowers[Math.floor(random()*flowers.length)]);
      for(let j=0;j<3;j++){
        const fx=x+(random()-.5)*.65, fz=z+(random()-.5)*.65;
        blossom(fx,ground(fx,fz)-.07,fz,.31+random()*.62,c);
      }
    }
  }
  // Coral bells and glass ferns mark the bends in the trail.
  for(let i=22;i<route.length-10;i+=6){
    const p=route[i], q=route[i+1];
    const length=Math.hypot(q.x-p.x,q.z-p.z);
    const side=i%4===0?1:-1;
    const x=p.x+(q.z-p.z)/length*side*2.65;
    const z=p.z-(q.x-p.x)/length*side*2.65;
    const y=ground(x,z);
    if(y<3 || pathNear(x,z)[0]<1.85) continue;
    fern(x,y-.06,z,1.48,rgb(i%4===0?0x4bb9a1:0x699b62));
    for(let j=0;j<3;j++){
      const bx=x+(random()-.5)*.8, bz=z+(random()-.5)*.8;
      blossom(bx,ground(bx,bz)-.03,bz,1+random()*.6,rgb(i%4===0?0x9ddce4:0xef8da5));
    }
  }
  for(let i=0;i<17;i++){
    const a=i*TAU/17;
    const x=-1+Math.cos(a)*13.2,z=-4+Math.sin(a)*11.5;
    if(pathNear(x,z)[0]<2.15 || streamNear(x,z)[0]<3.3) continue;
    rock(detail,x,ground(x,z)-.28,z,1.45+random()*.9,1.18+random()*1.2,1.15,rgb(0x91a795),a);
  }
  const waterPlane=(mesh,x,y,z,r,kind)=>quad(mesh,[x-r,y,z-r],[x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],[1,1,1],kind);
  waterPlane(ocean,0,0,0,1300,1);
  waterPlane(lake,-1,31.5,-4,13,2);

  const ribbon=stream.map(([x,z,y,width],i)=>{
    const before=stream[Math.max(0,i-1)], after=stream[Math.min(stream.length-1,i+1)];
    const dx=after[0]-before[0], dz=after[1]-before[1], length=Math.hypot(dx,dz);
    return [-1,1].map(side=>[x+side*dz*width/length,y,z-side*dx*width/length]);
  });
  for(let i=1;i<ribbon.length;i++){
    const [a,b]=ribbon[i-1], [d,c]=ribbon[i];
    const slope=(a[1]-d[1])/Math.hypot(a[0]-d[0],a[2]-d[2]);
    quad(runningWater,a,b,c,d,[1,1,1],slope>1.1?4:3);
  }

  function program(vertex,fragment,attributes,uniforms){
    const handle=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(handle,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(handle);
    if(!gl.getProgramParameter(handle,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(handle));
    const locations={handle};
    for(const name of attributes) locations[name]=gl.getAttribLocation(handle,name);
    for(const name of uniforms) locations[name]=gl.getUniformLocation(handle,name);
    return locations;
  }

  const atmosphere=`
    vec3 horizon = vec3(.72,.86,.80);
    vec3 sunDir = vec3(-.63,.63,-.45);
    float hash(vec2 p){return fract(4375.81*sin(dot(p,vec2(127.1,311.7))));}
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
        mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
    }
  `;
  const sky=program(`
    attribute vec2 screen;
    varying vec2 uv;
    void main(){uv=screen;gl_Position=vec4(screen,0.,1.);}
  `,`
    precision mediump float;
    varying vec2 uv;
    uniform vec3 forward, right, up;
    uniform vec2 lens;
    ${atmosphere}
    void main(){
      vec3 ray=normalize(forward+right*uv.x*lens.x+up*uv.y*lens.y);
      float alt=max(ray.y,0.);
      vec3 sky=mix(horizon,vec3(.26,.62,.75),smoothstep(0.,.79,alt));
      float sun=max(dot(ray,normalize(sunDir)),0.);
      sky=mix(sky,vec3(1.,.93,.68),pow(sun,9.)*.42);
      sky=mix(sky,vec3(1.,.97,.78),smoothstep(.9988,.9996,sun));
      if(ray.y>.012){
        vec2 p=ray.xz*(1.7/(ray.y+.12))+vec2(13.8,7.3);
        float cloud=noise(p)*.61+noise(p*2.06)*.27+noise(p*4.21)*.12;
        vec3 shade=mix(vec3(.76,.85,.81),vec3(.98,.96,.85),smoothstep(.53,.7,cloud));
        sky=mix(sky,shade,smoothstep(.54,.65,cloud)*smoothstep(.025,.16,alt)*.92);
      }
      gl_FragColor=vec4(sky,1.);
    }
  `,["screen"],["forward","right","up","lens"]);
  const world=program(`
    attribute vec3 point, color;
    attribute float kind;
    uniform mat4 pv, model;
    varying vec3 pos, hue;
    varying float material;
    void main(){
      vec4 placed=model*vec4(point,1.);
      pos=placed.xyz;hue=color;material=kind;
      gl_Position=pv*placed;
    }
  `,`
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec3 pos, hue;
    varying float material;
    uniform vec3 eye;
    uniform float time, opacity;
    ${atmosphere}
    void main(){
      vec3 c=hue;
      if(material>2.5){
        float cascading=step(3.5,material);
        vec2 flow=vec2(pos.z*.81,mix(pos.x*.48,pos.y*.57,cascading));
        flow.y+=time*mix(.35,2.3,cascading);
        float threads=noise(vec2(flow.x*2.6,flow.y*.64));
        float foam=smoothstep(.48,.85,threads+noise(flow*1.8)*.31);
        c=mix(vec3(.16,.58,.61),vec3(.76,.95,.91),foam*mix(.54,.95,cascading));
        float pool=1.-smoothstep(0.,3.2,length(pos.xz-vec2(-23.5,4.2)));
        c=mix(c,vec3(.85,.98,.92),pool*foam*.77);
      }else if(material>.5){
        vec2 p=pos.xz;
        float dist=length(eye-pos);
        float wave=sin(p.x*.53+p.y*.82+time*1.28+noise(p*.13)*6.)*.5+.5;
        float ripples=sin(p.y*2.23-p.x*.31-time*.76+noise(p*.36)*6.)*.5+.5;
        float waveFade=1.-smoothstep(105.,330.,dist);
        if(material<1.5){
          float a=atan(p.y,p.x);
          float shore=67.+5.*sin(a*3.+.6)+4.*cos(a*5.-.4)-6.2;
          float depth=length(p)-shore;
          c=mix(vec3(.16,.67,.59),vec3(.055,.34,.45),smoothstep(0.,38.,depth));
          c=mix(c,vec3(.15,.51,.58),noise(p*.035)*.46);
          float breakers=1.-smoothstep(.25,.9,abs(depth-1.5-wave*1.6));
          float streak=smoothstep(.82,.99,wave)*smoothstep(.47,.85,ripples);
          c+=vec3(.12,.22,.21)*streak*waveFade;
          c=mix(c,vec3(.77,.94,.82),breakers*(.45+.36*ripples)*waveFade);
        }else{
          float r=length((p+vec2(1.,4.))*vec2(.91,1.12));
          if(r>11.9) discard;
          c=mix(vec3(.105,.54,.66),vec3(.27,.81,.72),smoothstep(6.,11.8,r));
          c+=vec3(.17,.25,.20)*smoothstep(.68,1.,wave)*(.3+.7*ripples);
        }
        vec3 view=normalize(eye-pos);
        c=mix(c,vec3(.64,.81,.78),pow(1.-max(view.y,0.),4.)*.58);
        float glint=max(dot(view,normalize(vec3(.63,.63,.45))),0.);
        c+=vec3(.47,.36,.16)*pow(glint,40.)*(.08+wave*ripples);
      }
      float d=length(eye-pos);
      c=mix(c,horizon,1.-exp(-pow(d*.00245,2.)));
      float alpha=material<0.?-material*opacity:1.;
      gl_FragColor=vec4(c,alpha);
    }
  `,["point","color","kind"],["pv","model","eye","time","opacity"]);

  function buffer(values,stride){
    const handle=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,handle);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
    const count=values.length/stride;
    values.length=0;
    return {handle,count};
  }
  const screenBuffer=buffer([-1,-1,3,-1,-1,3],2);
  const meshes=[terrainMesh,detail,lake,runningWater,ocean].map(mesh=>buffer(mesh,7));
  const explorer=Object.fromEntries(Object.entries(buildExplorer()).map(([part,vertices])=>[part,buffer(vertices,7)]));
  const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  function placeModel(x,y,z,heading=0,swing=0){
    const a=Math.cos(heading),b=Math.sin(heading),c=Math.cos(swing),d=Math.sin(swing);
    return [a,0,b,0,-b*d,c,a*d,0,-b*c,-d,a*c,0,x,y,z,1];
  }
  function multiply(a,b){
    const result=new Float32Array(16);
    for(let col=0;col<4;col++) for(let row=0;row<4;row++)
      for(let k=0;k<4;k++) result[col*4+row]+=a[k*4+row]*b[col*4+k];
    return result;
  }
  function projection(lx,ly){
    const n=.22,f=1100;
    return [1/lx,0,0,0,0,1/ly,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];
  }

  const map=document.querySelector("#map");
  const ctx=map.getContext("2d");
  const chart=document.createElement("canvas");
  chart.width=chart.height=256;
  const chartContext=chart.getContext("2d");
  const scale=1.46;
  const mapX=x=>128+x*scale, mapY=z=>128+z*scale;
  function mapLine(c,points){
    c.beginPath();
    points.forEach(([x,z],i)=>i?c.lineTo(mapX(x),mapY(z)):c.moveTo(mapX(x),mapY(z)));
  }
  chartContext.strokeStyle="#d6e7cd33";
  chartContext.lineWidth=1.4;
  for(const radius of [83,105]){
    chartContext.beginPath();
    chartContext.arc(128,128,radius,0,TAU);chartContext.stroke();
  }
  for(const [height,color] of [[0,"#82a68a"],[5,"#5d9273"],[13,"#78a171"],[22,"#93ae77"]]){
    const contour=[];
    for(let i=0;i<=144;i++){
      const angle=i*TAU/144,dx=Math.cos(angle),dz=Math.sin(angle);
      let r=80;
      while(r>12 && terrain(dx*r,dz*r)<height) r-=.5;
      contour.push([dx*r,dz*r]);
    }
    mapLine(chartContext,contour);
    chartContext.fillStyle=color;
    chartContext.fill();
  }
  chartContext.strokeStyle="#79d8cf";
  chartContext.lineWidth=2.6;
  mapLine(chartContext,stream.map(([x,z])=>[x,z]));
  chartContext.stroke();
  chartContext.strokeStyle="#f7dfa3";
  chartContext.lineWidth=2.5;
  mapLine(chartContext,route.map(p=>[p.x,p.z]));
  chartContext.stroke();
  chartContext.fillStyle="#6ad0ca";
  chartContext.beginPath();
  chartContext.ellipse(mapX(-1),mapY(-4),14,11,0,0,TAU);
  chartContext.fill();
  for(const unit of islandCharacters){
    chartContext.beginPath();
    chartContext.arc(mapX(unit.x),mapY(unit.z),3.2,0,TAU);
    chartContext.strokeStyle="#23372d";
    chartContext.lineWidth=2;
    chartContext.stroke();
    chartContext.fillStyle=unit.color;
    chartContext.fill();
  }
  chartContext.fillStyle="#f1dfaf";
  chartContext.font="16px system-ui";
  chartContext.textAlign="center";
  chartContext.fillText("N",128,20);

  let walking=false, azimuth=-.55, elevation=.54, zoom=174;
  const landingIndex=route.findIndex(p=>p.y>1.55);
  const landing=route[landingIndex], uphill=route[landingIndex+6];
  let x=landing.x,z=landing.z,y=standingHeight(x,z);
  let heading=Math.atan2(uphill.x-x,z-uphill.z);
  let yaw=heading,pitch=-.24,walkPhase=0,stride=0,inspecting=false,firstPerson=false;
  let followingHeading=false;
  let cameraYaw=yaw, movementYaw=null, cameraDistance=4.8;
  let viewWidth=0,viewHeight=0,currentTime=0;
  const pointers=new Map();
  const keys=new Set();
  const touch=document.querySelector("#touch");
  const controls=document.querySelector("#controls");
  const viewRange=document.querySelector("#view-range");
  const viewValue=document.querySelector("#view-value");
  let viewScale=viewRange.valueAsNumber/100;
  viewRange.addEventListener("input",()=>{
    viewScale=viewRange.valueAsNumber/100;
    viewValue.value=viewRange.value+"%";
  });
  const orbitHelp='<span><kbd>拖动</kbd> 旋转视角</span><span class="mouse-zoom"><kbd>滚轮</kbd> 缩放</span><span class="touch-zoom"><kbd>双指</kbd> 缩放</span>';
  controls.innerHTML=orbitHelp;
  const overviewButton=document.querySelector("#overview");
  const walkButton=document.querySelector("#walk");
  const inspectButton=document.querySelector("#inspect");
  const firstPersonButton=document.querySelector("#first-person");
  const followHeadingButton=document.querySelector("#follow-heading");
  const location=document.querySelector("#location");
  const encounter=document.querySelector("#encounter");
  const coarse=matchMedia("(pointer: coarse)");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");

  function showMap(){
    ctx.clearRect(0,0,256,256);
    ctx.drawImage(chart,0,0);
    if(!walking) return;
    ctx.save();
    ctx.translate(mapX(x),mapY(z));
    ctx.rotate(heading);
    ctx.beginPath();
    ctx.moveTo(0,-8);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();
    ctx.strokeStyle="#243831";
    ctx.lineWidth=2.5;
    ctx.stroke();
    ctx.fillStyle="#fff3cc";ctx.fill();
    ctx.restore();
  }
  function setInspecting(active,resetCamera=true){
    if(active && firstPerson) setFirstPerson(false);
    if(active && followingHeading) setFollowingHeading(false);
    inspecting=active;
    inspectButton.setAttribute("aria-pressed",String(active));
    const label=active?"回到跟随视角":"查看阿汐正面";
    inspectButton.title=label;
    inspectButton.setAttribute("aria-label",label);
    if(resetCamera){
      yaw=heading+(active?Math.PI:0);
      pitch=active?-.12:-.24;
    }
  }
  inspectButton.onclick=()=>setInspecting(!inspecting);

  function setFollowingHeading(active){
    if(active && inspecting) setInspecting(false);
    if(active) cameraYaw=yaw;
    else yaw=cameraYaw;
    movementYaw=null;
    followingHeading=active;
    followHeadingButton.setAttribute("aria-pressed",String(active));
  }
  followHeadingButton.onclick=()=>setFollowingHeading(!followingHeading);

  function setFirstPerson(active){
    if(active && inspecting) setInspecting(false);
    firstPerson=active;
    firstPersonButton.setAttribute("aria-pressed",String(active));
    pitch=clamp(pitch,-1.09,active?1.09:.52);
  }
  firstPersonButton.onclick=()=>setFirstPerson(!firstPerson);

  function setWalking(mode){
    walking=mode;
    movementYaw=null;
    cameraDistance=4.8;
    keys.clear();
    pointers.clear();
    inspectButton.hidden=!mode;
    firstPersonButton.hidden=!mode;
    followHeadingButton.hidden=!mode;
    if(inspecting) setInspecting(false);
    document.body.classList.toggle("walking",mode);
    if(!mode) encounter.hidden=true;
    document.querySelector("#intro").hidden=mode;
    overviewButton.setAttribute("aria-pressed",String(!mode));
    walkButton.setAttribute("aria-pressed",String(mode));
    touch.hidden=!mode||!coarse.matches;
    if(mode){
      controls.innerHTML="<span><kbd>W A S D</kbd> 移动</span><span><kbd>拖动</kbd> 环顾</span><span><kbd>Shift</kbd> 奔跑</span><span><kbd>V</kbd> 视角</span><span><kbd>Esc</kbd> 总览</span>";
      canvas.focus({preventScroll:true});
    }else{
      controls.innerHTML=orbitHelp;
      location.textContent="浮岚岛 · 全岛";
    }
    showMap();
  }
  overviewButton.onclick=()=>setWalking(false);
  walkButton.onclick=document.querySelector("#explore").onclick=()=>setWalking(true);
  const full=document.querySelector("#fullscreen");
  full.hidden=!document.fullscreenEnabled;
  full.onclick=async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch(error){console.warn("Fullscreen unavailable",error);}
  };
  coarse.addEventListener("change",()=>{touch.hidden=!walking||!coarse.matches;});
  const motionKeys=["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","shift"];
  addEventListener("keydown",event=>{
    if(!walking)return;
    const key=event.key.toLowerCase();
    if(key==="escape"){setWalking(false);overviewButton.focus();return;}
    if(key==="v" && !event.repeat){
      setFirstPerson(!firstPerson);
      event.preventDefault();
    }
    if(event.target!==viewRange && motionKeys.includes(key)){
      keys.add(key);
      event.preventDefault();
    }
  });
  addEventListener("keyup",event=>keys.delete(event.key.toLowerCase()));
  addEventListener("blur",()=>keys.clear());
  touch.querySelectorAll("button").forEach(button=>{
    const key=button.dataset.key;
    button.onpointerdown=event=>{button.setPointerCapture(event.pointerId);keys.add(key);};
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=()=>keys.delete(key);
  });
  canvas.onpointerdown=event=>{
    if(event.button!==0 || pointers.size>=(walking?1:2))return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,[event.clientX,event.clientY]);
  };
  canvas.onlostpointercapture=event=>pointers.delete(event.pointerId);
  canvas.onpointermove=event=>{
    const previous=pointers.get(event.pointerId);
    if(!previous)return;
    const current=[event.clientX,event.clientY];
    const dx=current[0]-previous[0],dy=current[1]-previous[1];
    if(walking){
      if(inspecting) setInspecting(false,false);
      if(!followingHeading) yaw+=dx*.004;
      pitch=clamp(pitch-dy*.004,-1.09,firstPerson?1.09:.52);
    }else if(pointers.size===2){
      const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)[1];
      const oldDistance=Math.hypot(previous[0]-other[0],previous[1]-other[1]);
      const newDistance=Math.hypot(current[0]-other[0],current[1]-other[1]);
      zoom=clamp(zoom*oldDistance/Math.max(1,newDistance),93,285);
    }else{
      azimuth-=dx*.006;
      elevation=clamp(elevation+dy*.004,.08,1.36);
    }
    pointers.set(event.pointerId,current);
  };
  canvas.addEventListener("wheel",event=>{
    if(walking)return;
    event.preventDefault();
    zoom=clamp(zoom+Math.sign(event.deltaY)*9,93,285);
  },{passive:false});
  function standingHeight(x,z){
    const [distance,height]=pathNear(x,z);
    const land=ground(x,z);
    const step=height>.8?mix(height+.23,land,smooth(.74,1.13,distance)):land;
    return Math.hypot((x+1)*.91,(z+4)*1.12)<11.9?Math.max(step,31.37):step;
  }
  function move(dt){
    const front=Number(keys.has("w")||keys.has("arrowup"))-Number(keys.has("s")||keys.has("arrowdown"));
    const side=Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft"));
    if(inspecting && (front || side)) setInspecting(false);
    if(!front && !side) movementYaw=null;
    // Hold the input axes until movement stops, so the turning camera cannot steer held keys.
    if(followingHeading && (front || side)) movementYaw??=cameraYaw;
    const direction=followingHeading?(movementYaw??cameraYaw):yaw;
    const speed=(keys.has("shift")?13:7)*dt/(Math.hypot(front,side)||1);
    const nx=x+(Math.sin(direction)*front+Math.cos(direction)*side)*speed;
    const nz=z+(-Math.cos(direction)*front+Math.sin(direction)*side)*speed;
    const h=ground(nx,nz);
    let traveled=0;
    if((front||side)&&h>.42&&h-ground(x,z)<2.6*speed+.05){
      const blocked=obstacles.some(o=>(nx-o.x)**2+(nz-o.z)**2<o.r**2 &&
        (nx-o.x)**2+(nz-o.z)**2<(x-o.x)**2+(z-o.z)**2);
      if(!blocked){
        traveled=Math.hypot(nx-x,nz-z);
        if(traveled>0) heading=Math.atan2(nx-x,z-nz);
        x=nx;z=nz;
      }
    }
    const lakeDepth=Math.hypot((x+1)*.91,(z+4)*1.12);
    const feet=ground(x,z);
    y=mix(y,standingHeight(x,z),Math.min(1,dt*24));
    walkPhase=(walkPhase+traveled*(keys.has("shift")?3:4.4))%TAU;
    stride=mix(stride,traveled>0?(keys.has("shift")?.94:.67):0,Math.min(1,dt*13));
    const label=lakeDepth<14?"山顶天池":plainSide(x,z)<0?"西岸平原":feet<5?"南岸":feet<25?"登山石阶":"山顶草甸";
    const caption="浮岚岛 · "+label;
    if(location.textContent!==caption) location.textContent=caption;
    const nearby=islandCharacters.find(unit=>Math.hypot(x-unit.x,z-unit.z)<7.2);
    encounter.hidden=!nearby;
    if(nearby && encounter.dataset.unit!==nearby.id){
      encounter.dataset.unit=nearby.id;
      encounter.textContent=nearby.name;
      encounter.style.setProperty("--encounter-color",nearby.color);
    }
    if(front||side) showMap();
  }

  function followCamera(viewYaw,dt){
    const target=[x,y+1.31,z];
    const backward=[-Math.sin(viewYaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(viewYaw)*Math.cos(pitch)];
    const maxDistance=4.8;
    function clearsTerrain(d){
      const cx=target[0]+backward[0]*d, cz=target[2]+backward[2]*d;
      const cy=target[1]+backward[1]*d;
      return cy>=Math.max(ground(cx,cz),0)+.37;
    }
    let clearDistance=0;
    for(let d=.2;;d=Math.min(d+.2,maxDistance)){
      if(!clearsTerrain(d)){
        let blockedDistance=d;
        for(let i=0;i<5;i++){
          const middle=(clearDistance+blockedDistance)*.5;
          if(clearsTerrain(middle)) clearDistance=middle;
          else blockedDistance=middle;
        }
        break;
      }
      clearDistance=d;
      if(d===maxDistance) break;
    }
    const safeDistance=Math.max(.05,clearDistance);
    cameraDistance=Math.min(safeDistance,mix(cameraDistance,safeDistance,1-Math.exp(-6*dt)));
    return target.map((v,i)=>v+backward[i]*cameraDistance);
  }

  function drawMesh(mesh){
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.handle);
    for(const [attribute,size,offset] of [[world.point,3,0],[world.color,3,12],[world.kind,1,24]]){
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribPointer(attribute,size,gl.FLOAT,false,28,offset);
    }
    gl.drawArrays(gl.TRIANGLES,0,mesh.count);
  }

  const drawOceanLife=buildOceanLife({
    tri,rgb,buffer,placeModel,drawMesh,gl,modelUniform:world.model,opacityUniform:world.opacity
  });

  const characterModels=buildIslandCharacters({tri,rgb,buffer});
  function drawIslandCharacters(time){
    for(const [index,unit] of islandCharacters.entries()){
      const phase=time*.76+index*1.2;
      const px=unit.x+Math.sin(phase)*unit.radius;
      const pz=unit.z+Math.sin(phase*.7)*unit.radius*.63;
      const wave=Math.sin(time*2.35+index);
      let py=ground(px,pz)+.07;
      if(unit.id==="moth") py+=1.06+wave*.29;
      else if(unit.id==="octopus") py=.08+wave*.10;
      const body=placeModel(px,py,pz,unit.heading+Math.cos(phase)*.45);
      const model=characterModels[unit.id];
      gl.uniformMatrix4fv(world.model,false,body);
      drawMesh(model.body);
      for(const part of model.parts){
        let turn=0, swing=0;
        if(part.type==="step") swing=Math.sin(time*4.6+part.phase)*.18;
        else if(part.type==="wing") turn=part.phase*Math.sin(time*11)*.76;
        else if(part.type==="tail") turn=Math.sin(time*2.8+part.phase)*.26;
        else if(part.type==="tentacle"){
          turn=part.phase;
          swing=Math.sin(time*4.1+part.phase)*.26;
        }
        const pose=placeModel(...part.pivot,turn,swing);
        gl.uniformMatrix4fv(world.model,false,multiply(body,pose));
        drawMesh(part.mesh);
      }
    }
  }

  function drawExplorer(){
    const phase=Math.sin(walkPhase)*stride;
    const bob=(1-Math.cos(walkPhase*2))*.075*stride;
    const idle=reduced.matches?0:Math.sin(currentTime*3)*.015;
    const body=placeModel(x,y+bob+idle,z,heading);
    gl.uniformMatrix4fv(world.model,false,body);
    drawMesh(explorer.body);
    for(const [part,px,py,swing] of [
      ["leftArm",-.267,1.54,-phase*.64],["rightArm",.267,1.54,phase*.64],
      ["leftLeg",-.126,.685,phase],["rightLeg",.126,.685,-phase]
    ]){
      gl.uniformMatrix4fv(world.model,false,multiply(body,placeModel(px,py,0,0,swing)));
      drawMesh(explorer[part]);
    }
  }

  function draw(milliseconds){
    const now=milliseconds*.001;
    const dt=Math.min(.045,now-(currentTime||now));
    currentTime=now;
    const pixelRatio=Math.min(devicePixelRatio,1.6);
    const w=Math.round(canvas.clientWidth*pixelRatio),h=Math.round(canvas.clientHeight*pixelRatio);
    if(w!==viewWidth||h!==viewHeight){
      canvas.width=viewWidth=w;canvas.height=viewHeight=h;
      gl.viewport(0,0,w,h);
    }
    const wide=w/h>1.14;
    let eye,forward;
    if(walking){
      move(dt);
      if(followingHeading){
        const turn=Math.atan2(Math.sin(heading-cameraYaw),Math.cos(heading-cameraYaw));
        cameraYaw+=clamp(turn,-5*dt,5*dt);
      }
      const viewYaw=followingHeading?cameraYaw:yaw;
      if(firstPerson){
        eye=[x,y+1.91,z];
        forward=[Math.sin(viewYaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(viewYaw)*Math.cos(pitch)];
      }else{
        eye=followCamera(viewYaw,dt);
        forward=unit(sub([x,y+1.31,z],eye));
      }
    }else{
      eye=[Math.sin(azimuth)*Math.cos(elevation)*zoom,Math.sin(elevation)*zoom+13,
        Math.cos(azimuth)*Math.cos(elevation)*zoom];
      const horizontal=[Math.cos(azimuth),0,-Math.sin(azimuth)];
      const spread=wide?-26:0;
      forward=unit(sub([horizontal[0]*spread,wide?14:21,horizontal[2]*spread],eye));
    }
    const right=unit(cross(forward,[0,1,0]));
    const up=cross(right,forward);
    const baseLens=walking?.56:wide?.44:.47*Math.max(1,1.08/(w/h));
    const ly=baseLens*viewScale;
    const lx=ly*w/h;
    const view=[
      right[0],up[0],-forward[0],0,right[1],up[1],-forward[1],0,right[2],up[2],-forward[2],0,
      -dot(right,eye),-dot(up,eye),dot(forward,eye),1
    ];
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(sky.handle);
    gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer.handle);
    gl.enableVertexAttribArray(sky.screen);
    gl.vertexAttribPointer(sky.screen,2,gl.FLOAT,false,0,0);
    gl.uniform3fv(sky.forward,forward);
    gl.uniform3fv(sky.right,right);
    gl.uniform3fv(sky.up,up);
    gl.uniform2f(sky.lens,lx,ly);
    gl.drawArrays(gl.TRIANGLES,0,screenBuffer.count);
    gl.disableVertexAttribArray(sky.screen);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(world.handle);
    gl.uniformMatrix4fv(world.pv,false,multiply(projection(lx,ly),view));
    gl.uniform3fv(world.eye,eye);
    gl.uniform1f(world.time,reduced.matches?0:now%1200);
    gl.uniformMatrix4fv(world.model,false,identity);
    meshes.forEach(drawMesh);
    if(walking && !firstPerson) drawExplorer();
    const motionTime=reduced.matches?0:now;
    drawIslandCharacters(motionTime);
    drawOceanLife(motionTime);
    requestAnimationFrame(draw);
  }
  showMap();
  requestAnimationFrame(draw);
}
