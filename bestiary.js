"use strict";

const fighters = [
  {id:"rex",name:"红色小暴龙",role:"近战",color:"#f69b6c",text:"暴脾气先亮爪，转身再甩尾。",moves:[
    ["利爪连击","向前连续挥爪","claw"],["旋身甩尾","横扫身前目标","tail"],["喷火","持续吐出烈焰","fire"]]},
  {id:"tri",name:"绿色小三角龙",role:"近战",color:"#b5cc80",text:"压低头盾，靠冲撞撕开阵线。",moves:[
    ["尖角冲撞","低头蓄力突进","charge"],["转身后踢","转身用后腿踢击","kick"],["喷毒气","在目标身边扩散毒雾","poison"],["震地重踏","抬脚重踏，震波沿地面击中目标","stomp"]]},
  {id:"moth",name:"小闪蝶",role:"近战",color:"#dab3f8",text:"翅风驱敌，鳞粉安抚整支小队。",moves:[
    ["扇翅攻击","掀起近距离翅风","gust"],["全员疗伤","以鳞粉为五名队员疗伤","heal"],["闪翼俯冲","腾空收翼，俯冲时拖出鳞粉光带","dive"]]},
  {id:"sauropod",name:"喷水长颈龙",role:"远程",color:"#9dded2",text:"从远处喷水，凝结水流冻结目标。",moves:[
    ["喷水球","抛出水球并溅射","water"],["冰冻","让远处目标结冰","ice"],["激流喷射","蓄力后喷出连续水柱","torrent"]]},
  {id:"octopus",name:"小黑章鱼",role:"远程",color:"#c0b0df",text:"喷吐墨球，也能用黑雾掩盖自己。",moves:[
    ["喷墨球","射出墨球并溅开","ink"],["黑雾掩盖","在自身周围释放遮蔽黑雾","fog"],["触腕连击","伸出两条触腕，交替抽击目标","lash"]]}
];

const canvas=document.querySelector("#arena"), ctx=canvas.getContext("2d");
const roster=document.querySelector("#roster"), actions=document.querySelector("#actions");
const status=document.querySelector("#status");
const viewRange=document.querySelector("#view-range"), viewValue=document.querySelector("#view-value");
let viewScale=100/viewRange.valueAsNumber;
viewRange.addEventListener("input",()=>{
  viewScale=100/viewRange.valueAsNumber;
  viewValue.value=viewRange.value+"%";
});
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
let fighter=fighters[0], animation=null, width=840, height=410, scale=1;

function choose(next){
  fighter=next;
  animation=null;
  status.textContent="待机";
  document.documentElement.style.setProperty("--accent",next.color);
  document.querySelector("#role").textContent=next.role;
  document.querySelector("#name").textContent=next.name;
  document.querySelector("#description").textContent=next.text;
  canvas.setAttribute("aria-label",next.name+"动作演示");
  roster.querySelectorAll("button").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.id===next.id)));
  actions.replaceChildren();
  actions.dataset.count=next.moves.length;
  for(const move of next.moves){
    const button=document.createElement("button");
    button.className="action";
    button.setAttribute("aria-pressed","false");
    const label=document.createElement("strong"), description=document.createElement("small");
    label.textContent=move[0]; description.textContent=move[1];
    button.append(label,description);
    button.onclick=()=>{
      animation={id:move[2],start:performance.now(),button};
      status.textContent=move[0];
      actions.querySelectorAll("button").forEach(item=>item.setAttribute("aria-pressed",String(item===button)));
    };
    actions.append(button);
  }
}

for(const role of ["近战","远程"]){
  const title=document.createElement("h2");
  title.className="group-title";
  title.textContent=role;
  roster.append(title);
  for(const unit of fighters.filter(item=>item.role===role)){
    const button=document.createElement("button"), picture=document.createElement("canvas"), label=document.createElement("span");
    button.className="pick";button.dataset.id=unit.id;
    button.style.setProperty("--unit-color",unit.color);
    picture.width=102;picture.height=94;picture.setAttribute("aria-hidden","true");
    const thumbnail=picture.getContext("2d");
    if(unit.id==="rex")paintCreature(thumbnail,unit.id,53,76,.43);
    else paintCreature(thumbnail,unit.id,51,79,unit.id==="sauropod"?.43:.48);
    label.textContent=unit.name;
    button.append(picture,label);button.onclick=()=>choose(unit);
    roster.append(button);
  }
}

const clamp=x=>Math.max(0,Math.min(1,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const pulse=(t,start,peak,end)=>ease((t-start)/(peak-start))*(1-ease((t-peak)/(end-peak)));
const TAU=Math.PI*2;
function ellipse(x,y,rx,ry,fill){
  ctx.beginPath();ctx.ellipse(x,y,Math.max(.2,rx),Math.max(.2,ry),0,0,TAU);ctx.fillStyle=fill;ctx.fill();
}
function path(points,stroke,line=2){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.lineCap="round";ctx.lineJoin="round";ctx.stroke();
}
function backdrop(floor){
  const bg=ctx.createLinearGradient(0,0,0,height);
  bg.addColorStop(0,"#222b24");bg.addColorStop(.62,"#3a3e2b");bg.addColorStop(1,"#282d21");
  ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
  const glow=ctx.createRadialGradient(width*.51,height*.62,15,width*.51,height*.62,width*.57);
  glow.addColorStop(0,fighter.color+"31");glow.addColorStop(1,fighter.color+"00");
  ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
  for(let row=0;row<4;row++){
    const baseline=floor-37+row*22;
    for(let col=0;col<16;col++){
      const x=col*width/15;
      const y=baseline+Math.sin(col*2.7+row*9)*7;
      const stem=6+((row*17+col*19)%24);
      path([[x-5,y],[x,y-stem],[x+3,y-4],[x+8,y-stem*.52]],row<2?"#bbc28c18":"#20271e85",1.5);
    }
  }
  ellipse(width*.53,floor+2,width*.36,29,"#c6ac7620");
  ellipse(width*.53,floor+5,width*.31,13,"#f5df9e10");
}
function dummy(x,y,hit,freeze){
  ctx.save();ctx.translate(x,y);ctx.rotate(hit*.15);
  ellipse(0,4,23,7,"#11180e69");
  path([[0,0],[0,-54]],"#47392b",7);
  ellipse(0,-43,24,29,"#9d7950");
  ellipse(0,-43,18,22,"#c59b62");
  ellipse(0,-43,10,12,"#755046");
  ellipse(0,-43,4,5,"#e6bf7e");
  if(freeze>0){
    ctx.globalAlpha=freeze;
    ctx.beginPath();ctx.moveTo(-25,-19);ctx.lineTo(-30,-59);ctx.lineTo(-11,-78);ctx.lineTo(16,-76);
    ctx.lineTo(29,-59);ctx.lineTo(28,-25);ctx.lineTo(4,-11);ctx.closePath();
    ctx.fillStyle="#8de6f3a8";ctx.fill();
    path([[-24,-58],[-5,-62],[15,-75],[11,-44],[27,-32]],"#e2fcff",2);
  }
  ctx.restore();
}
function mist(x,y,t,color,radius,amount=21){
  for(let i=0;i<amount;i++){
    const a=i*2.399, reach=radius*(.26+.74*(i%7)/6)*t;
    const r=lerp(7,30,t)*(.6+(i%4)*.23);
    const px=x+Math.cos(a)*reach, py=y+Math.sin(a)*reach*.48-(i%5)*t*9;
    const gradient=ctx.createRadialGradient(px,py,0,px,py,r);
    gradient.addColorStop(0,color+"e0");gradient.addColorStop(1,color+"00");
    ellipse(px,py,r,r,gradient);
  }
}
function spark(x,y,r,color){
  ctx.beginPath();
  for(let i=0;i<8;i++){
    const a=-Math.PI/2+i*Math.PI/4, d=i%2?r*.24:r;
    const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
    if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);
  }
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function burst(x,y,power,color,t,count=16){
  for(let i=0;i<count;i++){
    const radius=power*(.38+.62*(i%7)/6)*t, a=i*TAU/count+.22;
    spark(x+radius*Math.cos(a),y+radius*Math.sin(a),3+(i%5),color);
  }
}
function strike(x,y,t,color,wide){
  for(let i=0;i<3;i++){
    const offset=(i-1)*(wide?17:13);
    ctx.beginPath();ctx.moveTo(x-56,y-20+offset);
    ctx.quadraticCurveTo(x-1+t*22,y-64+offset,x+63,y+7+offset);
    ctx.strokeStyle=color;ctx.lineWidth=i===1?4:2;ctx.stroke();
  }
}
function healParty(floor,strength){
  const allies=fighters.filter(unit=>unit.id!=="moth");
  for(const [i,unit] of allies.entries()){
    const spot=width*[.25,.36,.61,.75][i], y=floor+8;
    ellipse(spot,y+3,27,7,"#8ae1ab89");
    paintCreature(ctx,unit.id,spot,y,.34,{wing:i});
    path([[spot-5,y-58],[spot+5,y-58]],"#c9ffc3",3);
    path([[spot,y-63],[spot,y-53]],"#c9ffc3",3);
    burst(spot,y-40,38,"#d4ffae",strength,5);
  }
}
function drawSpecial(move,x,y,target,floor,t,unitScale){
  if(move==="stomp"){
    const wave=ease((t-.4)/.24);
    const front=lerp(x+20,target,wave);
    ctx.globalAlpha=pulse(t,.37,.51,.87);
    for(let i=0;i<3;i++){
      const radius=12+wave*35+i*12;
      ellipse(front-i*14,floor,radius,radius*.23,"#e7bf7f45");
    }
    burst(front,floor-10,54,"#ffdb9d",wave,12);
  }else if(move==="dive"){
    const trail=pulse(t,.28,.47,.76);
    ctx.globalAlpha=trail;
    ctx.beginPath();
    ctx.moveTo(x-105,y-115);
    ctx.quadraticCurveTo(x-59,y-116,x+12,y-46);
    ctx.strokeStyle="#e7c5ff";ctx.lineWidth=2+trail*5;ctx.stroke();
    for(let i=0;i<9;i++) spark(x-12*i,y-57-i*7,3+i%3,"#fae4ff");
    burst(target,floor-56,67,"#fae4ff",ease((t-.45)/.29),13);
  }else if(move==="torrent"){
    const startX=x+101*unitScale, startY=y-115*unitScale;
    const flow=ease((t-.26)/.20);
    const endX=lerp(startX,target,flow), endY=lerp(startY,floor-45,flow);
    ctx.globalAlpha=pulse(t,.22,.46,.81);
    ctx.beginPath();
    ctx.moveTo(startX,startY);
    ctx.quadraticCurveTo((startX+endX)/2,startY-25*flow,endX,endY);
    ctx.strokeStyle="#5fdcf5";ctx.lineWidth=12;ctx.stroke();
    ctx.strokeStyle="#e6fbff";ctx.lineWidth=3;ctx.stroke();
    if(t>.43) burst(target,floor-45,68,"#a3eaff",ease((t-.43)/.32),18);
  }else if(move==="lash"){
    for(let i=0;i<2;i++){
      const delay=i*.19, whip=pulse(t,.24+delay,.42+delay,.57+delay);
      if(!whip) continue;
      const tip=lerp(x+28,target,whip), baseY=y-21+i*11;
      ctx.globalAlpha=whip;
      ctx.beginPath();
      ctx.moveTo(x+21,baseY);
      ctx.bezierCurveTo(x+62,baseY+17,tip-42,floor-85+i*15,tip,floor-43+i*9);
      ctx.strokeStyle="#795b9b";ctx.lineWidth=9;ctx.stroke();
      ctx.strokeStyle="#cdb3ee";ctx.lineWidth=2;ctx.stroke();
      burst(tip,floor-43+i*9,26,"#d6bbf8",whip,7);
    }
  }
}
function frame(now){
  const bounds=canvas.getBoundingClientRect();
  const pixelRatio=Math.min(devicePixelRatio,2);
  const pixelsX=Math.round(bounds.width*pixelRatio),pixelsY=Math.round(bounds.height*pixelRatio);
  if(pixelsX!==canvas.width||pixelsY!==canvas.height){
    canvas.width=pixelsX;canvas.height=pixelsY;
  }
  width=bounds.width<650?610:840;
  scale=pixelsX/width;
  height=pixelsY/scale;
  ctx.setTransform(scale,0,0,scale,0,0);
  const floor=height*.83,t=animation?(now-animation.start)/1750:0;
  if(animation&&t>=1){
    animation.button.setAttribute("aria-pressed","false");
    status.textContent="待机";
    animation=null;
  }
  const move=animation?.id;
  const range=fighter.role==="远程";
  const origin=width*(range?.39:.45);
  const target=width*(range?.81:.72);
  const anticipation=pulse(t,0,.18,.42), impact=pulse(t,.25,.47,.72);
  const follow=pulse(t,.36,.67,.97);
  const dive=move==="dive", stomp=move==="stomp", torrent=move==="torrent", lash=move==="lash";
  const advance=move==="charge"?pulse(t,.22,.47,.86)*(target-origin-54):
    dive?pulse(t,.29,.49,.85)*(target-origin-34):
    ["claw","tail","kick","gust"].includes(move)?impact*24:0;
  const x=origin+advance-anticipation*(move?13:0);
  const idle=reducedMotion.matches?0:Math.sin(now*.003);
  const flutter=fighter.id==="moth";
  const lifted=flutter?15+idle*6+(move==="heal"?follow*47:dive?pulse(t,.06,.29,.48)*104:0):
    stomp?pulse(t,.12,.31,.45)*17:0;
  const y=floor-lifted+anticipation*5;
  const secondClaw=move==="claw"?pulse(t,.49,.62,.76):0;
  const pose={
    lean:move?anticipation*-.13+impact*(dive?.48:move==="charge"?.23:.08):idle*.017,
    recoil:move?Math.max(anticipation,impact):0,
    wing:dive?Math.PI*impact:move==="gust"||lash?t*29:(reducedMotion.matches?0:now*.006),
    swing:move==="tail"?impact*1.9:move==="claw"?(impact+secondClaw)*1.25:0,
    kick:move==="kick"?-follow*1.29:stomp?-anticipation*.65:0,
    flip:move==="kick"?1-2*pulse(t,.25,.43,.84):move==="tail"?
      Math.cos(TAU*ease((t-.23)/.48)):1
  };
  backdrop(floor);
  const center=width*.53;
  ctx.save();
  ctx.translate(center,floor);
  ctx.scale(viewScale,viewScale);
  ctx.translate(-center,-floor);
  const projectile=["water","ice","ink"].includes(move);
  const hit=stomp?pulse(t,.51,.63,.82):lash?Math.max(pulse(t,.38,.43,.48),pulse(t,.57,.62,.69)):
    torrent?pulse(t,.44,.56,.81):projectile?pulse(t,.48,.57,.81):
    move==="fog"?0:Math.max(impact,secondClaw);
  if(move!=="heal") dummy(target,floor-1,hit,move==="ice"?pulse(t,.49,.64,1):0);
  ellipse(x,floor+4,75,13,"#171b1457");
  const unitScale=width===610?.93:1.14;
  paintCreature(ctx,fighter.id,x,y,unitScale,pose);
  if(move){
    ctx.save();
    ctx.globalAlpha=Math.min(1,follow*2.7);
    if(stomp||dive||torrent||lash){
      drawSpecial(move,x,y,target,floor,t,unitScale);
    }else if(["claw","tail","gust"].includes(move)){
      ctx.globalAlpha=Math.min(1,(impact+secondClaw+follow*.38)*1.5);
      strike(target-16,floor-55,t,move==="gust"?"#f6d7fb":"#ffc992",move!=="claw");
    }else if(["charge","kick"].includes(move)){
      burst(target-11,floor-43,68,"#ffda8d",follow);
    }else if(move==="fire"){
      for(let i=0;i<26;i++){
        const reach=(i/25)*Math.min(180,target-x);
        const px=x+70*unitScale+reach*.82, py=y-79*unitScale+reach*.24;
        const r=7+(i%5)*2+reach*.032, wave=Math.sin(i*2+t*47);
        ellipse(px,py+wave*r*.8,r,r*.65,i%3===0?"#ffdeb0":i%3===1?"#ffac4d":"#f26a43");
      }
    }else if(move==="poison"){
      mist(lerp(x+60,target,follow),floor-53,follow,"#a5c96d",88);
    }else if(move==="fog"){
      mist(x+9,floor-23,follow,"#201b2d",145,33);
    }else if(move==="heal"){
      healParty(floor,follow);
      ellipse(x,y-30,123*follow,22*follow,"#afffb03a");
      burst(x,y-53,119,"#d4ffae",follow,21);
      path([[x-7,y-137],[x+7,y-137]],"#d4ffae",3);
      path([[x,y-144],[x,y-130]],"#d4ffae",3);
    }else{
      const ink=move==="ink", ice=move==="ice";
      const color=ink?"#534064":ice?"#bdf5ff":"#5ccee8";
      const p=ease((t-.22)/.30);
      if(t<.54){
        const px=lerp(x+(ink?52:100)*unitScale,target,p);
        const py=lerp(y-(ink?50:119)*unitScale,floor-44,p)-Math.sin(p*Math.PI)*32;
        ctx.globalAlpha=pulse(t,.20,.35,.59);
        ellipse(px,py,ice?14:11,ice?10:11,color);
        ellipse(px-3,py-4,4,3,ink?"#a193bf":"#e0f9ff");
      }else{
        ctx.globalAlpha=1-ease((t-.56)/.42);
        if(ink)mist(target,floor-42,follow,"#3b2c4e",53,14);
        else burst(target,floor-43,ice?65:49,color,1-follow);
      }
    }
    ctx.restore();
  }
  ctx.restore();
  requestAnimationFrame(frame);
}
choose(fighter);
requestAnimationFrame(frame);
