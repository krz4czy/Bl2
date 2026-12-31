/* PANDORIUM — świat: cel-shading, czarne kontury, pustynia, hub, obóz bandytów */
(function(){
"use strict";var BL=window.BL;
var scene,camera,renderer,toonGrad,sunLight;
BL.scene=null;BL.camera=null;BL.renderer=null;
BL.animProps=[]; // {obj,fn(t)}

function gradientMap(){
  var data=new Uint8Array([90,160,220,255]);
  var tex=new THREE.DataTexture(data,4,1,THREE.RedFormat);
  tex.minFilter=THREE.NearestFilter;tex.magFilter=THREE.NearestFilter;tex.needsUpdate=true;
  return tex;
}
BL.toon=function(color,opts){
  opts=opts||{};
  return new THREE.MeshToonMaterial({color:color,gradientMap:toonGrad,
    emissive:opts.emissive||0x000000,emissiveIntensity:opts.emissiveIntensity||1,
    transparent:!!opts.transparent,opacity:opts.opacity!=null?opts.opacity:1,
    side:opts.side||THREE.FrontSide,map:opts.map||null});
};
var outlineMat=null;
BL.outline=function(mesh,scale){
  if(!outlineMat)outlineMat=new THREE.MeshBasicMaterial({color:0x120a18,side:THREE.BackSide});
  var o=new THREE.Mesh(mesh.geometry,outlineMat);
  var s=scale||1.035;o.scale.set(s,s,s);o.raycast=function(){};
  mesh.add(o);return mesh;
};
BL.box=function(w,h,d,color,x,y,z,ry,outline){
  var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),BL.toon(color));
  m.position.set(x||0,y||0,z||0);if(ry)m.rotation.y=ry;
  m.castShadow=true;m.receiveShadow=true;
  if(outline!==false)BL.outline(m,1.03);
  return m;
};
BL.cyl=function(rt,rb,h,color,x,y,z,seg){
  var m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||10),BL.toon(color));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;m.receiveShadow=true;BL.outline(m,1.04);
  return m;
};
BL.sph=function(r,color,x,y,z){
  var m=new THREE.Mesh(new THREE.SphereGeometry(r,14,11),BL.toon(color));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;BL.outline(m,1.05);
  return m;
};
BL.cone=function(r,h,color,x,y,z,seg){
  var m=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg||9),BL.toon(color));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;m.receiveShadow=true;BL.outline(m,1.03);
  return m;
};
function canvasTex(w,h,draw){
  var c=document.createElement("canvas");c.width=w;c.height=h;
  draw(c.getContext("2d"),w,h);
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
BL.signTex=function(lines,bg,fg){
  return canvasTex(512,256,function(g,w,h){
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    g.strokeStyle="#120a18";g.lineWidth=18;g.strokeRect(9,9,w-18,h-18);
    g.fillStyle=fg;g.textAlign="center";g.textBaseline="middle";
    lines.forEach(function(L,i){
      g.font="900 "+(L.size||64)+"px Arial Black, Arial";
      g.fillText(L.text,w/2,h*(i+1)/(lines.length+1));
    });
    g.strokeStyle="rgba(0,0,0,.25)";g.lineWidth=3;
    for(var i=0;i<26;i++){g.beginPath();var x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);g.lineTo(x+30-Math.random()*60,y+8-Math.random()*16);g.stroke();}
  });
};
function sign(lines,bg,fg,w,h){
  var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:BL.signTex(lines,bg,fg),side:THREE.DoubleSide}));
  return m;
}
BL.addCollider=function(x,z,r){BL.G.colliders.push({x:x,z:z,r:r});};

BL.initWorld=function(){
  var canvas=BL.$("game");
  renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:"high-performance"});
  /* DPR 2 + cienie 2048 na iPhonie = czkawka; 1.5 wygląda tak samo, a trzyma płynność */
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,window.innerWidth<900?1.5:1.75));
  renderer.setSize(window.innerWidth,window.innerHeight);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NoToneMapping;
  scene=new THREE.Scene();
  scene.fog=new THREE.Fog(0xf2a65a,70,230);
  camera=new THREE.PerspectiveCamera(74,window.innerWidth/window.innerHeight,0.08,500);
  camera.position.set(0,2,14);
  BL.scene=scene;BL.camera=camera;BL.renderer=renderer;
  toonGrad=gradientMap();

  window.addEventListener("resize",function(){
    camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,window.innerWidth<900?1.5:1.75));
    renderer.setSize(window.innerWidth,window.innerHeight);
  });

  // niebo: gradient + słońce + chmury-komiks
  var skyTex=canvasTex(64,512,function(g,w,h){
    var gr=g.createLinearGradient(0,0,0,h);
    gr.addColorStop(0,"#2e1a6e");gr.addColorStop(0.38,"#7b2ff7");gr.addColorStop(0.62,"#ff7a3c");gr.addColorStop(0.82,"#ffc93f");gr.addColorStop(1,"#ffe9a8");
    g.fillStyle=gr;g.fillRect(0,0,w,h);
  });
  var sky=new THREE.Mesh(new THREE.SphereGeometry(420,24,16),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,fog:false}));
  scene.add(sky);
  var sun=new THREE.Mesh(new THREE.CircleGeometry(26,32),new THREE.MeshBasicMaterial({color:0xfff3b0,fog:false}));
  sun.position.set(-180,120,-330);sun.lookAt(0,10,0);scene.add(sun);
  var sunRing=new THREE.Mesh(new THREE.RingGeometry(29,33,32),new THREE.MeshBasicMaterial({color:0xff9a1f,fog:false,side:THREE.DoubleSide}));
  sunRing.position.copy(sun.position);sunRing.lookAt(0,10,0);scene.add(sunRing);
  for(var ci=0;ci<14;ci++){
    var cloud=new THREE.Group();
    var cm=new THREE.MeshBasicMaterial({color:0xfff1dd,fog:false});
    for(var cj=0;cj<4;cj++){
      var s=new THREE.Mesh(new THREE.SphereGeometry(BL.rand(5,11),10,8),cm);
      s.scale.y=0.38;s.position.set(cj*8-12,BL.rand(-1,1),0);cloud.add(s);
    }
    cloud.position.set(BL.rand(-260,260),BL.rand(70,125),BL.rand(-300,-140));
    scene.add(cloud);
    (function(cl,sp){BL.animProps.push({fn:function(t,dt){cl.position.x+=sp*dt;if(cl.position.x>300)cl.position.x=-300;}});})(cloud,BL.rand(0.6,1.6));
  }
  // planeta na niebie (klimat Pandory)
  var planet=BL.sph(17,0x9b5de5,150,105,-320);planet.material=new THREE.MeshBasicMaterial({color:0x9b5de5,fog:false});
  scene.add(planet);
  var pring=new THREE.Mesh(new THREE.RingGeometry(21,30,40),new THREE.MeshBasicMaterial({color:0xf15bb5,fog:false,side:THREE.DoubleSide,transparent:true,opacity:0.8}));
  pring.position.copy(planet.position);pring.rotation.x=1.25;scene.add(pring);

  var hemi=new THREE.HemisphereLight(0xffe0b3,0x7a4a2b,0.95);scene.add(hemi);
  sunLight=new THREE.DirectionalLight(0xfff0d0,1.9);
  sunLight.position.set(-45,62,-30);sunLight.castShadow=true;
  sunLight.shadow.mapSize.set(1024,1024);
  sunLight.shadow.camera.left=-58;sunLight.shadow.camera.right=58;
  sunLight.shadow.camera.top=58;sunLight.shadow.camera.bottom=-58;
  sunLight.shadow.camera.far=260;sunLight.shadow.bias=-0.0006;
  scene.add(sunLight);scene.add(sunLight.target);
  var fill=new THREE.DirectionalLight(0xb26bff,0.35);fill.position.set(60,30,70);scene.add(fill);

  buildGround();buildMesas();buildHub();buildCamp();buildNature();buildCrystals();buildChestsAndBarrels();
};

function buildGround(){
  var tex=canvasTex(512,512,function(g,w,h){
    g.fillStyle="#e08b3e";g.fillRect(0,0,w,h);
    var cols=["#d17f33","#eda14e","#c9722a","#f2b15e"];
    for(var i=0;i<900;i++){
      g.fillStyle=cols[i%4];g.globalAlpha=0.5;
      g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,BL.rand(4,26),BL.rand(2,9),Math.random()*3,0,7);g.fill();
    }
    g.globalAlpha=0.35;g.strokeStyle="#8a4d16";g.lineWidth=2;
    for(var j=0;j<70;j++){ // kreskowanie komiksowe
      var x=Math.random()*w,y=Math.random()*h;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+16,y+5);g.stroke();
      g.beginPath();g.moveTo(x,y+6);g.lineTo(x+16,y+11);g.stroke();
    }
    g.globalAlpha=1;
  });
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(26,26);
  var ground=new THREE.Mesh(new THREE.CircleGeometry(240,40),new THREE.MeshToonMaterial({map:tex,gradientMap:toonGrad}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  // droga do obozu
  var road=new THREE.Mesh(new THREE.PlaneGeometry(7,120),BL.toon(0xb56a2e));
  road.rotation.x=-Math.PI/2;road.rotation.z=0.32;road.position.set(14,0.02,-38);road.receiveShadow=true;scene.add(road);
}

function mesa(x,z,r,h,color){
  var g=new THREE.Group();
  var body=new THREE.Mesh(new THREE.CylinderGeometry(r*0.62,r,h,9),BL.toon(color));
  body.position.y=h/2;body.castShadow=true;body.receiveShadow=true;BL.outline(body,1.015);g.add(body);
  var band=new THREE.Mesh(new THREE.CylinderGeometry(r*0.8,r*0.86,h*0.16,9),BL.toon(0x9c4a24));
  band.position.y=h*0.55;BL.outline(band,1.015);g.add(band);
  var cap=new THREE.Mesh(new THREE.CylinderGeometry(r*0.66,r*0.62,h*0.1,9),BL.toon(0xe08b3e));
  cap.position.y=h*0.98;g.add(cap);
  g.position.set(x,0,z);g.rotation.y=BL.rand(0,3);scene.add(g);
  if(r<26)BL.addCollider(x,z,r*0.95);
  return g;
}
function buildMesas(){
  mesa(-70,-95,34,42,0xc25e33);mesa(85,-110,40,52,0xb5532a);mesa(-120,-30,30,36,0xc97a3e);
  mesa(125,10,34,40,0xc25e33);mesa(-40,-150,46,58,0xa84e2c);mesa(40,-165,38,48,0xc97a3e);
  mesa(-95,60,30,30,0xb5532a);mesa(105,75,36,38,0xc25e33);mesa(0,130,44,44,0xb5532a);
  mesa(-52,-38,10,13,0xd97c3e);mesa(58,-20,8,10,0xd97c3e);mesa(-34,42,9,11,0xd97c3e);
}

function shack(x,z,ry,color,roofColor,signLines){
  var g=new THREE.Group();
  var walls=BL.box(7,3.6,5.4,color,0,1.8,0);g.add(walls);
  var roof=BL.box(7.8,0.35,6.2,roofColor,0,3.85,0);roof.rotation.z=0.06;g.add(roof);
  var door=BL.box(1.3,2.5,0.16,0x3a2415,-1.6,1.25,2.75);g.add(door);
  var win=BL.box(1.5,1.1,0.14,0x9be7ff,1.5,2.1,2.75);win.material=BL.toon(0x9be7ff,{emissive:0x2a6b8a});g.add(win);
  var pipe=BL.cyl(0.16,0.16,1.6,0x555566,2.6,4.6,-1.4);g.add(pipe);
  if(signLines){var s=sign(signLines,"#1c1633","#ffcf3f",5.6,1.7);s.position.set(0,4.9,2.2);s.rotation.x=-0.08;g.add(s);}
  g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
  BL.addCollider(x,z,4.4);
  return g;
}
function buildHub(){
  // miasteczko startowe „Fyrestone 2.0" -> oryginalnie: PYŁOWO
  shack(-11,2,0.5,0xd9a05b,0xe8432d,[{text:"SKLEP MARCELA",size:56},{text:"BROŃ • AMUNICJA",size:40}]);
  shack(11,-1,-0.45,0xc97a8a,0x7b2ff7,[{text:"BAR RUBY",size:64},{text:"DRINKI I PLOTKI",size:40}]);
  shack(-13,-13,0.9,0x8ab5c9,0x3a6b4f,[{text:"PYŁOWO",size:72}]);
  shack(13,-14,-0.8,0xd9c25b,0xb5532a,[{text:"SERWIS CLANKA",size:50}]);
  // łuk wejściowy
  var p1=BL.box(0.8,6.4,0.8,0x8a5a2b,-5,3.2,10),p2=BL.box(0.8,6.4,0.8,0x8a5a2b,5,3.2,10);
  var beam=BL.box(12,1.1,0.7,0xb5532a,0,6.6,10);
  scene.add(p1,p2,beam);BL.addCollider(-5,10,0.8);BL.addCollider(5,10,0.8);
  var welcome=sign([{text:"WITAJ W PYŁOWIE",size:58},{text:"populacja: malejąca",size:38}],"#ffcf3f","#1c1633",9,2.6);
  welcome.position.set(0,6.6,10.45);scene.add(welcome);
  // automat z amunicją / zdrowiem
  var vend=new THREE.Group();
  vend.add(BL.box(1.6,2.6,1,0xe8432d,0,1.3,0));
  var vs=sign([{text:"AMMO",size:90},{text:"-O-MAT",size:70}],"#1c1633","#7dff6a",1.45,1.5);
  vs.position.set(0,1.75,0.53);vend.add(vs);
  vend.add(BL.box(1.1,0.5,0.1,0x111122,0,0.55,0.53));
  vend.position.set(-6.5,0,-6);vend.rotation.y=0.7;scene.add(vend);BL.addCollider(-6.5,-6,1.1);
  BL.vendingPos=new THREE.Vector3(-6.5,1.4,-6);
  // tablica misji
  var board=new THREE.Group();
  board.add(BL.box(0.25,2.2,0.25,0x8a5a2b,-1.2,1.1,0));board.add(BL.box(0.25,2.2,0.25,0x8a5a2b,1.2,1.1,0));
  board.add(BL.box(3.2,2,0.18,0xd9b380,0,2.1,0));
  var bs=sign([{text:"MISJE",size:96},{text:"nagrody w $",size:52}],"#f4e3bb","#7a2d12",2.9,1.8);
  bs.position.set(0,2.1,0.12);board.add(bs);
  board.position.set(5.5,0,6);board.rotation.y=-0.4;scene.add(board);BL.addCollider(5.5,6,1.4);
  // skrzynie ozdobne + beczki w hubie
  [[-4,7],[4.5,-9],[-9,-9],[9,5]].forEach(function(p){
    var c=BL.box(1.1,1.1,1.1,0xb5532a,p[0],0.55,p[1],BL.rand(0,3));scene.add(c);BL.addCollider(p[0],p[1],0.9);
  });
  // latarnie
  [[-7,10],[7,10],[-7,-10],[7,-10]].forEach(function(p){
    var pole=BL.cyl(0.09,0.12,4.2,0x333344,p[0],2.1,p[1],8);scene.add(pole);
    var lamp=BL.sph(0.34,0xffcf3f,p[0],4.4,p[1]);lamp.material=BL.toon(0xffcf3f,{emissive:0xcc8800});scene.add(lamp);
    BL.addCollider(p[0],p[1],0.4);
  });
  // wieża ciśnień
  var tower=new THREE.Group();
  [[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]].forEach(function(p){tower.add(BL.cyl(0.14,0.14,9,0x8a5a2b,p[0],4.5,p[1],6));});
  tower.add(BL.cyl(2.6,2.6,3.4,0xc97a3e,0,10.4,0,12));
  tower.add(BL.cone(3,1.8,0xe8432d,0,13,0,12));
  tower.position.set(-22,0,-22);scene.add(tower);BL.addCollider(-22,-22,3);
}

function buildCamp(){
  // obóz bandytów na północy (z=-70)
  var cx=18,cz=-72;
  for(var i=0;i<6;i++){
    var a=i/6*Math.PI*2,x=cx+Math.cos(a)*17,z=cz+Math.sin(a)*15;
    var tent=new THREE.Group();
    var t=BL.cone(3.1,3.6,i%2?0xb5532a:0x6e7b3a,0,1.8,0,7);tent.add(t);
    tent.add(BL.box(1.1,1.7,0.14,0x2a1a0e,0,0.85,2.55));
    tent.position.set(x,0,z);tent.rotation.y=-a+Math.PI/2;scene.add(tent);BL.addCollider(x,z,3);
  }
  // palisada
  for(var j=0;j<26;j++){
    var aa=j/26*Math.PI*2;
    if(Math.abs(aa-Math.PI/2)<0.32)continue; // wejście od południa
    var px=cx+Math.cos(aa)*24,pz=cz+Math.sin(aa)*21;
    var stake=BL.cyl(0.16,0.22,BL.rand(2.6,3.6),0x8a5a2b,px,1.5,pz,6);
    stake.rotation.z=BL.rand(-0.08,0.08);scene.add(stake);BL.addCollider(px,pz,0.55);
  }
  var campSign=sign([{text:"OBÓZ BANDYTÓW",size:54},{text:"wstęp = śmierć",size:42}],"#3a0d0d","#ff6a4a",8,2.4);
  campSign.position.set(cx,4.6,cz+22);scene.add(campSign);
  scene.add(BL.box(0.3,4.6,0.3,0x5a3a1e,cx-3.6,2.3,cz+22));scene.add(BL.box(0.3,4.6,0.3,0x5a3a1e,cx+3.6,2.3,cz+22));
  // ognisko
  var fire=new THREE.Group();
  for(var k=0;k<7;k++){var log=BL.cyl(0.11,0.11,1.4,0x5a3a1e,Math.cos(k)*0.5,0.15,Math.sin(k)*0.5,6);log.rotation.z=Math.PI/2;log.rotation.y=k;fire.add(log);}
  var flame=BL.cone(0.75,2,0xff7a1f,0,1.1,0,8);flame.material=BL.toon(0xff7a1f,{emissive:0xcc4400,transparent:true,opacity:0.92});
  var flame2=BL.cone(0.42,1.4,0xffcf3f,0,1,0,8);flame2.material=BL.toon(0xffcf3f,{emissive:0xdd9900,transparent:true,opacity:0.95});
  fire.add(flame,flame2);fire.position.set(cx,0,cz);scene.add(fire);
  BL.animProps.push({fn:function(t){flame.scale.set(1+Math.sin(t*11)*0.14,1+Math.sin(t*13)*0.2,1);flame2.rotation.y=t*3;}});
  var fl=new THREE.PointLight(0xff8a2a,1.6,20);fl.position.set(cx,2.4,cz);scene.add(fl);
  // wraki aut
  [[cx-11,cz+7,0.7,0xe8432d],[cx+12,cz-6,-0.5,0x37a8c8],[-26,-52,1.2,0xffcf3f]].forEach(function(c){
    var car=new THREE.Group();
    car.add(BL.box(4.4,0.9,2,c[3],0,0.75,0));
    car.add(BL.box(2.2,0.85,1.8,0x2a2a3a,-0.2,1.55,0));
    [[-1.5,1],[1.5,1],[-1.5,-1],[1.5,-1]].forEach(function(w){
      var wheel=BL.cyl(0.48,0.48,0.35,0x1c1c22,w[0],0.48,w[1],12);wheel.rotation.x=Math.PI/2;car.add(wheel);
    });
    car.position.set(c[0],0,c[1]);car.rotation.y=c[2];scene.add(car);BL.addCollider(c[0],c[1],2.6);
  });
}

function buildNature(){
  var i,x,z;
  for(i=0;i<42;i++){ // kaktusy
    x=BL.rand(-95,95);z=BL.rand(-115,55);
    if(Math.abs(x)<18&&z>-24&&z<16)continue;
    var cactus=new THREE.Group();
    cactus.add(BL.cyl(0.34,0.42,BL.rand(2,3.4),0x3f9e4d,0,1.4,0,9));
    var arm=BL.cyl(0.2,0.24,1.1,0x3f9e4d,0.65,1.9,0,8);cactus.add(arm);
    cactus.add(BL.cyl(0.2,0.2,0.7,0x3f9e4d,0.38,1.45,0,8)).children;
    cactus.children[2].rotation.z=Math.PI/2;
    var flower=BL.sph(0.2,0xf15bb5,0,2.95,0);cactus.add(flower);
    cactus.position.set(x,0,z);cactus.rotation.y=BL.rand(0,3);
    var sc=BL.rand(0.8,1.5);cactus.scale.set(sc,sc,sc);
    scene.add(cactus);BL.addCollider(x,z,0.7);
  }
  for(i=0;i<70;i++){ // skały
    x=BL.rand(-110,110);z=BL.rand(-130,70);
    if(Math.abs(x)<16&&z>-22&&z<15)continue;
    var r=BL.rand(0.5,2.1);
    var rock=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),BL.toon(BL.pick([0xa85f33,0x8a6a55,0xc97a3e])));
    rock.position.set(x,r*0.45,z);rock.rotation.set(BL.rand(0,3),BL.rand(0,3),0);
    rock.castShadow=true;rock.receiveShadow=true;BL.outline(rock,1.04);scene.add(rock);
    if(r>0.9)BL.addCollider(x,z,r*0.95);
  }
  for(i=0;i<26;i++){ // suche krzaki / kości
    x=BL.rand(-90,90);z=BL.rand(-110,50);
    var bush=BL.cone(BL.rand(0.5,0.9),BL.rand(0.7,1.2),0x9c7a2e,x,0.45,z,6);
    scene.add(bush);
  }
  // szkielet wielkiego stwora (klimat)
  var skel=new THREE.Group();
  for(i=0;i<7;i++){
    var rib=new THREE.Mesh(new THREE.TorusGeometry(3.4-i*0.22,0.17,8,18,Math.PI),BL.toon(0xf4e8d0));
    rib.position.set(i*1.5-4.5,0.1,0);rib.rotation.y=Math.PI/2;rib.castShadow=true;BL.outline(rib,1.05);skel.add(rib);
  }
  var skull=BL.box(3.4,1.7,2,0xf4e8d0,7.4,0.9,0);skel.add(skull);
  skel.add(BL.cone(0.3,2.2,0xf4e8d0,8.6,0.5,0.9,7));
  skel.position.set(-38,0,-58);skel.rotation.y=0.6;scene.add(skel);BL.addCollider(-38,-58,5);
}

BL.crystals=[];
function buildCrystals(){
  var spots=[[-30,-34],[36,-40],[-18,-78],[52,-66],[-44,-14],[30,22]];
  spots.forEach(function(p,i){
    var g=new THREE.Group();
    for(var j=0;j<4;j++){
      var h=BL.rand(1.1,2.3);
      var c=new THREE.Mesh(new THREE.OctahedronGeometry(0.42,0),
        BL.toon(0xc04dff,{emissive:0x7b1fa2,emissiveIntensity:0.9}));
      c.scale.y=h;c.position.set(BL.rand(-0.7,0.7),h*0.42,BL.rand(-0.7,0.7));
      c.rotation.z=BL.rand(-0.35,0.35);BL.outline(c,1.06);g.add(c);
    }
    g.position.set(p[0],0,p[1]);scene.add(g);
    BL.crystals.push({group:g,x:p[0],z:p[1],taken:false,id:i});
    BL.animProps.push({fn:function(t){g.rotation.y=t*0.4+i;}});
  });
}

function chest(x,z,ry,rare){
  var g=new THREE.Group();
  var bodyC=rare?0x3a2a6e:0x6e4a22,trim=rare?0xffcf3f:0x37c8ff;
  g.add(BL.box(1.9,0.85,1.15,bodyC,0,0.45,0));
  var lid=BL.box(1.9,0.42,1.15,bodyC,0,1.05,-0.1);lid.rotation.x=-0.12;g.add(lid);
  g.add(BL.box(1.96,0.16,1.2,trim,0,0.88,0));
  g.add(BL.box(0.34,0.44,0.14,0xffcf3f,0,0.85,0.62));
  g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);BL.addCollider(x,z,1.25);
  BL.G.chests.push({group:g,lid:lid,x:x,z:z,opened:false,rare:!!rare});
}
function barrel(x,z,element){
  var colors={fire:0xe8432d,shock:0x2a7fd0,corrosive:0x5fae2e,explosive:0xffcf3f};
  var g=new THREE.Group();
  var b=BL.cyl(0.55,0.55,1.35,colors[element]||0xe8432d,0,0.68,0,13);g.add(b);
  g.add(BL.cyl(0.58,0.58,0.14,0x22222e,0,1.05,0,13));
  g.add(BL.cyl(0.58,0.58,0.14,0x22222e,0,0.35,0,13));
  var s=sign([{text:element==="fire"?"🔥":element==="shock"?"⚡":element==="corrosive"?"☣":"💥",size:110}],"#ffffff","#111111",0.62,0.62);
  s.position.set(0,0.72,0.57);g.add(s);
  g.position.set(x,0,z);scene.add(g);BL.addCollider(x,z,0.75);
  var rec={group:g,mesh:b,x:x,z:z,element:element,hp:22,dead:false};
  b.userData.barrel=rec;
  BL.G.barrels.push(rec);
}
function buildChestsAndBarrels(){
  chest(8.5,-7.5,-0.7,false);          // w hubie, za sklepem
  chest(18,-84,0.2,true);              // obóz bandytów, rzadka
  chest(-36,-55,0.9,false);            // przy szkielecie
  chest(44,-30,-1.1,false);
  chest(-14,26,2.6,true);
  barrel(14,-58,"explosive");barrel(22,-58,"fire");barrel(9,-72,"shock");barrel(27,-72,"corrosive");
  barrel(-20,-40,"fire");barrel(34,-46,"explosive");barrel(-8,-20,"shock");barrel(24,-18,"fire");
  barrel(0,-96,"explosive");barrel(-3,-96,"fire");
}
BL.spawnBarrelAt=barrel;
BL.updateSun=function(){
  if(!sunLight||!BL.G.player.pos)return;
  var p=BL.G.player.pos;
  var gx=Math.round(p.x/4)*4,gz=Math.round(p.z/4)*4;
  sunLight.position.set(gx-45,62,gz-30);
  sunLight.target.position.set(gx,0,gz);
};
})();
