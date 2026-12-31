/* PANDORIUM — NPC, wrogowie + AI, loot, cząsteczki, modele broni */
(function(){
"use strict";var BL=window.BL;

/* ---------- model broni (widok gracza i loot) ---------- */
BL.buildGunModel=function(w){
  var M=BL.MANUFACTURERS[w.manufacturer],E=BL.ELEMENTS[w.element];
  var g=new THREE.Group();
  var main=M.color,acc=M.accent;
  var L={pistol:0.42,smg:0.55,ar:0.78,shotgun:0.82,sniper:1.05,launcher:0.9}[w.type];
  var body=BL.box(L,0.13,0.09,main,0,0,0);g.add(body);
  var barrel=BL.cyl(w.type==="launcher"?0.075:0.032,w.type==="launcher"?0.075:0.032,L*0.55,0x2a2a33,L*0.62,0.03,0,10);
  barrel.rotation.z=Math.PI/2;g.add(barrel);
  var grip=BL.box(0.09,0.24,0.08,0x3a2415,-L*0.28,-0.15,0);grip.rotation.z=0.35;g.add(grip);
  var mag=BL.box(0.09,w.type==="smg"||w.type==="ar"?0.3:0.18,0.07,acc,L*0.05,-0.18,0);mag.rotation.z=-0.15;g.add(mag);
  if(w.type!=="pistol"){var stock=BL.box(0.26,0.11,0.08,main,-L*0.58,-0.03,0);g.add(stock);}
  var sight=BL.box(0.12,0.1,0.05,0x22222e,L*0.1,0.12,0);g.add(sight);
  var lens=BL.box(0.03,0.06,0.04,0x9be7ff,L*0.17,0.12,0);lens.material=BL.toon(0x9be7ff,{emissive:0x226688});g.add(lens);
  var stripe=BL.box(L*0.9,0.035,0.095,acc,0,0.045,0);g.add(stripe);
  if(w.element!=="none"){
    var ec=new THREE.Color(E.color).getHex();
    var core=BL.sph(0.05,ec,L*0.32,0.02,0.055);core.material=BL.toon(ec,{emissive:ec,emissiveIntensity:0.9});g.add(core);
    var core2=BL.sph(0.05,ec,L*0.32,0.02,-0.055);core2.material=core.material;g.add(core2);
  }
  if(w.rarity==="legendary"){
    var crown=BL.cone(0.07,0.14,0xffcf3f,-L*0.2,0.16,0,6);g.add(crown);
  }
  g.traverse(function(o){o.castShadow=false;});
  return g;
};

/* ---------- cząsteczki ---------- */
BL.spawnParticles=function(pos,color,n,speed,life,size,gravity){
  var geo=new THREE.BoxGeometry(size||0.09,size||0.09,size||0.09);
  for(var i=0;i<(n||12);i++){
    var m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:color,transparent:true}));
    m.position.copy(pos);
    var v=new THREE.Vector3(BL.rand(-1,1),BL.rand(-0.4,1.2),BL.rand(-1,1)).normalize().multiplyScalar((speed||5)*BL.rand(0.4,1.15));
    BL.scene.add(m);
    BL.G.particles.push({mesh:m,vel:v,life:(life||0.6)*BL.rand(0.6,1.2),maxLife:life||0.6,gravity:gravity==null?9:gravity,spin:BL.rand(-9,9)});
  }
};
BL.updateParticles=function(dt){
  for(var i=BL.G.particles.length-1;i>=0;i--){
    var p=BL.G.particles[i];p.life-=dt;
    if(p.life<=0){BL.scene.remove(p.mesh);BL.G.particles.splice(i,1);continue;}
    p.vel.y-=p.gravity*dt;
    p.mesh.position.addScaledVector(p.vel,dt);
    if(p.mesh.position.y<0.06){p.mesh.position.y=0.06;p.vel.y*=-0.4;}
    p.mesh.rotation.x+=p.spin*dt;p.mesh.rotation.y+=p.spin*0.7*dt;
    p.mesh.material.opacity=Math.min(1,p.life/p.maxLife*1.6);
  }
};

/* ---------- loot ---------- */
BL.dropLoot=function(kind,pos,data){
  var g=new THREE.Group();
  var color=0xffffff,label="";
  if(kind==="weapon"){
    color=new THREE.Color(BL.RARITY[data.rarity].color).getHex();
    var gun=BL.buildGunModel(data);gun.scale.setScalar(1.5);gun.rotation.y=BL.rand(0,3);g.add(gun);
    label=data.name;
  }else if(kind==="money"){
    color=0x7dff6a;g.add(BL.box(0.42,0.16,0.3,0x2e8b3a,0,0,0));g.add(BL.box(0.44,0.05,0.32,0xffcf3f,0,0.02,0));
    label="$ "+data;
  }else if(kind==="eridium"){
    color=0xe04dff;var c=new THREE.Mesh(new THREE.OctahedronGeometry(0.3,0),BL.toon(0xc04dff,{emissive:0x7b1fa2}));c.scale.y=1.8;BL.outline(c,1.06);g.add(c);
    label="Eridium ×"+data;
  }else if(kind==="health"){
    color=0xff4757;g.add(BL.box(0.44,0.44,0.18,0xffffff,0,0,0));
    g.add(BL.box(0.3,0.1,0.2,0xff2438,0,0,0));g.add(BL.box(0.1,0.3,0.2,0xff2438,0,0,0));
    label="Apteczka";
  }else if(kind==="ammo"){
    color=0xffcf3f;g.add(BL.box(0.5,0.32,0.36,0x3a6b4f,0,0,0));g.add(BL.box(0.52,0.09,0.38,0xffcf3f,0,0.13,0));
    label="Amunicja";
  }else if(kind==="grenade"){
    color=0x8dff2e;g.add(BL.sph(0.22,0x3a6b2e,0,0,0));g.add(BL.cyl(0.07,0.07,0.16,0x22222e,0,0.26,0,8));
    label="Granat";
  }
  // promień rzadkości
  var beam=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.16,7,8,1,true),
    new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:0.55,side:THREE.DoubleSide,depthWrite:false}));
  beam.position.y=3.5;g.add(beam);
  g.position.set(pos.x+BL.rand(-0.5,0.5),0.45,pos.z+BL.rand(-0.5,0.5));
  BL.scene.add(g);
  var la=BL.rand(0,6.28),ls=BL.rand(0.8,2.4);
  BL.G.loots.push({kind:kind,data:data,group:g,label:label,t:BL.rand(0,6),baseY:0.75,beam:beam,
    vx:Math.cos(la)*ls,vz:Math.sin(la)*ls,vy:BL.rand(3.6,5.6),spin:BL.rand(3,7),settled:false});
};
BL.lootFountain=function(pos,level,luck,count){
  count=count||5;
  for(var i=0;i<count;i++){
    var a=i/count*Math.PI*2;
    var p=new THREE.Vector3(pos.x+Math.cos(a)*BL.rand(0.6,2.2),0,pos.z+Math.sin(a)*BL.rand(0.6,2.2));
    var roll=Math.random();
    /* skrzynia/boss zawsze wyrzuca co najmniej 2 bronie — reszta to miks łupów */
    if(i<2||roll<0.3)BL.dropLoot("weapon",p,BL.generateWeapon({level:level,luck:luck||0}));
    else if(roll<0.55)BL.dropLoot("money",p,BL.irand(20,90)*level);
    else if(roll<0.7)BL.dropLoot("ammo",p,null);
    else if(roll<0.82)BL.dropLoot("health",p,null);
    else if(roll<0.93)BL.dropLoot("eridium",p,BL.irand(1,4));
    else BL.dropLoot("grenade",p,null);
  }
};

/* ---------- NPC ---------- */
function humanoid(opts){
  var g=new THREE.Group();
  var skin=opts.skin||0xe8a87c,shirt=opts.shirt,pants=opts.pants||0x3a3a55;
  var legL=BL.box(0.26,0.85,0.3,pants,-0.18,0.84,0),legR=BL.box(0.26,0.85,0.3,pants,0.18,0.84,0);
  legL.geometry.translate(0,-0.4,0);legR.geometry.translate(0,-0.4,0);
  [legL,legR].forEach(function(leg){leg.add(BL.box(0.27,0.13,0.44,0x2a1a0e,0,-0.8,0.07));});
  var torso=BL.box(0.78,0.95,0.45,shirt,0,1.32,0);
  var armL=BL.box(0.22,0.85,0.26,shirt,-0.52,1.3,0),armR=BL.box(0.22,0.85,0.26,shirt,0.52,1.3,0);
  armL.geometry.translate(0,-0.32,0);armL.position.y=1.72;
  armR.geometry.translate(0,-0.32,0);armR.position.y=1.72;
  var head=BL.box(0.52,0.56,0.5,skin,0,2.12,0);
  g.add(legL,legR,torso,armL,armR,head);
  // oczy komiksowe
  [-0.13,0.13].forEach(function(ex){
    var eye=BL.box(0.09,0.12,0.03,0xffffff,ex,2.18,0.26);eye.material=new THREE.MeshBasicMaterial({color:0xffffff});g.add(eye);
    var pup=BL.box(0.045,0.06,0.035,0x111111,ex,2.18,0.27);pup.material=new THREE.MeshBasicMaterial({color:0x111111});g.add(pup);
  });
  var mouth=BL.box(0.22,0.045,0.03,0x5a2a1a,0,1.94,0.26);mouth.material=new THREE.MeshBasicMaterial({color:0x5a2a1a});g.add(mouth);
  if(opts.hat==="cap"){g.add(BL.cyl(0.34,0.36,0.2,opts.hatColor||0xe8432d,0,2.46,0,12));g.add(BL.box(0.5,0.06,0.4,opts.hatColor||0xe8432d,0,2.38,0.42));}
  if(opts.hat==="cowboy"){g.add(BL.cyl(0.55,0.58,0.07,0x8a5a2b,0,2.42,0,14));g.add(BL.cyl(0.3,0.36,0.34,0xa86a33,0,2.6,0,12));}
  if(opts.hair){var hair=BL.box(0.58,0.34,0.56,opts.hair,0,2.42,-0.04);g.add(hair);}
  if(opts.mask){var mask=BL.box(0.56,0.6,0.14,0xf4e8d0,0,2.12,0.24);g.add(mask);
    [-0.14,0.14].forEach(function(ex){var e=BL.box(0.11,0.07,0.03,0x111111,ex,2.2,0.32);e.material=new THREE.MeshBasicMaterial({color:0x111111});g.add(e);});
    var grin=BL.box(0.34,0.09,0.03,0x111111,0,1.94,0.32);grin.material=new THREE.MeshBasicMaterial({color:0x111111});g.add(grin);}
  if(opts.mohawk){for(var i=0;i<5;i++){var spike=BL.cone(0.09,0.42,opts.mohawk,0,2.62,0.18-i*0.1,6);g.add(spike);}}
  g.userData.parts={armL:armL,armR:armR,legL:legL,legR:legR,head:head,torso:torso};
  return g;
}
BL.humanoid=humanoid;

function nameSprite(text,color){
  var c=document.createElement("canvas");c.width=512;c.height=96;
  var g=c.getContext("2d");
  g.font="900 46px Arial Black, Arial";g.textAlign="center";g.textBaseline="middle";
  g.lineWidth=10;g.strokeStyle="#120a18";g.strokeText(text,256,48);
  g.fillStyle=color||"#ffcf3f";g.fillText(text,256,48);
  var tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true}));
  sp.scale.set(3.4,0.64,1);sp.renderOrder=5;
  return sp;
}
BL.nameSprite=nameSprite;

BL.spawnNPCs=function(){
  var defs=[
    {id:"clank",name:"CLANK",role:"robot-przewodnik",x:2.5,z:8,ry:2.8,robot:true},
    {id:"marcel",name:"MARCEL",role:"sprzedawca broni",x:-8.5,z:4.5,ry:1.1,shirt:0x2a7fd0,hat:"cap",hatColor:0x1c4a7a},
    {id:"ruby",name:"MADAME RUBY",role:"barmanka i plotkara",x:8.5,z:2,ry:-1.2,shirt:0xc2185b,hair:0x8e24aa},
    {id:"hunter",name:"SIR REGINALD",role:"łowca potworów",x:-4,z:-11,ry:0.4,shirt:0x6e7b3a,hat:"cowboy"}
  ];
  defs.forEach(function(d){
    var g;
    if(d.robot){
      g=new THREE.Group();
      var body=BL.box(0.72,0.95,0.55,0xffcf3f,0,1.05,0);g.add(body);
      g.add(BL.box(0.5,0.34,0.44,0xe8e8f0,0,1.78,0));
      var eye=BL.sph(0.13,0x37c8ff,0,1.8,0.24);eye.material=BL.toon(0x37c8ff,{emissive:0x1188bb});g.add(eye);
      var wheel=BL.cyl(0.34,0.34,0.2,0x22222e,0,0.34,0,14);wheel.rotation.z=Math.PI/2;g.add(wheel);
      var aL=BL.box(0.16,0.7,0.16,0x9aa0b0,-0.5,1.15,0),aR=BL.box(0.16,0.7,0.16,0x9aa0b0,0.5,1.15,0);
      aL.geometry.translate(0,-0.28,0);aL.position.y=1.45;aR.geometry.translate(0,-0.28,0);aR.position.y=1.45;
      g.add(aL,aR);
      g.add(BL.cyl(0.03,0.03,0.5,0x22222e,0.18,2.2,0,6));
      g.add(BL.sph(0.08,0xff4757,0.18,2.48,0));
      g.userData.parts={armL:aL,armR:aR,head:body,wheel:wheel};
    }else{
      g=humanoid(d);
    }
    var label=nameSprite(d.name,"#ffcf3f");label.position.y=3.05;g.add(label);
    var excl=nameSprite("!","#ffcf3f");excl.scale.set(0.55,0.55,1);excl.position.y=3.65;g.add(excl);
    g.position.set(d.x,0,d.z);g.rotation.y=d.ry;
    BL.scene.add(g);BL.addCollider(d.x,d.z,0.85);
    BL.G.npcs.push({id:d.id,name:d.name,role:d.role,group:g,x:d.x,z:d.z,excl:excl,t:BL.rand(0,6),baseRy:d.ry});
  });
};

/* ---------- wrogowie ---------- */
BL.ENEMY_TYPES={
  skag:{name:"SKAG",hp:55,speed:5.6,dmg:11,xp:22,money:[6,20],scale:1,melee:true,range:2.1},
  psycho:{name:"PSYCHO",hp:75,speed:6.4,dmg:15,xp:30,money:[10,32],scale:1,melee:true,range:2.2},
  marauder:{name:"BANDYTA",hp:95,speed:3.6,dmg:9,xp:38,money:[16,45],scale:1,melee:false,range:30},
  badass:{name:"BADASS PSYCHO",hp:420,speed:4.6,dmg:26,xp:150,money:[90,220],scale:1.45,melee:true,range:2.8},
  boss:{name:"GRYZAK, KRÓL SKAGÓW",hp:1500,speed:4.2,dmg:38,xp:650,money:[600,1100],scale:2.5,melee:true,range:4.2}
};
function buildSkag(scale,boss){
  var g=new THREE.Group();
  var bodyC=boss?0x7b2ff7:0x9c6b3a,belly=boss?0xe04dff:0xd9b380;
  var body=BL.box(1.25,0.72,0.66,bodyC,0,0.72,0);g.add(body);
  g.add(BL.box(1.1,0.3,0.6,belly,0,0.42,0));
  var head=BL.box(0.62,0.55,0.58,bodyC,0.85,0.85,0);g.add(head);
  var jaw=BL.box(0.55,0.16,0.5,belly,0.72,0.58,0);jaw.geometry.translate(0.23,0,0);g.add(jaw);
  for(var i=0;i<5;i++){var tooth=BL.cone(0.045,0.2,0xffffff,0.78+i*0.13,0.68,0.2,5);tooth.rotation.x=Math.PI;g.add(tooth);
    var tooth2=BL.cone(0.045,0.2,0xffffff,0.78+i*0.13,0.68,-0.2,5);tooth2.rotation.x=Math.PI;g.add(tooth2);}
  [-0.17,0.17].forEach(function(ez){
    var eye=BL.sph(0.085,boss?0xff2438:0xffcf3f,1.12,0.98,ez);
    eye.material=BL.toon(boss?0xff2438:0xffcf3f,{emissive:boss?0xaa0011:0x997700});g.add(eye);
  });
  var legs=[];
  [[0.42,0.24],[0.42,-0.24],[-0.42,0.24],[-0.42,-0.24]].forEach(function(p){
    var leg=BL.box(0.2,0.62,0.2,bodyC,p[0],0.58,p[1]);
    leg.geometry.translate(0,-0.27,0);
    leg.add(BL.box(0.3,0.12,0.22,0x3a2415,0.05,-0.55,0));
    g.add(leg);legs.push(leg);
  });
  for(var s=0;s<4;s++){var spike=BL.cone(0.13,0.5,boss?0xffcf3f:0x5a3a1e,0.35-s*0.32,1.25,0,6);spike.rotation.z=0.4;g.add(spike);}
  var tail=BL.cyl(0.05,0.1,0.8,bodyC,-0.62,0.82,0,7);
  tail.geometry.translate(0,0.34,0);tail.rotation.z=1.15;g.add(tail);
  g.scale.setScalar(scale);
  g.userData.parts={head:head,jaw:jaw,body:body,legs:legs,tail:tail};
  g.userData.headY=0.9*scale;
  return g;
}
BL.spawnEnemy=function(type,x,z,level){
  var T=BL.ENEMY_TYPES[type];level=level||BL.G.player.level;
  var lvlMult=Math.pow(1.22,level-1);
  var g;
  if(type==="skag"||type==="boss")g=buildSkag(T.scale,type==="boss");
  else if(type==="psycho"||type==="badass"){
    g=humanoid({shirt:type==="badass"?0x7a1020:0xd9d9d9,pants:0x8a5a2b,mask:true,mohawk:type==="badass"?0xff2438:0xff7a1f,skin:0xe8a87c});
    g.scale.setScalar(T.scale);
    var axe=new THREE.Group();
    axe.add(BL.cyl(0.04,0.04,0.85,0x8a5a2b,0,0,0,7));
    axe.add(BL.box(0.08,0.34,0.3,0xb8c0cc,0,0.42,0.12));
    axe.position.set(0,-0.62,0.08);axe.rotation.x=0.6;
    g.userData.parts.armR.add(axe);
    g.userData.headY=2.12*T.scale;
  }else{
    g=humanoid({shirt:0x5a4a3a,pants:0x333344,hat:"cap",hatColor:0xb5532a,skin:0xd99a6c});
    var gun=BL.buildGunModel(BL.generateWeapon({level:level,type:"ar"}));
    gun.position.set(0.28,1.42,0.42);gun.rotation.y=-Math.PI/2;g.add(gun);
    g.userData.parts.armR.rotation.x=-1.25;g.userData.parts.armL.rotation.x=-1.05;
    g.userData.headY=2.12;
  }
  // pasek HP (sprite)
  var hpBg=new THREE.Sprite(new THREE.SpriteMaterial({color:0x120a18,depthTest:false}));
  hpBg.scale.set(1.5,0.2,1);hpBg.renderOrder=6;
  var hpFg=new THREE.Sprite(new THREE.SpriteMaterial({color:type==="boss"?0xff2438:0xff4757,depthTest:false}));
  hpFg.scale.set(1.42,0.13,1);hpFg.renderOrder=7;
  var label=nameSprite((level>1?"POZ "+level+" ":"")+T.name,type==="boss"||type==="badass"?"#ff6a4a":"#ffffff");
  label.scale.set(2.6,0.49,1);
  var topY=(type==="skag"?1.75:type==="boss"?3.4:2.95*T.scale);
  label.position.y=topY+0.42;hpBg.position.y=topY;hpFg.position.y=topY;
  g.add(label,hpBg,hpFg);
  g.position.set(x,0,z);
  BL.scene.add(g);
  var e={type:type,name:T.name,group:g,x:x,z:z,y:0,level:level,
    hp:Math.round(T.hp*lvlMult),maxHp:Math.round(T.hp*lvlMult),
    speed:T.speed*BL.rand(0.9,1.1),dmg:T.dmg*lvlMult,xp:Math.round(T.xp*lvlMult),
    melee:T.melee,range:T.range,scale:T.scale,state:"idle",t:BL.rand(0,6),
    atkCd:BL.rand(0.4,1.2),shootCd:BL.rand(1,2.4),dot:null,slagT:0,flashT:0,
    homeX:x,homeZ:z,wanderA:BL.rand(0,6.28),hpFg:hpFg,headY:g.userData.headY||1.6,dead:false,
    strafeDir:Math.random()<0.5?-1:1,strafeT:BL.rand(1.2,2.6),leapCd:BL.rand(2,4),
    velX:0,velZ:0,gait:BL.rand(0,6.28),phase:BL.rand(0,6.28),attackT:0,struck:false,
    aimKick:0,displayFrac:1,leapT:0};
  g.traverse(function(o){if(o.isMesh)o.userData.enemy=e;});
  if(g.userData.parts&&g.userData.parts.head)g.userData.parts.head.traverse(function(o){o.userData.crit=true;});
  BL.G.enemies.push(e);
  return e;
};

BL.updateEnemies=function(dt){
  var P=BL.G.player,pp=P.pos;
  for(var i=BL.G.enemies.length-1;i>=0;i--){
    var e=BL.G.enemies[i];
    if(e.dead)continue;
    e.t+=dt;e.atkCd-=dt;e.shootCd-=dt;e.leapCd-=dt;e.strafeT-=dt;
    e.aimKick=Math.max(0,e.aimKick-dt*5);
    if(e.slagT>0)e.slagT-=dt;
    if(e.dot){e.dot.t-=dt;e.dot.tick-=dt;
      if(e.dot.tick<=0){e.dot.tick=0.5;BL.damageEnemy(e,e.dot.dps*0.5,{element:e.dot.element,dot:true});}
      if(e.dot.t<=0)e.dot=null;
      if(e.dead)continue;
    }
    if(e.flashT>0){e.flashT-=dt;if(e.flashT<=0)e.group.traverse(function(o){if(o.isMesh&&o.material&&o.material.emissive&&o.userData._em!=null)o.material.emissiveIntensity=o.userData._em;});}
    var dx=pp.x-e.x,dz=pp.z-e.z,dist=Math.hypot(dx,dz)||0.001;
    var aggro=dist<42||e.hp<e.maxHp;
    /* prędkość docelowa — wróg do niej przyspiesza/hamuje, nie teleportuje się w ruch */
    var wantX=0,wantZ=0,facePlayer=false;
    if(aggro&&!BL.G.dead){
      e.state="chase";facePlayer=true;
      var ux=dx/dist,uz=dz/dist;
      if(e.melee){
        if(e.attackT>0){
          /* zamach -> uderzenie -> powrót; obrażenia w momencie trafienia, da się odskoczyć */
          e.attackT-=dt;
          if(!e.struck&&e.attackT<=0.22){
            e.struck=true;
            e.velX+=ux*3.2;e.velZ+=uz*3.2; /* wypad do przodu */
            if(dist<e.range+1.0){BL.damagePlayer(e.dmg*BL.rand(0.85,1.2),e.name);BL.shake(0.35);}
          }
        }else if(dist>e.range){
          /* podejście z wężykiem, każdy wróg inaczej — koniec jazdy po szynach */
          var weave=Math.sin(e.t*2.3+e.phase)*(e.type==="boss"?0.12:0.38);
          var wx=ux-uz*weave,wz=uz+ux*weave,wl=Math.hypot(wx,wz)||1;
          var rush=e.type==="psycho"||e.type==="badass"?1+Math.sin(e.t*3.1+e.phase)*0.14:1;
          wantX=wx/wl*e.speed*rush;wantZ=wz/wl*e.speed*rush;
        }else if(e.atkCd<=0){
          e.atkCd=e.type==="boss"?1.6:1.15;
          e.attackT=0.58;e.struck=false;
        }else{
          /* krążenie wokół gracza między atakami */
          wantX=-uz*e.strafeDir*e.speed*0.32;wantZ=ux*e.strafeDir*e.speed*0.32;
          if(e.strafeT<=0){e.strafeT=BL.rand(1.4,3);e.strafeDir*=-1;}
        }
        if((e.type==="skag"||e.type==="boss")&&dist>5&&dist<13&&e.leapCd<=0&&e.attackT<=0){
          e.leapCd=BL.rand(2.6,4.2);e.leapT=0.42;e.leapDx=ux;e.leapDz=uz;
          if(e.type==="boss")BL.Audio.tone(80,0.5,"sawtooth",0.3,-40);
        }
      }else{
        var want=17;
        if(dist>want+3){wantX=ux*e.speed;wantZ=uz*e.speed;}
        else if(dist<want-5){wantX=-ux*e.speed*0.85;wantZ=-uz*e.speed*0.85;}
        else{
          wantX=-uz*e.strafeDir*e.speed*0.55;wantZ=ux*e.strafeDir*e.speed*0.55;
          if(e.strafeT<=0){e.strafeT=BL.rand(1.6,3.2);e.strafeDir*=-1;}
        }
        if(dist<34&&e.shootCd<=0){
          e.shootCd=BL.rand(1.3,2.3);
          BL.enemyShoot(e);
        }
      }
    }else{
      /* spokojne wałęsanie: kurs zmienia się falą, nie losowym szarpaniem */
      e.wanderA+=Math.sin(e.t*0.55+e.phase)*dt*0.9;
      if(Math.hypot(e.x-e.homeX,e.z-e.homeZ)>14)
        e.wanderA=BL.dampAngle(e.wanderA,Math.atan2(e.homeX-e.x,e.homeZ-e.z),1.6,dt);
      var idleSpeed=e.speed*0.34*(0.65+0.35*Math.sin(e.t*0.4+e.phase*2));
      wantX=Math.sin(e.wanderA)*idleSpeed;wantZ=Math.cos(e.wanderA)*idleSpeed;
    }
    /* separacja: wrogowie nie wchodzą w siebie */
    for(var j=0;j<BL.G.enemies.length;j++){
      var o=BL.G.enemies[j];if(o===e||o.dead)continue;
      var sx=e.x-o.x,sz=e.z-o.z,sd=Math.hypot(sx,sz),minS=1.5*Math.max(e.scale,o.scale);
      if(sd>0.01&&sd<minS){wantX+=sx/sd*(minS-sd)*2.4;wantZ+=sz/sd*(minS-sd)*2.4;}
    }
    /* omijanie przeszkód: skręt w bok, gdy coś stoi na drodze */
    var wl2=Math.hypot(wantX,wantZ);
    if(wl2>0.4){
      for(var c2=0;c2<BL.G.colliders.length;c2++){
        var col2=BL.G.colliders[c2];
        var ax=e.x+wantX/wl2*1.7-col2.x,az=e.z+wantZ/wl2*1.7-col2.z;
        var ad=Math.hypot(ax,az);
        if(ad<col2.r+0.7&&ad>0.01){
          var side=(wantX*az-wantZ*ax)>0?1:-1;
          wantX+=-wantZ/wl2*side*e.speed*0.8;
          wantZ+=wantX/wl2*side*e.speed*0.8;
        }
      }
    }
    if(e.leapT>0){
      e.leapT-=dt;
      e.velX=BL.damp(e.velX,e.leapDx*e.speed*2.6,10,dt);
      e.velZ=BL.damp(e.velZ,e.leapDz*e.speed*2.6,10,dt);
      e.group.position.y=Math.sin(Math.max(0,(0.42-e.leapT)/0.42)*Math.PI)*1.5*e.scale;
      if(e.leapT<=0){e.group.position.y=0;
        if(e.type==="boss"&&dist<6){BL.damagePlayer(e.dmg*0.8,e.name);BL.shake(0.8);BL.spawnParticles(new THREE.Vector3(e.x,0.4,e.z),0xd97c3e,26,8,0.8,0.14);}
      }
    }else{
      var accel=e.melee?5.2:3.8;
      if(!aggro)accel=2.2;
      e.velX=BL.damp(e.velX,wantX,accel,dt);
      e.velZ=BL.damp(e.velZ,wantZ,accel,dt);
    }
    e.x+=e.velX*dt;e.z+=e.velZ*dt;
    // kolizje z propsami: wypchnij i ślizgaj wzdłuż przeszkody
    for(var c=0;c<BL.G.colliders.length;c++){
      var col=BL.G.colliders[c],cdx=e.x-col.x,cdz=e.z-col.z,cd=Math.hypot(cdx,cdz),min=col.r+0.55*e.scale;
      if(cd>0.001&&cd<min){
        var nx=cdx/cd,nz=cdz/cd;
        e.x=col.x+nx*min;e.z=col.z+nz*min;
        var into=e.velX*nx+e.velZ*nz;
        if(into<0){e.velX-=into*nx;e.velZ-=into*nz;}
      }
    }
    e.x=BL.clamp(e.x,-115,115);e.z=BL.clamp(e.z,-135,80);
    e.group.position.x=e.x;e.group.position.z=e.z;
    /* obrót z ograniczoną prędkością kątową — w stronę ruchu albo gracza */
    var actualSpeed=Math.hypot(e.velX,e.velZ);
    var targetYaw;
    if(facePlayer&&(e.attackT>0||actualSpeed<1.2||!e.melee))targetYaw=Math.atan2(dx,dz);
    else if(actualSpeed>0.35)targetYaw=Math.atan2(e.velX,e.velZ);
    else targetYaw=e.wanderA;
    if(e.type==="skag"||e.type==="boss")targetYaw-=Math.PI/2;
    e.group.rotation.y=BL.dampAngle(e.group.rotation.y,targetYaw,e.melee?6.5:4.5,dt);

    /* ---------- animacja od faktycznej prędkości ---------- */
    e.gait+=dt*actualSpeed*2.35/Math.max(0.7,e.scale);
    var speedFrac=BL.clamp(actualSpeed/Math.max(1,e.speed),0,1.25);
    var parts=e.group.userData.parts||{};
    var atk=e.attackT>0?1-e.attackT/0.58:0; /* 0..1 postęp ataku */
    var atkSwing=atk<0.45?-(atk/0.45):-1+((atk-0.45)/0.55)*1.55; /* zamach w tył, potem cięcie w dół */
    if(e.type==="skag"||e.type==="boss"){
      if(e.leapT<=0)
        e.group.position.y=speedFrac>0.08?Math.abs(Math.sin(e.gait))*0.13*e.scale*speedFrac:Math.sin(e.t*2+e.phase)*0.025;
      if(parts.legs){
        var gallop=Math.sin(e.gait)*0.85*speedFrac;
        parts.legs[0].rotation.z=gallop;parts.legs[1].rotation.z=gallop*0.92;
        parts.legs[2].rotation.z=-gallop;parts.legs[3].rotation.z=-gallop*0.92;
      }
      if(parts.body)parts.body.position.y=0.72+Math.sin(e.gait*2)*0.035*speedFrac;
      if(parts.head){
        parts.head.position.y=0.85+Math.sin(e.gait*2+0.7)*0.05*speedFrac-(e.attackT>0?Math.sin(atk*Math.PI)*0.16:0);
        parts.head.position.x=0.85+(e.attackT>0?Math.sin(atk*Math.PI)*0.3:0);
      }
      if(parts.jaw)parts.jaw.rotation.z=e.attackT>0?-Math.sin(atk*Math.PI)*0.75:(-0.1-Math.max(0,Math.sin(e.t*2.6+e.phase))*0.22*speedFrac);
      if(parts.tail){parts.tail.rotation.x=Math.sin(e.t*3.4+e.phase)*0.45;parts.tail.rotation.z=1.15+Math.sin(e.gait)*0.14*speedFrac;}
    }else{
      var swing=Math.sin(e.gait)*0.8*speedFrac;
      var idle=Math.sin(e.t*1.8+e.phase)*0.05;
      if(parts.legL){parts.legL.rotation.x=swing;parts.legR.rotation.x=-swing;}
      if(parts.torso){
        parts.torso.rotation.x=BL.damp(parts.torso.rotation.x,0.06+speedFrac*0.17+(e.attackT>0?Math.sin(atk*Math.PI)*0.22:0),8,dt);
        parts.torso.rotation.y=Math.sin(e.gait)*0.1*speedFrac;
        parts.torso.position.y=1.32+Math.abs(Math.cos(e.gait))*0.045*speedFrac;
      }
      if(parts.head){
        parts.head.rotation.y=-Math.sin(e.gait)*0.07*speedFrac+Math.sin(e.t*0.9+e.phase)*0.08;
        parts.head.rotation.z=Math.sin(e.t*1.3+e.phase)*(e.melee?0.09:0.03);
        parts.head.position.y=2.12+Math.abs(Math.cos(e.gait))*0.04*speedFrac;
      }
      if(e.melee){
        if(parts.armL)parts.armL.rotation.x=BL.damp(parts.armL.rotation.x,-swing-0.25+idle,10,dt);
        if(parts.armR){
          var armTarget=e.attackT>0?atkSwing*1.9-0.5:swing-0.85+Math.sin(e.t*2.7+e.phase)*0.16;
          parts.armR.rotation.x=BL.damp(parts.armR.rotation.x,armTarget,e.attackT>0?16:9,dt);
          parts.armR.rotation.z=e.attackT>0?Math.sin(atk*Math.PI)*0.5:0.12;
        }
      }else{
        if(parts.armR)parts.armR.rotation.x=BL.damp(parts.armR.rotation.x,-1.25+e.aimKick*0.35,12,dt);
        if(parts.armL)parts.armL.rotation.x=BL.damp(parts.armL.rotation.x,-1.05+e.aimKick*0.2,12,dt);
      }
      if(e.leapT<=0)e.group.position.y=Math.abs(Math.sin(e.gait))*0.065*speedFrac;
    }
    /* pasek HP spływa płynnie */
    e.displayFrac=BL.damp(e.displayFrac,Math.max(0,e.hp/e.maxHp),7,dt);
    e.hpFg.scale.x=1.42*e.displayFrac;
    e.hpFg.material.color.setHex(e.slagT>0?0xe04dff:(e.type==="boss"?0xff2438:0xff4757));
  }
};
BL.updateNPCs=function(dt){
  var pp=BL.G.player.pos;
  BL.G.npcs.forEach(function(n){
    n.t+=dt;
    var parts=n.group.userData.parts||{};
    var gesture=Math.max(0,Math.sin(n.t*0.45+n.x))*Math.sin(n.t*2.1)*0.5;
    if(parts.armL)parts.armL.rotation.x=Math.sin(n.t*1.6)*0.22;
    if(parts.armR)parts.armR.rotation.x=-Math.sin(n.t*1.6)*0.22-gesture;
    if(parts.torso){
      parts.torso.position.y=1.32+Math.sin(n.t*1.9)*0.018; /* oddech */
      parts.torso.rotation.y=Math.sin(n.t*0.6+n.z)*0.07;
    }
    if(parts.head&&n.id!=="clank"){
      parts.head.rotation.y=Math.sin(n.t*0.7+n.x)*0.22;
      parts.head.rotation.z=Math.sin(n.t*1.1)*0.035;
    }
    if(parts.wheel)parts.wheel.rotation.x+=dt*1.4;
    n.group.position.y=n.id==="clank"
      ?Math.abs(Math.sin(n.t*2.6))*0.05
      :Math.sin(n.t*1.9)*0.012;
    n.group.rotation.z=n.id==="clank"?Math.sin(n.t*2.6)*0.03:0;
    n.excl.position.y=3.65+Math.sin(n.t*3.2)*0.12;
    n.excl.material.rotation=Math.sin(n.t*2.4)*0.16;
    var dx=pp.x-n.x,dz=pp.z-n.z;
    var targetRy=(dx*dx+dz*dz<64)?Math.atan2(dx,dz):n.baseRy+Math.sin(n.t*0.45)*0.4;
    n.group.rotation.y=BL.dampAngle(n.group.rotation.y,targetRy,3.6,dt);
  });
};
})();
