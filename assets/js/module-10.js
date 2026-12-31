/* PANDORIUM — zapis postępu w localStorage (auto-zapis co 5 s + przy zamknięciu) */
(function(){
"use strict";var BL=window.BL;
var KEY="pandorium-save-v1";
var CLS_NAMES={commando:"KOMANDOS",siren:"SYRENA",gunzerker:"GUNZERKER"};

function num(v,def){v=parseFloat(v);return isFinite(v)?v:def;}
function validWeapon(w){
  return w&&BL.WTYPES[w.type]&&BL.MANUFACTURERS[w.manufacturer]&&BL.RARITY[w.rarity]&&BL.ELEMENTS[w.element]&&w.parts;
}
BL.hasSave=function(){
  try{return !!localStorage.getItem(KEY);}catch(e){return false;}
};
BL.peekSave=function(){
  try{
    var raw=localStorage.getItem(KEY);
    if(!raw)return null;
    var d=JSON.parse(raw);
    return (d&&d.v===1&&d.player)?d:null;
  }catch(e){return null;}
};
BL.clearSave=function(){
  try{localStorage.removeItem(KEY);}catch(e){}
  BL.refreshSaveUI();
};

BL.saveGame=function(){
  var G=BL.G,P=G.player;
  if(!G.started||!P.pos)return false;
  var step=BL.currentStep?BL.currentStep():null;
  var stepProgress=0;
  if(step&&step.counter&&BL.getStepBase)
    stepProgress=Math.max(0,(G.counters[step.counter]||0)-BL.getStepBase());
  var data={
    v:1,savedAt:Date.now(),cls:G.cls,
    player:{
      level:P.level,xp:P.xp,xpNext:P.xpNext,money:Math.round(P.money),eridium:P.eridium,
      grenades:P.grenades,maxHp:P.maxHp,maxShield:P.maxShield,
      hp:G.dead?P.maxHp:Math.max(1,Math.round(P.hp)),
      shield:Math.max(0,Math.round(P.shield)),
      x:G.dead?0:Math.round(P.pos.x*10)/10,
      z:G.dead?16:Math.round(P.pos.z*10)/10,
      yaw:G.dead?0:P.yaw,pitch:G.dead?0:P.pitch
    },
    ammo:G.ammo,weapons:G.weapons,slot:G.slot,backpack:G.backpack,
    counters:G.counters,missionIdx:G.missionIdx,missionStep:G.missionStep,
    stepProgress:stepProgress,
    bounty:(BL.currentBountyData?BL.currentBountyData():null),
    chestsOpened:G.chests.map(function(c,i){return c.opened?i:-1;}).filter(function(i){return i>=0;}),
    crystalsTaken:(BL.crystals||[]).filter(function(c){return c.taken;}).map(function(c){return c.id;}),
    shopStock:BL.shopStock||null,
    seedCounter:G.seedCounter
  };
  try{
    localStorage.setItem(KEY,JSON.stringify(data));
  }catch(e){return false;}
  var ind=BL.$("saveIndicator");
  if(ind){
    var d=new Date(data.savedAt);
    ind.textContent="💾 zapisano "+d.toLocaleTimeString("pl-PL");
  }
  return true;
};
BL.autosave=function(){return BL.saveGame();};

/* Wczytuje zapis do stanu gry. Zwraca true, gdy się udało.
   Wywoływane z main.js po setupClass(), przed startMissionStep(). */
BL.applySave=function(data){
  if(!data||!data.player)return false;
  var G=BL.G,P=G.player,sp=data.player;
  G.cls=CLS_NAMES[data.cls]?data.cls:"commando";
  P.level=Math.max(1,Math.round(num(sp.level,1)));
  P.xp=Math.max(0,num(sp.xp,0));
  P.xpNext=Math.max(10,num(sp.xpNext,100));
  P.money=Math.max(0,num(sp.money,0));
  P.eridium=Math.max(0,Math.round(num(sp.eridium,0)));
  P.grenades=Math.max(0,Math.round(num(sp.grenades,3)));
  P.maxHp=Math.max(50,num(sp.maxHp,P.maxHp));
  P.maxShield=Math.max(0,num(sp.maxShield,P.maxShield));
  P.hp=BL.clamp(num(sp.hp,P.maxHp),1,P.maxHp);
  P.shield=BL.clamp(num(sp.shield,P.maxShield),0,P.maxShield);
  P.pos.set(BL.clamp(num(sp.x,0),-118,118),1.7,BL.clamp(num(sp.z,16),-138,84));
  P.yaw=num(sp.yaw,0);P.pitch=BL.clamp(num(sp.pitch,0),-1.45,1.45);
  if(BL.syncLook)BL.syncLook();
  if(data.ammo)Object.keys(G.ammo).forEach(function(k){
    if(data.ammo[k]!=null)G.ammo[k]=Math.max(0,Math.round(num(data.ammo[k],G.ammo[k])));
  });
  G.weapons=[null,null,null,null];
  (data.weapons||[]).slice(0,4).forEach(function(w,i){if(validWeapon(w))G.weapons[i]=w;});
  if(!G.weapons.some(Boolean))
    G.weapons[0]=BL.generateWeapon({type:"pistol",rarity:"uncommon",level:P.level,seed:2137});
  G.slot=BL.clamp(Math.round(num(data.slot,0)),0,3);
  if(!G.weapons[G.slot])G.slot=G.weapons.findIndex(Boolean);
  G.backpack=(data.backpack||[]).filter(validWeapon);
  if(data.counters)Object.keys(G.counters).forEach(function(k){
    if(data.counters[k]!=null)G.counters[k]=Math.max(0,Math.round(num(data.counters[k],0)));
  });
  /* misje: kampania + ewentualne zlecenie */
  if(data.bounty&&BL.restoreBountyMission)BL.restoreBountyMission(data.bounty);
  G.missionIdx=BL.clamp(Math.round(num(data.missionIdx,0)),0,Math.max(0,BL.MISSIONS.length-1));
  var m=BL.MISSIONS[G.missionIdx];
  G.missionStep=m?BL.clamp(Math.round(num(data.missionStep,0)),0,m.steps.length-1):0;
  /* skrzynie i kryształy */
  (data.chestsOpened||[]).forEach(function(i){
    var c=G.chests[i];if(!c)return;
    c.opened=true;
    if(c.lid){c.openT=1;c.lid.rotation.x=-1.15;c.lid.position.z=-0.55;c.lid.position.y=1.25;}
  });
  (data.crystalsTaken||[]).forEach(function(id){
    var c=(BL.crystals||[]).filter(function(x){return x.id===id;})[0];
    if(c&&!c.taken){c.taken=true;BL.scene.remove(c.group);}
  });
  if(Array.isArray(data.shopStock))BL.shopStock=data.shopStock.filter(validWeapon);
  if(data.seedCounter!=null)G.seedCounter=Math.round(num(data.seedCounter,G.seedCounter));
  return true;
};

/* po startMissionStep(): przywróć częściowy postęp bieżącego celu (np. 3/5 skagów) */
BL.restoreStepProgress=function(data){
  var step=BL.currentStep?BL.currentStep():null;
  if(step&&step.counter&&BL.setStepBase&&data)
    BL.setStepBase(Math.max(0,(BL.G.counters[step.counter]||0)-Math.max(0,num(data.stepProgress,0))));
  if(BL.updateMissionHUD)BL.updateMissionHUD();
};

/* ---------- UI ekranu startowego ---------- */
BL.refreshSaveUI=function(){
  var info=BL.$("saveInfo"),cont=BL.$("btnContinue"),start=BL.$("btnStart"),del=BL.$("btnDeleteSave");
  if(!info||!cont||!start)return;
  var d=BL.peekSave();
  if(d){
    var mission=(BL.MISSIONS[d.missionIdx]&&BL.MISSIONS[d.missionIdx].name)||
      (d.bounty&&d.bounty.name)||"ZLECENIA";
    var when=new Date(d.savedAt||Date.now()).toLocaleString("pl-PL",{day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"});
    info.innerHTML="💾 <b>ZAPIS:</b> "+(CLS_NAMES[d.cls]||"VAULT HUNTER")+
      " • POZIOM "+d.player.level+" • $ "+BL.fmt(d.player.money)+" • ◆ "+d.player.eridium+
      "<br>Misja: "+mission+" • zapisano "+when+
      "<br><small>Postęp zapisuje się sam co kilka sekund na tym urządzeniu.</small>";
    info.classList.remove("hidden");
    cont.classList.remove("hidden");
    if(del)del.classList.remove("hidden");
    start.textContent="↻ NOWA GRA";
    /* zaznacz klasę z zapisu */
    document.querySelectorAll(".classCard").forEach(function(c){
      c.classList.toggle("selected",c.getAttribute("data-cls")===d.cls);
    });
    BL.G.cls=CLS_NAMES[d.cls]?d.cls:BL.G.cls;
  }else{
    info.classList.add("hidden");
    cont.classList.add("hidden");
    if(del)del.classList.add("hidden");
    start.textContent="▶ GRAJ";
  }
  start.classList.remove("confirmDanger");
};

/* ---------- auto-zapis ---------- */
setInterval(function(){if(BL.G.started)BL.saveGame();},5000);
document.addEventListener("visibilitychange",function(){
  if(document.visibilityState==="hidden"&&BL.G.started)BL.saveGame();
});
window.addEventListener("pagehide",function(){if(BL.G.started)BL.saveGame();});
window.addEventListener("beforeunload",function(){if(BL.G.started)BL.saveGame();});

BL.refreshSaveUI();
})();
