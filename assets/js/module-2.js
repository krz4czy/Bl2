/* PANDORIUM — core: stan gry, utils, RNG */
(function(){
"use strict";
window.BL = window.BL || {};
var BL = window.BL;

BL.clamp=function(v,a,b){return v<a?a:(v>b?b:v);};
BL.lerp=function(a,b,t){return a+(b-a)*t;};
/* wygładzanie niezależne od FPS: rate = szybkość dochodzenia (1/s) */
BL.damp=function(a,b,rate,dt){return a+(b-a)*(1-Math.exp(-rate*dt));};
BL.angleDelta=function(a,b){var d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
BL.dampAngle=function(a,b,rate,dt){return a+BL.angleDelta(a,b)*(1-Math.exp(-rate*dt));};
BL.rand=function(a,b){return a+Math.random()*(b-a);};
BL.irand=function(a,b){return Math.floor(BL.rand(a,b+1));};
BL.pick=function(arr,rng){var r=rng?rng():Math.random();return arr[Math.floor(r*arr.length)%arr.length];};
BL.dist2=function(ax,az,bx,bz){var dx=ax-bx,dz=az-bz;return dx*dx+dz*dz;};
BL.fmt=function(n){return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g," ");};
BL.mulberry=function(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
BL.$=function(id){return document.getElementById(id);};
BL.el=function(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;};

BL.RARITY={
  common:{name:"ZWYKŁA",color:"#e8e8e8",mult:1,price:1},
  uncommon:{name:"NIEZWYKŁA",color:"#5fe84a",mult:1.22,price:2.2},
  rare:{name:"RZADKA",color:"#3fa9ff",mult:1.5,price:5},
  epic:{name:"EPICKA",color:"#c04dff",mult:1.85,price:12},
  legendary:{name:"LEGENDARNA",color:"#ff9a1f",mult:2.35,price:30}
};
BL.ELEMENTS={
  none:{name:"—",color:"#ffffff",icon:""},
  fire:{name:"OGIEŃ",color:"#ff6a1f",icon:"🔥"},
  shock:{name:"WSTRZĄS",color:"#37c8ff",icon:"⚡"},
  corrosive:{name:"KOROZJA",color:"#8dff2e",icon:"☣"},
  slag:{name:"ŻUŻEL",color:"#e04dff",icon:"◆"},
  explosive:{name:"WYBUCH",color:"#ffd23f",icon:"💥"}
};

BL.G={
  started:false, paused:false, panelOpen:false, dead:false,
  time:0, cls:"commando",
  player:{pos:null,yaw:0,pitch:0,targetYaw:0,targetPitch:0,velX:0,velZ:0,velY:0,onGround:true,hp:120,maxHp:120,shield:60,maxShield:60,shieldDelay:0,
    level:1,xp:0,xpNext:100,money:250,eridium:0,grenades:3,skillCd:0,skillActive:0,speed:7.2,regen:0},
  ammo:{pistol:120,smg:240,ar:240,shotgun:40,sniper:24,launcher:8},
  weapons:[null,null,null,null], slot:0, backpack:[],
  enemies:[], npcs:[], loots:[], chests:[], barrels:[], projectiles:[], particles:[],
  counters:{kills:0,skagKills:0,banditKills:0,crystals:0,chests:0,bossKills:0},
  missionIdx:0, missionStep:0,
  keys:{}, firing:false, ads:false, joyX:0, joyY:0, sprint:false,
  shake:0, recoil:0, reloadT:0, fireCd:0, interactTarget:null,
  colliders:[], // {x,z,r} or {x,z,hw,hd}
  seedCounter:1337
};
BL.weapon=function(){return BL.G.weapons[BL.G.slot];};

window.addEventListener("error",function(e){
  var b=document.getElementById("errBox");
  if(b){b.classList.remove("hidden");b.textContent="Błąd: "+(e.message||e.type);}
});
})();
