"use strict";

const islandCharacters = [
  {id:"rex", name:"红色小暴龙", color:"#ed8863", x:22.8, z:53, heading:-1.75, radius:.48, reactionHeight:2.46},
  {id:"tri", name:"绿色小三角龙", color:"#bad180", x:-31, z:14, heading:1, radius:1.05, reactionHeight:2.24},
  {id:"moth", name:"小闪蝶", color:"#deadef", x:10, z:34, heading:.8, radius:1.26, reactionHeight:1.56},
  {id:"sauropod", name:"喷水长颈龙", color:"#91d7ce", x:-7, z:9, heading:2.2, radius:.60, reactionHeight:2.95},
  {id:"octopus", name:"小黑章鱼", color:"#b8a5df", x:-63.5, z:15, heading:1.3, radius:.65, reactionHeight:1.53}
];

// Characters face -Z. Animated parts are built around their own joint.
function buildIslandCharacters({tri,rgb,buffer}){
  const TAU=Math.PI*2;
  function egg(mesh,center,size,colors,tilt=0,sides=12,rows=8){
    const rings=[];
    const sin=Math.sin(tilt),cos=Math.cos(tilt);
    for(let j=0;j<=rows;j++){
      const a=Math.PI*j/rows, ring=[];
      for(let i=0;i<sides;i++){
        const b=TAU*i/sides;
        const x=Math.cos(b)*Math.sin(a)*size[0];
        const y=Math.cos(a)*size[1];
        const z=Math.sin(b)*Math.sin(a)*size[2];
        ring.push([center[0]+x,center[1]+y*cos-z*sin,center[2]+y*sin+z*cos]);
      }
      rings.push(ring);
    }
    const palette=(Array.isArray(colors)?colors:[colors]).map(rgb);
    for(let j=0;j<rows;j++) for(let i=0;i<sides;i++){
      const k=(i+1)%sides;
      const color=palette[Math.floor(j*palette.length/rows)];
      const [a,b,c,d]=[rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]];
      if(j>0) tri(mesh,a,b,c,color);
      if(j<rows-1) tri(mesh,a,c,d,color);
    }
  }
  function horn(mesh,base,tip,r,color){
    for(let i=0;i<8;i++){
      const a=TAU*i/8,b=TAU*(i+1)/8;
      tri(mesh,[base[0]+r*Math.cos(a),base[1],base[2]+r*Math.sin(a)],tip,
        [base[0]+r*Math.cos(b),base[1],base[2]+r*Math.sin(b)],rgb(color));
    }
  }
  function eyes(faces,x,y,z,scale=1,angry=false){
    for(const side of [-1,1]){
      const px=side*(x+.047*scale);
      for(const mood of ["calm","surprised"]){
        const open=mood==="surprised"?1.18:1;
        const mesh=faces[mood];
        egg(mesh,[side*x,y,z],[.14*scale,.19*scale*open,.137*scale],0xffedbf,0,10,6);
        egg(mesh,[px,y,z-.085*scale],[.083*scale,.133*scale,.078*scale],0x292836,0,9,6);
        egg(mesh,[px-.029*scale,y+.048*scale,z-.15*scale],[.032*scale,.038*scale,.031*scale],0xfff6dc,0,8,5);
        if(angry && mood==="calm") egg(mesh,[side*x,y+.15*scale,z-.067],[.135*scale,.051*scale,.095*scale],0x843937,.18*side,8,5);
      }
      for(let i=0;i<=8;i++){
        const t=i/4-1;
        egg(faces.happy,[px+t*.102*scale,y+.068*(1-t*t)*scale,z-.149*scale],
          [.024*scale,.025*scale,.023*scale],0x362838,0,7,5);
      }
      egg(faces.happy,[side*(x+.013),y-.119*scale,z-.107*scale],
        [.064*scale,.034*scale,.033*scale],0xe5969d,0,8,5);
    }
  }

  const models={};
  function creature(id,build){
    const mesh=[],parts=[],faces={calm:[],happy:[],surprised:[]};
    const part=(pivot,phase,type,shape)=>{
      const vertices=[];
      shape(vertices);
      parts.push({pivot,phase,type,mesh:buffer(vertices,7)});
    };
    build(mesh,part,faces);
    models[id]={body:buffer(mesh,7),parts,
      faces:Object.fromEntries(Object.entries(faces).map(([mood,vertices])=>[mood,buffer(vertices,7)]))};
  }
  function legs(part,pivots,colors,length){
    pivots.forEach((pivot,i)=>part(pivot,(i+(i>=2?1:0))*Math.PI,"step",mesh=>{
      egg(mesh,[0,-length*.44,0],[.22,length*.57,.25],colors,.20);
      egg(mesh,[0,-length+.12,-.11],[.25,.14,.34],colors[0]);
      for(const d of [-1,0,1]) egg(mesh,[d*.12,-length+.10,-.37],[.064,.058,.11],0xe9cc93,0,7,5);
    }));
  }
  creature("rex",(m,part,faces)=>{
    egg(m,[0,.91,.18],[.59,.72,.82],[0xeb8055,0xb94b3f,0xe6a471],.30);
    egg(m,[0,.86,-.31],[.44,.52,.32],0xe8a46a);
    part([0,.83,.69],0,"tail",mesh=>{
      egg(mesh,[0,.09,.53],[.267,.23,.72],[0xe98157,0xb74c40],-.24);
      egg(mesh,[0,.25,1.07],[.126,.105,.46],0xce5d46,-.25);
    });
    egg(m,[0,1.67,-.63],[.62,.59,.65],[0xf98d5a,0xcf5746,0xa7443e],.18);
    egg(m,[0,1.43,-1.02],[.50,.19,.51],0xd37452);
    egg(m,[0,1.62,-1.17],[.55,.26,.52],[0xf88a58,0xe67450,0x883b38]);
    eyes(faces,.42,1.84,-.97,1,true);
    for(const side of [-1,1]){
      egg(m,[side*.24,1.73,-1.62],[.076,.038,.032],0x673636,0,8,5);
      horn(m,[side*.42,1.49,-1.38],[side*.43,1.34,-1.40],.079,0xffe7b0);
      egg(m,[side*.48,1.0,-.46],[.14,.25,.13],0xd96b4b,-.6);
    }
    for(let i=0;i<4;i++) horn(m,[0,1.48-i*.1,.21+i*.27],[0,1.7-i*.08,.30+i*.31],.13-i*.02,0xffaf67);
    legs(part,[[-.39,.63,.14],[.39,.63,.14]],[0xcf5b44,0xac493c],.65);
  });

  creature("tri",(m,part,faces)=>{
    egg(m,[0,.76,.18],[.70,.56,.99],[0x9eb668,0x6f9559,0x748451]);
    egg(m,[0,.68,1.08],[.21,.19,.59],[0x89a665,0x587b52],-.25);
    egg(m,[0,1.12,-.51],[.82,.83,.23],[0xbcc67b,0x819c62,0x5d7755],-.45);
    for(let i=0;i<7;i++){
      const a=Math.PI*i/6;
      const x=.76*Math.cos(a),y=1.12+.72*Math.sin(a);
      egg(m,[x,y,-.49],[.15,.15,.16],0xaeb96d);
      horn(m,[x,y,-.48],[x*1.16,y+.18,-.44],.09,0xcbd085);
    }
    egg(m,[0,.94,-.91],[.54,.45,.58],[0x9db36e,0x729759,0x4c7150]);
    egg(m,[0,.67,-1.35],[.40,.19,.30],0x637a54);
    eyes(faces,.41,1.13,-1.14,.91);
    for(const side of [-1,1]) horn(m,[side*.35,1.34,-1.04],[side*.48,1.93,-1.44],.148,0xffe3a0);
    horn(m,[0,.99,-1.5],[0,1.30,-1.78],.112,0xffdfa0);
    legs(part,[[-.42,.48,-.40],[.42,.48,-.40],[-.49,.48,.64],[.49,.48,.64]],[0x7fa463,0x5e8459],.50);
  });

  creature("moth",(m,part,faces)=>{
    egg(m,[0,.53,.15],[.21,.38,.27],[0xa085c2,0x895bae,0x67498f],.17);
    egg(m,[0,.84,-.12],[.30,.28,.30],[0xd1a9e7,0xa377c4,0x9b6ab9]);
    eyes(faces,.15,.88,-.34,.72);
    for(const side of [-1,1]){
      horn(m,[side*.12,1.01,-.12],[side*.29,1.37,-.19],.037,0x735199);
      egg(m,[side*.27,1.34,-.18],[.078,.079,.076],0xffd284,0,8,6);
      part([side*.13,.59,.15],side,"wing",w=>{
        const root=[0,0,0], high=[side*.83,.65,-.20], wide=[side*1.27,.61,.01];
        const middle=[side*.98,.12,.26], tail=[side*.80,-.38,.45], low=[side*.40,-.45,.27];
        const ridge=[side*.58,.20,-.04];
        for(const [a,b,color] of [[root,high,0xb87fe4],[high,wide,0xe1a7f4],[wide,middle,0xca8de9],
          [middle,tail,0x9964c6],[tail,low,0xac7ad5],[low,root,0xba88df]]) tri(w,a,b,ridge,rgb(color));
        for(const [x,y,z,r] of [[.84,.42,.00,.12],[1,.42,.025,.068],[.64,-.19,.26,.113]])
          egg(w,[side*x,y,z],[r,r*.71,.045],0xffd3b5,0,8,6);
      });
    }
  });

  creature("sauropod",(m,part,faces)=>{
    egg(m,[0,.71,.21],[.63,.54,.92],[0x85c8bd,0x589e99,0x437e84]);
    part([0,.68,.86],.7,"tail",w=>egg(w,[0,.08,.56],[.21,.19,.82],[0x87c5b7,0x4c8f8d],-.18));
    egg(m,[0,1.22,-.56],[.32,.74,.35],[0xa0d5c2,0x78b8ac,0x56958e],-.25);
    egg(m,[0,1.82,-.74],[.28,.67,.31],[0x96cfc0,0x72b6ab,0x59968f],.18);
    egg(m,[0,2.37,-.91],[.37,.33,.43],[0xaddeca,0x83bdaf,0x5b9b96]);
    egg(m,[0,2.25,-1.26],[.34,.18,.32],[0xb4e0ce,0x76b6ad]);
    eyes(faces,.27,2.43,-1.08,.80);
    for(let i=0;i<3;i++) for(const side of [-1,1])
      egg(m,[side*(.48-i*.03),1.00,.12+i*.23],[.045,.076,.077],0xc7dab5,0,8,5);
    legs(part,[[-.38,.47,-.44],[.38,.47,-.44],[-.43,.47,.59],[.43,.47,.59]],[0x78b7ae,0x599895],.49);
  });

  creature("octopus",(m,part,faces)=>{
    egg(m,[0,.58,0],[.72,.69,.68],[0x756d91,0x544962,0x352d4b]);
    egg(m,[0,.38,-.29],[.57,.34,.46],[0x686082,0x4b415e]);
    eyes(faces,.24,.62,-.57,1.10,true);
    egg(m,[0,.40,-.72],[.14,.12,.077],0x241c38,0,10,6);
    for(let i=0;i<8;i++){
      const angle=i*TAU/8;
      part([Math.sin(angle)*.39,.10,Math.cos(angle)*.39],angle,"tentacle",w=>{
        egg(w,[0,-.015,.28],[.17,.14,.43],[0x706585,0x453650],-.14,10,6);
        egg(w,[0,.067,.62],[.112,.10,.28],[0x817198,0x554764],-.26,10,6);
        for(let j=0;j<3;j++) egg(w,[0,.065+j*.026,.24+j*.14],[.071-j*.01,.046,.072-j*.01],0xaa83a6,0,7,5);
      });
    }
  });
  return models;
}
