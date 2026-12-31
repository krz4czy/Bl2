/* PANDORIUM — gracz: sterowanie dotykowe (iOS) + klawiatura/mysz, ruch, viewmodel */
(function(){
"use strict";var BL=window.BL;
var viewmodel=null,muzzle=null,bobT=0,lookTouchId=null,lastLX=0,lastLY=0,joyId=null;
var coyoteT=0,jumpBufferT=0,landDip=0,landDipV=0,lean=0,swayX=0,swayY=0,prevYaw=0,prevPitch=0;
BL.viewmodelGroup=null;
/* po teleportacji / wczytaniu zapisu kamera ma od razu patrzeć tam, gdzie trzeba */
BL.syncLook=function(){
  var P=BL.G.player;
  P.targetYaw=P.yaw;P.targetPitch=P.pitch;prevYaw=P.yaw;prevPitch=P.pitch;
  P.velX=0;P.velZ=0;landDip=0;landDipV=0;lean=0;swayX=0;swayY=0;
};

BL.initPlayer=function(){
  var P=BL.G.player;
  P.pos=new THREE.Vector3(0,1.7,16);
  P.yaw=0;P.pitch=-0.03;BL.syncLook();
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
    if(e.code==="Escape"){BL.G.panelOpen?BL.closePanel():BL.openPause();}
    if(e.code.indexOf("Digit")===0){var n=parseInt(e.code.slice(5),10);if(n>=1&&n<=4)BL.switchWeapon(n-1);}
    if(e.code==="Space"){e.preventDefault();if(!e.repeat)BL.jump();}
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
      BL.G.player.targetYaw-=e.movementX*0.0021;
      BL.G.player.targetPitch=BL.clamp(BL.G.player.targetPitch-e.movementY*0.0021,-1.45,1.45);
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
        BL.G.player.targetYaw-=(t.clientX-lastLX)*0.0042;
        BL.G.player.targetPitch=BL.clamp(BL.G.player.targetPitch-(t.clientY-lastLY)*0.0042,-1.45,1.45);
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
    joyKnob.style.transition="none";
    joyKnob.style.transform="translate(calc(-50% + "+dx+"px),calc(-50% + "+dy+"px))";
    /* martwa strefa + miękka krzywa: drobne wychylenie = powolny krok, nie szarpnięcie */
    var nx=dx/max,ny=dy/max,mag=Math.hypot(nx,ny);
    if(mag<0.12){BL.G.joyX=0;BL.G.joyY=0;}
    else{
      var scaled=Math.pow((mag-0.12)/0.88,1.35);
      BL.G.joyX=nx/mag*scaled;BL.G.joyY=ny/mag*scaled;
    }
    BL.G.sprint=mag>0.94;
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
      joyKnob.style.transition="transform .18s ease-out";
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
  BL.$("btnPause").addEventListener("click",function(){BL.openPause();});
  BL.$("panelClose").addEventListener("click",function(){BL.closePanel();});
  BL.$("interactPrompt").addEventListener("click",function(){BL.tryInteract();});
}
BL.jump=function(){
  if(BL.G.paused||BL.G.dead)return;
  jumpBufferT=0.14; /* skok wciśnięty tuż przed lądowaniem też zadziała */
};

BL.updatePlayer=function(dt){
  var P=BL.G.player,G=BL.G;
  /* --- kamera dogania cel: koniec szarpania za palcem/myszą --- */
  P.yaw=BL.dampAngle(P.yaw,P.targetYaw,30,dt);
  P.pitch=BL.damp(P.pitch,P.targetPitch,30,dt);
  var lookVelX=dt>0?BL.angleDelta(prevYaw,P.yaw)/dt:0;
  var lookVelY=dt>0?(P.pitch-prevPitch)/dt:0;
  prevYaw=P.yaw;prevPitch=P.pitch;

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
  var wantX=(-sin*fwd+cos*str)*speed;
  var wantZ=(-cos*fwd-sin*str)*speed;
  /* przyspieszenie/hamowanie zamiast ruchu 0/1; w powietrzu pęd zostaje */
  var accel=P.onGround?(len>0.05?11:13):2.6;
  P.velX=BL.damp(P.velX,wantX,accel,dt);
  P.velZ=BL.damp(P.velZ,wantZ,accel,dt);
  if(P.onGround&&len<0.05&&Math.hypot(P.velX,P.velZ)<0.04){P.velX=0;P.velZ=0;}
  P.pos.x+=P.velX*dt;P.pos.z+=P.velZ*dt;
  // kolizje: wypchnij i zetnij składową prędkości w przeszkodę -> ślizg wzdłuż ściany
  for(var i=0;i<G.colliders.length;i++){
    var c=G.colliders[i],dx=P.pos.x-c.x,dz=P.pos.z-c.z,d=Math.hypot(dx,dz),min=c.r+0.55;
    if(d>0.001&&d<min){
      var nx=dx/d,nz=dz/d;
      P.pos.x=c.x+nx*min;P.pos.z=c.z+nz*min;
      var into=P.velX*nx+P.velZ*nz;
      if(into<0){P.velX-=into*nx;P.velZ-=into*nz;}
    }
  }
  if(P.pos.x<-118||P.pos.x>118){P.pos.x=BL.clamp(P.pos.x,-118,118);P.velX=0;}
  if(P.pos.z<-138||P.pos.z>84){P.pos.z=BL.clamp(P.pos.z,-138,84);P.velZ=0;}

  /* --- skok: coyote time + bufor + miękkie lądowanie --- */
  coyoteT=P.onGround?0.12:Math.max(0,coyoteT-dt);
  jumpBufferT=Math.max(0,jumpBufferT-dt);
  if(jumpBufferT>0&&(P.onGround||coyoteT>0)){
    P.velY=7.6;P.onGround=false;coyoteT=0;jumpBufferT=0;
  }
  var wasGround=P.onGround,fallV=P.velY;
  P.velY-=21*dt;
  var groundY=1.7;
  P.pos.y+=P.velY*dt;
  if(P.pos.y<=groundY){
    P.pos.y=groundY;
    if(!wasGround&&fallV<-3)landDipV+=Math.min(2.6,-fallV*0.22);
    P.velY=0;P.onGround=true;
  }else P.onGround=false;
  /* sprężyna lądowania */
  landDipV+=(-landDip*90-landDipV*11)*dt;
  landDip+=landDipV*dt;

  /* --- kamera: bob od faktycznej prędkości, przechył, oddech --- */
  var actualSpeed=Math.hypot(P.velX,P.velZ);
  var moving=actualSpeed>0.35&&P.onGround;
  if(moving)bobT+=dt*(2.4+actualSpeed*1.28);
  else bobT+=dt*1.6;
  var bobAmp=moving?Math.min(0.05,0.014+actualSpeed*0.0035)*(G.ads?0.35:1):0.006;
  var bobY=Math.sin(bobT*2)*bobAmp;
  var bobX=moving?Math.sin(bobT)*bobAmp*0.55:0;
  lean=BL.damp(lean,BL.clamp(-str*0.016+lookVelX*0.0035,-0.035,0.035),7,dt);
  G.shake*=Math.exp(-3.2*dt);if(G.shake<0.002)G.shake=0;
  var shX=BL.rand(-1,1)*G.shake*0.03,shY=BL.rand(-1,1)*G.shake*0.03;
  BL.camera.position.set(P.pos.x+bobX*cos,P.pos.y+bobY-landDip*0.09,P.pos.z-bobX*sin);
  BL.camera.rotation.order="YXZ";
  BL.camera.rotation.y=P.yaw+shX;
  BL.camera.rotation.x=P.pitch+G.recoil+shY;
  BL.camera.rotation.z=lean+(moving?Math.sin(bobT)*0.004:0);
  G.recoil=BL.damp(G.recoil,0,9,dt);
  var targetFov=G.ads?52:(sprint&&moving?82:74);
  if(Math.abs(BL.camera.fov-targetFov)>0.05){
    BL.camera.fov=BL.damp(BL.camera.fov,targetFov,8,dt);
    BL.camera.updateProjectionMatrix();
  }
  /* --- broń: sway za kamerą, bob, ADS, przeładowanie --- */
  swayX=BL.damp(swayX,BL.clamp(lookVelX*0.016,-0.09,0.09),10,dt);
  swayY=BL.damp(swayY,BL.clamp(-lookVelY*0.012,-0.07,0.07),10,dt);
  if(viewmodel){
    var tx=G.ads?0:(BL.camera.aspect<1?0.16:0.32),ty=G.ads?-0.26:-0.35,tz=G.ads?-0.62:-0.85;
    var vmBobX=moving?Math.sin(bobT)*0.014*(G.ads?0.3:1):0;
    var vmBobY=moving?Math.abs(Math.cos(bobT))*0.016*(G.ads?0.3:1):Math.sin(bobT)*0.004;
    viewmodel.position.x=BL.damp(viewmodel.position.x,tx+vmBobX+swayX*(G.ads?0.25:1),13,dt);
    viewmodel.position.y=BL.damp(viewmodel.position.y,ty-vmBobY+swayY*(G.ads?0.25:1)-landDip*0.05,13,dt);
    viewmodel.position.z=BL.damp(viewmodel.position.z,tz+G.recoil*1.4,15,dt);
    var targetRx=G.reloadT>0?-0.9:BL.clamp(lookVelY*0.02,-0.08,0.08);
    viewmodel.rotation.x=BL.damp(viewmodel.rotation.x,targetRx,G.reloadT>0?10:12,dt);
    viewmodel.rotation.y=Math.PI/2+swayX*0.9;
    viewmodel.rotation.z=0.02+lean*1.6+(moving?Math.sin(bobT)*0.012:0);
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
