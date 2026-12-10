(function(root){
 'use strict';
 const palette={ink:'#183B46',cream:'#FFF1D0',teal:'#56B9AA',coral:'#E87363'};
 const people=['Alex','Sam','Camille','Nora','Émile','Charlie'];
 class Game{
  constructor(random=Math.random){this.random=random;this.reset();}
  reset(){this.x=90;this.y=0;this.vy=0;this.vx=0;this.input=0;this.facing=1;this.elapsed=0;this.distance=0;this.lives=3;this.delivered=0;this.invulnerable=0;this.objects=[];this.watches=[];this.carried=[];this.generatedTo=0;this.serial=0;this.paused=true;this.over=false;this.message='Avance, ramasse une montre, puis offre-la avec E.';this.flash=0;this.lastDelivery=null;this.history=[];this.jumpBuffer=0;}
  move(delta){if(!this.paused&&!this.over){this.x=Math.max(35,this.x+delta*45);this.facing=delta<0?-1:1;}}
  setMove(delta){this.input=this.paused||this.over?0:Math.sign(delta);}
  leap(){if(!this.paused&&!this.over)this.jumpBuffer=.14;}
  toggle(){if(!this.over){this.paused=!this.paused;this.input=0;}}
  get speed(){return 175;}
  syncGifts(gifts){const live=new Map(gifts.map(g=>[g.creditId,g]));this.carried=this.carried.filter(g=>live.has(g.id));this.watches=this.watches.filter(g=>live.has(g.id));const known=new Set([...this.carried,...this.watches].map(g=>g.id));for(const gift of gifts){if(this.watches.length>=12)break;if(known.has(gift.creditId))continue;const x=this.x+130+this.watches.length*75;this.watches.push({id:gift.creditId,donor:String(gift.name||'Anonyme'),x});known.add(gift.creditId);}}
  recipient(){return this.objects.find(o=>o.kind==='person'&&!o.done&&Math.abs(o.x-this.x)<75&&this.y<28);}
  give(){if(this.paused||this.over)return null;const p=this.recipient();if(!p){this.message='Approche une personne couchée au sol, puis appuie sur E.';return null;}if(!this.carried.length){this.message='Ramasse d’abord une montre avec le nom du donateur.';return null;}const watch=this.carried.shift();p.done=true;p.changedAt=this.elapsed;p.donor=watch.donor;this.delivered++;this.lastDelivery={id:watch.id,donor:watch.donor,recipient:p.name,variant:p.variant,x:p.x,at:this.elapsed};this.history.unshift({...this.lastDelivery});this.history=this.history.slice(0,12);this.message=watch.donor+' → '+p.name+' · la montre change sa vie !';this.flash=4;return watch.id;}
  update(dt){if(this.paused||this.over)return;dt=Math.max(0,Math.min(dt,.05));this.elapsed+=dt;this.invulnerable=Math.max(0,this.invulnerable-dt);this.flash=Math.max(0,this.flash-dt);this.jumpBuffer=Math.max(0,this.jumpBuffer-dt);if(this.jumpBuffer>0&&this.y===0){this.vy=410;this.jumpBuffer=0;}this.vx=this.input*this.speed;const oldX=this.x;this.x=Math.max(35,this.x+this.vx*dt);if(this.input)this.facing=this.input;this.y+=this.vy*dt;this.vy-=1050*dt;if(this.y<=0){this.y=0;this.vy=0;}this.distance=Math.max(this.distance,(this.x-90)/10);
   while(this.generatedTo<this.x+1100){this.generatedTo+=360+Math.floor(this.random()*180);const id=++this.serial;this.objects.push({id,kind:id%2?'person':'obstacle',x:this.generatedTo,done:false,name:people[id%people.length],variant:Math.floor(this.random()*2)});}
   for(const watch of [...this.watches])if(Math.abs(watch.x-this.x)<30&&this.y<75){this.carried.push(watch);this.watches=this.watches.filter(w=>w!==watch);this.message='Montre de '+watch.donor+' ramassée · E pour offrir.';}
   for(const o of this.objects)if(o.kind==='obstacle'&&!o.done&&Math.min(oldX,this.x)<o.x+22&&Math.max(oldX,this.x)>o.x-22&&this.y<36&&this.invulnerable<=0){o.done=true;this.lives--;this.invulnerable=1.7;this.message='Obstacle ! Tes montres sont conservées.';if(this.lives<=0){this.over=true;this.input=0;this.message='Rejoue : aucun don inutilisé n’est perdu.';}}
   this.objects=this.objects.filter(o=>o.x>this.x-1500||o.done&&this.elapsed-o.changedAt<4);
  }
 }

 const art={};if(typeof Image!=='undefined')for(const name of ['city','jeweler-run-1','jeweler-run-2','recipient-man','recipient-rich','recipient-woman','supercar','barrier','watch']){const im=new Image();im.src='assets/runner-v2/'+name+'.png';art[name]=im;}
 function sprite(ctx,name,x,ground,height,flip=false){const im=art[name];if(!im?.complete||!im.naturalWidth)return;const width=height*im.naturalWidth/im.naturalHeight;ctx.save();ctx.translate(x,ground);if(flip)ctx.scale(-1,1);ctx.drawImage(im,-width/2,-height,width,height);ctx.restore();}
 function label(ctx,text,x,y,max=160,accent=false){ctx.font='bold 15px system-ui';let t=String(text);while(ctx.measureText(t).width>max-18&&t.length>2)t=t.slice(0,-2)+'…';const w=Math.min(max,ctx.measureText(t).width+18);ctx.fillStyle=accent?palette.ink:palette.cream;ctx.fillRect(x-w/2,y-19,w,25);ctx.fillStyle=accent?palette.cream:palette.ink;ctx.textAlign='center';ctx.fillText(t,x,y);}
 function draw(ctx,g,box,stock,time,nextDonor=''){
  const {x,y,width:w,height:h}=box;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.translate(x,y);ctx.scale(w/720,h/410);const ground=342,cam=Math.max(0,g.x-190);ctx.fillStyle=palette.cream;ctx.fillRect(0,0,720,410);const bg=art.city;if(bg?.complete&&bg.naturalWidth){const offset=-(cam*.45)%820;for(let xx=offset-820;xx<720;xx+=820)ctx.drawImage(bg,xx,0,820,410);}
  ctx.fillStyle=palette.ink;ctx.fillRect(0,350,720,4);ctx.fillStyle=palette.cream;ctx.fillRect(0,355,720,55);ctx.strokeStyle=palette.teal;ctx.lineWidth=2;for(let xx=-(cam%90);xx<720;xx+=90){ctx.beginPath();ctx.moveTo(xx,355);ctx.lineTo(xx-20,410);ctx.stroke();}
  for(const watch of g.watches){const xx=watch.x-cam;if(xx< -80||xx>800)continue;const lift=Math.sin(g.elapsed*4+watch.x)*5;sprite(ctx,'watch',xx,ground-32+lift,48);label(ctx,watch.donor,xx,ground-95,155);}
  for(const o of g.objects){const xx=o.x-cam;if(o.kind==='obstacle'){if(xx> -80&&xx<800)sprite(ctx,'barrier',xx,ground,45);continue;}const t=o.done?g.elapsed-o.changedAt:0;
   if(!o.done){sprite(ctx,o.variant?'recipient-woman':'recipient-man',xx,ground,48);label(ctx,o.name,xx,ground-62,125);}
   else{if(t<1.8){sprite(ctx,'recipient-rich',xx,ground,104);label(ctx,o.name+' · riche !',xx,ground-116,175,true);}if(t<.8){ctx.strokeStyle=palette.coral;ctx.lineWidth=3;for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(xx+Math.cos(a)*(35+t*40),ground-60+Math.sin(a)*(35+t*40));ctx.lineTo(xx+Math.cos(a)*(45+t*55),ground-60+Math.sin(a)*(45+t*55));ctx.stroke();}}if(t>.8&&t<4){const carX=xx+(t<1.6?-240*(1-(t-.8)/.8):Math.max(0,t-2)**2*600);sprite(ctx,'supercar',carX,ground+5,78);if(t>1.8)label(ctx,'Merci '+o.donor+' !',carX,ground-85,190,true);}}
  }
  const walking=!g.paused&&Math.abs(g.vx)>0,frame=walking&&Math.floor(g.elapsed*9)%2?'jeweler-run-2':'jeweler-run-1';ctx.save();if(g.invulnerable>0&&Math.floor(time/90)%2)ctx.globalAlpha=.45;sprite(ctx,frame,g.x-cam,ground-g.y,110,g.facing<0);ctx.restore();
  if(g.carried.length){sprite(ctx,'watch',g.x-cam+31,ground-g.y-80,28);label(ctx,g.carried[0].donor,g.x-cam,ground-g.y-125,170,true);}
  const d=g.lastDelivery;if(d&&g.elapsed-d.at<.65){const f=(g.elapsed-d.at)/.65;const wx=g.x+(d.x-g.x)*f-cam; sprite(ctx,'watch',wx,ground-75-Math.sin(f*Math.PI)*70,38);}
  ctx.fillStyle=palette.ink;ctx.fillRect(12,12,320,34);ctx.fillStyle=palette.cream;ctx.textAlign='left';ctx.font='bold 19px system-ui';ctx.fillText('♥ '+g.lives+'    ⌚ '+g.carried.length+' portée(s)    '+Math.floor(g.distance)+' m',25,36);
  const target=g.recipient();if(target&&!g.paused&&!g.over)label(ctx,g.carried.length?'E · OFFRIR À '+target.name:'RAMASSE UNE MONTRE',Math.max(130,Math.min(580,target.x-cam)),ground-150,270,true);
  if(g.paused||g.over){ctx.fillStyle=palette.ink;ctx.fillRect(130,105,460,140);ctx.fillStyle=palette.cream;ctx.textAlign='center';ctx.font='bold 29px system-ui';ctx.fillText(g.over?'Fin de la tournée':g.elapsed?'Pause':'Le bijoutier du quartier',360,148);ctx.font='19px system-ui';ctx.fillText(g.over?'Tes dons inutilisés sont conservés.':'← → avancer · Espace sauter · E offrir',360,186);ctx.fillText('Démarrer / reprendre depuis la régie',360,220);}
  ctx.restore();ctx.save();ctx.strokeStyle=palette.ink;ctx.lineWidth=4;ctx.strokeRect(x,y,w,h);ctx.restore();
 }
 function receipt(ctx,g,box,nextDonor){const {x,y,width:w,height:h}=box;ctx.save();ctx.fillStyle=palette.ink;ctx.fillRect(x,y,w,h);const d=g.lastDelivery;ctx.fillStyle=palette.cream;ctx.font='bold 13px system-ui';ctx.textAlign='left';ctx.fillText(d?'LA DERNIÈRE MONTRE':'PROCHAINE MONTRE',x+12,y+22);sprite(ctx,d?'recipient-rich':'watch',x+43,y+h-10,d?78:65);ctx.fillStyle=palette.teal;ctx.font='bold 16px system-ui';ctx.fillText(d?d.donor:nextDonor||'En attente de dons',x+80,y+48,w-92);ctx.fillStyle=palette.cream;ctx.font='14px system-ui';ctx.fillText(d?'Offerte à '+d.recipient:'À ramasser dans la rue',x+80,y+73,w-92);ctx.fillText(d?'Départ en Lamborghini !':'Chaque montre porte son nom.',x+80,y+94,w-92);ctx.restore();}
 const api={Game,draw,receipt,palette};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.WatchRunner=api;
})(typeof globalThis!=='undefined'?globalThis:this);
