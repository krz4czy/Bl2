/* PANDORIUM — proceduralne losowanie broni przez grę (drop, skrzynie, sklep, nagrody): producenci × części × rzadkość × żywioł */
(function(){
"use strict";var BL=window.BL;

BL.MANUFACTURERS={
  kovacs:{name:"KOVACS",color:0x8a5a2b,accent:0xd9b380,desc:"Drewno i stal. Krytyki bolą jak prawda.",dmg:1.25,rate:0.75,mag:0.8,crit:1.8,acc:1.15},
  boomco:{name:"BOOMCO",color:0xe8432d,accent:0xffcf3f,desc:"WYBUCHY! WSZYSTKO WYBUCHA!",dmg:1.35,rate:0.8,mag:0.9,crit:1,acc:0.8,forceExplosive:true},
  elementa:{name:"ELEMENTA",color:0x7b2ff7,accent:0x37c8ff,desc:"Żywioły w każdej lufie.",dmg:0.95,rate:1,mag:1.1,crit:1,acc:1,elemBoost:1.8},
  rustworks:{name:"RUSTWORKS",color:0x6e7b3a,accent:0xb5532a,desc:"Złom bandytów. Wielkie magazynki, zero finezji.",dmg:0.9,rate:1.05,mag:2.1,crit:0.9,acc:0.75,reload:1.5},
  orbital:{name:"ORBITAL",color:0xe8e8f0,accent:0xff4757,desc:"Korporacyjna precyzja. Celność rośnie w ogniu.",dmg:1,rate:1.1,mag:1,crit:1.2,acc:1.3},
  milspec:{name:"MILSPEC",color:0x3a6b4f,accent:0xffcf3f,desc:"Wojskowe serie i dyscyplina.",dmg:1.05,rate:1,mag:1.15,crit:1.1,acc:1.1,burst:true}
};
BL.WTYPES={
  pistol:{name:"PISTOLET",dmg:14,rate:5,mag:12,reload:1.1,acc:88,pellets:1,crit:1.6,speed:0},
  smg:{name:"PM",dmg:9,rate:9,mag:32,reload:1.6,acc:82,pellets:1,crit:1.4,speed:0},
  ar:{name:"KARABIN",dmg:16,rate:7,mag:30,reload:1.9,acc:90,pellets:1,crit:1.5,speed:0},
  shotgun:{name:"STRZELBA",dmg:11,rate:1.1,mag:6,reload:2.6,acc:55,pellets:7,crit:1.3,speed:0},
  sniper:{name:"SNAJPERKA",dmg:95,rate:0.8,mag:5,reload:2.8,acc:98,pellets:1,crit:2.4,speed:0},
  launcher:{name:"WYRZUTNIA",dmg:120,rate:0.9,mag:3,reload:3.2,acc:80,pellets:1,crit:1,speed:26}
};
var PREFIX={
  none:["Szybki","Ciężki","Brudny","Wściekły","Dziurawy","Szczęśliwy","Zardzewiały","Złoty","Krwawy","Cichy"],
  fire:["Palący","Płonący","Wulkaniczny","Gorący"],
  shock:["Elektryczny","Burzo","Wstrząsowy","Iskrzący"],
  corrosive:["Żrący","Kwasowy","Toksyczny","Zgnity"],
  slag:["Żużlowy","Fioletowy","Mutujący"],
  explosive:["Wybuchowy","Grzmiący","Nuklearny","Pękaty"]
};
var TITLES={
  pistol:["Rewolwer","Pistolet","Spluwa","Kolt","Strzałka"],
  smg:["Rozpruwacz","Sierp","Brzęczyk","Piła"],
  ar:["Karabin","Fajka","Żniwiarz","Automat"],
  shotgun:["Strzelba","Garłacz","Kopniak","Rura"],
  sniper:["Długi Strzał","Sokół","Wyrok","Igła"],
  launcher:["Bazooka","Niszczyciel","Fajerwerk","Koniec Świata"]
};
var LEGENDARY=[
 {name:"NIEKOŃCZĄCA SIĘ HISTORIA",flavor:"„Strzelasz. I strzelasz. I strzelasz.”",type:"pistol"},
 {name:"WULKAN",flavor:"„Pellety? Pellety wszędzie.”",type:"shotgun"},
 {name:"PRAWO I PORZĄDEK",flavor:"„Sąd orzeka: winny.”",type:"sniper"},
 {name:"KONIEC IMPREZY",flavor:"„BOOMCO dziękuje za współpracę.”",type:"launcher"},
 {name:"ŻĄDŁO",flavor:"„Małe. Wściekłe. Elektryczne.”",type:"smg"},
 {name:"ŻNIWIARZ",flavor:"„Zbiera dusze hurtowo.”",type:"ar"}
];
var PARTS={
  barrel:["Lufa długa","Lufa krótka","Lufa gwintowana","Lufa z kompensatorem","Lufa ciężka"],
  body:["Korpus stalowy","Korpus kompozytowy","Korpus wzmocniony","Korpus lekki"],
  grip:["Chwyt drewniany","Chwyt gumowy","Chwyt taktyczny","Chwyt bandycki"],
  sight:["Muszka i szczerbinka","Kolimator","Luneta x4","Celownik holograficzny","Brak celownika (YOLO)"],
  stock:["Kolba stała","Kolba składana","Brak kolby","Kolba amortyzowana"],
  accessory:["Brak dodatku","Laser","Tłumik","Bagnet","Większy magazynek","Stabilizator"]
};

BL.rollRarity=function(rng,luck){
  var r=rng();luck=luck||0;
  if(r<0.02+luck)return"legendary";
  if(r<0.10+luck*1.5)return"epic";
  if(r<0.28+luck)return"rare";
  if(r<0.55)return"uncommon";
  return"common";
};

/* opts: {type,manufacturer,rarity,element,level,seed,luck} — pola puste = losowe */
BL.generateWeapon=function(opts){
  opts=opts||{};
  var seed=(opts.seed!=null?opts.seed:Math.floor(Math.random()*1e9));
  var rng=BL.mulberry(seed);
  var typeKeys=Object.keys(BL.WTYPES),manKeys=Object.keys(BL.MANUFACTURERS);
  var type=opts.type&&BL.WTYPES[opts.type]?opts.type:BL.pick(typeKeys,rng);
  var man=opts.manufacturer&&BL.MANUFACTURERS[opts.manufacturer]?opts.manufacturer:BL.pick(manKeys,rng);
  var rarity=opts.rarity&&BL.RARITY[opts.rarity]?opts.rarity:BL.rollRarity(rng,opts.luck||0);
  var level=opts.level||BL.G.player.level;
  var M=BL.MANUFACTURERS[man],T=BL.WTYPES[type],R=BL.RARITY[rarity];
  var element=opts.element||"none";
  if(!opts.element){
    if(M.forceExplosive)element="explosive";
    else if(man==="elementa")element=BL.pick(["fire","shock","corrosive","slag"],rng);
    else if(rng()<(rarity==="common"?0.08:0.38))element=BL.pick(["fire","shock","corrosive","slag","explosive"],rng);
  }
  if(M.forceExplosive&&element==="none")element="explosive";
  var lvlMult=Math.pow(1.16,level-1);
  var parts={};for(var k in PARTS)parts[k]=BL.pick(PARTS[k],rng);
  var partMult=1,accBonus=0,magBonus=0;
  if(parts.barrel.indexOf("długa")>=0||parts.barrel.indexOf("gwintowana")>=0)accBonus+=5;
  if(parts.barrel.indexOf("ciężka")>=0)partMult*=1.12;
  if(parts.accessory==="Większy magazynek")magBonus=0.5;
  if(parts.accessory==="Laser")accBonus+=7;
  if(parts.sight.indexOf("Luneta")>=0)accBonus+=6;
  if(parts.sight.indexOf("YOLO")>=0)accBonus-=12;
  var dmg=Math.max(1,Math.round(T.dmg*M.dmg*R.mult*lvlMult*partMult*BL.lerp(0.88,1.14,rng())));
  var w={
    id:"w"+seed+"_"+Math.floor(rng()*1e6),seed:seed,type:type,manufacturer:man,rarity:rarity,
    element:element,level:level,parts:parts,
    dmg:dmg,
    rate:+(T.rate*M.rate*BL.lerp(0.9,1.12,rng())).toFixed(1),
    mag:Math.max(1,Math.round(T.mag*M.mag*(1+magBonus)*BL.lerp(0.9,1.2,rng()))),
    reload:+(T.reload*(M.reload||1)*BL.lerp(0.9,1.1,rng())).toFixed(1),
    acc:BL.clamp(Math.round(T.acc*M.acc+accBonus+BL.lerp(-4,4,rng())),30,99.5),
    pellets:type==="shotgun"?T.pellets+BL.irand(0,0)+Math.floor(rng()*4):T.pellets,
    crit:+(T.crit*M.crit).toFixed(1),
    elemDmg:element==="none"?0:Math.round(dmg*0.55*(M.elemBoost||1)),
    elemChance:element==="none"?0:Math.round(BL.lerp(10,26,rng)*(M.elemBoost||1)),
    price:Math.round((40+level*38)*R.price*BL.lerp(0.85,1.25,rng())),
    flavor:"",magAmmo:0
  };
  w.magAmmo=w.mag;
  if(rarity==="legendary"){
    var leg=LEGENDARY.filter(function(l){return l.type===type;})[0]||BL.pick(LEGENDARY,rng);
    w.name=leg.name;w.flavor=leg.flavor;
    if(element==="none"){w.element=BL.pick(["fire","shock","explosive"],rng);w.elemDmg=Math.round(dmg*0.6);w.elemChance=24;}
  }else{
    var pre=BL.pick(PREFIX[element]||PREFIX.none,rng);
    w.name=pre+" "+BL.pick(TITLES[type],rng);
    if(rarity==="epic")w.flavor=BL.pick(["„Pachnie jak zwycięstwo.”","„Nie pytaj, skąd to mam.”","„Poprzedni właściciel nie narzeka. Już nie.”","„Testowana na skagach. Skagi nie zdały.”"],rng);
  }
  return w;
};

BL.weaponDps=function(w){return Math.round(w.dmg*w.pellets*w.rate*(0.55+w.acc/220));};
BL.weaponCardHTML=function(w,compare){
  var R=BL.RARITY[w.rarity],E=BL.ELEMENTS[w.element],M=BL.MANUFACTURERS[w.manufacturer],T=BL.WTYPES[w.type];
  function row(label,val,key){
    var arrow="";
    if(compare&&compare[key]!=null){var d=val-compare[key];if(Math.abs(d)>0.01)arrow=' <span style="color:'+(d>0?"#7dff6a":"#ff6a6a")+'">'+(d>0?"▲":"▼")+Math.abs(Math.round(d*10)/10)+"</span>";}
    return '<div class="statRow"><span>'+label+'</span><b>'+val+arrow+"</b></div>";
  }
  var h='<div class="itemCard" style="border-top:9px solid '+R.color+'">';
  h+='<span class="rarityTag" style="background:'+R.color+'">'+R.name+"</span>";
  h+='<h3 style="color:'+R.color+'">'+(E.icon?E.icon+" ":"")+w.name+"</h3>";
  h+='<div class="itemMeta">'+M.name+" • "+T.name+" • POZIOM "+w.level+" • seed #"+w.seed+"</div>";
  h+=row("Obrażenia",w.dmg+(w.pellets>1?" × "+w.pellets:""),"dmg");
  h+=row("Szybkostrzelność",w.rate+"/s","rate");
  h+=row("Magazynek",w.mag,"mag");
  h+=row("Przeładowanie",w.reload+" s","reload");
  h+=row("Celność",w.acc+"%","acc");
  h+=row("Krytyk","×"+w.crit,"crit");
  if(w.element!=="none")h+='<div class="statRow"><span style="color:'+E.color+'">'+E.icon+" "+E.name+'</span><b style="color:'+E.color+'">'+w.elemDmg+"/s • "+w.elemChance+"%</b></div>";
  h+='<div class="statRow"><span>Szac. DPS</span><b>'+BL.weaponDps(w)+'</b></div>';
  h+='<div class="statRow"><span>Wartość</span><b style="color:#7dff6a">$ '+BL.fmt(w.price)+"</b></div>";
  h+='<div class="parts">CZĘŚCI: '+w.parts.barrel+" • "+w.parts.body+" • "+w.parts.grip+" • "+w.parts.sight+" • "+w.parts.stock+" • "+w.parts.accessory+"</div>";
  h+='<div class="parts" style="color:#cfc8ff">'+M.name+": "+M.desc+"</div>";
  if(w.flavor)h+='<div class="flavor">'+w.flavor+"</div>";
  h+="</div>";
  return h;
};
})();
