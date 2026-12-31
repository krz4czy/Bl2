/* PANDORIUM — misje, dialogi NPC, sklep, znacznik celu */
(function(){
"use strict";var BL=window.BL;

BL.DIALOGUES={
  clank:[
    "CZEŚĆ, VAULT HUNTERZE! Jestem CLANK, twój przewodnik, przyjaciel i potencjalna osłona przed kulami!",
    "Skagi zjadły mi wczoraj nogę. Żartuję. Nie mam nóg. Mam koło. I marzenia.",
    "Słyszałeś o Krypcie? Wielkie drzwi, wielki skarb, wielki potwór. Klasyk!",
    "Jeśli umrzesz, Hyperion cię odtworzy. Pobierze opłatę. Kapitalizm, kochanie!"
  ],
  marcel:[
    "Broń, amunicja, granaty — wszystko legalne. Prawie. Nie pytaj o papiery.",
    "Kupuj tanio, sprzedawaj drogo. Ja tak robię. Na tobie.",
    "Ta spluwa? Świetny wybór. Poprzedni właściciel też tak myślał. Krótko.",
    "Zwrotów nie przyjmuję. Chyba że z paragonem i żywym właścicielem."
  ],
  ruby:[
    "Skarbie, wyglądasz jak ktoś, kto potrzebuje drinka i lepszej broni. Mam jedno i drugie.",
    "Bandyci z północy znowu nie płacą rachunków. Zrób coś z tym, a ja zrobię coś z twoim rachunkiem.",
    "Plotka: w obozie bandytów stoi skrzynia, której nikt nie otworzył. Jeszcze.",
    "Nie pij przed strzelaniem. Albo pij. Na Pandorze to styl życia."
  ],
  hunter:[
    "Sir Reginald, łowca potworów, do usług! Polowałem na wszystko, co ma zęby. I na kilka rzeczy bez.",
    "Skagi? Fascynujące bestie. Szczęka rozkłada się na czworo. Strzelaj w głowę, drogi chłopcze.",
    "Kryształy eridium rosną jak grzyby po deszczu. Fioletowe, świecące, bezcenne grzyby.",
    "Gryzak, Król Skagów... Widziałem go raz. Raz wystarczyło."
  ]
};

var V3=function(x,z){return new THREE.Vector3(x,1.6,z);};
BL.MISSIONS=[
 {name:"WITAJ NA PANDORZE",steps:[
   {obj:"Porozmawiaj z CLANKIEM",type:"talk",npc:"clank",target:function(){return npcPos("clank");}},
   {obj:"Zabij skagi przy kryształach",type:"kill",counter:"skagKills",need:5,target:function(){return V3(-24,-36);},
    onStart:function(){spawnPack("skag",5,-24,-36);},
    say:["CLANK: Skagi! Strzelaj, a potem zbieraj łupy. To cała filozofia tej planety!"]}
 ]},
 {name:"FIOLETOWE ZŁOTO",reward:{money:350,eridium:4,xp:120},steps:[
   {obj:"Porozmawiaj z SIR REGINALDEM",type:"talk",npc:"hunter",target:function(){return npcPos("hunter");}},
   {obj:"Zbierz kryształy eridium",type:"collect",counter:"crystals",need:3,target:function(){return nextCrystal();},
    say:["SIR REGINALD: Fioletowe kryształy, chłopcze! Podchodź i zbieraj klawiszem E."]},
   {obj:"Wróć do SIR REGINALDA",type:"talk",npc:"hunter",target:function(){return npcPos("hunter");}}
 ]},
 {name:"RACHUNEK U RUBY",reward:{money:600,xp:220},steps:[
   {obj:"Porozmawiaj z MADAME RUBY",type:"talk",npc:"ruby",target:function(){return npcPos("ruby");}},
   {obj:"Wyczyść obóz bandytów na północy",type:"kill",counter:"banditKills",need:7,target:function(){return V3(18,-72);},
    onStart:function(){spawnPack("psycho",4,18,-70);spawnPack("marauder",3,22,-76);spawnPack("skag",2,12,-64);},
    say:["RUBY: Obóz jest na północy, skarbie. Beczki wybuchają. Wykorzystaj to."]},
   {obj:"Otwórz rzadką skrzynię w obozie",type:"chest",target:function(){return V3(18,-84);},
    say:["RUBY: Skrzynia w głębi obozu. Otwórz ją i nie daj się zabić, dobrze?"]}
 ]},
 {name:"KRÓL SKAGÓW",reward:{money:1500,eridium:10,xp:500,legendary:true},steps:[
   {obj:"Porozmawiaj z MARCELEM o Gryzaku",type:"talk",npc:"marcel",target:function(){return npcPos("marcel");}},
   {obj:"ZABIJ GRYZAKA, KRÓLA SKAGÓW",type:"boss",target:function(){return V3(0,-98);},
    onStart:function(){
      BL.spawnEnemy("boss",0,-98,Math.max(3,BL.G.player.level+1));
      spawnPack("skag",3,-8,-92);
      BL.showBoss("GRYZAK, KRÓL SKAGÓW");
    },
    say:["MARCEL: Gryzak mieszka za obozem, na samej północy. Kup amunicję. Dużo amunicji."]},
   {obj:"Wróć do CLANKA po nagrodę",type:"talk",npc:"clank",target:function(){return npcPos("clank");}}
 ]}
];
function npcPos(id){
  var n=BL.G.npcs.filter(function(x){return x.id===id;})[0];
  return n?new THREE.Vector3(n.x,2.4,n.z):V3(0,0);
}
function nextCrystal(){
  var pp=BL.G.player.pos,best=null,bd=1e12;
  BL.crystals.forEach(function(c){if(!c.taken){var d=BL.dist2(pp.x,pp.z,c.x,c.z);if(d<bd){bd=d;best=c;}}});
  return best?V3(best.x,best.z):V3(0,-40);
}
function spawnPack(type,n,cx,cz){
  for(var i=0;i<n;i++){
    var a=BL.rand(0,6.28),r=BL.rand(3,11);
    BL.spawnEnemy(type,cx+Math.cos(a)*r,cz+Math.sin(a)*r,BL.G.player.level);
  }
}
BL.spawnPack=spawnPack;

var stepBase=0,bountyRound=0;
BL.getStepBase=function(){return stepBase;};
BL.setStepBase=function(v){stepBase=v;};
BL.currentMission=function(){return BL.MISSIONS[BL.G.missionIdx]||null;};
BL.currentStep=function(){
  var m=BL.currentMission();if(!m)return null;
  return m.steps[BL.G.missionStep]||null;
};
BL.objectiveText=function(){
  var m=BL.currentMission(),s=BL.currentStep();
  if(!m)return{name:"ZLECENIA",obj:"Wolna gra: poluj na łupy, bandyci wracają. Powodzenia!"};
  var obj=s.obj;
  if(s.need){
    var cur=Math.min(s.need,(BL.G.counters[s.counter]||0)-stepBase);
    obj+="  ("+cur+"/"+s.need+")";
  }
  return{name:m.name,obj:obj};
};
BL.objectiveTarget=function(){
  var s=BL.currentStep();return s&&s.target?s.target():null;
};

BL.startMissionStep=function(){
  var s=BL.currentStep();if(!s)return;
  stepBase=s.counter?(BL.G.counters[s.counter]||0):0;
  if(s.onStart)s.onStart();
  if(s.say)s.say.forEach(function(line,i){setTimeout(function(){BL.subtitle(line,5200);},i*5400);});
  BL.updateMissionHUD();
};
function completeStep(){
  var m=BL.currentMission();if(!m)return;
  BL.Audio.quest();
  BL.G.missionStep++;
  if(BL.G.missionStep>=m.steps.length){
    BL.toast("MISJA UKOŃCZONA!\n"+m.name);
    var r=m.reward||{};
    if(r.money){BL.G.player.money+=r.money;BL.subtitle("+$ "+BL.fmt(r.money),3000);}
    if(r.eridium)BL.G.player.eridium+=r.eridium;
    if(r.xp)BL.gainXP(r.xp);
    if(r.legendary){
      var w=BL.generateWeapon({rarity:"legendary",level:BL.G.player.level+1});
      BL.addToBackpack(w);
      setTimeout(function(){BL.toast("LEGENDARNA BROŃ!\n"+w.name);BL.Audio.levelup();},1600);
    }
    BL.G.missionIdx++;BL.G.missionStep=0;
    if(BL.G.missionIdx>=BL.MISSIONS.length){
      BL.toast("KONIEC KAMPANII!\nOd teraz: zlecenia z tablicy i polowanie na łupy.");
      makeBounty();
    }
  }else{
    BL.toast("CEL UKOŃCZONY!");
  }
  BL.updateHUD();
  BL.startMissionStep();
  if(BL.autosave)BL.autosave();
}
function makeBounty(){
  bountyRound++;
  var kinds=[
    {name:"ZLECENIE: SKAGI",type:"skag",counter:"skagKills",need:6+bountyRound,x:-24,z:-40},
    {name:"ZLECENIE: BANDYCI",type:"psycho",counter:"banditKills",need:6+bountyRound,x:18,z:-72},
    {name:"ZLECENIE: BADASS",type:"badass",counter:"banditKills",need:1,x:18,z:-78}
  ];
  var k=BL.pick(kinds);
  pushBounty(k,bountyRound);
}
function pushBounty(k,round){
  BL.MISSIONS.push({name:k.name+" #"+round,bounty:{k:k,round:round},
    reward:{money:400+round*250,eridium:3,xp:200+round*60},steps:[
    {obj:"Wykonaj zlecenie z tablicy w Pyłowie",type:"kill",counter:k.counter,need:k.need,
     target:function(){return V3(k.x,k.z);},
     onStart:function(){spawnPack(k.type,k.type==="badass"?1:k.need,k.x,k.z);if(k.type!=="badass")spawnPack("marauder",2,k.x+4,k.z-4);}}
  ]});
}
/* zapis/odtworzenie bieżącego zlecenia */
BL.currentBountyData=function(){
  var m=BL.currentMission();
  return (m&&m.bounty)?{name:m.name,k:m.bounty.k,round:m.bounty.round}:null;
};
BL.restoreBountyMission=function(data){
  if(!data||!data.k)return;
  bountyRound=Math.max(bountyRound,data.round||1);
  /* kampania ma 4 misje; zlecenie dokładamy na końcu listy */
  while(BL.MISSIONS.length>4)BL.MISSIONS.pop();
  pushBounty(data.k,data.round||1);
}
BL.missionEvent=function(type,data){
  var s=BL.currentStep();if(!s)return;
  if(type==="talk"&&s.type==="talk"&&s.npc===data)completeStep();
  else if(type==="chest"&&s.type==="chest"&&data&&data.rare)completeStep();
  else if(type==="bossKill"&&s.type==="boss")completeStep();
  else if(s.need&&s.counter&&(type==="kill"||type==="collect")){
    BL.updateMissionHUD();
    if((BL.G.counters[s.counter]||0)-stepBase>=s.need)completeStep();
  }
};

/* znacznik celu: diament + promień */
var marker=null;
BL.initMarker=function(){
  marker=new THREE.Group();
  var diamond=new THREE.Mesh(new THREE.OctahedronGeometry(0.42,0),
    new THREE.MeshBasicMaterial({color:0xffcf3f,depthTest:false,transparent:true,opacity:0.95}));
  diamond.scale.y=1.7;diamond.renderOrder=8;marker.add(diamond);
  var beam=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,26,8,1,true),
    new THREE.MeshBasicMaterial({color:0xffcf3f,transparent:true,opacity:0.35,side:THREE.DoubleSide,depthWrite:false}));
  beam.position.y=13;marker.add(beam);
  marker.userData.diamond=diamond;
  BL.scene.add(marker);
};
BL.updateMarker=function(t){
  if(!marker)return;
  var target=BL.objectiveTarget();
  if(!target||!BL.G.started){marker.visible=false;return;}
  marker.visible=true;
  marker.position.set(target.x,2.6+Math.sin(t*3.2)*0.35,target.z);
  marker.userData.diamond.rotation.y=t*2.6;
  var pp=BL.G.player.pos;
  var d=Math.round(Math.hypot(pp.x-target.x,pp.z-target.z));
  var el=BL.$("missionDist");var txt="◆ cel: "+d+" m";
  if(el&&el.textContent!==txt)el.textContent=txt;
};
})();
