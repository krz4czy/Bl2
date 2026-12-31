/* PANDORIUM — gracz: sterowanie dotykowe (iOS) + klawiatura/mysz, ruch, viewmodel */
(function(){
"use strict";var BL=window.BL;
var viewmodel=null,muzzle=null,bobT=0,lookTouchId=null,lastLX=0,lastLY=0,joyId=null;
BL.viewmodelGroup=null;

BL.initPlayer=function(){
  var P=BL.G.player;
  P.pos=new THREE.Vector3(0,1.7,16);
  P.yaw=0;P.pitch=-0.03;
  BL.viewmodelGroup=new THREE.Group();
  BL.camera.add(BL.viewmodelGroup);
  BL.scene.add(BL.camera);
  BL.refreshViewmodel();
  bindControls();
};
BL.refreshViewmodel=function(){
  if(!BL.viewmodelGroup)return;
  while(BL.viewmodelGroup.children.length)BL.viewmodelGroup.remove(BL.viewmodelGroup.children[0]);
  var w=BL.weapon();if(!w)return;
  viewmodel=BL.buildGunModel(w);
  viewmodel.scale.setScalar(0.8);
  viewmodel.position.set(0.32,-0.35,-0.85);
  viewmodel.rotation.y=Math.PI/2; // lufa (+X modelu) w -Z kamery
  viewmodel.rotation.z=0.02;
  // ręce komiksowe
  var hand=BL.box(0.11,0.11,0.16,0xe8a87c,0.1,-0.16,0.02);viewmodel.add(hand);
  var sleeve=BL.box(0.14,0.14,0.3,{commando:0x3a6b4f,siren:0x7b2ff7,gunzerker:0xe8432d}[BL.G.cls],0.02,-0.18,0.22);
  viewmodel.add(sleeve);
  muzzle=new THREE.Object3D();muzzle.position.set(0.85,0.05,0);viewmodel.add(muzzle);
  var flash=new THREE.Mesh(new THREE.OctahedronGeometry(0.16,0),
    new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0}));
  flash.scale.set(1.9,0.8,0.8);flash.position.copy(muzzle.position);flash.name="flash";
  viewmodel.add(flash);
  BL.viewmodelGroup.add(viewmodel);
};
BL.muzzleFlash=function(){
  if(!viewmodel)return;
  var f=viewmodel.getObjectByName("flash");
  if(f){f.material.opacity=0.95;f.rotation.x=BL.rand(0,3);f.scale.set(BL.rand(1.5,2.4),0.8,0.8);
    setTimeout(function(){f.material.opacity=0;},45);}
};
BL.muzzleWorldPos=function(){
  var v=new THREE.Vector3();
  if(muzzle)muzzle.getWorldPosition(v);else v.copy(BL.G.player.pos);
  return v;
};

function bindControls(){
  var canvas=BL.$("game");
  // klawiatura
  window.addEventListener("keydown",function(e){
    BL.G.keys[e.code]=true;
    if(!BL.G.started)return;
    if(e.code==="KeyR")BL.startReload();
    if(e.code==="KeyE")BL.tryInteract();
    if(e.code==="KeyQ")BL.throwGrenade();
    if(e.code==="KeyF")BL.useSkill();
    if(e.code==="KeyI"){BL.G.panelOpen?BL.closePanel():BL.openInventory();}
    if(e.code==="KeyG"){BL.G.panelOpen?BL.closePanel():BL.openGenerator();}
    if(e.code==="Escape"){BL.G.panelOpen?BL.closePanel():BL.openPause();}
    if(e.code.indexOf("Digit")===0){var n=parseInt(e.code.slice(5),10);if(n>=1&&n<=4)BL.switchWeapon(n-1);}
    if(e.code==="Space")e.preventDefault();
  });
  window.addEventListener("keyup",function(e){BL.G.keys[e.code]=false;});
  // mysz / pointer lock
  canvas.addEventListener("click",function(){
    if(BL.G.started&&!BL.G.panelOpen&&window.matchMedia("(hover:hover) and (pointer:fine)").matches){
      canvas.requestPointerLock&&canvas.requestPointerLock();
    }
  });
  document.addEventListener("mousemove",function(e){
    if(document.pointerLockElement===canvas&&!BL.G.paused){
      BL.G.player.yaw-=e.movementX*0.0021;
      BL.G.player.pitch=BL.clamp(BL.G.player.pitch-e.movementY*0.0021,-1.45,1.45);
    }
  });
  canvas.addEventListener("mousedown",function(e){
    if(!BL.G.started||BL.G.panelOpen)return;
    if(e.button===0)BL.G.firing=true;
    if(e.button===2)BL.G.ads=true;
  });
  window.addEventListener("mouseup",function(e){
    if(e.button===0)BL.G.firing=false;
    if(e.button===2)BL.G.ads=false;
  });
  canvas.addEventListener("contextmenu",function(e){e.preventDefault();});
  window.addEventListener("wheel",function(e){
    if(!BL.G.started||BL.G.panelOpen)return;
    var dir=e.deltaY>0?1:-1;
    for(var i=1;i<=4;i++){var idx=(BL.G.slot+dir*i+8)%4;if(BL.G.weapons[idx]){BL.switchWeapon(idx);break;}}
  },{passive:true});

  // dotyk: kamera przeciąganiem po canvasie
  canvas.addEventListener("touchstart",function(e){
    for(var i=0;i<e.changedTouches.length;i++){
      var t=e.changedTouches[i];
      if(lookTouchId===null){lookTouchId=t.identifier;lastLX=t.clientX;lastLY=t.clientY;}
    }
    e.preventDefault();
  },{passive:false});
  canvas.addEventListener("touchmove",function(e){
    for(var i=0;i<e.changedTouches.length;i++){
      var t=e.changedTouches[i];
      if(t.identifier===lookTouchId&&!BL.G.paused){
        BL.G.player.yaw-=(t.clientX-lastLX)*0.0042;
        BL.G.player.pitch=BL.clamp(BL.G.player.pitch-(t.clientY-lastLY)*0.0042,-1.45,1.45);
        lastLX=t.clientX;lastLY=t.clientY;
      }
    }
    e.preventDefault();
  },{passive:false});
  function endTouch(e){
    for(var i=0;i<e.changedTouches.length;i++)
      if(e.changedTouches[i].identifier===lookTouchId)lookTouchId=null;
  }
  canvas.addEventListener("touchend",endTouch);canvas.addEventListener("touchcancel",endTouch);

  // joystick
  var joyBase=BL.$("joyBase"),joyKnob=BL.$("joyKnob");
  function joyMove(t){
    var r=joyBase.getBoundingClientRect();
    var cx=r.left+r.width/2,cy=r.top+r.height/2;
    var dx=t.clientX-cx,dy=t.clientY-cy;
    var max=r.width/2-8,d=Math.hypot(dx,dy);
    if(d>max){dx=dx/d*max;dy=dy/d*max;}
    joyKnob.style.transform="translate(calc(-50% + "+dx+"px),calc(-50% + "+dy+"px))";
    BL.G.joyX=dx/max;BL.G.joyY=dy/max;
    BL.G.sprint=Math.hypot(BL.G.joyX,BL.G.joyY)>0.92;
  }
  joyBase.addEventListener("touchstart",function(e){
    var t=e.changedTouches[0];joyId=t.identifier;joyMove(t);e.preventDefault();e.stopPropagation();
  },{passive:false});
  joyBase.addEventListener("touchmove",function(e){
    for(var i=0;i<e.changedTouches.length;i++)if(e.changedTouches[i].identifier===joyId)joyMove(e.changedTouches[i]);
    e.preventDefault();e.stopPropagation();
  },{passive:false});
  function joyEnd(e){
    for(var i=0;i<e.changedTouches.length;i++)if(e.changedTouches[i].identifier===joyId){
      joyId=null;BL.G.joyX=0;BL.G.joyY=0;BL.G.sprint=false;
      joyKnob.style.transform="translate(-50%,-50%)";
    }
  }
  joyBase.addEventListener("touchend",joyEnd);joyBase.addEventListener("touchcancel",joyEnd);

  function hold(id,on,off){
    var el=BL.$(id);
    el.addEventListener("touchstart",function(e){e.preventDefault();e.stopPropagation();BL.Audio.init();on();},{passive:false});
    el.addEventListener("touchend",function(e){e.preventDefault();if(off)off();},{passive:false});
    el.addEventListener("mousedown",function(e){e.preventDefault();on();});
    el.addEventListener("mouseup",function(){if(off)off();});
  }
  hold("btnFire",function(){BL.G.firing=true;},function(){BL.G.firing=false;});
  hold("btnAds",function(){BL.G.ads=!BL.G.ads;BL.$("btnAds").style.background=BL.G.ads?"rgba(123,255,106,.95)":"";});
  hold("btnJump",function(){BL.jump();});
  hold("btnReload",function(){BL.startReload();});
  hold("btnInteract",function(){BL.tryInteract();});
  hold("btnSwap",function(){
    for(var i=1;i<=4;i++){var idx=(BL.G.slot+i)%4;if(BL.G.weapons[idx]){BL.switchWeapon(idx);break;}}
  });
  hold("btnGrenade",function(){BL.throwGrenade();});
  hold("btnSkill",function(){BL.useSkill();});
  BL.$("btnInv").addEventListener("click",function(){BL.openInventory();});
  BL.$("btnGen").addEventListener("click",function(){BL.openGenerator();});
  BL.$("btnPause").addEventListener("click",function(){BL.openPause();});
  BL.$("panelClose").addEventListener("click",function(){BL.closePanel();});
  BL.$("interactPrompt").addEventListener("click",function(){BL.tryInteract();});
}
BL.jump=function(){
  var P=BL.G.player;
  if(P.onGround&&!BL.G.paused){P.velY=7.6;P.onGround=false;}
};

BL.updatePlayer=function(dt){
  var P=BL.G.player,G=BL.G;
  var fwd=0,str=0;
  if(G.keys["KeyW"]||G.keys["ArrowUp"])fwd+=1;
  if(G.keys["KeyS"]||G.keys["ArrowDown"])fwd-=1;
  if(G.keys["KeyD"]||G.keys["ArrowRight"])str+=1;
  if(G.keys["KeyA"]||G.keys["ArrowLeft"])str-=1;
  fwd+=-G.joyY;str+=G.joyX;
  var len=Math.hypot(fwd,str);
  if(len>1){fwd/=len;str/=len;len=1;}
  var sprint=(G.keys["ShiftLeft"]||G.keys["ShiftRight"]||G.sprint)&&fwd>0.3&&!G.ads;
  var speed=P.speed*(sprint?1.55:1)*(G.ads?0.55:1)*(P.skillActive>0&&G.cls==="gunzerker"?1.15:1);
  var sin=Math.sin(P.yaw),cos=Math.cos(P.yaw);
  var vx=(-sin*fwd+cos*str)*speed;
  var vz=(-cos*fwd-sin*str)*speed;
  P.pos.x+=vx*dt;P.pos.z+=vz*dt;
  // kolizje
  for(var i=0;i<G.colliders.length;i++){
    var c=G.colliders[i],dx=P.pos.x-c.x,dz=P.pos.z-c.z,d=Math.hypot(dx,dz),min=c.r+0.55;
    if(d>0.001&&d<min){P.pos.x=c.x+dx/d*min;P.pos.z=c.z+dz/d*min;}
  }
  P.pos.x=BL.clamp(P.pos.x,-118,118);P.pos.z=BL.clamp(P.pos.z,-138,84);
  // grawitacja / skok
  if(G.keys["Space"])BL.jump();
  P.velY-=21*dt;
  var groundY=1.7;
  P.pos.y+=P.velY*dt;
  if(P.pos.y<=groundY){P.pos.y=groundY;P.velY=0;P.onGround=true;}
  // kamera + bob + recoil + shake
  var moving=len>0.12&&P.onGround;
  bobT+=dt*(moving?(sprint?11:8):2);
  var bobY=moving?Math.sin(bobT)*0.045:Math.sin(bobT)*0.008;
  G.shake=Math.max(0,G.shake-dt*2.6);
  var shX=BL.rand(-1,1)*G.shake*0.035,shY=BL.rand(-1,1)*G.shake*0.035;
  BL.camera.position.set(P.pos.x,P.pos.y+bobY,P.pos.z);
  BL.camera.rotation.order="YXZ";
  BL.camera.rotation.y=P.yaw+shX;
  BL.camera.rotation.x=P.pitch+G.recoil+shY;
  BL.camera.rotation.z=moving?Math.sin(bobT*0.5)*0.006:0;
  G.recoil=BL.lerp(G.recoil,0,dt*9);
  var targetFov=G.ads?52:(sprint&&moving?82:74);
  if(Math.abs(BL.camera.fov-targetFov)>0.1){BL.camera.fov=BL.lerp(BL.camera.fov,targetFov,dt*10);BL.camera.updateProjectionMatrix();}
  // viewmodel: ADS / reload / bob
  if(viewmodel){
    var tx=G.ads?0:(BL.camera.aspect<1?0.16:0.32),ty=G.ads?-0.26:-0.35,tz=G.ads?-0.62:-0.85;
    if(G.reloadT>0){ty-=0.16;viewmodel.rotation.x=BL.lerp(viewmodel.rotation.x,-0.9,dt*10);}
    else viewmodel.rotation.x=BL.lerp(viewmodel.rotation.x,0,dt*10);
    viewmodel.position.x=BL.lerp(viewmodel.position.x,tx,dt*12);
    viewmodel.position.y=BL.lerp(viewmodel.position.y,ty+(moving?Math.sin(bobT)*0.016:0),dt*12);
    viewmodel.position.z=BL.lerp(viewmodel.position.z,tz+G.recoil*1.4,dt*14);
  }
  // tarcza / regeneracja
  P.shieldDelay-=dt;
  if(P.shieldDelay<=0&&P.shield<P.maxShield){P.shield=Math.min(P.maxShield,P.shield+16*dt);BL.updateHUD();}
  if(P.regen>0&&P.hp<P.maxHp){P.hp=Math.min(P.maxHp,P.hp+P.regen*dt);BL.updateHUD();}
  if(P.skillCd>0){P.skillCd-=dt;if(Math.floor(P.skillCd)!==Math.floor(P.skillCd+dt))BL.updateHUD();}
  if(P.skillActive>0)P.skillActive-=dt;
};
BL.shake=function(amount){BL.G.shake=Math.min(1.4,BL.G.shake+amount);};
})();
