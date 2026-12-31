/* PANDORIUM — HUD, panele: plecak, generator sandbox, sklep, dialogi */
(function(){
"use strict";var BL=window.BL;
var toastTimer=null,subTimer=null;

BL.toast=function(text){
  var el=BL.$("toast");el.innerHTML=text.replace(/\n/g,"<br>");el.style.opacity=1;
  clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.style.opacity=0;},2600);
};
BL.subtitle=function(text,ms){
  var el=BL.$("subtitle");el.textContent=text;el.style.opacity=1;
  clearTimeout(subTimer);subTimer=setTimeout(function(){el.style.opacity=0;},ms||4200);
};
BL.hitmarker=function(crit){
  var el=BL.$("hitmark");el.style.opacity=1;el.style.color=crit?"#ff4757":"#ffcf3f";
  el.style.fontSize=crit?"32px":"24px";
  setTimeout(function(){el.style.opacity=0;},110);
};
BL.damageNumber=function(worldPos,amount,opts){
  opts=opts||{};
  var v=worldPos.clone();v.y+=BL.rand(0,0.5);v.project(BL.camera);
  if(v.z>1)return;
  var x=(v.x*0.5+0.5)*window.innerWidth,y=(-v.y*0.5+0.5)*window.innerHeight;
  var el=BL.el("div","dmgNum",Math.round(amount)+(opts.crit?"!":""));
  el.style.left=x+"px";el.style.top=y+"px";
  el.style.color=opts.color||(opts.crit?"#ff4757":"#ffffff");
  el.style.fontSize=(opts.crit?30:opts.big?26:19)+"px";
  BL.$("dmgLayer").appendChild(el);
  var t0=performance.now(),dx=BL.rand(-26,26);
  (function anim(){
    var t=(performance.now()-t0)/780;
    if(t>=1){el.remove();return;}
    el.style.transform="translate(calc(-50% + "+(dx*t)+"px),calc(-50% - "+(64*t)+"px)) scale("+(1.25-t*0.35)+")";
    el.style.opacity=1-t*t;
    requestAnimationFrame(anim);
  })();
};
BL.showBoss=function(name){
  BL.$("bossName").textContent=name;BL.$("bossBar").classList.remove("hidden");
};
BL.updateBossBar=function(frac){
  BL.$("bossFill").style.width=Math.max(0,frac*100)+"%";
  if(frac<=0)BL.$("bossBar").classList.add("hidden");
};
BL.updateMissionHUD=function(){
  var o=BL.objectiveText();
  BL.$("missionName").textContent="◆ "+o.name;
  BL.$("missionObj").textContent=o.obj;
};
BL.updateHUD=function(){
  var P=BL.G.player,w=BL.weapon();
  BL.$("money").textContent=BL.fmt(P.money);
  BL.$("eridium").textContent=P.eridium;
  BL.$("plevel").textContent=P.level;
  BL.$("shieldFill").style.width=Math.max(0,P.shield/P.maxShield*100)+"%";
  BL.$("hpFill").style.width=Math.max(0,P.hp/P.maxHp*100)+"%";
  BL.$("shieldNum").textContent=Math.ceil(P.shield);
  BL.$("hpNum").textContent=Math.ceil(P.hp);
  BL.$("xpFill").style.width=Math.min(100,P.xp/P.xpNext*100)+"%";
  BL.$("xpNum").textContent=P.xp+"/"+P.xpNext;
  BL.$("grenadeCount").textContent=P.grenades;
  if(w){
    var R=BL.RARITY[w.rarity],E=BL.ELEMENTS[w.element];
    var wn=BL.$("weaponName");wn.textContent=(E.icon?E.icon+" ":"")+w.name;wn.style.color=R.color;
    BL.$("weaponMeta").textContent=BL.MANUFACTURERS[w.manufacturer].name+" • "+BL.WTYPES[w.type].name+" • POZ "+w.level+(w.element!=="none"?" • "+E.name:"");
    BL.$("magAmmo").textContent=w.magAmmo;
    BL.$("magAmmo").style.color=w.magAmmo===0?"#ff4757":"#fff";
    BL.$("reserveAmmo").textContent="/ "+BL.G.ammo[w.type];
  }
  var slots=BL.$("slots");slots.innerHTML="";
  BL.G.weapons.forEach(function(sw,i){
    var b=BL.el("button","slot"+(i===BL.G.slot?" active":""),sw?BL.WTYPES[sw.type].name.slice(0,4):"—");
    if(sw)b.style.color=BL.RARITY[sw.rarity].color;
    b.addEventListener("click",function(){BL.switchWeapon(i);});
    slots.appendChild(b);
  });
  var skill=BL.$("skillText");
  if(P.skillCd>0)skill.textContent="ŁADOWANIE "+Math.ceil(P.skillCd)+" s";
  else skill.textContent={commando:"WIEŻYCZKA GOTOWA (F)",siren:"NOVA GOTOWA (F)",gunzerker:"SZAŁ GOTOWY (F)"}[BL.G.cls];
  BL.$("skillIcon").style.opacity=P.skillCd>0?0.4:1;
  BL.updateMissionHUD();
};

/* ---------- panele ---------- */
BL.openPanel=function(title,buildFn){
  BL.G.panelOpen=true;BL.G.paused=true;
  BL.$("panelTitle").textContent=title;
  var body=BL.$("panelBody");body.innerHTML="";
  buildFn(body);
  BL.$("panelWrap").classList.remove("hidden");
  if(document.exitPointerLock)document.exitPointerLock();
};
BL.closePanel=function(){
  BL.G.panelOpen=false;BL.G.paused=false;
  BL.$("panelWrap").classList.add("hidden");
  BL.updateHUD();
};
function btn(label,cls,fn){
  var b=BL.el("button","abtn "+(cls||""),label);
  b.addEventListener("click",function(){BL.Audio.init();fn();});
  return b;
}
BL.btn=btn;

BL.addToBackpack=function(w){
  var empty=BL.G.weapons.indexOf(null);
  if(empty>=0&&BL.G.backpack.length===0&&BL.G.weapons.filter(Boolean).length<2){
    BL.G.weapons[empty]=w;
  }else BL.G.backpack.push(w);
  BL.updateHUD();
};
BL.equipWeapon=function(w,fromBackpackIdx){
  var old=BL.G.weapons[BL.G.slot];
  BL.G.weapons[BL.G.slot]=w;
  if(fromBackpackIdx!=null){
    BL.G.backpack.splice(fromBackpackIdx,1);
    if(old)BL.G.backpack.push(old);
  }
  BL.refreshViewmodel();BL.updateHUD();
};

BL.openInventory=function(){
  BL.openPanel("🎒 PLECAK VAULT HUNTERA",function(body){
    var P=BL.G.player;
    var head=BL.el("div",null,'<b style="color:#7dff6a">$ '+BL.fmt(P.money)+'</b> &nbsp; <b style="color:#e08bff">◆ '+P.eridium+' eridium</b> &nbsp; POZIOM '+P.level+
      '<br><small style="color:#cfc8ff">Amunicja: '+Object.keys(BL.G.ammo).map(function(k){return BL.WTYPES[k].name+" "+BL.G.ammo[k];}).join(" • ")+"</small>");
    body.appendChild(head);
    var grid=BL.el("div","panelGrid");body.appendChild(grid);
    var left=BL.el("div"),right=BL.el("div");grid.appendChild(left);grid.appendChild(right);
    left.appendChild(BL.el("h4","sec","WYPOSAŻONE (klik = wybierz slot)"));
    var selWeapon=BL.weapon(),selBackpackIdx=null;
    var list=BL.el("div","invList");left.appendChild(list);
    var detail=BL.el("div");right.appendChild(detail);
    function renderDetail(){
      detail.innerHTML="";
      if(!selWeapon){detail.innerHTML="<p>Brak broni.</p>";return;}
      var wrap=BL.el("div",null,BL.weaponCardHTML(selWeapon,selBackpackIdx!=null?BL.weapon():null));
      detail.appendChild(wrap);
      var row=BL.el("div","btnRow");detail.appendChild(row);
      if(selBackpackIdx!=null){
        row.appendChild(btn("⚔ WYPOSAŻ (slot "+(BL.G.slot+1)+")","green",function(){
          BL.equipWeapon(selWeapon,selBackpackIdx);BL.Audio.pickup();BL.openInventory();
        }));
        row.appendChild(btn("💰 SPRZEDAJ $"+BL.fmt(selWeapon.price),"",function(){
          BL.G.backpack.splice(selBackpackIdx,1);P.money+=selWeapon.price;BL.Audio.cash();BL.openInventory();
        }));
        row.appendChild(btn("🗑 WYRZUĆ","red",function(){
          BL.G.backpack.splice(selBackpackIdx,1);
          BL.dropLoot("weapon",P.pos,selWeapon);BL.openInventory();
        }));
      }
    }
    BL.G.weapons.forEach(function(w,i){
      var b=BL.el("button","invItem"+(i===BL.G.slot?" sel":""),
        '<span class="grow"><b style="color:'+(w?BL.RARITY[w.rarity].color:"#888")+'">'+(i+1)+". "+(w?w.name:"— pusty slot —")+"</b>"+
        (w?"<small>"+BL.MANUFACTURERS[w.manufacturer].name+" • "+BL.WTYPES[w.type].name+" • DPS "+BL.weaponDps(w)+"</small>":"")+"</span>");
      b.addEventListener("click",function(){BL.switchWeapon(i);selWeapon=w;selBackpackIdx=null;BL.openInventory();});
      list.appendChild(b);
    });
    left.appendChild(BL.el("h4","sec","PLECAK ("+BL.G.backpack.length+")"));
    if(!BL.G.backpack.length)left.appendChild(BL.el("p",null,"<small>Pusto. Zabijaj, otwieraj skrzynie, generuj w sandboxie (G).</small>"));
    BL.G.backpack.forEach(function(w,i){
      var b=BL.el("button","invItem",
        '<span class="grow"><b style="color:'+BL.RARITY[w.rarity].color+'">'+w.name+"</b>"+
        "<small>"+BL.MANUFACTURERS[w.manufacturer].name+" • "+BL.WTYPES[w.type].name+" • poz "+w.level+" • DPS "+BL.weaponDps(w)+" • $"+BL.fmt(w.price)+"</small></span>");
      b.addEventListener("click",function(){selWeapon=w;selBackpackIdx=i;renderDetail();});
      list.appendChild(b);
    });
    var row2=BL.el("div","btnRow");body.appendChild(row2);
    row2.appendChild(btn("⚙ GENERATOR BRONI","purple",function(){BL.openGenerator();}));
    row2.appendChild(btn("▶ WRÓĆ DO GRY","green",function(){BL.closePanel();}));
    renderDetail();
  });
};

/* ---------- SANDBOX: generator broni ---------- */
BL.openGenerator=function(){
  BL.openPanel("⚙ SANDBOX — GENERATOR BRONI",function(body){
    body.appendChild(BL.el("p",null,"<small style='color:#cfc8ff'>Miliony kombinacji: producent × typ × rzadkość × żywioł × części × seed. Ustaw parametry albo losuj wszystko. Wygenerowaną broń możesz wyposażyć, wrzucić do plecaka albo wyrzucić na ziemię jako fontannę łupów.</small>"));
    var grid=BL.el("div","panelGrid");body.appendChild(grid);
    var left=BL.el("div"),right=BL.el("div");grid.appendChild(left);grid.appendChild(right);
    function selectField(label,options,value){
      left.appendChild(BL.el("label","f",label));
      var s=document.createElement("select");
      options.forEach(function(o){var op=document.createElement("option");op.value=o[0];op.textContent=o[1];s.appendChild(op);});
      s.value=value;left.appendChild(s);return s;
    }
    var typeSel=selectField("TYP BRONI",[["","🎲 Losowy"]].concat(Object.keys(BL.WTYPES).map(function(k){return[k,BL.WTYPES[k].name];})),"");
    var manSel=selectField("PRODUCENT",[["","🎲 Losowy"]].concat(Object.keys(BL.MANUFACTURERS).map(function(k){return[k,BL.MANUFACTURERS[k].name+" — "+BL.MANUFACTURERS[k].desc];})),"");
    var rarSel=selectField("RZADKOŚĆ",[["","🎲 Losowa (jak drop)"]].concat(Object.keys(BL.RARITY).map(function(k){return[k,BL.RARITY[k].name];})),"legendary");
    var eleSel=selectField("ŻYWIOŁ",[["","🎲 Losowy"],["none","Brak"]].concat(Object.keys(BL.ELEMENTS).filter(function(k){return k!=="none";}).map(function(k){return[k,BL.ELEMENTS[k].icon+" "+BL.ELEMENTS[k].name];})),"");
    left.appendChild(BL.el("label","f","POZIOM BRONI: <span id='genLvlVal'>"+BL.G.player.level+"</span>"));
    var lvl=document.createElement("input");lvl.type="range";lvl.min=1;lvl.max=30;lvl.value=BL.G.player.level;left.appendChild(lvl);
    lvl.addEventListener("input",function(){BL.$("genLvlVal").textContent=lvl.value;});
    left.appendChild(BL.el("label","f","SEED (puste = losowy; ten sam seed = ta sama broń)"));
    var seedIn=document.createElement("input");seedIn.type="number";seedIn.placeholder="np. 2137";left.appendChild(seedIn);

    var current=null;
    var cardBox=BL.el("div");right.appendChild(cardBox);
    var actions=BL.el("div","btnRow");right.appendChild(actions);
    function generate(){
      var opts={level:parseInt(lvl.value,10)};
      if(typeSel.value)opts.type=typeSel.value;
      if(manSel.value)opts.manufacturer=manSel.value;
      if(rarSel.value)opts.rarity=rarSel.value;
      if(eleSel.value)opts.element=eleSel.value;
      if(seedIn.value)opts.seed=parseInt(seedIn.value,10);
      current=BL.generateWeapon(opts);
      cardBox.innerHTML=BL.weaponCardHTML(current,BL.weapon());
      BL.Audio.pickup();
      renderActions();
    }
    function renderActions(){
      actions.innerHTML="";
      actions.appendChild(btn("🎲 GENERUJ","purple",generate));
      actions.appendChild(btn("⚔ WYPOSAŻ","green",function(){
        if(!current)return;BL.equipWeapon(current,null);BL.toast("WYPOSAŻONO: "+current.name);BL.closePanel();
      }));
      actions.appendChild(btn("🎒 DO PLECAKA","",function(){
        if(!current)return;BL.G.backpack.push(current);BL.Audio.cash();BL.toast("W plecaku: "+current.name);generate();
      }));
      actions.appendChild(btn("💥 FONTANNA ŁUPÓW (5 szt.)","red",function(){
        BL.closePanel();
        var pp=BL.G.player.pos;
        var fwd=new THREE.Vector3(-Math.sin(BL.G.player.yaw),0,-Math.cos(BL.G.player.yaw));
        var pos=pp.clone().addScaledVector(fwd,4);
        for(var i=0;i<5;i++){
          var opts={level:parseInt(lvl.value,10),luck:0.06};
          if(typeSel.value)opts.type=typeSel.value;
          if(manSel.value)opts.manufacturer=manSel.value;
          if(rarSel.value)opts.rarity=rarSel.value;
          if(eleSel.value)opts.element=eleSel.value;
          BL.dropLoot("weapon",new THREE.Vector3(pos.x+BL.rand(-2,2),0,pos.z+BL.rand(-2,2)),BL.generateWeapon(opts));
        }
        BL.Audio.explosion();BL.toast("FONTANNA ŁUPÓW!");
      }));
    }
    var row=BL.el("div","btnRow");left.appendChild(row);
    row.appendChild(btn("🎲 GENERUJ BROŃ","purple",generate));
    row.appendChild(btn("▶ WRÓĆ DO GRY","green",function(){BL.closePanel();}));
    generate();
  });
};

/* ---------- sklep ---------- */
BL.shopStock=null;
BL.refreshShop=function(){
  var lvl=BL.G.player.level;
  BL.shopStock=[0,1,2,3].map(function(){return BL.generateWeapon({level:lvl,luck:0.05});});
};
BL.openShop=function(vendorName){
  if(!BL.shopStock)BL.refreshShop();
  BL.openPanel("🛒 "+(vendorName||"SKLEP MARCELA"),function(body){
    var P=BL.G.player;
    body.appendChild(BL.el("p",null,'<b style="color:#7dff6a">$ '+BL.fmt(P.money)+'</b> &nbsp; <b style="color:#e08bff">◆ '+P.eridium+'</b>'));
    body.appendChild(BL.el("h4","sec","BROŃ DNIA"));
    BL.shopStock.forEach(function(w,i){
      var row=BL.el("div","shopRow");
      row.innerHTML='<span class="grow"><b style="color:'+BL.RARITY[w.rarity].color+'">'+w.name+"</b>"+
        "<small>"+BL.MANUFACTURERS[w.manufacturer].name+" • "+BL.WTYPES[w.type].name+" • poz "+w.level+" • obr "+w.dmg+(w.pellets>1?"×"+w.pellets:"")+" • DPS "+BL.weaponDps(w)+"</small></span>"+
        '<span class="price">$ '+BL.fmt(w.price)+"</span>";
      row.appendChild(btn("KUP","green",function(){
        if(P.money<w.price){BL.toast("ZA MAŁO KASY!");BL.Audio.empty();return;}
        P.money-=w.price;BL.G.backpack.push(w);BL.shopStock.splice(i,1);BL.Audio.cash();BL.openShop(vendorName);
      }));
      body.appendChild(row);
    });
    body.appendChild(BL.el("h4","sec","ZAOPATRZENIE"));
    var supplies=[
      {label:"Amunicja do wszystkiego",price:60,fn:function(){Object.keys(BL.G.ammo).forEach(function(k){BL.G.ammo[k]+=BL.WTYPES[k].mag*4;});}},
      {label:"Apteczka (+pełne zdrowie)",price:80,fn:function(){P.hp=P.maxHp;}},
      {label:"Granaty ×3",price:90,fn:function(){P.grenades+=3;}},
      {label:"Tarcza +10 (trwale, za eridium ◆5)",price:0,eridium:5,fn:function(){P.maxShield+=10;P.shield=P.maxShield;}},
      {label:"Zdrowie +15 (trwale, za eridium ◆5)",price:0,eridium:5,fn:function(){P.maxHp+=15;P.hp=P.maxHp;}}
    ];
    supplies.forEach(function(s){
      var row=BL.el("div","shopRow");
      row.innerHTML='<span class="grow"><b>'+s.label+'</b></span><span class="price">'+(s.eridium?"◆ "+s.eridium:"$ "+s.price)+"</span>";
      row.appendChild(btn("KUP","",function(){
        if(s.eridium){if(P.eridium<s.eridium){BL.toast("ZA MAŁO ERIDIUM!");return;}P.eridium-=s.eridium;}
        else{if(P.money<s.price){BL.toast("ZA MAŁO KASY!");BL.Audio.empty();return;}P.money-=s.price;}
        s.fn();BL.Audio.cash();BL.updateHUD();BL.openShop(vendorName);
      }));
      body.appendChild(row);
    });
    body.appendChild(BL.el("h4","sec","SPRZEDAJ Z PLECAKA"));
    if(!BL.G.backpack.length)body.appendChild(BL.el("p",null,"<small>Plecak pusty.</small>"));
    BL.G.backpack.forEach(function(w,i){
      var row=BL.el("div","shopRow");
      row.innerHTML='<span class="grow"><b style="color:'+BL.RARITY[w.rarity].color+'">'+w.name+"</b><small>"+BL.WTYPES[w.type].name+" • poz "+w.level+"</small></span>"+
        '<span class="price">$ '+BL.fmt(w.price)+"</span>";
      row.appendChild(btn("SPRZEDAJ","",function(){
        BL.G.backpack.splice(i,1);P.money+=w.price;BL.Audio.cash();BL.openShop(vendorName);
      }));
      body.appendChild(row);
    });
    var row2=BL.el("div","btnRow");body.appendChild(row2);
    row2.appendChild(btn("🔄 NOWY TOWAR ($25)","ghost",function(){
      if(P.money<25){BL.toast("ZA MAŁO KASY!");return;}P.money-=25;BL.refreshShop();BL.openShop(vendorName);
    }));
    row2.appendChild(btn("▶ WRÓĆ DO GRY","green",function(){BL.closePanel();}));
  });
};

/* ---------- dialog NPC ---------- */
BL.openDialogue=function(npc){
  var lines=BL.DIALOGUES[npc.id]||["..."];
  var line=BL.pick(lines);
  BL.Audio.blip();
  BL.openPanel("💬 "+npc.name,function(body){
    var box=BL.el("div","npcLine");
    box.innerHTML='<div class="npcName">'+npc.name+' <small style="color:#cfc8ff;font-size:12px">'+npc.role+"</small></div>"+line;
    body.appendChild(box);
    var row=BL.el("div","btnRow");body.appendChild(row);
    if(npc.id==="marcel")row.appendChild(btn("🛒 SKLEP","green",function(){BL.openShop("SKLEP MARCELA");}));
    if(npc.id==="ruby")row.appendChild(btn("🍺 DRINK ($30, +zdrowie)","",function(){
      var P=BL.G.player;
      if(P.money<30){BL.toast("ZA MAŁO KASY!");return;}
      P.money-=30;P.hp=P.maxHp;P.shield=P.maxShield;BL.Audio.pickup();BL.toast("RUBY: Na zdrowie, skarbie!");BL.closePanel();
    }));
    if(npc.id==="clank")row.appendChild(btn("⚙ GENERATOR BRONI","purple",function(){BL.openGenerator();}));
    if(npc.id==="hunter")row.appendChild(btn("🎒 PLECAK","",function(){BL.openInventory();}));
    row.appendChild(btn("▶ DO ZOBACZENIA","green",function(){BL.closePanel();}));
  });
  BL.missionEvent("talk",npc.id);
};

BL.openPause=function(){
  BL.openPanel("☰ PANDORIUM",function(body){
    body.appendChild(BL.el("div","npcLine",
      "<b>Sterowanie iPhone:</b> joystick = ruch (pełne wychylenie = sprint), przeciągaj ekran = kamera, OGIEŃ/ADS/SKOK/E/R/⇄/GRANAT/SKILL po prawej.<br><br>"+
      "<b>Komputer:</b> WASD, mysz, LPM ogień, PPM ADS, Shift sprint, Spacja skok, R przeładowanie, E interakcja, Q granat, F umiejętność, 1–4 broń, I plecak, G generator, Esc pauza.<br><br>"+
      "<b>Cel:</b> wykonuj misje (żółty diament), zbieraj łupy i eridium, kupuj u Marcela, generuj bronie w sandboxie i zabij Gryzaka.<br><br>"+
      "<b>💾 Zapis:</b> postęp (poziom, kasa, broń, plecak, misje) zapisuje się automatycznie co kilka sekund na tym urządzeniu. Po zamknięciu gry użyj KONTYNUUJ na ekranie startowym."));
    var row=BL.el("div","btnRow");body.appendChild(row);
    row.appendChild(btn("▶ GRAJ DALEJ","green",function(){BL.closePanel();}));
    row.appendChild(btn("🎒 PLECAK","",function(){BL.openInventory();}));
    row.appendChild(btn("⚙ GENERATOR","purple",function(){BL.openGenerator();}));
    row.appendChild(btn("💾 ZAPISZ TERAZ","",function(){
      if(BL.saveGame&&BL.saveGame())BL.toast("💾 ZAPISANO!");
      else BL.toast("NIE UDAŁO SIĘ ZAPISAĆ");
    }));
    var armed=false;
    var delBtn=btn("🗑 USUŃ ZAPIS I ZACZNIJ OD NOWA","red",function(){
      if(!armed){armed=true;delBtn.textContent="⚠ NA PEWNO? KLIKNIJ JESZCZE RAZ";return;}
      BL.clearSave();
      location.reload();
    });
    row.appendChild(delBtn);
  });
};
})();
