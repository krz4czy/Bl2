/* PANDORIUM — główna pętla, walka, interakcje, umiejętności, start gry */
(function(){
"use strict";var BL=window.BL;
var G=BL.G,P=G.player;
var raycaster=new THREE.Raycaster();
var turret=null,ambientT=8,compassBuilt=false;

BL.gainXP=function(amount){
  P.xp+=amount;
  while(P.xp>=P.xpNext){
    P.xp-=P.xpNext;P.level++;P.xpNext=Math.round(P.xpNext*1.45);
    P.maxHp+=14;P.maxShield+=8;P.hp=P.maxHp;P.shield=P.maxShield;
    BL.toast("POZIOM "+P.level+"!\n+zdrowie +tarcza");
    BL.Audio.levelup();
    BL.spawnParticles(P.pos.clone(),0xffcf3f,36,6,1.1,0.12,4);
    BL.refreshShop();
  }
  BL.updateHUD();
};
BL.damagePlayer=function(amount,source){
  if(G.dead||!G.started)return;
  var remaining=amount;
  if(P.shield>0){
    var absorbed=Math.min(P.shield,remaining);
    P.shield-=absorbed;remaining-=absorbed;
  }
  P.hp-=remaining;
  P.shieldDelay=4.5;
  BL.Audio.hurt();
  var f=BL.$("dmgFlash");f.style.opacity=0.85;setTimeout(function(){f.style.opacity=0;},130);
  BL.updateHUD();
  if(P.hp<=0)die(source);
};
function die(source){
  G.dead=true;G.firing=false;
  var fee=Math.round(P.money*0.07);
  P.money-=fee;
  BL.$("deathText").textContent="Zabił cię: "+(source||"Pandora")+". Hyperion pobrał $ "+BL.fmt(fee)+" za rekonstrukcję.";
  BL.$("deathScreen").classList.remove("hidden");
  BL.Audio.explosion();
  if(BL.autosave)BL.autosave();
  if(document.exitPointerLock)document.exitPointerLock();
}
BL.$("btnRespawn").addEventListener("click",function(){
  G.dead=false;P.hp=P.maxHp;P.shield=P.maxShield;
  P.pos.set(0,1.7,16);P.yaw=0;P.pitch=0;if(BL.syncLook)BL.syncLook();
  BL.$("deathScreen").classList.add("hidden");
  BL.toast("ODRODZONY W PYŁOWIE");
  BL.updateHUD();
  if(BL.autosave)BL.autosave();
});

BL.switchWeapon=function(i){
  if(!G.weapons[i]||i===G.slot)return;
  G.slot=i;G.reloadT=0;G.fireCd=Math.max(G.fireCd,0.22);
  BL.Audio.blip();BL.refreshViewmodel();BL.updateHUD();
};
BL.startReload=function(){
  var w=BL.weapon();if(!w||G.reloadT>0||w.magAmmo>=w.mag)return;
  if(G.ammo[w.type]<=0){BL.toast("BRAK AMUNICJI — kup u Marcela / automatu");BL.Audio.empty();return;}
  G.reloadT=w.reload;BL.Audio.reload();
};
function finishReload(){
  var w=BL.weapon();if(!w)return;
  var need=w.mag-w.magAmmo,take=Math.min(need,G.ammo[w.type]);
  w.magAmmo+=take;G.ammo[w.type]-=take;BL.updateHUD();
}

BL.damageEnemy=function(e,amount,opts){
  opts=opts||{};
  if(e.dead)return;
  var mult=1;
  if(e.slagT>0&&opts.element!=="slag")mult*=2;
  if(opts.crit)mult*=opts.critMult||1.6;
  var total=amount*mult;
  e.hp-=total;e.flashT=0.09;
  e.group.traverse(function(o){
    if(o.isMesh&&o.material&&o.material.emissive){
      if(o.userData._em==null)o.userData._em=o.material.emissiveIntensity;
      o.material.emissive=new THREE.Color(0xffffff);o.material.emissiveIntensity=0.55;
    }
  });
  var pos=new THREE.Vector3(e.x,(e.headY||1.4)*0.85,e.z);
  var col=opts.element&&opts.element!=="none"?BL.ELEMENTS[opts.element].color:(opts.crit?"#ff4757":"#ffffff");
  if(!opts.dot||Math.random()<0.6)BL.damageNumber(pos,total,{crit:opts.crit,color:col,big:total>120});
  if(e.type==="boss")BL.updateBossBar(e.hp/e.maxHp);
  if(e.hp<=0)killEnemy(e);
};
function killEnemy(e){
  e.dead=true;
  G.counters.kills++;
  if(e.type==="skag"||e.type==="boss")G.counters.skagKills++;
  if(e.type==="psycho"||e.type==="marauder"||e.type==="badass")G.counters.banditKills++;
  var pos=new THREE.Vector3(e.x,1,e.z);
  BL.spawnParticles(pos,e.type==="boss"?0xe04dff:0xff4757,e.type==="boss"?70:24,e.type==="boss"?10:6,0.9,0.13);
  BL.spawnParticles(pos,0xffcf3f,14,5,0.7,0.1);
  BL.Audio.tone(180,0.25,"sawtooth",0.2,-120);
  BL.gainXP(e.xp);
  var T=BL.ENEMY_TYPES[e.type];
  BL.dropLoot("money",pos,BL.irand(T.money[0],T.money[1])*Math.max(1,Math.round(e.level*0.7)));
  var luck=e.type==="boss"?0.5:e.type==="badass"?0.18:0.02;
  if(Math.random()<(e.type==="boss"||e.type==="badass"?1:0.45))
    BL.dropLoot("weapon",pos,BL.generateWeapon({level:e.level,luck:luck}));
  if(Math.random()<0.3)BL.dropLoot(Math.random()<0.5?"ammo":"health",pos,null);
  if(e.type==="boss"){
    G.counters.bossKills++;
    BL.updateBossBar(0);BL.shake(1);BL.Audio.explosion();
    BL.lootFountain(pos,e.level+1,0.25,9);
    BL.toast("GRYZAK NIE ŻYJE!");
    BL.missionEvent("bossKill",e);
  }else if(e.type==="badass"){
    BL.toast("BADASS ZABITY! +"+e.xp+" XP");
    BL.lootFountain(pos,e.level,0.12,4);
  }
  BL.scene.remove(e.group);
  var idx=G.enemies.indexOf(e);if(idx>=0)G.enemies.splice(idx,1);
  BL.missionEvent("kill",e);
  BL.updateHUD();
}

BL.explodeAt=function(pos,radius,dmg,element,fromPlayer){
  BL.Audio.explosion();BL.shake(0.45);
  var col=new THREE.Color(BL.ELEMENTS[element||"explosive"].color).getHex();
  BL.spawnParticles(pos,col,42,11,0.85,0.16);
  BL.spawnParticles(pos,0x333344,20,6,1.1,0.2,3);
  var flash=new THREE.PointLight(col,3,18);flash.position.copy(pos);BL.scene.add(flash);
  setTimeout(function(){BL.scene.remove(flash);},140);
  var sphere=new THREE.Mesh(new THREE.SphereGeometry(radius*0.55,16,12),
    new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.5,depthWrite:false}));
  sphere.position.copy(pos);BL.scene.add(sphere);
  var t0=performance.now();
  (function grow(){
    var t=(performance.now()-t0)/280;
    if(t>=1){BL.scene.remove(sphere);return;}
    sphere.scale.setScalar(0.4+t*1.7);sphere.material.opacity=0.5*(1-t);
    requestAnimationFrame(grow);
  })();
  G.enemies.slice().forEach(function(e){
    var d=Math.hypot(e.x-pos.x,e.z-pos.z);
    if(d<radius)BL.damageEnemy(e,dmg*(1-d/radius*0.55),{element:element||"explosive"});
  });
  G.barrels.slice().forEach(function(b){
    if(!b.dead&&Math.hypot(b.x-pos.x,b.z-pos.z)<radius&&Math.hypot(b.x-pos.x,b.z-pos.z)>0.4)
      setTimeout(function(){explodeBarrel(b);},BL.rand(90,260));
  });
  var pd=Math.hypot(P.pos.x-pos.x,P.pos.z-pos.z);
  if(pd<radius*0.75)BL.damagePlayer(dmg*0.32*(fromPlayer?0.6:1),"wybuch");
};
function explodeBarrel(b){
  if(b.dead)return;b.dead=true;
  BL.scene.remove(b.group);
  var idx=G.barrels.indexOf(b);if(idx>=0)G.barrels.splice(idx,1);
  var ci=G.colliders.findIndex(function(c){return Math.abs(c.x-b.x)<0.01&&Math.abs(c.z-b.z)<0.01;});
  if(ci>=0)G.colliders.splice(ci,1);
  BL.explodeAt(new THREE.Vector3(b.x,0.8,b.z),6.5,95,b.element,true);
  if(b.element==="shock")BL.toast("⚡ Beczka wstrząsowa!");
  if(b.element==="corrosive")BL.toast("☣ Beczka żrąca!");
}

function shootOnce(){
  var w=BL.weapon();if(!w)return;
  if(w.magAmmo<=0){BL.Audio.empty();BL.startReload();G.fireCd=0.3;return;}
  w.magAmmo--;
  G.fireCd=1/(w.rate*(P.skillActive>0&&G.cls==="gunzerker"?1.7:1));
  BL.Audio.shoot(w.type);BL.muzzleFlash();
  G.recoil=Math.min(0.09,G.recoil+(w.type==="shotgun"||w.type==="sniper"||w.type==="launcher"?0.055:0.016));
  BL.shake(w.type==="shotgun"||w.type==="launcher"?0.28:0.07);
  var dir=new THREE.Vector3();BL.camera.getWorldDirection(dir);
  if(w.type==="launcher"){
    spawnProjectile({pos:BL.muzzleWorldPos(),vel:dir.clone().multiplyScalar(30),kind:"rocket",dmg:w.dmg,element:w.element==="none"?"explosive":w.element,radius:6,color:0xff9a1f,gravity:2});
    BL.updateHUD();return;
  }
  // cele: wrogowie + beczki
  var targets=[];
  G.enemies.forEach(function(e){e.group.traverse(function(o){if(o.isMesh)targets.push(o);});});
  G.barrels.forEach(function(b){targets.push(b.mesh);});
  var spreadBase=(100-w.acc)/100*0.055*(G.ads?0.32:1)*(w.type==="shotgun"?2.6:1);
  if(w.manufacturer==="orbital"&&G.firing)spreadBase*=0.55;
  var anyHit=false,anyCrit=false;
  for(var p=0;p<w.pellets;p++){
    var d=dir.clone();
    d.x+=BL.rand(-spreadBase,spreadBase);d.y+=BL.rand(-spreadBase,spreadBase);d.z+=BL.rand(-spreadBase,spreadBase);
    d.normalize();
    raycaster.set(BL.camera.position,d);raycaster.far=160;
    var hits=raycaster.intersectObjects(targets,false);
    var end=BL.camera.position.clone().addScaledVector(d,90);
    if(hits.length){
      var hit=hits[0];end=hit.point;
      if(hit.object.userData.barrel){
        var b=hit.object.userData.barrel;b.hp-=w.dmg;
        BL.spawnParticles(hit.point,0xffcf3f,6,4,0.4,0.07);
        if(b.hp<=0)explodeBarrel(b);
        anyHit=true;
      }else if(hit.object.userData.enemy){
        var e=hit.object.userData.enemy;
        var crit=!!hit.object.userData.crit;
        var falloff=w.type==="shotgun"?BL.clamp(1.25-hit.distance/34,0.25,1.15):1;
        BL.damageEnemy(e,w.dmg*falloff*BL.rand(0.9,1.1),{crit:crit,critMult:w.crit,element:w.element});
        anyHit=true;if(crit)anyCrit=true;
        BL.spawnParticles(hit.point,crit?0xff2438:0xff8a5a,crit?10:6,4.5,0.45,0.08);
        if(w.element!=="none"&&Math.random()*100<w.elemChance&&!e.dead){
          if(w.element==="slag"){e.slagT=6;BL.damageNumber(new THREE.Vector3(e.x,e.headY+0.4,e.z),0,{color:"#e04dff"});}
          else if(w.element==="explosive"){BL.explodeAt(hit.point,3.4,w.elemDmg*1.6,"explosive",true);}
          else e.dot={element:w.element,dps:w.elemDmg,t:4,tick:0.5};
        }
      }
    }
    tracer(BL.muzzleWorldPos(),end,w.element);
  }
  if(anyHit){BL.hitmarker(anyCrit);BL.Audio.hit(anyCrit);}
  BL.updateHUD();
}
function tracer(from,to,element){
  var col=new THREE.Color(BL.ELEMENTS[element||"none"].color).getHex();
  if(element==="none"||!element)col=0xffe9a8;
  var geo=new THREE.BufferGeometry().setFromPoints([from,to]);
  var line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:col,transparent:true,opacity:0.85}));
  BL.scene.add(line);
  setTimeout(function(){BL.scene.remove(line);geo.dispose();},55);
}
function spawnProjectile(o){
  var mesh;
  if(o.kind==="rocket"){
    mesh=new THREE.Group();
    var body=BL.cyl(0.09,0.09,0.5,0xe8432d,0,0,0,9);body.rotation.x=Math.PI/2;mesh.add(body);
    mesh.add(BL.cone(0.1,0.24,0xffcf3f,0,0,0.36,9)).children;
    mesh.children[1].rotation.x=Math.PI/2;
  }else if(o.kind==="grenade"){
    mesh=BL.sph(0.17,0x3a6b2e,0,0,0);
  }else{
    mesh=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),new THREE.MeshBasicMaterial({color:o.color||0xff6a4a}));
  }
  mesh.position.copy(o.pos);BL.scene.add(mesh);
  G.projectiles.push({mesh:mesh,vel:o.vel,kind:o.kind,dmg:o.dmg,element:o.element,radius:o.radius||5,
    gravity:o.gravity||0,life:o.life||4,fromPlayer:o.fromPlayer!==false,fuse:o.fuse||0});
}
BL.enemyShoot=function(e){
  var from=new THREE.Vector3(e.x,1.5,e.z);
  var target=P.pos.clone();target.y-=0.15;
  target.x+=BL.rand(-0.7,0.7);target.z+=BL.rand(-0.7,0.7);
  var vel=target.sub(from).normalize().multiplyScalar(26);
  e.aimKick=1;
  spawnProjectile({pos:from,vel:vel,kind:"bullet",dmg:e.dmg*BL.rand(0.8,1.25),element:"none",fromPlayer:false,life:3,color:0xff6a4a});
  BL.Audio.tone(240,0.09,"square",0.07,-120);
};
BL.throwGrenade=function(){
  if(P.grenades<=0||G.paused||G.dead){if(P.grenades<=0)BL.toast("BRAK GRANATÓW");return;}
  P.grenades--;BL.updateHUD();
  var dir=new THREE.Vector3();BL.camera.getWorldDirection(dir);
  spawnProjectile({pos:P.pos.clone().add(new THREE.Vector3(0,-0.1,0)),
    vel:dir.multiplyScalar(19).add(new THREE.Vector3(0,4.5,0)),
    kind:"grenade",dmg:130*Math.pow(1.18,P.level-1),element:"explosive",radius:7,gravity:17,fuse:1.5});
};
BL.useSkill=function(){
  if(P.skillCd>0||G.paused||G.dead)return;
  if(G.cls==="commando"){
    P.skillCd=24;
    if(turret)BL.scene.remove(turret.group);
    var fwd=new THREE.Vector3(-Math.sin(P.yaw),0,-Math.cos(P.yaw));
    var pos=P.pos.clone().addScaledVector(fwd,2.4);pos.y=0;
    var g=new THREE.Group();
    g.add(BL.cyl(0.5,0.65,0.5,0x3a6b4f,0,0.25,0,10));
    var head=BL.box(0.62,0.42,0.62,0x2e5741,0,0.85,0);g.add(head);
    [-0.18,0.18].forEach(function(off){
      var barrel=BL.cyl(0.045,0.045,0.85,0x22222e,off,0.9,0.6,8);barrel.rotation.x=Math.PI/2;g.add(barrel);
    });
    var eye=BL.sph(0.1,0xff2438,0,0.95,0.33);eye.material=BL.toon(0xff2438,{emissive:0xaa0011});g.add(eye);
    [[-0.45,0.3],[0.45,0.3],[0,-0.5]].forEach(function(p){
      var leg=BL.cyl(0.05,0.05,0.7,0x22222e,p[0],0.2,p[1],6);leg.rotation.z=p[0]*0.7;g.add(leg);
    });
    g.position.copy(pos);BL.scene.add(g);
    turret={group:g,head:head,x:pos.x,z:pos.z,t:18,cd:0};
    BL.toast("WIEŻYCZKA ROZSTAWIONA!");
    BL.Audio.quest();
  }else if(G.cls==="siren"){
    P.skillCd=18;
    BL.toast("NOVA ŻYWIOŁÓW!");
    BL.explodeAt(P.pos.clone(),11,110*Math.pow(1.2,P.level-1),"slag",true);
    G.enemies.slice().forEach(function(e){
      if(Math.hypot(e.x-P.pos.x,e.z-P.pos.z)<12){e.slagT=7;e.dot={element:"fire",dps:26*P.level,t:4,tick:0.5};}
    });
  }else{
    P.skillCd=26;P.skillActive=9;
    BL.toast("SZAŁ OGNI! +szybkostrzelność, regeneracja");
    BL.Audio.levelup();
  }
  BL.updateHUD();
};
function updateTurret(dt){
  if(!turret)return;
  turret.t-=dt;turret.cd-=dt;
  if(turret.t<=0){BL.spawnParticles(new THREE.Vector3(turret.x,0.8,turret.z),0x3a6b4f,18,5,0.7,0.1);BL.scene.remove(turret.group);turret=null;return;}
  var best=null,bd=1e12;
  G.enemies.forEach(function(e){var d=BL.dist2(turret.x,turret.z,e.x,e.z);if(d<bd){bd=d;best=e;}});
  if(best&&bd<40*40){
    turret.group.rotation.y=BL.dampAngle(turret.group.rotation.y,Math.atan2(best.x-turret.x,best.z-turret.z),9,dt);
    if(turret.cd<=0){
      turret.cd=0.16;
      var from=new THREE.Vector3(turret.x,0.95,turret.z);
      var to=new THREE.Vector3(best.x,best.headY*0.75,best.z);
      tracer(from,to,"shock");
      BL.Audio.tone(900,0.05,"square",0.05,-400);
      BL.damageEnemy(best,(7+3.2*P.level)*BL.rand(0.85,1.15),{element:"shock"});
    }
  }
}
function updateProjectiles(dt){
  for(var i=G.projectiles.length-1;i>=0;i--){
    var pr=G.projectiles[i];
    pr.life-=dt;
    if(pr.fuse>0)pr.fuse-=dt;
    pr.vel.y-=pr.gravity*dt;
    pr.mesh.position.addScaledVector(pr.vel,dt);
    if(pr.kind==="grenade"){pr.mesh.rotation.x+=dt*9;pr.mesh.rotation.z+=dt*6;}
    if(pr.kind==="rocket"){
      pr.mesh.lookAt(pr.mesh.position.clone().add(pr.vel));
      BL.spawnParticles(pr.mesh.position.clone(),0xff9a1f,1,0.6,0.35,0.09,0);
    }
    var pos=pr.mesh.position,dead=false;
    if(pr.kind==="grenade"&&pos.y<0.2){pos.y=0.2;pr.vel.y*=-0.45;pr.vel.x*=0.7;pr.vel.z*=0.7;}
    if(pr.kind==="grenade"&&pr.fuse<=0){BL.explodeAt(pos.clone(),pr.radius,pr.dmg,"explosive",true);dead=true;}
    else if(pr.kind==="rocket"){
      var hitEnemy=G.enemies.some(function(e){return Math.hypot(e.x-pos.x,e.z-pos.z)<1.1*e.scale&&pos.y<2.4*e.scale;});
      if(pos.y<0.15||hitEnemy||pr.life<=0){BL.explodeAt(pos.clone(),pr.radius,pr.dmg,pr.element,true);dead=true;}
    }else if(pr.kind==="bullet"){
      if(Math.hypot(P.pos.x-pos.x,P.pos.z-pos.z)<0.75&&Math.abs(P.pos.y-pos.y)<1.1){
        BL.damagePlayer(pr.dmg,"bandyta");dead=true;
      }else if(pos.y<0.05||pr.life<=0)dead=true;
    }
    if(dead||pr.life<=-1){BL.scene.remove(pr.mesh);G.projectiles.splice(i,1);}
  }
}

/* ---------- interakcje ---------- */
function scanInteract(){
  var best=null,bd=4.6*4.6;
  G.npcs.forEach(function(n){
    var d=BL.dist2(P.pos.x,P.pos.z,n.x,n.z);
    if(d<bd){bd=d;best={kind:"npc",npc:n,label:"E — Rozmawiaj: "+n.name};}
  });
  if(BL.vendingPos){
    var dv=BL.dist2(P.pos.x,P.pos.z,BL.vendingPos.x,BL.vendingPos.z);
    if(dv<bd){bd=dv;best={kind:"vending",label:"E — Automat AMMO-O-MAT"};}
  }
  G.chests.forEach(function(c){
    if(c.opened)return;
    var d=BL.dist2(P.pos.x,P.pos.z,c.x,c.z);
    if(d<bd){bd=d;best={kind:"chest",chest:c,label:"E — Otwórz skrzynię"+(c.rare?" (RZADKA!)":"")};}
  });
  BL.crystals.forEach(function(c){
    if(c.taken)return;
    var d=BL.dist2(P.pos.x,P.pos.z,c.x,c.z);
    if(d<bd){bd=d;best={kind:"crystal",crystal:c,label:"E — Zbierz eridium ◆"};}
  });
  G.loots.forEach(function(l){
    if(l.kind!=="weapon")return;
    var d=BL.dist2(P.pos.x,P.pos.z,l.group.position.x,l.group.position.z);
    if(d<bd){bd=d;best={kind:"lootWeapon",loot:l,label:"E — Podnieś: "+l.data.name+" ("+BL.RARITY[l.data.rarity].name+")"};}
  });
  G.interactTarget=best;
  var prompt=BL.$("interactPrompt");
  if(best&&!G.panelOpen){prompt.textContent=best.label;prompt.classList.remove("hidden");}
  else prompt.classList.add("hidden");
}
BL.tryInteract=function(){
  var t=G.interactTarget;if(!t||G.panelOpen||G.dead)return;
  BL.Audio.init();
  if(t.kind==="npc")BL.openDialogue(t.npc);
  else if(t.kind==="vending")BL.openShop("AMMO-O-MAT");
  else if(t.kind==="chest"){
    var c=t.chest;c.opened=true;c.openT=0;G.counters.chests++;
    BL.Audio.quest();
    BL.lootFountain(new THREE.Vector3(c.x,0,c.z),P.level+(c.rare?1:0),c.rare?0.22:0.05,c.rare?8:5);
    BL.toast(c.rare?"RZADKA SKRZYNIA!":"SKRZYNIA OTWARTA!");
    BL.missionEvent("chest",c);
  }
  else if(t.kind==="crystal"){
    var cr=t.crystal;cr.taken=true;BL.scene.remove(cr.group);
    G.counters.crystals++;P.eridium+=BL.irand(2,5);
    BL.Audio.cash();BL.toast("◆ ERIDIUM ZEBRANE ("+G.counters.crystals+")");
    BL.missionEvent("collect",cr);
    BL.updateHUD();
  }
  else if(t.kind==="lootWeapon"){
    var idx=G.loots.indexOf(t.loot);
    if(idx>=0){BL.scene.remove(t.loot.group);G.loots.splice(idx,1);}
    BL.G.backpack.push(t.loot.data);
    BL.Audio.pickup();
    BL.toast("PODNIESIONO: "+t.loot.data.name+"\n(I — plecak, wyposaż)");
    BL.updateHUD();
  }
};
function updateChests(dt){
  G.chests.forEach(function(c){
    if(!c.opened||c.openT==null||c.openT>=1)return;
    c.openT=Math.min(1,c.openT+dt*1.5);
    var t=c.openT,ease=1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2); /* lekki overshoot */
    c.lid.rotation.x=-1.15*ease;
    c.lid.position.z=-0.1-0.45*ease;
    c.lid.position.y=1.05+0.2*ease;
  });
}
function updateLoots(dt){
  for(var i=G.loots.length-1;i>=0;i--){
    var l=G.loots[i];l.t+=dt;
    if(!l.settled){
      l.vy-=13*dt;
      l.group.position.x+=l.vx*dt;
      l.group.position.z+=l.vz*dt;
      l.group.position.y+=l.vy*dt;
      if(l.group.position.y<=l.baseY&&l.vy<0){
        l.group.position.y=l.baseY;
        if(Math.abs(l.vy)>1.6){l.vy*=-0.42;l.vx*=0.55;l.vz*=0.55;}
        else{l.settled=true;l.vy=0;}
      }
      l.group.rotation.y+=dt*l.spin;
    }else{
      l.group.position.y=l.baseY+Math.sin(l.t*3.2)*0.13;
      l.group.rotation.y+=dt*1.5;
    }
    if(l.beam)l.beam.material.opacity=0.42+Math.sin(l.t*4.4)*0.16;
    if(l.kind==="weapon")continue;
    var d=Math.hypot(P.pos.x-l.group.position.x,P.pos.z-l.group.position.z);
    if(d<2.1&&!G.dead){
      if(l.kind==="money"){P.money+=l.data;BL.Audio.cash();BL.subtitle("+$ "+BL.fmt(l.data),1400);}
      else if(l.kind==="eridium"){P.eridium+=l.data;BL.Audio.cash();BL.subtitle("◆ +"+l.data+" eridium",1600);}
      else if(l.kind==="health"){P.hp=Math.min(P.maxHp,P.hp+P.maxHp*0.45);BL.Audio.pickup();BL.subtitle("+ ZDROWIE",1400);}
      else if(l.kind==="ammo"){
        Object.keys(G.ammo).forEach(function(k){G.ammo[k]+=BL.WTYPES[k].mag*2;});
        BL.Audio.pickup();BL.subtitle("+ AMUNICJA",1400);
      }
      else if(l.kind==="grenade"){P.grenades+=2;BL.Audio.pickup();BL.subtitle("+2 GRANATY",1400);}
      BL.scene.remove(l.group);G.loots.splice(i,1);BL.updateHUD();
    }
  }
}

/* ---------- kompas ---------- */
function updateCompass(){
  var strip=BL.$("compassStrip");
  if(!compassBuilt){
    var dirs=["N","NE","E","SE","S","SW","W","NW"];
    var html="";
    for(var r=0;r<3;r++)dirs.forEach(function(d){html+='<span style="display:inline-block;width:85px;text-align:center">'+d+"</span>";});
    strip.innerHTML=html;compassBuilt=true;
  }
  var heading=((-P.yaw)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
  var frac=heading/(Math.PI*2);
  var w=BL.$("compass").clientWidth;
  strip.style.transform="translateX("+(w/2-frac*680-680)+"px)";
}

/* ---------- start ---------- */
function setupClass(cls){
  G.cls=cls;
  if(cls==="commando"){P.maxHp=130;P.maxShield=85;P.speed=7.2;P.regen=0;}
  if(cls==="siren"){P.maxHp=110;P.maxShield=70;P.speed=8.1;P.regen=1.2;}
  if(cls==="gunzerker"){P.maxHp=175;P.maxShield=55;P.speed=6.8;P.regen=2.2;}
  P.hp=P.maxHp;P.shield=P.maxShield;
}
function startGame(continuing){
  BL.Audio.init();
  var save=continuing?BL.peekSave():null;
  if(save)G.cls=save.cls;
  setupClass(G.cls);
  if(save&&BL.applySave(save)){
    BL.refreshViewmodel();
    BL.$("startScreen").style.display="none";
    BL.$("hud").classList.remove("hidden");
    G.started=true;
    if(!BL.shopStock||!BL.shopStock.length)BL.refreshShop();
    BL.updateHUD();
    BL.toast("WCZYTANO ZAPIS!\nPoziom "+P.level+" — powodzenia, Vault Hunterze");
    BL.startMissionStep();
    BL.restoreStepProgress(save);
    BL.saveGame();
  }else{
    if(continuing)BL.toast("ZAPIS USZKODZONY — start od nowa");
    BL.clearSave();
    G.weapons[0]=BL.generateWeapon({type:"pistol",rarity:"uncommon",level:1,seed:2137});
    G.weapons[1]=BL.generateWeapon({type:"smg",rarity:"common",level:1,seed:420});
    G.slot=0;
    BL.refreshViewmodel();
    BL.$("startScreen").style.display="none";
    BL.$("hud").classList.remove("hidden");
    G.started=true;
    BL.updateHUD();
    BL.toast("WITAJ W PYŁOWIE!\nPorozmawiaj z CLANKIEM ◆");
    BL.subtitle("CLANK: HEJ! Tutaj, Vault Hunterze! Żółty diament pokazuje cel!",5200);
    BL.startMissionStep();
    BL.saveGame();
  }
  // dzikie skagi w okolicy
  BL.spawnPack("skag",3,-30,-20);
  BL.spawnPack("psycho",2,30,-34);
}
document.querySelectorAll(".classCard").forEach(function(card){
  card.addEventListener("click",function(){
    document.querySelectorAll(".classCard").forEach(function(c){c.classList.remove("selected");});
    card.classList.add("selected");G.cls=card.getAttribute("data-cls");
    BL.Audio.init();BL.Audio.blip();
  });
});
var newGameArmed=false;
BL.$("btnStart").addEventListener("click",function(){
  if(BL.hasSave()&&!newGameArmed){
    newGameArmed=true;
    var b=BL.$("btnStart");
    b.textContent="⚠ NA PEWNO? SKASUJE ZAPIS";
    b.classList.add("confirmDanger");
    BL.Audio.init();BL.Audio.empty();
    setTimeout(function(){
      if(newGameArmed){newGameArmed=false;BL.refreshSaveUI();}
    },3500);
    return;
  }
  newGameArmed=false;
  startGame(false);
});
BL.$("btnContinue").addEventListener("click",function(){startGame(true);});
BL.$("btnDeleteSave").addEventListener("click",function(){
  BL.clearSave();newGameArmed=false;
  BL.Audio.init();BL.Audio.blip();
});

function checkRotate(){
  var portrait=window.innerHeight>window.innerWidth;
  BL.$("rotateHint").classList.toggle("hidden",!(portrait&&G.started&&!G.panelOpen));
}
window.addEventListener("resize",checkRotate);

/* ---------- inicjalizacja + pętla ---------- */
BL.initWorld();
BL.spawnNPCs();
BL.initPlayer();
BL.initMarker();
BL.refreshShop();
BL.updateHUD();
checkRotate();

var last=performance.now();
function loop(now){
  requestAnimationFrame(loop);
  var dt=Math.min(0.066,(now-last)/1000);last=now;
  try{
    G.time+=dt;
    BL.animProps.forEach(function(a){a.fn(G.time,dt);});
    if(G.started&&!G.paused&&!G.dead){
      BL.updatePlayer(dt);
      BL.updateEnemies(dt);
      BL.updateNPCs(dt);
      updateTurret(dt);
      updateProjectiles(dt);
      updateLoots(dt);
      updateChests(dt);
      scanInteract();
      // strzelanie
      G.fireCd-=dt;
      if(G.reloadT>0){G.reloadT-=dt;if(G.reloadT<=0)finishReload();}
      var w=BL.weapon();
      if(G.firing&&w&&G.reloadT<=0&&G.fireCd<=0){
        shootOnce();
        var auto=w.type==="smg"||w.type==="ar"||(w.manufacturer==="rustworks");
        if(!auto)G.firing=false;
      }
      // ambientowe spawny z dala od gracza
      ambientT-=dt;
      if(ambientT<=0){
        ambientT=14;
        if(G.enemies.length<9){
          var a=BL.rand(0,6.28),r=BL.rand(38,55);
          var ex=BL.clamp(P.pos.x+Math.cos(a)*r,-100,100),ez=BL.clamp(P.pos.z+Math.sin(a)*r,-120,60);
          if(Math.hypot(ex,ez-6)>26)BL.spawnEnemy(BL.pick(["skag","skag","psycho","marauder"]),ex,ez,P.level);
        }
      }
      updateCompass();
    }else if(!G.started){
      // kamera menu: powolny obrót nad Pyłowem
      var t=G.time*0.07;
      BL.camera.position.set(Math.sin(t)*24,7.5+Math.sin(G.time*0.3)*1.2,16+Math.cos(t)*10);
      BL.camera.lookAt(0,2.2,-14);
      BL.updateNPCs(dt);
    }
    BL.updateParticles(dt);
    if(BL.updateSun)BL.updateSun();
    BL.updateMarker(G.time);
    BL.renderer.render(BL.scene,BL.camera);
  }catch(err){
    var b=BL.$("errBox");b.classList.remove("hidden");b.textContent="Błąd gry: "+err.message;
    console.error(err);
  }
}
requestAnimationFrame(loop);
})();
