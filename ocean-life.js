"use strict";

// Meshes face -Z, with Y=0 at their swimming waterline.
function buildOceanLife({tri, rgb, buffer, placeModel, drawMesh, gl, modelUniform, opacityUniform}) {
  const TAU=Math.PI*2;
  const dolphin=[], turtle=[], fish=[], wake=[], splash=[];
  function ellipsoid(mesh,center,radii,palette,segments=12,bands=7){
    const rings=[];
    for(let band=0;band<=bands;band++){
      const angle=Math.PI*band/bands;
      const ring=[];
      for(let i=0;i<segments;i++){
        const a=TAU*i/segments;
        ring.push([center[0]+radii[0]*Math.sin(angle)*Math.cos(a),
          center[1]+radii[1]*Math.cos(angle),
          center[2]+radii[2]*Math.sin(angle)*Math.sin(a)]);
      }
      rings.push(ring);
    }
    for(let band=0;band<bands;band++) for(let i=0;i<segments;i++){
      const next=(i+1)%segments;
      const [a,b,c,d]=[rings[band][i],rings[band][next],rings[band+1][next],rings[band+1][i]];
      const color=rgb(palette[Math.min(palette.length-1,Math.floor(band*palette.length/bands))]);
      if(band>0) tri(mesh,a,b,c,color);
      if(band<bands-1) tri(mesh,a,c,d,color);
    }
  }
  function fin(mesh,base,tip,rear,crease,light,dark){
    tri(mesh,base,tip,crease,rgb(light));
    tri(mesh,crease,tip,rear,rgb(dark));
    tri(mesh,base,crease,rear,rgb(light));
  }

  ellipsoid(dolphin,[0,.12,0],[.67,.68,2.01],[0x719fb1,0x466f91,0xcce3d9]);
  ellipsoid(dolphin,[0,.11,-1.72],[.43,.25,.71],[0x729eac,0xb4d9d8]);
  ellipsoid(dolphin,[0,-.11,1.64],[.27,.29,1.01],[0x729eac,0x4c7896]);
  fin(dolphin,[0,.66,-.51],[0,1.57,.36],[0,.57,.77],[.12,.82,.41],0x7ca9ba,0x4b7896);
  for(const side of [-1,1]){
    fin(dolphin,[side*.38,-.04,-.83],[side*1.35,-.28,.45],[side*.46,-.24,.32],
      [side*.75,-.05,-.03],0x81aeb9,0x47738e);
    fin(dolphin,[0,-.03,2.35],[side*1.21,-.065,2.95],[0,-.12,2.72],
      [side*.53,.055,2.58],0x8cb3bc,0x517e99);
    ellipsoid(dolphin,[side*.46,.30,-1.34],[.069,.073,.09],[0x182f3d],8,5);
  }

  ellipsoid(turtle,[0,-.15,0],[1.14,.63,1.27],[0x9ca568,0x527f59,0x8e9861]);
  ellipsoid(turtle,[0,.05,-1.22],[.48,.32,.60],[0x9fbf77,0x638d60,0xb5c896]);
  const shell=[0x74834c,0x9da56b,0x859756,0xb3af71];
  for(let i=0;i<7;i++){
    const a=i*TAU/7, b=(i+1)*TAU/7, m=(a+b)*.5;
    const center=[0,.49,.03];
    const l=[Math.cos(a)*.55,.416,Math.sin(a)*.61];
    const r=[Math.cos(b)*.55,.416,Math.sin(b)*.61];
    const rim=[Math.cos(m)*.96,.17,Math.sin(m)*1.09];
    tri(turtle,center,r,l,rgb(shell[i%shell.length]));
    tri(turtle,l,r,rim,rgb(shell[(i+1)%shell.length]));
  }
  for(const side of [-1,1]){
    fin(turtle,[side*.73,-.03,-.60],[side*1.82,-.09,-1.27],[side*.85,-.22,.13],
      [side*1.30,.03,-.57],0x91ae72,0x577d61);
    fin(turtle,[side*.73,-.12,.59],[side*1.34,-.20,1.34],[side*.38,-.25,1.08],
      [side*.91,-.04,.88],0x8ca66a,0x53795c);
    ellipsoid(turtle,[side*.363,.20,-1.41],[.07,.06,.071],[0x192e2a],8,5);
  }

  ellipsoid(fish,[0,.03,0],[.13,.14,.52],[0x6baeb5,0xc4dcca,0xe9e5af],9,6);
  for(const side of [-1,1]){
    fin(fish,[side*.08,.04,-.18],[side*.53,.03,.39],[side*.08,-.01,.26],
      [side*.21,.08,.12],0xcde9d7,0x74c0c2);
  }
  fin(fish,[0,.03,.35],[0,.27,.70],[0,-.19,.65],[.025,.05,.54],0xa8d7cd,0x63a9b4);

  function foamVertex(mesh,x,z,alpha){
    mesh.push(x,0,z,.82,.98,.92,-alpha);
  }
  for(const sign of [-1,1]){
    for(let i=0;i<8;i++){
      const a=i/8,b=(i+1)/8;
      function edge(t,outer){
        const x=sign*(.28+t*1.45)+(outer?sign*(.17*(1-t)+.03):0);
        return [x,.3+t*4.9,Math.max(.005,(1-t)*(outer?.05:.55))];
      }
      const [a0,a1,b0,b1]=[edge(a,false),edge(a,true),edge(b,false),edge(b,true)];
      for(const vertex of [a0,a1,b0,a1,b1,b0]) foamVertex(wake,...vertex);
    }
  }
  for(let i=0;i<32;i++){
    const a=i*TAU/32,b=(i+1)*TAU/32;
    const vertex=(angle,r,alpha)=>[Math.cos(angle)*r,Math.sin(angle)*r,alpha];
    const a0=vertex(a,.81,.02),a1=vertex(a,1,.55),b0=vertex(b,.81,.02),b1=vertex(b,1,.55);
    const a2=vertex(a,1.19,.02),b2=vertex(b,1.19,.02);
    for(const v of [a0,a1,b0,a1,b1,b0,a1,a2,b1,a2,b2,b1]) foamVertex(splash,...v);
  }
  const [dolphinMesh,turtleMesh,fishMesh,wakeMesh,splashMesh]=
    [dolphin,turtle,fish,wake,splash].map(vertices=>buffer(vertices,7));

  const dolphins=[
    {x:35,z:84,r:14,speed:.18,angle:.15,phase:1.45},
    {x:-69,z:46,r:13,speed:-.15,angle:1.5,phase:2.4},
    {x:20,z:-87,r:15,speed:.14,angle:2.2,phase:3.1}
  ];
  const turtles=[
    {x:-22,z:82,r:8,speed:-.11,angle:.6},
    {x:79,z:25,r:9,speed:.09,angle:1.7},
    {x:-20,z:-83,r:8,speed:.10,angle:2.4}
  ];
  const schools=[
    {x:64,z:67,r:10,speed:.23,angle:1.7,phase:.9},
    {x:-57,z:66,r:8,speed:-.20,angle:3.5,phase:1.7},
    {x:50,z:-79,r:10,speed:.21,angle:1.2,phase:2.0}
  ];
  function swim(route,time,offset=0,radiusOffset=0){
    const angle=route.angle+time*route.speed+offset;
    const radius=route.r+radiusOffset;
    const direction=Math.sign(route.speed);
    return [route.x+Math.cos(angle)*radius,route.z+Math.sin(angle)*radius,
      Math.atan2(-Math.sin(angle)*direction,-Math.cos(angle)*direction)];
  }
  function render(mesh,x,y,z,heading,pitch,size){
    const model=placeModel(x,y,z,heading,pitch);
    if(size!==1) for(let i=0;i<12;i++) model[i]*=size;
    gl.uniformMatrix4fv(modelUniform,false,model);
    drawMesh(mesh);
  }

  return function drawOceanLife(time){
    const foam=[];
    for(const route of dolphins){
      const [x,z,heading]=swim(route,time);
      const cycle=(time+route.phase)%7.2;
      const jumpStart=1.15, jumpEnd=2.41;
      const progress=(cycle-jumpStart)/(jumpEnd-jumpStart);
      const leaping=progress>0&&progress<1;
      const jump=leaping?Math.sin(progress*Math.PI):0;
      const y=-.38+jump*3.6;
      render(dolphinMesh,x,y,z,heading,leaping?Math.cos(progress*Math.PI)*.61:Math.sin(time*3.6)*.08,1.27);
      if(!leaping) foam.push({mesh:wakeMesh,x,z,heading,size:1.1,opacity:.76});
      for(const at of [jumpStart,jumpEnd]){
        const age=cycle-at;
        if(age<0||age>1.1) continue;
        const [sx,sz]=swim(route,time-age);
        foam.push({mesh:splashMesh,x:sx,z:sz,heading:0,size:.65+age*2.3,opacity:1-age/1.1});
      }
    }
    for(const route of turtles){
      const [x,z,heading]=swim(route,time);
      render(turtleMesh,x,-.08+Math.sin(time*1.7+route.angle)*.15,z,heading,.03*Math.sin(time*2.3),1.12);
      foam.push({mesh:wakeMesh,x,z,heading,size:.65,opacity:.53});
    }
    for(const route of schools) for(let i=0;i<5;i++){
      const [x,z,heading]=swim(route,time,-i*.095,((i%3)-1)*1.14);
      const phase=(time*1.28+route.phase+i*.21)%3;
      const leap=phase<1.4?Math.sin(phase*Math.PI/1.4):0;
      if(leap>0) render(fishMesh,x,.04+leap*.88,z,heading,Math.cos(phase*Math.PI/1.4)*.43,1);
      if(i===0 || i===2) foam.push({mesh:wakeMesh,x,z,heading,size:.46,opacity:.64});
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for(const {mesh,x,z,heading,size,opacity} of foam){
      gl.uniform1f(opacityUniform,opacity);
      render(mesh,x,.055,z,heading,0,size);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };
}
