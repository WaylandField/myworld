"use strict";

// Model space faces -Z. The hips and shoulders are the origins of the limb meshes.
function buildExplorer() {
  const meshes = { body: [], leftArm: [], rightArm: [], leftLeg: [], rightLeg: [] };
  const colors = {
    skin: 0xffc9a4, blush: 0xf28e85, hair: 0x234953, hairLight: 0x356772,
    coral: 0xdc6c50, trim: 0xffcd79, cream: 0xffeaca, teal: 0x408c86,
    darkTeal: 0x225c63, boot: 0x633f3a, leather: 0x9a5a3e,
    eye: 0x376f68, ink: 0x292c39, white: 0xfff9ea
  };
  const light = [-.34, .83, -.44];
  function face(mesh, points, color, normals) {
    const [a,b,c] = points;
    const u = b.map((v,i)=>v-a[i]), v = c.map((n,i)=>n-a[i]);
    const normal = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const rgb = [color>>16, color>>8&255, color&255];
    points.forEach((point,i)=>{
      const n = normals?.[i] ?? normal;
      const length = Math.hypot(...n)||1;
      const shade = .72+.30*Math.max(0,(n[0]*light[0]+n[1]*light[1]+n[2]*light[2])/length);
      mesh.push(...point,...rgb.map(value=>value*shade/255),0);
    });
  }

  function oval(mesh, center, radii, color, slices=14, rows=9) {
    const rings = [];
    for(let row=0;row<=rows;row++){
      const latitude=Math.PI*row/rows;
      const ring=[];
      for(let i=0;i<slices;i++){
        const a=i*2*Math.PI/slices;
        const sphere=[Math.sin(latitude)*Math.cos(a),Math.cos(latitude),Math.sin(latitude)*Math.sin(a)];
        ring.push({
          point:center.map((v,j)=>v+sphere[j]*radii[j]),
          normal:sphere.map((v,j)=>v/radii[j])
        });
      }
      rings.push(ring);
    }
    function triangle(a,b,c){
      face(mesh,[a.point,b.point,c.point],color,[a.normal,b.normal,c.normal]);
    }
    for(let j=0;j<rows;j++) for(let i=0;i<slices;i++){
      const next=(i+1)%slices;
      const a=rings[j][i],b=rings[j][next],c=rings[j+1][next],d=rings[j+1][i];
      if(j>0)triangle(a,b,c);
      if(j<rows-1)triangle(a,c,d);
    }
  }

  function garment(mesh, levels, panels=16) {
    const rings=levels.map(([height,width,depth,offset=0])=>Array.from({length:panels},(_,i)=>{
      const a=2*Math.PI*i/panels;
      return [width*Math.cos(a),height,offset+depth*Math.sin(a)];
    }));
    for(let row=0;row<rings.length-1;row++) for(let i=0;i<panels;i++){
      const j=(i+1)%panels;
      const a=rings[row][i],b=rings[row+1][i],c=rings[row+1][j],d=rings[row][j];
      const color=levels[row][4];
      face(mesh,[a,b,c],color);
      face(mesh,[a,c,d],color);
    }
  }

  function arc(mesh,x,y,z,width,curve,color,thickness=.009){
    for(let i=0;i<=10;i++){
      const t=i/5-1;
      oval(mesh,[x+t*width,y+curve*(1-t*t),z+.017*t*t],
        [thickness,thickness,.009],color,6,4);
    }
  }

  const {body}=meshes;
  const {skin,blush,hair,hairLight,coral,trim,cream,teal,darkTeal,boot,leather,eye,ink,white}=colors;
  garment(body,[
    [.69,.42,.245,0,cream],[.75,.44,.25,0,trim],[.79,.42,.24,0,teal],
    [.99,.33,.205,0,teal],[1.19,.235,.165,0,leather],[1.26,.24,.166,0,cream],
    [1.43,.285,.177,0,cream],[1.56,.23,.15,0,cream],[1.59,.10,.10]
  ]);
  oval(body,[0,1.60,0],[.12,.16,.115],skin);
  garment(body,[
    [1.46,.29,.20,.025,darkTeal],[1.52,.315,.20,.035,teal],
    [1.62,.154,.132,.02,cream],[1.65,.125,.116]
  ]);
  oval(body,[0,1.43,-.186],[.122,.115,.034],coral);
  oval(body,[0,1.45,-.213],[.049,.049,.021],trim,10,5);
  for(const side of [-1,1]){
    oval(body,[side*.197,1.37,-.143],[.042,.173,.045],leather);
    oval(body,[side*.25,.94,-.158],[.047,.066,.023],trim,8,5);
  }
  oval(body,[0,1.27,.24],[.261,.277,.155],leather);
  oval(body,[0,1.39,.31],[.248,.124,.111],coral);
  oval(body,[0,1.16,.36],[.165,.103,.054],0xb7794b);
  oval(body,[0,1.31,.413],[.043,.056,.018],trim,8,5);

  oval(body,[0,1.935,.031],[.373,.405,.332],hair,20,12);
  oval(body,[0,1.895,-.093],[.321,.323,.253],skin,22,13);
  for(const side of [-1,1]){
    oval(body,[side*.31,1.88,-.045],[.07,.093,.07],skin);
    oval(body,[side*.314,1.76,-.029],[.066,.152,.104],hairLight);
    oval(body,[side*.225,1.82,-.273],[.055,.022,.021],blush,10,5);
  }
  oval(body,[0,1.856,-.345],[.034,.031,.031],skin,10,6);

  for(const mood of ["calm","happy","excited","surprised","nervous","sad"]){
    const mesh=meshes[mood]=[];
    for(const side of [-1,1]){
      const x=side*.124;
      if(mood==="happy"){
        arc(mesh,x,1.911,-.354,.063,.026,ink,.012);
      }else{
        const tall=mood==="surprised"?.081:mood==="nervous"?.069:mood==="sad"?.045:.061;
        oval(mesh,[x,1.905,-.331],[.074,tall+.010,.024],ink,12,8);
        oval(mesh,[x,1.903,-.350],[.064,tall,.018],white,12,8);
        const gaze=mood==="sad"?-.015:0;
        oval(mesh,[x,1.901+gaze,-.366],[.033,tall*.77,.012],eye,10,6);
        oval(mesh,[x,1.905+gaze,-.377],[.018,tall*.40,.007],ink,8,6);
        oval(mesh,[x-.012,1.925+gaze,-.382],[.010,.011,.004],white,8,5);
      }
      const raised=mood==="surprised"||mood==="excited";
      if(mood==="sad" || mood==="nervous"){
        for(let i=0;i<=8;i++){
          const t=i/4-1;
          oval(mesh,[x+side*t*.054,2.012-t*.022,-.327],[.011,.010,.010],hair,6,4);
        }
      }else{
        arc(mesh,x,2.012+(raised?.016:0),-.338,.052,raised?.015:.008,hair);
      }
    }
    if(mood==="surprised"){
      oval(mesh,[0,1.785,-.344],[.037,.045,.018],ink,12,8);
    }else if(mood==="excited"){
      oval(mesh,[0,1.784,-.344],[.066,.042,.018],ink,14,8);
      oval(mesh,[0,1.769,-.360],[.035,.012,.008],blush,10,5);
    }else{
      const curve={calm:-.007,happy:-.029,nervous:.003,sad:.022}[mood];
      arc(mesh,0,1.791,-.344,mood==="happy"?.067:.047,curve,0xad5c57,.011);
    }
  }
  for(const [x,y,z,w,h] of [[-.215,2.073,-.255,.113,.133],[-.093,2.122,-.287,.118,.095],
    [.046,2.152,-.281,.13,.077],[.175,2.112,-.25,.129,.101],[.255,2.043,-.20,.087,.126]]){
    oval(body,[x,y,z],[w,h,.086],hairLight,12,8);
  }

  oval(body,[-.037,2.251,.014],[.385,.094,.325],trim,20,7);
  oval(body,[-.065,2.337,.040],[.347,.151,.288],coral,20,10);
  oval(body,[-.078,2.485,.045],[.049,.044,.049],coral,10,6);
  oval(body,[.231,2.286,-.188],[.054,.054,.037],trim,10,7);
  oval(body,[.25,2.321,-.207],[.019,.018,.014],cream,8,5);

  for(const [arm,leg,side] of [[meshes.leftArm,meshes.leftLeg,-1],[meshes.rightArm,meshes.rightLeg,1]]){
    oval(arm,[side*.035,-.12,0],[.117,.178,.116],cream);
    oval(arm,[side*.066,-.22,0],[.102,.049,.103],teal);
    oval(arm,[side*.08,-.313,-.004],[.068,.124,.069],skin);
    oval(arm,[side*.095,-.423,-.028],[.079,.086,.069],skin);
    oval(leg,[0,-.206,0],[.105,.257,.108],cream);
    oval(leg,[0,-.479,-.009],[.114,.207,.12],boot);
    oval(leg,[0,-.337,-.008],[.12,.065,.124],leather);
    oval(leg,[0,-.595,-.071],[.121,.102,.179],boot);
    oval(leg,[0,-.657,-.077],[.12,.032,.166],leather);
    oval(leg,[0,-.49,-.119],[.049,.025,.019],trim,10,5);
  }
  return meshes;
}
