(function(root){
 'use strict';
 class Game{
  constructor(random=Math.random){this.random=random;this.reset();}
  reset(){this.lane=1;this.elapsed=0;this.distance=0;this.lives=3;this.delivered=0;this.jump=0;this.invulnerable=0;this.objects=[];this.nextSpawn=1;this.serial=0;this.paused=true;this.over=false;this.message='Un don = une montre à offrir.';this.flash=0;}
  move(delta){if(!this.over&&!this.paused)this.lane=Math.max(0,Math.min(2,this.lane+delta));}
  leap(){if(!this.over&&!this.paused&&this.jump<=0)this.jump=.8;}
  toggle(){if(!this.over)this.paused=!this.paused;}
  get speed(){return 95+Math.min(85,this.elapsed/1800*85);}
  recipient(){return this.objects.find(o=>o.kind==='person'&&!o.done&&o.lane===this.lane&&o.z>=.73&&o.z<=1.1);}
  give(name){if(this.paused||this.over)return false;const p=this.recipient();if(!p){this.message='Rapproche-toi sur la même voie, puis appuie sur E.';return false;}p.done=true;p.donor=String(name||'Anonyme');this.delivered++;this.message='Merci '+p.donor+' · une montre offerte !';this.flash=1.8;return true;}
  update(dt){
   if(this.paused||this.over)return;dt=Math.max(0,Math.min(dt,.05));this.elapsed+=dt;this.distance+=this.speed*dt/10;this.jump=Math.max(0,this.jump-dt);this.invulnerable=Math.max(0,this.invulnerable-dt);this.flash=Math.max(0,this.flash-dt);this.nextSpawn-=dt;
   if(this.nextSpawn<=0){this.objects.push({id:++this.serial,kind:this.serial%2?'person':'obstacle',lane:Math.floor(this.random()*3),z:0,done:false});this.nextSpawn=2.15;}
   for(const o of this.objects){o.z+=dt*this.speed/420;if(o.kind==='obstacle'&&!o.done&&o.z>=.94){o.done=true;if(o.lane===this.lane&&this.jump<=0&&this.invulnerable<=0){this.lives--;this.invulnerable=1.5;this.message='Obstacle ! Tes montres restent dans le sac.';if(this.lives<=0){this.over=true;this.message='Fin de course · tes montres sont conservées.';}}}}
   this.objects=this.objects.filter(o=>o.z<1.24);
  }
 }
 function draw(ctx,g,box,stock,time){
  const {x,y,width:w,height:h}=box;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle='#d3ecf0';ctx.fillRect(x,y,w,h);
  ctx.fillStyle='#f8e5bc';for(let i=0;i<5;i++){const xx=x+(i%2?w-42:0),yy=y+40+i*94+(g.distance*5%94);ctx.fillRect(xx,yy,42,75);ctx.fillStyle='#a6c8c8';ctx.fillRect(xx+9,yy+15,12,18);ctx.fillStyle='#f8e5bc';}
  const top=y+55,bottom=y+h,cx=x+w/2;ctx.fillStyle='#64868a';ctx.beginPath();ctx.moveTo(cx-30,top);ctx.lineTo(cx+30,top);ctx.lineTo(x+w-9,bottom);ctx.lineTo(x+9,bottom);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#fff3cf';ctx.lineWidth=2;for(let lane=1;lane<3;lane++){ctx.setLineDash([12,18]);ctx.lineDashOffset=-g.distance*6;ctx.beginPath();ctx.moveTo(cx-30+lane*20,top);ctx.lineTo(x+9+(w-18)*lane/3,bottom);ctx.stroke();}ctx.setLineDash([]);
  const point=(lane,z)=>{const t=Math.pow(Math.max(0,z),1.5),spread=30+(w/2-39)*t;return{x:cx+(lane-1)*spread,y:top+(h-95)*t,s:.35+t*.75};};
  for(const o of [...g.objects].sort((a,b)=>a.z-b.z)){
   const p=point(o.lane,o.z);ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.s,p.s);
   if(o.kind==='obstacle'){ctx.fillStyle='#ef9162';ctx.fillRect(-22,-28,44,28);ctx.fillStyle='#fff6dd';ctx.fillRect(-22,-20,44,7);ctx.fillStyle='#254d4d';ctx.fillRect(-26,-3,52,6);}
   else{ctx.fillStyle=o.done?'#56b391':'#756791';ctx.fillRect(-14,-40,28,35);ctx.fillStyle='#f1c29e';ctx.beginPath();ctx.arc(0,-49,11,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d65b6d';ctx.fillRect(-12,-62,24,8);ctx.strokeStyle='#304c55';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-8,-5);ctx.lineTo(-12,10);ctx.moveTo(8,-5);ctx.lineTo(12,10);ctx.stroke();ctx.font='bold 19px system-ui';ctx.textAlign='center';ctx.fillStyle='#173e3b';ctx.fillText(o.done?'♥':'⌚',0,-76);if(o.done){ctx.font='12px system-ui';ctx.fillText('Merci !',0,-93);}}
   ctx.restore();
  }
  const pp=point(g.lane,1),jump=Math.sin(g.jump/.8*Math.PI)*48;ctx.save();ctx.translate(pp.x,pp.y-jump);if(g.invulnerable>0&&Math.floor(time/90)%2)ctx.globalAlpha=.4;ctx.fillStyle='#df526b';ctx.fillRect(-14,-43,28,33);ctx.fillStyle='#f5cca9';ctx.beginPath();ctx.arc(0,-55,11,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffe3a1';ctx.fillRect(-12,-68,24,9);ctx.strokeStyle='#183f47';ctx.lineWidth=7;const stride=g.paused?0:Math.sin(g.elapsed*14)*8;ctx.beginPath();ctx.moveTo(-7,-10);ctx.lineTo(-11+stride,8);ctx.moveTo(7,-10);ctx.lineTo(11-stride,8);ctx.stroke();ctx.fillStyle='#d6a052';ctx.fillRect(9,-35,17,23);ctx.restore();
  ctx.fillStyle='#173f3b';ctx.fillRect(x,y,w,43);ctx.fillStyle='#fff4d9';ctx.font='bold 16px system-ui';ctx.textAlign='left';ctx.fillText('⌚ '+stock+'   ♥ '+g.lives+'   '+Math.floor(g.distance)+' m',x+10,y+27,w-20);
  if(g.recipient()&&!g.paused&&!g.over){ctx.fillStyle='#fff4d9';ctx.fillRect(x+16,y+h-88,w-32,30);ctx.fillStyle='#17483f';ctx.textAlign='center';ctx.font='bold 15px system-ui';ctx.fillText(stock?'E · OFFRIR UNE MONTRE':'EN ATTENTE DE DONS',cx,y+h-67,w-38);}
  if(g.paused||g.over){ctx.fillStyle='#16483fe8';ctx.fillRect(x+12,y+h/2-70,w-24,140);ctx.textAlign='center';ctx.fillStyle='#ffe3a1';ctx.font='bold 23px system-ui';ctx.fillText(g.over?'Fin de course':g.elapsed?'Pause':'À toi de courir !',cx,y+h/2-27,w-38);ctx.fillStyle='#fff8e8';ctx.font='16px system-ui';ctx.fillText(g.over?'Rejouer garde les montres.':'Démarre depuis la régie.',cx,y+h/2+6,w-38);ctx.fillText('← → · sauter : Espace · offrir : E',cx,y+h/2+34,w-38);}
  ctx.restore();
 }
 const api={Game,draw};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.WatchRunner=api;
})(typeof globalThis!=='undefined'?globalThis:this);
