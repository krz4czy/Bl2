/* PANDORIUM — dźwięk syntezowany WebAudio (iOS: start po dotknięciu) */
(function(){
"use strict";var BL=window.BL;var ctx=null,master=null;
BL.Audio={
 init:function(){
   if(ctx){if(ctx.state==="suspended")ctx.resume();return;}
   try{
     ctx=new (window.AudioContext||window.webkitAudioContext)();
     master=ctx.createGain();master.gain.value=0.5;master.connect(ctx.destination);
     // wiatr pustyni
     var len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0),last=0;
     for(var i=0;i<len;i++){var w=Math.random()*2-1;last=(last+0.02*w)/1.02;d[i]=last*3.2;}
     var src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
     var f=ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=420;
     var g=ctx.createGain();g.gain.value=0.05;
     src.connect(f);f.connect(g);g.connect(master);src.start();
   }catch(e){}
 },
 tone:function(freq,dur,type,vol,slide){
   if(!ctx)return;var o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
   o.type=type||"square";o.frequency.setValueAtTime(freq,t);
   if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,freq+slide),t+dur);
   g.gain.setValueAtTime(vol||0.15,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);
   o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+0.02);
 },
 noise:function(dur,vol,freq){
   if(!ctx)return;var len=Math.floor(ctx.sampleRate*dur),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
   for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
   var s=ctx.createBufferSource();s.buffer=buf;
   var f=ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=freq||1800;
   var g=ctx.createGain();g.gain.value=vol||0.3;
   s.connect(f);f.connect(g);g.connect(master);s.start();
 },
 shoot:function(type){
   if(type==="shotgun"){this.noise(0.22,0.5,900);this.tone(90,0.18,"triangle",0.35,-50);}
   else if(type==="sniper"){this.noise(0.3,0.5,2400);this.tone(140,0.25,"sawtooth",0.22,-100);}
   else if(type==="launcher"){this.noise(0.4,0.4,600);this.tone(70,0.4,"sawtooth",0.3,120);}
   else if(type==="smg"){this.noise(0.07,0.22,2600);this.tone(320,0.05,"square",0.08,-180);}
   else{this.noise(0.11,0.32,2000);this.tone(220,0.09,"square",0.14,-140);}
 },
 reload:function(){this.tone(500,0.06,"square",0.1);var s=this;setTimeout(function(){s.tone(340,0.06,"square",0.12);},180);setTimeout(function(){s.tone(720,0.07,"square",0.14);},420);},
 hit:function(crit){this.tone(crit?1500:1050,0.05,"square",0.1);},
 hurt:function(){this.tone(160,0.16,"sawtooth",0.2,-70);},
 explosion:function(){this.noise(0.7,0.65,500);this.tone(55,0.6,"sine",0.5,-25);},
 pickup:function(){this.tone(880,0.09,"sine",0.16);var s=this;setTimeout(function(){s.tone(1320,0.12,"sine",0.16);},80);},
 cash:function(){this.tone(1560,0.07,"square",0.1);var s=this;setTimeout(function(){s.tone(2090,0.14,"square",0.1);},70);},
 levelup:function(){var s=this;[523,659,784,1046].forEach(function(f,i){setTimeout(function(){s.tone(f,0.22,"square",0.16);},i*110);});},
 quest:function(){var s=this;[392,523,659].forEach(function(f,i){setTimeout(function(){s.tone(f,0.18,"triangle",0.18);},i*100);});},
 blip:function(){this.tone(BL.rand(700,1100),0.05,"square",0.06);},
 empty:function(){this.tone(900,0.04,"square",0.08);}
};
})();
