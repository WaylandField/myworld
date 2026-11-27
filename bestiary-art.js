"use strict";

// Local origin is at the feet. All creatures face to the right.
function paintCreature(c, species, x, y, scale, pose = {}) {
  const {swing=0, wing=0, recoil=0, lean=0, flip=1, kick=0}=pose;
  const outline="#211f1b";
  function shape(path, top, bottom=top, height=140) {
    const gradient=c.createLinearGradient(0,-height,0,0);
    gradient.addColorStop(0,top);gradient.addColorStop(1,bottom);
    c.beginPath();path();c.closePath();
    c.fillStyle=gradient;c.fill();
    c.strokeStyle=outline;c.lineWidth=2.7;c.lineJoin="round";c.stroke();
  }
  function oval(x,y,rx,ry,color,angle=0,stroke=false){
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
    c.fillStyle=color;c.fill();
    if(stroke){c.strokeStyle=outline;c.lineWidth=2.4;c.stroke();}
  }
  function lines(points,color,width=3){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.lineWidth=width;c.strokeStyle=color;c.lineCap="round";c.stroke();
  }
  function eye(x,y,angry=false){
    oval(x,y,10,13,"#fff1c5",.13,true);
    oval(x+3,y+1,4.6,8,"#352626");
    oval(x+4,y-3,1.8,2,"white");
    if(angry)lines([[x-9,y-13],[x+8,y-7]],outline,4);
  }
  function foot(x,y,color,rotation=0){
    c.save();c.translate(x,y);c.rotate(rotation);
    oval(0,-13,13,21,color,-.22,true);oval(5,1,16,8,color,0,true);
    lines([[12,1],[16,-1]],"#f0dda6",2);c.restore();
  }
  c.save();c.translate(x,y);c.scale(scale*flip,scale);c.rotate(lean);
  if(species==="rex"){
    c.save();c.translate(-37,-44);c.rotate(swing*.55);
    shape(()=>{c.moveTo(11,7);c.bezierCurveTo(-25,14,-84,12,-104,-22);c.bezierCurveTo(-72,-12,-43,-26,5,-19);},"#db6f46","#9e3935");
    c.restore();
    foot(9,-5,"#8b3935");foot(-25,-2,"#b54b3d",swing*.15);
    oval(-8,-42,47,34,"#be4b3c",-.20,true);
    oval(10,-32,24,21,"#df8a5a",-.25);
    for(let i=0;i<3;i++)oval(-34+i*9,-61-i*3,4,2,"#f4ad6d",-.4);
    c.save();c.translate(20,-56);c.rotate(-swing);
    lines([[0,0],[19,8],[25,4]],outline,11);lines([[0,0],[19,8],[25,4]],"#ed7e51",6);
    lines([[22,6],[27,9]],"#fff0ba",2);c.restore();
    c.save();c.translate(19,-62);c.rotate(recoil*.20);
    shape(()=>{c.moveTo(-29,5);c.bezierCurveTo(-46,-36,-10,-65,26,-58);c.bezierCurveTo(48,-55,53,-40,63,-36);c.bezierCurveTo(84,-31,80,-5,56,0);c.bezierCurveTo(48,19,-7,20,-29,5);},"#ff8a59","#a33732",70);
    oval(40,-12,27,14,"#e66b49",-.13);
    oval(59,-27,5,3.2,"#793a34",-.27);
    lines([[13,-7],[38,-3],[65,-8-recoil*7]],outline,3);
    shape(()=>{c.moveTo(49,-5);c.lineTo(57,-6);c.lineTo(53,3);},"#fff0be");
    eye(14,-35,true);oval(-11,-34,4,3,"#ffab70");c.restore();
  }else if(species==="tri"){
    shape(()=>{c.moveTo(-40,-31);c.quadraticCurveTo(-81,-26,-100,-47);c.quadraticCurveTo(-57,-48,-37,-55);},"#8da860","#526a49");
    foot(-42,-5,"#4b6b54",kick);foot(-15,-4,"#658c55",-kick*.4);
    foot(27,-6,"#486748");oval(-12,-40,55,33,"#658d55",-.08,true);
    oval(-29,-46,25,16,"#83a863",-.04);foot(37,-3,"#70985c");
    for(let i=0;i<4;i++)oval(-50+i*11,-56-3*Math.sin(i),4,3,"#b4c177");
    c.save();c.translate(28,-53);c.rotate(recoil*.14);
    shape(()=>{c.moveTo(-7,22);c.bezierCurveTo(-59,17,-49,-43,-36,-50);c.quadraticCurveTo(-20,-77,-4,-62);c.quadraticCurveTo(18,-78,23,-54);c.quadraticCurveTo(56,-51,39,-21);c.lineTo(25,15);},"#b1bd70","#5d7b51",74);
    oval(-13,-37,9,17,"#668a55",-.4);oval(6,-43,6,13,"#668a55",.08);
    shape(()=>{c.moveTo(5,17);c.bezierCurveTo(-12,6,-8,-27,16,-33);c.bezierCurveTo(38,-40,48,-22,60,-14);c.bezierCurveTo(78,7,54,15,35,18);},"#9eb96c","#4c7754",60);
    for(const [x,y,dx,dy] of [[19,-29,19,-29],[39,-26,21,-18],[61,-12,8,-19]]){
      shape(()=>{c.moveTo(x-6,y);c.quadraticCurveTo(x+dx*.55,y+dy*.18,x+dx,y+dy);c.quadraticCurveTo(x+dx*.94,y+2,x+4,y+7);},"#fff0b8","#c3a365",80);
    }
    eye(30,-19);lines([[47,7],[62,4]],outline,2.8);c.restore();
  }else if(species==="moth"){
    const fold=.74+.25*Math.cos(wing);
    for(const direction of [-1,1]){
      c.save();c.translate(direction*9,-58);c.scale(direction*fold,1);c.rotate(.06+direction*.18*Math.sin(wing));
      shape(()=>{c.moveTo(0,13);c.bezierCurveTo(12,-47,44,-86,86,-70);c.bezierCurveTo(106,-59,89,-10,45,8);c.bezierCurveTo(94,15,68,66,31,50);c.quadraticCurveTo(9,42,0,13);},"#cf9cfc","#79519f",103);
      shape(()=>{c.moveTo(5,12);c.bezierCurveTo(31,-36,62,-67,82,-59);c.bezierCurveTo(77,-30,49,-7,5,12);},"#ffd7b7","#b175d4",100);
      oval(55,21,12,8,"#efd2ef",-.45);
      for(const [px,py] of [[65,-46],[78,-51],[48,-29],[38,32]])oval(px,py,3,4,"#fff3c6");
      c.restore();
    }
    oval(0,-43,15,31,"#77619b",0,true);
    oval(0,-63,23,21,"#bf97ca",0,true);
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(s*9,-78);c.quadraticCurveTo(s*11,-99,s*23,-105);
      c.strokeStyle="#302435";c.lineWidth=3;c.stroke();
      oval(s*23,-105,5,5,"#f8cd87");oval(s*8,-64,4,6,"#302435");oval(s*8+1,-66,1.4,1.6,"white");
      oval(s*12,-57,4,2,"#f4aaba");
    }
  }else if(species==="sauropod"){
    shape(()=>{c.moveTo(-37,-28);c.bezierCurveTo(-80,-22,-99,-45,-113,-66);c.bezierCurveTo(-86,-43,-51,-53,-29,-59);},"#85c6c1","#458687");
    foot(-34,-4,"#3d7477");foot(27,-5,"#4a8387");
    oval(-9,-40,54,32,"#62a6a5",-.1,true);foot(-12,-4,"#6ca9a4");foot(51,-3,"#6cb1aa");
    c.save();c.translate(33,-35);c.rotate(recoil*.20);
    shape(()=>{c.moveTo(-21,9);c.bezierCurveTo(13,-23,2,-65,11,-100);c.bezierCurveTo(17,-126,51,-121,51,-97);c.bezierCurveTo(53,-50,50,-13,30,11);c.quadraticCurveTo(4,20,-21,9);},"#92d3c4","#4d8b86",135);
    for(let i=0;i<3;i++)oval(-27+i*14,-62-i*6,5,3,"#b5dfc1",-.45);
    shape(()=>{c.moveTo(12,-99);c.bezierCurveTo(-5,-129,29,-151,58,-135);c.bezierCurveTo(70,-128,68,-116,87,-115);c.bezierCurveTo(99,-109,91,-89,73,-90);c.quadraticCurveTo(43,-81,12,-99);},"#a0dbc8","#5da19b",145);
    eye(43,-121);oval(83,-108,3,2,"#365c60");lines([[63,-98],[84,-98-recoil*3]],outline,2.8);c.restore();
  }else{
    for(let i=0;i<8;i++){
      const sx=(i-3.5)*12, direction=Math.sign(sx), reach=direction*(21+Math.abs(sx)*.65);
      c.save();c.translate(sx,-24+Math.abs(sx)*.08);c.rotate(Math.sin(wing+i*.61)*.24);
      shape(()=>{c.moveTo(-9,-8);c.bezierCurveTo(-11,12,reach*.41,27,reach,20);c.bezierCurveTo(reach+direction*12,15,reach+direction*7,1,reach-direction*2,5);c.bezierCurveTo(reach-direction*5,15,reach*.35,12,9,-9);},i%2?"#5f586e":"#4b435c","#372e42",45);
      if(i%2)oval(reach*.68,16,4,2,"#a6859a");c.restore();
    }
    shape(()=>{c.moveTo(-47,-18);c.bezierCurveTo(-69,-51,-51,-107,-11,-112);c.bezierCurveTo(32,-127,68,-87,62,-58);c.bezierCurveTo(67,-31,47,-19,27,-17);c.quadraticCurveTo(-12,1,-47,-18);},"#68637e","#352e45",117);
    oval(-30,-86,14,7,"#93899e",-.6);
    eye(-3,-64,true);eye(28,-67,true);
    oval(44,-47-recoil*3,10,8+recoil*3,"#1a1621",-.2,true);
    for(const [px,py] of [[-22,-78],[-34,-68],[-29,-57]])oval(px,py,3,2,"#a592a7");
  }
  c.restore();
}
