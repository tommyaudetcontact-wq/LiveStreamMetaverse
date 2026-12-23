import { createClay } from './assets/clay.js?v=9';
import { SantaGame, SantaVoices, drawSantaGame } from './assets/santa-game.mjs?v=9';
const previewMode=typeof location!=='undefined'&&new URLSearchParams(location.search).has('preview');
const $=id=>document.getElementById(id), canvas=$('game'),ctx=canvas.getContext('2d'),video=$('video');
const {Engine,Bodies,Body,Composite,Events}=Matter;
const engine=Engine.create({gravity:{x:0,y:1.35},positionIterations:12,velocityIterations:10,enableSleeping:true});
let level=1,nextLevelAt=0,lastThrow=null;
function updateLevel(now=performance.now()){
 if(!isSlingMode())return;
 if(won&&nextLevelAt&&now>=nextLevelAt){
  if(held)release(false);
  for(const b of [...gifts])if(b.gift.state==='flying')removeGift(b);
  level++;nextLevelAt=0;if(mode==='bubble')makeBubbleBoard();else makeTower();pumpQueue(now);
 }
}
let W=540,H=960;const floor=900;let mode='basket',score=0,gifts=[],blocks=[],enemies=[],won=false,lastLayout=-1,layoutName='',held=null,hands=[],mask=null,maskW=0,maskH=0,pose=null,hand=null,stream=null,lastVideo=-1,lastDetect=0,lastFrame=0,acc=0,activeValue=1,hoopX=485,hoopY=330,previousHoopY=330,trackingAt=0,handSeenAt=0,holdAt=0,started=false,particles=[],towerReady=0;
const boundary=[Bodies.rectangle(270,925,560,50,{isStatic:true}),Bodies.rectangle(-15,480,30,960,{isStatic:true}),Bodies.rectangle(555,480,30,960,{isStatic:true})];Composite.add(engine.world,boundary);
let rim=[Bodies.circle(W-100,330,6,{isStatic:true}),Bodies.circle(W-10,330,6,{isStatic:true}),Bodies.rectangle(W-4.5,292,9,105,{isStatic:true})];
const sling={x:155,y:720,maxPull:95,loaded:null,reloadAt:0};
const towerSlingPosition={x:155,y:720};let slingDrag=null;
function slingHandleHit(p){return mode==='tower'&&Math.abs(p.x-sling.x)<25&&p.y>sling.y+28&&p.y<sling.y+87}
function moveSling(x,y){sling.x=clamp(x,35,W-35);sling.y=clamp(y,280,floor-87);towerSlingPosition.x=sling.x;towerSlingPosition.y=sling.y;if(sling.loaded)Body.setPosition(sling.loaded,{x:sling.x,y:sling.y})}
const bubble=new BubblePopper.Board({width:W}),pool=new BubblePopper.Pool({width:W,height:floor-185});
const ticTacToe=new GiftTicTacToe.Board();let tttMessage='',tttCache='';const tttUndoHistory=[];
const clay = createClay({
 preview: previewMode,
 isActive: () => mode === 'clay',
 topDonor: () => topDonors()[0]?.name || ''
});
const santaVoices = new SantaVoices();
const santa = new SantaGame({ Matter, voices: santaVoices, storage: previewMode ? null : localStorage });
const santaBackground = new Image();
santaBackground.src = 'assets/santa/north-pole.webp';
const runner=new WatchRunner.Game();let runnerGiftRevision='';const runnerKeys=new Set();
const ninja=new GiftNinja.Game();let ninjaPointer=null,ninjaFingerSerial=0;const ninjaFingerTracks=new Map();
const tetris=new GiftTetris.Board();let tetrisGift=null,tetrisUndo=null,tetrisClock=0,tetrisPointer=null,tetrisPinch=false,tetrisGripX=0,tetrisPieceX=0;
const tetrisArea={x:30,y:230,cell:28,rowHeight:32,width:280,height:640};
const tetrisCamera={x:334,y:230,width:180,height:320};
const tetrisRanking={x:334,y:580,width:180,height:290};
const donorTotals=new Map(),creditedGifts=new Set();let donorSerial=0;
const donorStorageKey='hoop-live-donors-v1';
function loadDonors(){try{const saved=JSON.parse(localStorage.getItem(donorStorageKey)||'null');if(!saved)return;donorSerial=Number.isSafeInteger(saved.serial)&&saved.serial>=0?saved.serial:0;for(const row of saved.rows||[])if(typeof row.name==='string'&&row.name.length<=120&&Number.isFinite(row.value)&&row.value>0&&Number.isSafeInteger(row.order)&&row.order>=0)donorTotals.set(row.name,{name:row.name,value:row.value,order:row.order});for(const id of saved.ids||[])if(typeof id==='string')creditedGifts.add(id)}catch{}}
function persistDonors(){try{localStorage.setItem(donorStorageKey,JSON.stringify({serial:donorSerial,rows:[...donorTotals.values()],ids:[...creditedGifts]}))}catch{}}
loadDonors();
function creditDonor(id,name,value,isTest){if(previewMode||isTest||creditedGifts.has(id)||!Number.isFinite(value)||value<=0)return;creditedGifts.add(id);const key=String(name).trim().normalize('NFC')||'Anonyme',old=donorTotals.get(key);donorTotals.set(key,{name:key,value:(old?.value||0)+value,order:old?.order??donorTotals.size});persistDonors()}
function topDonors(){return [...donorTotals.values()].sort((a,b)=>b.value-a.value||a.order-b.order).slice(0,3)}
function isSlingMode(){return mode==='tower'||mode==='bubble'}
const types={rose:{icon:'🌹',value:1,r:23,color:'#ff8eaa',density:.0012},heart:{icon:'💖',value:10,r:29,color:'#e88dff',density:.003},star:{icon:'⭐',value:100,r:37,color:'#ffdc77',density:.007}};
function toast(s){$('toast').textContent=s}function setScore(n){score=n;$('score').textContent=n}
const standings=new Map();let basketOrder=0;
try{const saved=JSON.parse(localStorage.getItem('hoop-live-baskets-v1')||'[]');if(Array.isArray(saved))for(const row of saved){if(typeof row.name==='string'&&row.name.length<=24&&Number.isSafeInteger(row.count)&&row.count>0&&Number.isSafeInteger(row.order)&&row.order>=0){standings.set(row.name,{name:row.name,count:row.count,order:row.order});basketOrder=Math.max(basketOrder,row.order)}}}catch{}
function topBasketNames(){return [...standings.values()].sort((a,b)=>b.count-a.count||a.order-b.order).slice(0,3)}
function recordBasket(name){if(previewMode)return;name=String(name).trim().normalize('NFC')||'Anonyme';const previous=standings.get(name);standings.set(name,{name,count:(previous?.count||0)+1,order:++basketOrder});try{localStorage.setItem('hoop-live-baskets-v1',JSON.stringify([...standings.values()]))}catch{}}
function resetRanking(){donorTotals.clear();persistDonors();standings.clear();basketOrder=0;try{localStorage.removeItem('hoop-live-baskets-v1')}catch{}toast('Classement de stream remis à zéro.')}
function drawLeaderboard(now){
 const top=topDonors().map(r=>({...r,count:r.value})),unit=' point';ctx.save();ctx.fillStyle='#16483f';ctx.fillRect(18,100,W-36,72);ctx.fillStyle='#ffe3a1';ctx.font='bold 17px system-ui';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText('TOP 3 · DONATEURS DU STREAM',32,122);
 ctx.beginPath();ctx.rect(30,128,W-60,38);ctx.clip();ctx.font='bold 23px system-ui';ctx.fillStyle='#eef3f9';
 if(!top.length){ctx.font='19px system-ui';ctx.fillText('Les premiers dons ouvrent le classement',32,152)}
 else{const text=top.map((r,i)=>['🥇','🥈','🥉'][i]+' '+r.name+' · '+r.count+unit+(r.count>1?'s':'')).join('     /     '),width=ctx.measureText(text).width+90;
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced){const row=top[Math.floor(now/5000)%top.length];ctx.fillText((top.indexOf(row)+1)+'. '+row.name+' · '+row.count+unit+(row.count>1?'s':''),32,154)}
  else{const offset=(now*.045)%width;for(let x=32-offset;x<W;x+=width)ctx.fillText(text,x,154)}
 }ctx.restore();
}
const donationRates={tiktok:1,facebook:1};try{const rates=JSON.parse(localStorage.getItem('hoop-live-rates-v1')||'null');for(const key of ['tiktok','facebook'])if(Number.isFinite(rates?.[key])&&rates[key]>0&&rates[key]<=100)donationRates[key]=rates[key]}catch{}
let giftReserve=[];try{const saved=JSON.parse(localStorage.getItem('hoop-live-reserve-v1')||'[]');if(Array.isArray(saved))giftReserve=saved.filter(g=>types[g.type]&&typeof g.name==='string'&&g.creditId&&g.profile).slice(0,5000)}catch{}
function persistGiftReserve(){if(previewMode)return;try{localStorage.setItem('hoop-live-reserve-v1',JSON.stringify(giftReserve))}catch{}}

function restoreReserve(){if(mode==='santa'){while(giftReserve.length){const entry=giftReserve[0];if(!santa.add(entry))break;giftReserve.shift()}persistGiftReserve();return;}while(mode!=='clay'&&mode!=='runner'&&mode!=='camera'&&mode!=='nova'&&mode!=='comic'&&giftReserve.length&&!(mode==='pool'&&pool.full)&&gifts.filter(b=>b.gift.state!=='flying').length<(mode==='pool'?200:30)){const next=giftReserve[0];if(!gift(next.type,next.name,next.live,next.creditId,next.profile))break;giftReserve.shift()}persistGiftReserve()}
function switchMode(next){handGuard.reset();if(mode==='santa'){giftReserve=[...santa.releaseWaiting(),...giftReserve];persistGiftReserve();santa.setActive(false);}if(mode==='runner'){runner.paused=true;runner.setMove(0);runnerKeys.clear();}
 const waiting=gifts.filter(b=>b.gift.state!=='flying').map(b=>({type:b.gift.type,name:b.gift.name,live:b.gift.live,creditId:b.gift.creditId,profile:b.gift.profile}));
 giftReserve=[...waiting,...giftReserve];persistGiftReserve();cameraViews[cameraViewKey(mode)]=cameraPlacement;cameraPlacement=cameraViews[cameraViewKey(next)];mode=next;W=next==='ninja'?960:540;H=next==='ninja'?540:960;canvas.width=W;canvas.height=H;$('controlRoot').classList?.toggle('ninja-view',next==='ninja');$('stage').classList?.toggle('ninja-mode',next==='ninja');$('cameraZoom').value=Math.round(cameraPlacement.zoom*100);$('cameraZoomValue').textContent=Math.round(cameraPlacement.zoom*100)+' %';clear();restoreReserve();santa.setActive(mode==='santa');
 const stage=$('stage');stage.classList?.remove('christmas-switch');void stage.offsetWidth;stage.classList?.add('christmas-switch');
}
function gift(type='rose',name=$('name').value,live=null,creditId=null,profile=null){
 if(mode==='clay'){
  if(!live || live.isTest) clay.simulate(GiftTiers.describe(live,donationRates,type).cents,name);
  else {
   countClayGift(live);
   creditDonor(live.id || 'live-' + live.sequence, live.name, live.value, false);
  }
  return true;
 }
 if(mode==='comic'&&window.comicReceiveGift){const e=live||{id:'comic-manual-'+crypto.randomUUID(),platform:'test',name,value:1,isTest:true};const ok=window.comicReceiveGift(e,profile||GiftTiers.describe(live,donationRates,type));creditDonor(e.id||'live-'+e.sequence,name,e.value,!!e.isTest);return ok;}
 profile??=GiftTiers.describe(live,donationRates,type);type=profile.type;
 const freshDonation=creditId==null;creditId??=live?.id||(Number.isFinite(live?.sequence)?'live-'+live.sequence:'manual-'+(++donorSerial));
 if(mode==='santa'){const accepted=santa.add({type,name,live:live?{...live}:null,creditId,profile});if(accepted)creditDonor(creditId,name,live?.value??types[type].value,!!live?.isTest);return accepted;}
 if(mode==='runner'||mode==='camera'||mode==='nova'){giftReserve.push({type,name,live:live?{...live}:null,creditId,profile});persistGiftReserve();creditDonor(creditId,name,live?.value??types[type].value,!!live?.isTest);toast(mode==='runner'?'⌚ '+name+' offre une montre !':'🎁 Cadeau conservé pour le prochain jeu.');return true}
 if(mode==='pool'&&pool.full){toast('Piscine pleine ! Lance une nouvelle piscine pour continuer.');return}
 if(gifts.filter(b=>b.gift.state!=='flying').length>=(mode==='pool'?200:30)){toast('File pleine : lance un cadeau avant d’en ajouter.');return}
 started=true;$('welcome').hidden=true;
 const t=live?{...types[type],value:live.value,icon:live.icon,r:types[type].r,density:types[type].density}:{...types[type]};if(mode==='bubble')t.r=bubble.radius;const b=Bodies.circle(65+Math.random()*180,95,t.r,{restitution:.55,friction:.35,frictionAir:.003,density:t.density});
 b.gift={...t,profile,creditId,name:name.trim()||'Anonyme',type,launched:false,cooldown:0,state:isSlingMode()||mode==='tetris'||mode==='ninja'||mode==='tictactoe'?'queued':'free',live:live?{...live}:null};gifts.push(b);creditDonor(creditId,b.gift.name,t.value,!!live?.isTest);if(mode==='tetris'&&!live&&freshDonation)donationChime.play();
 if(mode==='bubble'){b.gift.bubbleColor=bubble.chooseColor();b.gift.color=BubblePopper.palette[b.gift.bubbleColor].color}
 if(mode==='tetris'||mode==='ninja'||mode==='tictactoe'){Body.setStatic(b,true)}else if(isSlingMode()){Body.setStatic(b,true);pumpQueue(performance.now())}else{if(mode==='pool'){Body.setPosition(b,{x:t.r+Math.random()*(W-2*t.r),y:190});pool.add(b.gift.name,t.value,t.r,!!live?.isTest);if(pool.full)burst(W/2,300,'#ffe3a1')}Composite.add(engine.world,b);}
 toast(live?(live.isTest?'[TEST] ':'')+live.name+' · '+live.giftName+' · '+live.quantity+(live.unit==='stars'?' étoiles':' cadeau(x)'):(isSlingMode()?b.gift.name+' rejoint la file '+t.icon:`${b.gift.name} envoie ${t.icon} · ${t.value} point${t.value>1?'s':''}`));return b;
}
function pumpQueue(now){
 if(!isSlingMode()||won||sling.loaded||now<sling.reloadAt||mode==='bubble'&&(bubble.lost||gifts.some(b=>b.gift.state==='flying')))return;
 const b=gifts.find(b=>b.gift.state==='queued');if(!b)return;
 if(mode==='bubble'&&!bubble.colors().includes(b.gift.bubbleColor)){b.gift.bubbleColor=bubble.chooseColor();b.gift.color=BubblePopper.palette[b.gift.bubbleColor].color}
 b.gift.state='loaded';sling.loaded=b;Body.setPosition(b,{x:sling.x,y:sling.y});Body.setStatic(b,true);Composite.add(engine.world,b);
}
function slingVelocity(b){
 const dx=sling.x-b.position.x,dy=sling.y-b.position.y,k=.23*(+$('gain').value||1.5);
 let x=dx*k,y=dy*k;const speed=Math.hypot(x,y);if(mode==='bubble'){y=-Math.max(6,Math.abs(y));const bubbleSpeed=Math.min(30,Math.max(16,Math.hypot(x,y)));const length=Math.hypot(x,y);x=x/length*bubbleSpeed;y=y/length*bubbleSpeed}else if(speed>36){x*=36/speed;y*=36/speed}return{x,y};
}
function releaseSling(launch){
 if(!held)return;const b=held.b,pull=Math.hypot(b.position.x-sling.x,b.position.y-sling.y);held=null;
 if(!launch||pull<8){Body.setPosition(b,{x:sling.x,y:sling.y});toast('Cadeau prêt · tire en arrière puis sépare le pouce et l’index.');return}
 saveThrow(b);const v=slingVelocity(b);if(mode==='bubble'){b.frictionAir=0;b.friction=0;b.frictionStatic=0;b.restitution=1}
 Body.setStatic(b,false);Matter.Sleeping.set(b,false);Body.setVelocity(b,v);
 b.gift.state='flying';b.gift.launched=true;b.gift.shotAt=performance.now();b.gift.cooldown=Infinity;
 sling.loaded=null;sling.reloadAt=performance.now()+650;
 toast('Lancé ! '+b.gift.name+' · cadeau suivant en préparation.');
}
function drawSling(now){
 if(!isSlingMode())return;
 const b=sling.loaded,p=b?.position||sling;
 ctx.save();ctx.lineCap='round';ctx.strokeStyle='#ad784b';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(sling.x,sling.y+75);ctx.lineTo(sling.x,sling.y+32);ctx.lineTo(sling.x-21,sling.y-5);ctx.moveTo(sling.x,sling.y+32);ctx.lineTo(sling.x+21,sling.y-5);ctx.stroke();
 ctx.strokeStyle='#ffb778';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(sling.x-21,sling.y-5);ctx.lineTo(p.x,p.y);ctx.lineTo(sling.x+21,sling.y-5);ctx.stroke();
 const queue=gifts.filter(g=>g.gift.state==='queued');
 queue.slice(0,3).forEach((g,i)=>{const x=50+i*72,y=852;ctx.fillStyle=g.gift.color;ctx.beginPath();ctx.arc(x,y,19,0,Math.PI*2);ctx.fill();ctx.font='24px system-ui';ctx.textAlign='center';ctx.fillText(g.gift.icon,x,y+8);ctx.font='12px system-ui';ctx.fillStyle='#eaf1f8';ctx.fillText(g.gift.name.slice(0,9),x,y+38)});
 if(queue.length>3){ctx.textAlign='left';ctx.font='16px system-ui';ctx.fillText('+'+(queue.length-3),250,856)}ctx.restore();
}
function removeGift(b){Composite.remove(engine.world,b);gifts=gifts.filter(x=>x!==b)}
function clear(){ninjaFingerTracks.clear();ninja.reset();ninjaPointer=null;lastThrow=null;tetrisUndo=null;tetrisGift=null;tetris.reset();tetrisPointer=null;tetrisPinch=false;syncUndo();held=null;slingDrag=null;for(const b of [...gifts,...blocks,...enemies,...rim])Composite.remove(engine.world,b);clearPoolCollider();gifts=[];blocks=[];enemies=[];sling.loaded=null;sling.reloadAt=0;won=false;level=1;nextLevelAt=0;activeValue=1;pool.reset();setScore(0);sling.x=mode==='bubble'?W/2:towerSlingPosition.x;sling.y=mode==='bubble'?760:towerSlingPosition.y;if(mode==='basket')Composite.add(engine.world,rim);else if(mode==='tower')makeTower();else if(mode==='bubble')makeBubbleBoard();else if(mode==='ninja'){started=true;$('welcome').hidden=true;}else if(mode==='tetris'){started=true;$('welcome').hidden=true;tetrisClock=0}else{started=true;$('welcome').hidden=true;toast('Piscine à balles · les dons s’accumulent autour de toi.')}}
function makeBubbleBoard(){lastThrow=null;syncUndo();for(const b of [...gifts])if(b.gift.state==='flying')removeGift(b);bubble.generate(level);won=false;nextLevelAt=0;started=true;$('welcome').hidden=true;for(const b of gifts)if(b.gift.state==='queued'||b.gift.state==='loaded'){Body.scale(b,bubble.radius/b.circleRadius,bubble.radius/b.circleRadius);if(!bubble.colors().includes(b.gift.bubbleColor))b.gift.bubbleColor=bubble.chooseColor();b.gift.color=BubblePopper.palette[b.gift.bubbleColor].color}toast('Bubble Popper · réunis au moins 3 bulles de la même couleur.');}
function makeTower(){lastThrow=null;syncUndo();
 for(const b of [...blocks,...enemies])Composite.remove(engine.world,b);
 blocks=[];enemies=[];won=false;nextLevelAt=0;
 const layout=(lastLayout+1+Math.floor(Math.random()*3))%4;lastLayout=layout;
 layoutName=['Tour décalée','Deux bastions','Pont fortifié','Forteresse'][layout];
 const addBlock=(x,y,w,h)=>{const stone=Math.random()<Math.min(.75,.12+level*.045),hp=stone?6:2;const b=Bodies.rectangle(x,y,w,h,{density:stone?.0075:.0048,friction:.55,frictionStatic:.75,frictionAir:.012,restitution:0,slop:.025,sleepThreshold:45});b.block={material:stone?'stone':'wood',hitGifts:new Set(),w,h,hp,max:hp,initialY:y,breakImpact:stone?160:100,color:stone?'#91a6bd':'#d49a5e'};blocks.push(b);return b};
 const target=(x,y)=>{const r=11,b=Bodies.circle(x,y-r,r,{density:.0015,friction:.65,restitution:0,slop:.025,sleepThreshold:45});b.enemy={hp:35,max:35};enemies.push(b)};
 const bay=(cx,base,span,levels,h,shift=0)=>{for(let l=0;l<levels;l++){const center=cx+(l%2?shift:0);for(const x of [center-span/2,center+span/2])addBlock(x,base-h/2,26,h);addBlock(center,base-h-8,span+32,16);if(l===0||l===levels-1||level>=4)target(center+(Math.random()-.5)*span*.1,base);base-=h+16}return base};
 const floors=Math.min(6,2+Math.floor((level-1)/2)),h=62+Math.floor(Math.random()*7);
 if(level<3){layoutName=['Chalet des lutins','Chalet décalé','Chalet du village','Chalet fortifié'][layout];bay(W-125,floor,88,floors+(level===2?1:0),h,layout%2?8:0)}
 else{
  const count=level>=7?3:2,span=count===3?45:66,start=count===3?W-228:W-190,gap=count===3?83:105;
  for(let i=0;i<count;i++){const cx=start+i*gap;bay(cx,floor,span,Math.min(6,floors+(layout===1&&i===count-1?1:0)),h,layout===0?5:0);if(level>=5){addBlock(cx-12,floor-17,28,34);addBlock(cx+12,floor-17,28,34)}}
 }
 Composite.add(engine.world,[...blocks,...enemies]);towerReady=performance.now()+1800;
 started=true;$('welcome').hidden=true;toast('Niveau '+level+' · '+layoutName+' · '+enemies.length+' ennemis à éliminer');
}
Events.on(engine,'collisionStart',e=>{
 if(mode!=='tower'||performance.now()<towerReady)return;
 for(const p of e.pairs)for(const [a,b] of [[p.bodyA,p.bodyB],[p.bodyB,p.bodyA]]){
  if(!a.block&&!a.enemy)continue;
  const speed=Math.hypot(a.velocity.x-b.velocity.x,a.velocity.y-b.velocity.y);
  if(a.block){if(b.gift?.state!=='flying'||speed<.8||a.block.hitGifts.has(b.id))continue;a.block.hitGifts.add(b.id);a.block.hp=Math.max(0,a.block.hp-BubblePopper.blockDamage(a.block.material,b.gift.profile?.power??b.gift.value));burst(a.position.x,a.position.y,a.block.color);continue}
  if(speed<2.8)continue;
  const impact=speed*(b.gift?Math.sqrt(b.mass)*4:a.enemy?Math.max(1.4,Math.sqrt(b.mass)*2):1.7);
  a.enemy.hp-=impact;
 }
});
function updateEnemies(){
 if(mode!=='tower'||performance.now()<towerReady)return;
 for(const b of [...enemies])if(b.enemy.hp<=0){burst(b.position.x,b.position.y,'#ffe3a1');Composite.remove(engine.world,b);enemies=enemies.filter(e=>e!==b);setScore(score+100)}
 if(!enemies.length&&!won){won=true;nextLevelAt=performance.now()+1800;burst(400,550,'#ffde75');toast('Niveau '+level+' réussi ! Prochain niveau dans un instant…');}
}
function burst(x,y,color){for(let i=0;i<25;i++)particles.push({x,y,vx:(Math.random()-.5)*7,vy:-Math.random()*7,life:70,color})}
function acquire(x,y,who){
 if(held||mode==='santa'||mode==='clay'||mode==='runner'||mode==='pool'||mode==='camera'||mode==='tetris'||mode==='ninja'||mode==='nova'||mode==='comic'||mode==='tictactoe'||cameraEditing()||slingDrag)return;
 if(isSlingMode()&&(won||mode==='bubble'&&bubble.lost)){toast(mode==='bubble'&&bubble.lost?'Nouveau tableau pour rejouer.':'Niveau réussi · le suivant arrive…');return}
 const available=isSlingMode()?(sling.loaded?[sling.loaded]:[]):gifts.filter(b=>performance.now()>b.gift.cooldown);
 const b=available.sort((a,b)=>Math.hypot(a.position.x-x,a.position.y-y)-Math.hypot(b.position.x-x,b.position.y-y))[0];
 if(!b||Math.hypot(b.position.x-x,b.position.y-y)>b.circleRadius+(isSlingMode()?65:47))return;
 held={b,who,origin:{...b.position},history:[],minRatio:1.48,grab:{x,y}};Matter.Sleeping.set(b,false);Body.setStatic(b,true);b.gift.launched=false;activeValue=b.gift.value;holdAt=performance.now();handSeenAt=holdAt;
 toast(isSlingMode()?'Tire en arrière pour tendre l’élastique · ouvre la main pour lancer.':`${b.gift.name} · saisi ! Ouvre la main pendant le lancer.`);moveHeld(x,y);
}
// History stores measured samples only; rendering never overwrites launch velocity.
function moveHeld(x,y,time=performance.now()){
 if(!held)return;
 if(isSlingMode()){
  const factor=held.who==='mouse'?1:handScale();let dx=(x-held.grab.x)*factor,dy=(y-held.grab.y)*factor;
  const length=Math.hypot(dx,dy);if(length>sling.maxPull){dx*=sling.maxPull/length;dy*=sling.maxPull/length}
  Body.setPosition(held.b,{x:sling.x+dx,y:sling.y+dy});return;
 }
 const h=held.history,last=h.at(-1);
 if(last&&time<=last.t)return;
 h.push({x,y,t:time});held.history=h.filter(p=>time-p.t<=450);
 if(last){const dt=time-last.t;if(dt>=8&&dt<=400){const v={x:(x-last.x)/dt,y:(y-last.y)/dt,t:time};
  // Keep the last decisive movement through the brief occlusion of a fast throw.
  if(Math.hypot(v.x,v.y)>.18)held.momentum=v;
 }}
 if(held.who==='mouse'||held.history.length===1)Body.setPosition(held.b,{x,y});
}
function estimateVelocity(history){
 if(history.length<2)return {x:0,y:0};
 const latest=history.at(-1);let samples=history.filter(p=>latest.t-p.t<=110);
 // A slow inference cadence must still yield a velocity from the last two observations.
 if(samples.length<2&&latest.t-history.at(-2).t<=400)samples=history.slice(-2);
 if(samples.length<2)return {x:0,y:0};
 // Recent weighted regression rejects landmark jitter without losing the throwing motion.
 let sw=0,st=0,sx=0,sy=0;
 for(const p of samples){const w=1+(p.t-samples[0].t)/55;sw+=w;st+=p.t*w;sx+=p.x*w;sy+=p.y*w}
 const mt=st/sw,mx=sx/sw,my=sy/sw;let den=0,numX=0,numY=0;
 for(const p of samples){const w=1+(p.t-samples[0].t)/55,dt=p.t-mt;den+=w*dt*dt;numX+=w*dt*(p.x-mx);numY+=w*dt*(p.y-my)}
 return den>0?{x:numX/den,y:numY/den}:{x:0,y:0};
}
function release(throwIt=true){
 if(!held)return;
 if(isSlingMode()){releaseSling(throwIt);return}
 const {b,history,who}=held;if(throwIt)saveThrow(b,held.origin);let v=throwIt?estimateVelocity(history):{x:0,y:0};
 const saved=held.momentum,latest=history.at(-1);
 if(throwIt&&saved&&latest&&latest.t-saved.t<=180&&Math.hypot(v.x,v.y)<Math.hypot(saved.x,saved.y)*.45)v=saved;
 const gain=+$('gain').value,scale=16.667*gain*(who==='mouse'?1:handScale());
 // Matter velocities are pixels per 60 Hz tick, regardless of the physics substep.
 let vx=v.x*scale,vy=v.y*scale;const speed=Math.hypot(vx,vy);
 if(speed>48){vx*=48/speed;vy*=48/speed}
 if(latest)Body.setPosition(b,{x:latest.x,y:latest.y});
 Body.setStatic(b,false);Matter.Sleeping.set(b,false);Body.setVelocity(b,{x:vx,y:vy});
 b.gift.launched=throwIt;b.gift.cooldown=performance.now()+650;held=null;
 toast(throwIt?'C’est parti !':'Main perdue · cadeau relâché.');
}
function releaseLostHand(){
 if(!held)return;
 if(isSlingMode()){releaseSling(false);toast('Main perdue · cadeau remis dans le lance-pierre.');return}
 // Losing the landmark during a throw is not the same as deliberately stopping the camera.
 const saved=held.momentum,latest=held.history.at(-1);
 const v=saved&&latest&&latest.t-saved.t<=180?saved:estimateVelocity(held.history);
 const moving=Math.hypot(v.x,v.y)>.18;
 if(moving)held.momentum={...v,t:held.history.at(-1)?.t||0};
 release(moving);
 if(moving)toast('Suivi perdu pendant le geste · élan conservé !');
}
function animateHeld(now){
 if(!held||held.who==='mouse')return;
 if(isSlingMode()){if(now-handSeenAt>350)releaseLostHand();return}
 if(!held.history.length)return;
 if(now-handSeenAt>140){releaseLostHand();return}
 const sample=held.history.at(-1),v=estimateVelocity(held.history),age=now-sample.t;
 // Short bounded prediction fills the gaps between camera observations.
 const lead=Math.min(24,Math.max(0,age));
 const target={x:sample.x+clamp(v.x*lead,-30,30),y:sample.y+clamp(v.y*lead,-30,30)};
 const alpha=1-Math.exp(-Math.min(40,timing.frameMs||16.667)/10),p=held.b.position;
 Body.setPosition(held.b,{x:p.x+(target.x-p.x)*alpha,y:p.y+(target.y-p.y)*alpha});
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function playerSize(){return clamp((+$('playerSize').value||45)/100,.25,1)}
const cameraViews={games:{x:null,y:null,zoom:1},tetris:{x:null,y:null,zoom:1},ninja:{x:null,y:null,zoom:1}};let cameraPlacement=cameraViews.games;let cameraDrag=null;
function cameraViewKey(mode){return mode==='ninja'?'ninja':(mode==='santa'||mode==='clay'||mode==='tetris'||mode==='tictactoe'||mode==='nova'||mode==='comic'||mode==='runner')?'tetris':'games'}
function cameraEditing(){return cameraDrag!==null}
function cameraHit(p){if(!stream||video.readyState<2)return false;const t=videoTransform();if(p.x<t.left||p.x>t.left+t.bw||p.y<t.top||p.y>t.top+t.bh)return false;if(mode==='camera'||mode==='ninja'||!$('cutout').checked||!mask)return true;const u=(t.mirror-p.x-t.ox)/((video.videoWidth||1280)*t.scale),v=(p.y-t.oy)/((video.videoHeight||720)*t.scale);if(u<0||u>1||v<0||v>1)return false;return mask[Math.min(maskH-1,Math.max(0,Math.floor(v*maskH)))*maskW+Math.min(maskW-1,Math.max(0,Math.floor(u*maskW)))]>.4}
function baseVideoTransform(){if(mode==='camera'||mode==='ninja'){const vw=video.videoWidth||1280,vh=video.videoHeight||720,scale=Math.min(W/vw,H/vh),bw=vw*scale,bh=vh*scale,left=(W-bw)/2,top=(H-bh)/2;return{scale,ox:left,oy:top,left,top,bw,bh,mirror:2*left+bw}}const size=playerSize(),vw=video.videoWidth||1280,vh=video.videoHeight||720,bw=W*size,bh=Math.min(H*size,bw*vh/vw),left=24*(1-size),top=floor-bh,mirror=2*left+bw;const scale=Math.min(bw/vw,bh/vh);return {scale,ox:left+(bw-vw*scale)/2,oy:top+(bh-vh*scale)/2,left,top,bw,bh,mirror}}
function videoTransform(){
 if(mode==='santa'||mode==='clay'||mode==='tetris'||mode==='tictactoe'||mode==='nova'||mode==='comic'||mode==='runner'){
  const box=tetrisCamera,vw=video.videoWidth||1280,vh=video.videoHeight||720,scale=Math.max(box.width/vw,box.height/vh)*cameraPlacement.zoom;
  const cx=cameraPlacement.x??box.x+box.width/2,cy=cameraPlacement.y??box.y+box.height/2,mirror=box.x*2+box.width;
  return{scale,left:box.x,top:box.y,bw:box.width,bh:box.height,mirror,ox:mirror-cx-vw*scale/2,oy:cy-vh*scale/2,centerX:cx,centerY:cy};
 }
 const base=baseVideoTransform(),zoom=cameraPlacement.zoom,bw=base.bw*zoom,bh=base.bh*zoom;
 const cx=cameraPlacement.x??(base.left+base.bw/2),cy=cameraPlacement.y??(base.top+base.bh/2);
 const left=cx-bw/2,top=cy-bh/2;
 return {scale:base.scale*zoom,ox:left,oy:top,left,top,bw,bh,mirror:2*left+bw};
}
function cameraChanged(){if(mode==='ninja'){ninja.hands.clear();ninjaFingerTracks.clear()}if(held)release(false);hands=[];poolColliderSize='';}
function setCameraZoom(value){cameraPlacement.zoom=clamp(value,.25,3);$('cameraZoom').value=Math.round(cameraPlacement.zoom*100);$('cameraZoomValue').textContent=Math.round(cameraPlacement.zoom*100)+' %';cameraChanged()}
function drawCameraEditor(){if(!cameraEditing())return;const t=videoTransform();ctx.save();ctx.strokeStyle='#153f37';ctx.lineWidth=5;ctx.strokeRect(t.left,t.top,t.bw,t.bh);ctx.strokeStyle='#fff5db';ctx.lineWidth=2;ctx.setLineDash([9,7]);ctx.strokeRect(t.left,t.top,t.bw,t.bh);ctx.setLineDash([]);ctx.restore()}
function handScale(){if(!video.videoHeight)return 1/playerSize();return (H/video.videoHeight)/videoTransform().scale}
function point(p){const {scale,ox,oy,mirror}=videoTransform();return {x:mirror-(ox+p.x*video.videoWidth*scale),y:oy+p.y*video.videoHeight*scale}}
function clipPlayer(c,t){c.beginPath();c.rect(t.left,t.top,t.bw,t.bh);c.clip()}
function confineGift(b){
 if(b===held?.b)return;
 const r=b.circleRadius,x=b.position.x,v=b.velocity;
 if(x<r){Body.setPosition(b,{x:r,y:b.position.y});if(v.x<0)Body.setVelocity(b,{x:-v.x*b.restitution,y:v.y})}
 else if(x>W-r){Body.setPosition(b,{x:W-r,y:b.position.y});if(v.x>0)Body.setVelocity(b,{x:-v.x*b.restitution,y:v.y})}
}
async function start(){if(stream)return;$('start').disabled=true;$('status').textContent='Chargement de la détection et demande de webcam…';try{if(!navigator.mediaDevices)throw Error('Ouvre cette page sur http://localhost:8765.');stream=await navigator.mediaDevices.getUserMedia({video:$('camera').value?{deviceId:{exact:$('camera').value},width:1280,height:720,frameRate:{ideal:60,max:60}}:{width:1280,height:720,frameRate:{ideal:60,max:60}},audio:false});video.srcObject=stream;await video.play();await initTracker();started=true;$('welcome').hidden=true;$('stop').hidden=false;$('start').hidden=true;lastVideo=-1;const devices=await navigator.mediaDevices.enumerateDevices();$('camera').replaceChildren(new Option('Caméra par défaut',''),...devices.filter(d=>d.kind==='videoinput').map(d=>new Option(d.label||'Webcam',d.deviceId)));$('status').textContent='Webcam active · montre ta main ouverte.';}catch(e){stop();$('status').textContent=`Webcam indisponible : ${e.message}. Tu peux jouer à la souris.`}finally{$('start').disabled=false}}
function stop(){ninjaFingerTracks.clear();handGuard.reset();trackingSession++;release(false);stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;mask=null;hands=[];$('stop').hidden=true;$('start').hidden=false;$('status').textContent='Webcam arrêtée.'}
const handGuard=new HandSafety.Guard();
let faceTracker=null,faceBusy=false,faceBoxes=[],faceAt=-Infinity,lastFaceDetect=0;
let tracker=null,maskTracker=null,trackerReady=null,trackingSession=0,trackingBusy=false,maskBusy=false,lastMaskDetect=0;
const timing={faceMs:0,handCadenceMs:0,inferenceMs:0,maskMs:0,frameMs:0,handBackend:'',maskBackend:'',handLatencyMs:0};
function initTracker(){
 if(trackerReady)return trackerReady;
 const launch=(kind)=>new Promise((resolve,reject)=>{
  const worker=new Worker('./tracking-worker.js?v=7'+(kind==='hand'?'':'&task='+kind));
  if(kind==='face')faceTracker=worker;else if(kind==='pose')maskTracker=worker;else tracker=worker;
  const fail=message=>{reject(Error(message));$('status').textContent='Erreur de suivi : '+message;worker.terminate();trackerReady=null;if(kind==='face'){faceTracker=null;faceBusy=false}else if(kind==='pose'){maskTracker=null;maskBusy=false;pose=null}else{tracker=null;trackingBusy=false;hand=null}};
  worker.onerror=e=>fail(e.message||'Détection indisponible');
  worker.onmessage=({data:d})=>{
   if(d.type==='ready'){if(kind==='face'){resolve();return}if(kind==='pose'){pose=true;timing.maskBackend=d.backend}else{hand=true;timing.handBackend=d.backend}resolve();return}
   if(d.type==='error'){fail(d.message);return}
   if(d.type==='done'){if(kind==='face'){faceBusy=false;timing.faceMs=d.cost}else if(kind==='pose'){maskBusy=false;timing.maskMs=d.cost}else{trackingBusy=false;timing.inferenceMs=d.cost;if(stream)detect(performance.now())}return}
   if(d.session!==trackingSession||!stream)return;
   if(d.type==='hands'){timing.handCadenceMs=trackingAt?d.time-trackingAt:0;trackingAt=d.time;timing.handLatencyMs=performance.now()-d.time;applyHands(d.result,d.time,performance.now()-faceAt<700?faceBoxes:[])}
   if(d.type==='faces'){faceBoxes=d.faces;faceAt=performance.now()}
   if(d.type==='mask'){mask=d.mask;maskW=d.width;maskH=d.height}
  };
 });
 trackerReady=Promise.all([launch('hand'),launch('pose'),launch('face')]);return trackerReady;
}
function applyHands(result,now,faces=[]){
 let rejected=false;hands=result.landmarks.map((l,i)=>{
  if(!Array.isArray(l)||l.length!==21){rejected=true;return null}
  const c={x:(l[0].x+l[9].x)/2,y:(l[0].y+l[9].y)/2};
  const palm=Math.max(.001,Math.hypot(l[0].x-l[9].x,l[0].y-l[9].y));
  const ratio=[8,12,16,20].reduce((s,k)=>s+Math.hypot(l[k].x-l[0].x,l[k].y-l[0].y)/palm,0)/4;
  const vw=video.videoWidth||1280,vh=video.videoHeight||720,palmWidth=Math.max(1,Math.hypot((l[5].x-l[17].x)*vw,(l[5].y-l[17].y)*vh));
  const pinch=Math.hypot((l[4].x-l[8].x)*vw,(l[4].y-l[8].y)*vh)/palmWidth;
  const indexLength=Math.hypot((l[8].x-l[5].x)*vw,(l[8].y-l[5].y)*vh),indexBase=Math.hypot((l[6].x-l[5].x)*vw,(l[6].y-l[5].y)*vh);
  const indexDistance=(a,b)=>Math.hypot((l[a].x-l[b].x)*vw,(l[a].y-l[b].y)*vh,((l[a].z||0)-(l[b].z||0))*vw);
  const indexRatio=mode==='ninja'?indexDistance(8,5)/Math.max(1,indexDistance(6,5)):indexLength/Math.max(1,indexBase),pointing=indexRatio>(mode==='ninja'?1.15:1.45);
  const aim=mode==='ninja'?l[8]:isSlingMode()||mode==='tetris'?{x:(l[4].x+l[8].x)/2,y:(l[4].y+l[8].y)/2}:c;
  const id=result.handedness[i]?.[0]?.categoryName||String(i),slingGesture=isSlingMode()||mode==='tetris';
  const safe=mode==='ninja'?{valid:handGuard.indexTip(l,vw,vh),canGrab:false}:handGuard.update({id,landmarks:l,width:vw,height:vh,faces,time:now,open:slingGesture?pinch>.62:ratio>1.57,closed:slingGesture?pinch<.38:ratio<1.48});
  if(!safe.valid){rejected=true;return null}
  return {...point(aim),pointing:mode==='ninja'?safe.valid:pointing,indexRatio,pinch,pinched:pinch<.38,pinchOpen:pinch>.62,ratio,closed:ratio<1.48,open:ratio>1.57,id,canGrab:safe.canGrab};
 }).filter(Boolean);
 if(rejected&&held&&held.who!=='mouse'&&!hands.some(h=>h.id===held.who)){cancelUnsafeHand();return}
 if(mode==='ninja'){if(cameraDrag){ninja.hands.clear();return}trackNinjaFingers(hands,now);$('status').textContent=hands.length+' index détecté(s) · suivi '+Math.round(timing.handLatencyMs)+' ms · '+Math.round(1000/Math.max(1,timing.handCadenceMs))+' mesures/s';return}
 if(mode==='tictactoe')return;if(mode==='tetris'){controlTetrisHand();return}
 if(held&&held.who!=='mouse'){
  let h=hands.find(h=>h.id===held.who);
  // A fast rotating hand can switch its Left/Right classification.
  if(!h&&hands.length===1){const p=held.history.at(-1);if(p&&Math.hypot(hands[0].x-p.x,hands[0].y-p.y)<280){h=hands[0];held.who=h.id}}
  if(h){
   moveHeld(h.x,h.y,now);handSeenAt=performance.now();held.minRatio=Math.min(held.minRatio,h.ratio);
   const opening=isSlingMode()?h.pinchOpen:h.ratio>1.57||(h.ratio>1.36&&h.ratio-held.minRatio>.15);
   if(opening&&performance.now()-holdAt>60)release();
  }else if(performance.now()-handSeenAt>(isSlingMode()?350:90))releaseLostHand();
 }else if(!held){for(const h of hands)if(h.canGrab){acquire(h.x,h.y,h.id);if(held){held.history=[{x:h.x,y:h.y,t:now}];held.minRatio=h.ratio;break}}}
 $('status').textContent=(hands.length?`${hands.length} main(s) détectée(s) · ${isSlingMode()?(hands.some(h=>h.pinched)?'pincement détecté':'pince pouce-index pour saisir'):(hands.some(h=>h.closed)?'main fermée':'main ouverte')}`:'Webcam active · aucune main visible')+` · délai de suivi : ${Math.round(timing.handLatencyMs)} ms`;
}
function detect(now){
 if(!stream||video.readyState<2||mode==='camera')return;
 const session=trackingSession,needMask=$('cutout').checked||$('outline').checked||mode==='pool';
 const submit=(worker,kind,width)=>{
  if(kind==='hand')trackingBusy=true;else if(kind==='face')faceBusy=true;else maskBusy=true;
  const done=()=>{if(kind==='hand')trackingBusy=false;else if(kind==='face')faceBusy=false;else maskBusy=false};
  createImageBitmap(video,{resizeWidth:width,resizeHeight:Math.round(width*video.videoHeight/video.videoWidth)}).then(bitmap=>{
   if(session!==trackingSession||!stream){bitmap.close();done();return}
   worker.postMessage({type:'frame',bitmap,time:now,session,needMask},[bitmap]);
  }).catch(e=>{done();$('status').textContent='Capture impossible : '+e.message});
 };
 if(mode!=='nova'&&mode!=='comic'&&hand&&tracker&&!trackingBusy&&video.currentTime!==lastVideo&&now-lastDetect>=(mode==='ninja'?0:20)){lastVideo=video.currentTime;lastDetect=now;submit(tracker,'hand',960)}
 if(mode!=='nova'&&mode!=='comic'&&faceTracker&&!faceBusy&&now-lastFaceDetect>=220){lastFaceDetect=now;submit(faceTracker,'face',320)}
 if(needMask&&pose&&maskTracker&&!maskBusy&&now-lastMaskDetect>=(held?180:100)){lastMaskDetect=now;submit(maskTracker,'pose',640)}
 if(!needMask)mask=null;
}
function physics(now){if(mode==='runner'){const key=giftReserve.length+'|'+giftReserve[0]?.creditId+'|'+giftReserve.at(-1)?.creditId;if(key!==runnerGiftRevision){runner.syncGifts(giftReserve);runnerGiftRevision=key;}runner.update(1/120);return;}if(mode==='clay'||mode==='camera'||mode==='nova'||mode==='comic')return;restoreReserve();if(mode==='tictactoe'){tickTicTacToe();return;}if(mode==='ninja'){tickNinja();return}if(mode==='tetris'){tickTetris(now);return}previousHoopY=hoopY;if(mode==='basket'){hoopY=330;}const prev=new Map(gifts.map(b=>[b,{...b.position}]));updateLevel();pumpQueue(performance.now());if(mode==='bubble')for(const b of gifts)if(b.gift.state==='flying')b.force.y-=b.mass*engine.gravity.y*engine.gravity.scale;Engine.update(engine,1000/120);wakeUnsupportedTower(now);updateEnemies();for(const b of [...gifts]){if(b.gift.state==='queued')continue;confineGift(b);if(mode==='bubble'&&b.gift.state==='flying'){const hit=bubble.intercept(prev.get(b),b.position);if(hit){const result=bubble.attach(hit,b.gift.bubbleColor,b.gift.name,b.gift.profile?.tier==='large'?1:b.gift.profile?.tier==='medium'?2:3);removeGift(b);for(const item of result.removed){const p=bubble.position(item.r,item.c);burst(p.x,p.y,BubblePopper.palette[item.color].color)}for(const item of result.dropped){const p=bubble.position(item.r,item.c);for(let i=0;i<5;i++)particles.push({x:p.x,y:p.y,vx:(Math.random()-.5)*3,vy:2+Math.random()*3,life:70,color:BubblePopper.palette[item.color].color})}setScore(score+result.removed.length*10+result.dropped.length*15);toast(result.cleared?'TABLEAU VIDÉ ! Bravo '+b.gift.name+' !':result.lost?'Les bulles sont trop basses ! Nouveau tableau pour rejouer.':result.removed.length?b.gift.name+' · '+(result.removed.length+result.dropped.length)+' bulles éclatées !':'Cadeau fixé · vise une bulle de la même couleur.');if(result.cleared){won=true;nextLevelAt=performance.now()+1800}continue}}if(mode==='tower'&&b.gift.state==='flying'){const time=performance.now();if(b.speed<.6){b.gift.restSince??=time;if(time-b.gift.restSince>800&&time-b.gift.shotAt>1200){removeGift(b);continue}}else b.gift.restSince=null;}const p=prev.get(b);if(mode==='basket'&&b.gift.launched&&b!==held?.b&&b.velocity.y>0&&p.y-previousHoopY<0&&b.position.y-hoopY>=0){const f=(previousHoopY-p.y)/((b.position.y-p.y)-(hoopY-previousHoopY));const x=p.x+(b.position.x-p.x)*f;if(x>W-94+b.circleRadius*.35&&x<W-16-b.circleRadius*.35){lastThrow=null;syncUndo();setScore(score+3);if(!b.gift.live?.isTest)recordBasket(b.gift.name);toast(`PANIER ! +3 · Merci ${b.gift.name} !`);burst(x,hoopY,b.gift.color);removeGift(b)}}}if(mode==='tower'&&now>towerReady){for(const b of [...blocks]){if(b.block.hp<=0||b.position.y>floor+180||b.position.x< -100||b.position.x>W+100){burst(b.position.x,b.position.y,b.block.color);Composite.remove(engine.world,b);blocks=blocks.filter(x=>x!==b);for(const piece of [...blocks,...enemies])Matter.Sleeping.set(piece,false);setScore(score+10);}}}}
function path(vertices){ctx.beginPath();vertices.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath()}
let personCanvas=null,alphaCanvas=null,previousMask=null;
function drawCamera(){
 const cutout=mode!=='camera'&&$('cutout').checked;
 if(cutout&&!mask)return;
 const t=videoTransform(),{scale,ox,oy,mirror}=t,dw=video.videoWidth*scale,dh=video.videoHeight*scale;
 if(!cutout){ctx.save();clipPlayer(ctx,t);ctx.translate(mirror,0);ctx.scale(-1,1);ctx.drawImage(video,ox,oy,dw,dh);ctx.restore();return}
 if(!personCanvas){personCanvas=document.createElement('canvas');personCanvas.width=W;personCanvas.height=H;alphaCanvas=document.createElement('canvas')}
 if(personCanvas.width!==W||personCanvas.height!==H){personCanvas.width=W;personCanvas.height=H}
 if(previousMask!==mask){alphaCanvas.width=maskW;alphaCanvas.height=maskH;const a=alphaCanvas.getContext('2d'),pixels=a.createImageData(maskW,maskH);for(let i=0;i<mask.length;i++){const j=i*4;pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=255;const t=clamp((mask[i]-.25)/.5,0,1);pixels.data[j+3]=Math.round(t*t*(3-2*t)*255)}a.putImageData(pixels,0,0);previousMask=mask}
 const p=personCanvas.getContext('2d');p.clearRect(0,0,W,H);p.save();clipPlayer(p,t);p.translate(mirror,0);p.scale(-1,1);p.drawImage(video,ox,oy,dw,dh);p.globalCompositeOperation='destination-in';p.drawImage(alphaCanvas,ox,oy,dw,dh);p.restore();ctx.drawImage(personCanvas,0,0);
}
let contourMask=null,contourPoints=[];
function maskContour(){if(mask===contourMask)return contourPoints;contourMask=mask;contourPoints=[];if(!mask)return contourPoints;const step=3;for(let y=step;y<maskH-step;y+=step)for(let x=step;x<maskW-step;x+=step){const i=y*maskW+x;if(mask[i]>.55&&(mask[i-step]<.55||mask[i+step]<.55||mask[i-step*maskW]<.55||mask[i+step*maskW]<.55))contourPoints.push({x:x/maskW,y:y/maskH})}return contourPoints}
function drawContour(){const t=videoTransform();ctx.save();clipPlayer(ctx,t);ctx.fillStyle='#b5ff6860';ctx.beginPath();for(const p of maskContour()){const x=t.mirror-t.ox-p.x*video.videoWidth*t.scale,y=t.oy+p.y*video.videoHeight*t.scale;ctx.rect(x,y,2,2)}ctx.fill();ctx.restore()}
function draw(now){if(mode==='santa'){drawSantaPortrait(now);return;}if(mode==='clay'){
 ctx.clearRect(0,0,W,H);
 drawChristmas(now,false,true);
 ctx.fillStyle='#fff7e1';
 ctx.fillRect(tetrisCamera.x,tetrisCamera.y,tetrisCamera.width,tetrisCamera.height);
 if(stream&&video.readyState>=2)drawCamera();
 drawChristmas(now,true,true);
 drawBoardSidePanels(true);
 clay.draw(ctx,now);
 drawCameraEditor();
 return;
}if(mode==='runner'){drawRunner(now);return;}if(mode==='comic'){drawComicPortrait(now);return}if(mode==='nova'){drawNovaPortrait(now);syncNovaDonationsPanel();return}if(mode==='ninja'){drawNinja(now);return}ctx.clearRect(0,0,W,H);drawChristmas(now,false);if(mode==='tetris'||mode==='tictactoe'){ctx.fillStyle='#e7f3ed';ctx.fillRect(tetrisCamera.x,tetrisCamera.y,tetrisCamera.width,tetrisCamera.height)}if(stream&&video.readyState>=2){drawCamera()}
if(mode==='camera'){drawChristmas(now,true);drawLeaderboard(now);drawCameraEditor();return}
if(mode==='tetris'){drawChristmas(now,true);drawTetris();drawCameraEditor();return}if(mode==='tictactoe'){drawChristmas(now,true);drawTicTacToe();drawCameraEditor();return}
if(mask&&$('outline').checked)drawContour();
ctx.fillStyle='#b5ff6822';ctx.fillRect(0,floor,W,60);ctx.fillStyle='#ffe3a1';ctx.fillRect(0,floor,W,2);
if(mode==='basket'){ctx.strokeStyle='#1c5148';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(W-4.5,hoopY-90);ctx.lineTo(W-4.5,hoopY+15);ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#275e53';for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(W-100+i*18,hoopY);ctx.lineTo(W-82+i*10,hoopY+62);ctx.stroke()}ctx.beginPath();ctx.moveTo(W-82,hoopY+62);ctx.lineTo(W-32,hoopY+62);ctx.stroke();ctx.strokeStyle='#e84454';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(W-100,hoopY);ctx.lineTo(W-10,hoopY);ctx.stroke();ctx.font='bold 14px system-ui';ctx.fillStyle='#9d203e';ctx.fillText('3 POINTS',W-93,hoopY-30)}
for(const b of blocks){path(b.vertices);ctx.fillStyle=b.block.color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#161d26';ctx.stroke();if(b.block.hp<b.block.max){ctx.strokeStyle='#ff5555';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.position.x-5,b.position.y-5);ctx.lineTo(b.position.x+5,b.position.y+5);ctx.stroke()}}
if(mode==='tower'){
 ctx.fillStyle='#16483f';ctx.fillRect(18,184,310,60);ctx.fillStyle='#ffe3a1';ctx.font='bold 18px system-ui';ctx.fillText('NIVEAU '+level+' · '+(won?'RÉUSSI !':enemies.length+' ennemi'+(enemies.length>1?'s':'')),32,210);ctx.font='14px system-ui';ctx.fillStyle='#c2cfdd';ctx.fillText(layoutName,32,232);
 for(const b of enemies){const {x,y}=b.position;ctx.fillStyle='#ffe3a1';ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.fill();ctx.fillStyle='#172027';ctx.fillRect(x-6,y-3,4,4);ctx.fillRect(x+2,y-3,4,4);ctx.fillRect(x-3,y+4,6,2);ctx.fillStyle='#d92f46';ctx.beginPath();ctx.moveTo(x-12,y-7);ctx.lineTo(x+10,y-7);ctx.lineTo(x+4,y-27);ctx.closePath();ctx.fill();ctx.fillStyle='#fff4df';ctx.fillRect(x-12,y-10,24,5);ctx.beginPath();ctx.arc(x+4,y-27,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#0b1017';ctx.fillRect(x-12,y-20,24,3);ctx.fillStyle='#ffe3a1';ctx.fillRect(x-12,y-20,24*Math.max(0,b.enemy.hp/35),3)}
}
if(mode==='bubble')drawBubbleBoard();drawSling(now);
for(const b of gifts){if(b.gift.state==='queued')continue;const {x,y}=b.position,t=b.gift;ctx.save();ctx.shadowColor=t.color;ctx.shadowBlur=b===held?.b?28:10;ctx.fillStyle=t.color+'dd';ctx.beginPath();ctx.arc(x,y,b.circleRadius,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.lineWidth=2;ctx.strokeStyle='#194c43';ctx.stroke();ctx.font=`${b.circleRadius*1.25}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t.icon,x,y);ctx.strokeStyle='#fff5d6';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-b.circleRadius*.7,y+b.circleRadius*.55);ctx.lineTo(x+b.circleRadius*.7,y+b.circleRadius*.55);ctx.stroke();ctx.font='bold 17px system-ui';const width=ctx.measureText(t.name).width;ctx.fillStyle='#0c1424dd';ctx.fillRect(x-width/2-8,y-b.circleRadius-30,width+16,25);ctx.fillStyle='white';ctx.fillText(t.name,x,y-b.circleRadius-17);ctx.restore()}
for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.15;p.life--;ctx.globalAlpha=p.life/70;ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,6,6)}ctx.globalAlpha=1;particles=particles.filter(p=>p.life>0);drawChristmas(now,true);drawAimOverlay();if(mode==='pool')drawPool();drawLeaderboard(now);drawCameraEditor()}
function frame(now){santa.update(now);timing.frameMs=now-(lastFrame||now);detect(now);updatePoolCollider();animateHeld(now);acc+=Math.min(50,now-(lastFrame||now));lastFrame=now;while(acc>=1000/120){physics(now);acc-=1000/120}if(mode==='ninja')animateNinjaFingers(now);draw(now);requestAnimationFrame(frame)}
const mousePos=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}};canvas.onpointerdown=e=>{if(e.button!==0&&e.button!==2||cameraDrag||slingDrag)return;const p=mousePos(e);if(mode==='tictactoe'&&e.button===0&&tttHit(p)!==null){e.preventDefault();playTicTacToe(tttHit(p));return}else if(mode==='ninja'&&e.button===0&&!e.altKey){e.preventDefault();ninjaPointer=e.pointerId;ninja.slice('mouse',p,performance.now());canvas.focus()}else if(mode==='tetris'&&tetrisHit(p)){e.preventDefault();canvas.focus();if(e.button===2)tetris.rotate();else if(tetris.active)tetrisPointer=e.pointerId}else if(e.button===0&&slingHandleHit(p)){e.preventDefault();if(held)release(false);slingDrag={pointer:e.pointerId,x:p.x,y:p.y,cx:sling.x,cy:sling.y};canvas.style.cursor='grabbing'}else if(cameraHit(p)){e.preventDefault();const t=videoTransform();cameraDrag={pointer:e.pointerId,kind:e.button===2?'zoom':'move',x:p.x,y:p.y,cx:t.centerX??t.left+t.bw/2,cy:t.centerY??t.top+t.bh/2,zoom:cameraPlacement.zoom};cameraChanged();canvas.style.cursor=e.button===2?'ns-resize':'grabbing'}else if(e.button===0)acquire(p.x,p.y,'mouse');canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{const p=mousePos(e);if(ninjaPointer===e.pointerId){ninja.slice('mouse',p,performance.now());setScore(ninja.score)}else if(tetrisPointer===e.pointerId){moveTetrisTo(p.x)}else if(slingDrag&&e.pointerId===slingDrag.pointer){moveSling(slingDrag.cx+p.x-slingDrag.x,slingDrag.cy+p.y-slingDrag.y)}else if(cameraDrag&&e.pointerId===cameraDrag.pointer){if(cameraDrag.kind==='zoom'){cameraPlacement.x=cameraDrag.cx;cameraPlacement.y=cameraDrag.cy;setCameraZoom(cameraDrag.zoom*Math.exp((cameraDrag.y-p.y)*.005))}else{cameraPlacement.x=clamp(cameraDrag.cx+p.x-cameraDrag.x,0,W);cameraPlacement.y=clamp(cameraDrag.cy+p.y-cameraDrag.y,0,H);cameraChanged()}}else if(held?.who==='mouse')moveHeld(p.x,p.y);else canvas.style.cursor=slingHandleHit(p)||cameraHit(p)?'grab':'crosshair'};
canvas.onpointerup=e=>{if(ninjaPointer===e.pointerId){ninjaPointer=null;ninja.hands.delete('mouse');return}if(tetrisPointer===e.pointerId){tetrisPointer=null;return}if(slingDrag?.pointer===e.pointerId){slingDrag=null;canvas.style.cursor='grab';return}if(cameraDrag?.pointer===e.pointerId){cameraDrag=null;canvas.style.cursor='grab';return}if(held?.who==='mouse'){const p=mousePos(e);moveHeld(p.x,p.y);release()}};
canvas.onpointercancel=()=>{ninjaPointer=null;ninja.hands.delete('mouse');tetrisPointer=null;slingDrag=null;cameraDrag=null;if(held?.who==='mouse')release(false);canvas.style.cursor='crosshair'};
canvas.addEventListener('lostpointercapture',()=>{ninjaPointer=null;ninja.hands.delete('mouse');tetrisPointer=null;slingDrag=null;cameraDrag=null;canvas.style.cursor='crosshair'});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',event=>{
 if(mode!=='clay')return;
 const p=mousePos(event);
 const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?640:1);
 if(clay.scroll(delta,p.x,p.y))event.preventDefault();
},{passive:false});
$('cameraZoom').oninput=()=>setCameraZoom(+$('cameraZoom').value/100);
$('resetCamera').onclick=()=>{cameraPlacement.x=null;cameraPlacement.y=null;setCameraZoom(1)};

document.querySelectorAll('[data-gift]').forEach(b=>b.onclick=()=>gift(b.dataset.gift));$('rain').onclick=()=>{for(let i=0;i<6;i++)setTimeout(()=>gift(['rose','heart','star'][i%3],['Camille','Alex','Sam','Jo','Max','Charlie'][i]),i*250)};$('start').onclick=start;$('stop').onclick=stop;$('camera').onchange=()=>{if(stream){stop();start()}};$('demo').onclick=()=>gift();$('mode').onchange=()=>{switchMode($('mode').value);$('stage').classList?.toggle('sling-mode',isSlingMode());$('stage').classList?.toggle('bubble-mode',mode==='bubble');$('stage').classList?.toggle('camera-only',mode==='camera');$('tower').hidden=mode==='basket'||mode==='camera'||mode==='nova';$('tetrisControls').hidden=mode!=='tetris';$('ninjaControls').hidden=mode!=='ninja';$('tttControls').hidden=mode!=='tictactoe';$('novaControls').hidden=mode!=='nova';$('novaFrame').hidden=mode!=='nova';$('stage').classList?.toggle('nova-mode',mode==='nova');if(mode==='nova')ensureNovaFrame();$('stage').classList?.toggle('ttt-mode',mode==='tictactoe');$('stage').classList?.toggle('tetris-mode',mode==='tetris');$('tower').textContent=mode==='ninja'?'Nouvelle partie Ninja':mode==='tetris'?'Nouvelle partie':mode==='bubble'?'Nouveau tableau':mode==='pool'?'Nouvelle piscine':'Nouvelle construction';toast(mode==='pool'?'Les dons remplissent la piscine · bouge pour les repousser.':mode==='bubble'?'Pince, tire vers le bas, puis relâche pour viser les bulles.':mode==='tower'?'Lance-pierre : saisis, tire en arrière, puis sépare le pouce et l’index.':'Ferme la main pour saisir · ouvre-la pour tirer')};$('tower').hidden=true;$('tower').onclick=()=>{if(held)release(false);if(mode==='tictactoe')restartTicTacToe();else if(mode==='ninja')restartNinja();else if(mode==='tetris')restartTetris();else if(mode==='bubble')makeBubbleBoard();else if(mode==='pool')clear();else makeTower();pumpQueue(performance.now())};$('reset').onclick=()=>{if(mode==='santa'){santa.reset();return;}giftReserve=[];persistGiftReserve();tttUndoHistory.length=0;ticTacToe.reset();tttMessage='';clear()};$('gain').oninput=()=>$('gainValue').textContent=$('gain').value+'×';$('full').onclick=openControlView;window.addEventListener('beforeunload',()=>stream?.getTracks().forEach(t=>t.stop()));Composite.add(engine.world,rim);requestAnimationFrame(frame);
// Read-only diagnostics for local verification.
window.hoopDebug=()=>({mode,reserved:giftReserve.length,score,gifts:gifts.length,blocks:blocks.length,enemies:enemies.length,won,level,width:W,height:H,nextLevelAt,joints:Composite.allConstraints(engine.world).length,layoutName,bubbles:bubble.cells.size,poolFill:pool.progress,poolFull:pool.full,poolTop:pool.top(),sleepingBlocks:blocks.filter(b=>b.isSleeping).length,queued:gifts.filter(b=>b.gift.state==='queued').length,loaded:sling.loaded?.gift.name||null,top3:topBasketNames(),masses:gifts.map(b=>({type:b.gift.type,mass:b.mass})),camera:!!stream,handModel:!!hand,poseModel:!!pose,timing:{...timing}});
$('mode').addEventListener('change',()=>{document.querySelector('.guide h2').innerHTML=mode==='tower'?'Trouve les ennemis.<br>Fais tout tomber.':'Du cadeau<br>au trois points.';document.querySelector('.note').textContent=mode==='tower'?'Élimine tous les ennemis pour passer au niveau suivant. Vise les piliers : les morceaux sont indépendants et les gros cadeaux frappent plus fort.':'Le panier reste fixe contre le mur. La puissance de ton geste détermine le lancer.';});



$('playerSize').oninput=()=>{release(false);hands=[];$('playerSizeValue').textContent=$('playerSize').value+' %'};

$('resetRanking').onclick=resetRanking;

$('mode').addEventListener('change',()=>{const items=document.querySelectorAll('.guide li');if(items.length===3){items[0].innerHTML=isSlingMode()?'<b>Ajoute des cadeaux à la file</b><p>Le premier est chargé dans le lance-pierre, les suivants attendent leur tour.</p>':'<b>Fais tomber un cadeau</b><p>Choisis une rose, un cœur ou une étoile pour commencer.</p>';items[1].innerHTML=isSlingMode()?'<b>Tends le lance-pierre</b><p>Le premier cadeau est chargé. Pince le pouce et l’index près de lui, puis tire en arrière et vers le bas.</p>':'<b>Attrape avec toute la main</b><p>Approche la main puis ferme les doigts autour du cadeau.</p>';items[2].innerHTML=isSlingMode()?'<b>Relâche pour tirer</b><p>Sépare le pouce et l’index pour libérer l’élastique. Le cadeau suivant se charge automatiquement.</p>':'<b>Arme et lance</b><p>Fais ton geste vers le panier, puis ouvre les doigts pour relâcher.</p>'}});

$('mode').addEventListener('change',()=>{document.querySelector('.mouse').textContent=isSlingMode()?'Souris : tire le cadeau chargé en arrière et vers le bas, garde le bouton enfoncé pour viser, puis relâche pour tirer.':'Souris : clique sur un cadeau, garde le bouton enfoncé, déplace puis relâche pour lancer. Les tirs ratés restent en jeu.'});

window.hoopReceiveLiveGift=event=>{
 if(!event||!['tiktok','facebook'].includes(event.platform)||!Number.isFinite(event.value)||event.value<=0||typeof event.name!=='string')return true;
 countClayGift(event);
 if(event.target==='gta4'){creditDonor(event.id||'live-'+event.sequence,event.name,event.value,!!event.isTest);toast(event.name+' · don envoyé à GTA IV');return true;}
 if(mode==='santa'||mode==='comic')return gift('rose',event.name,event);
 if(mode==='pool'&&pool.full||gifts.filter(b=>b.gift.state!=='flying').length>=(mode==='pool'?200:30))return false;
 const type=event.icon==='🌹'?'rose':event.icon==='💖'?'heart':'star';
 gift(type,event.name.slice(0,24),event);return true;
};



$('exitFull').onclick=closeControlView;

function openControlView(){
 $('controlRoot').classList.add('operator-view');document.body.classList.add('operator-mode');
 const request=$('controlRoot').requestFullscreen?.();request?.catch(()=>toast('Vue régie activée · Échap pour revenir.'));
}
function restoreControlView(){$('controlRoot').classList.remove('operator-view');document.body.classList.remove('operator-mode')}
function closeControlView(){if(document.fullscreenElement)document.exitFullscreen().finally(restoreControlView);else restoreControlView()}
document.addEventListener?.('fullscreenchange',()=>{if(!document.fullscreenElement)restoreControlView()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.fullscreenElement)restoreControlView()});

function drawBubbleBoard(){
 ctx.save();ctx.fillStyle='#16483f';ctx.fillRect(18,184,W-36,60);ctx.fillStyle='#ffe3a1';ctx.font='bold 19px system-ui';ctx.fillText('BUBBLE POPPER · NIVEAU '+level,32,209);ctx.font='16px system-ui';ctx.fillStyle='white';ctx.fillText(bubble.cells.size+' bulles · petits 3 / moyens 2 / gros 1',32,232);
 ctx.strokeStyle='#b9a4df';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,bubble.ceiling);ctx.lineTo(W,bubble.ceiling);ctx.stroke();
 for(const item of bubble.cells.values()){const p=bubble.position(item.r,item.c),style=BubblePopper.palette[item.color];ctx.fillStyle=style.color;ctx.beginPath();ctx.arc(p.x,p.y,bubble.radius-1,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#275e53';ctx.stroke();ctx.fillStyle='#152030';ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.fillText(style.symbol,p.x,p.y+6)}
 ctx.strokeStyle='#a62946';ctx.setLineDash([7,7]);ctx.beginPath();ctx.moveTo(0,685);ctx.lineTo(W,685);ctx.stroke();ctx.restore();
}
let poolBodies=[],poolColliderMask=null,poolColliderSize='';
function clearPoolCollider(){for(const b of poolBodies)Composite.remove(engine.world,b);poolBodies=[];poolColliderMask=null;poolColliderSize=''}
function updatePoolCollider(){
 if(mode!=='pool'||!mask||!stream){if(poolBodies.length)clearPoolCollider();return}
 const signature=[playerSize(),video.videoWidth,video.videoHeight,cameraPlacement.x,cameraPlacement.y,cameraPlacement.zoom].join(':');if(mask===poolColliderMask&&signature===poolColliderSize)return;
 poolColliderMask=mask;poolColliderSize=signature;const grid=new Map();for(const p of maskContour()){const q=point(p);if(q.x<0||q.x>W||q.y<0||q.y>floor)continue;grid.set(Math.round(q.x/9)+':'+Math.round(q.y/9),q)}const points=[...grid.values()];
 while(poolBodies.length>points.length)Composite.remove(engine.world,poolBodies.pop());
 for(let i=0;i<points.length;i++){const p=points[i];if(!poolBodies[i]){poolBodies[i]=Bodies.circle(p.x,p.y,6,{isStatic:true,friction:.2,restitution:.2,label:'pool-person'});Composite.add(engine.world,poolBodies[i])}else Body.setPosition(poolBodies[i],p)}
 const t=videoTransform();for(const b of gifts){const p=b.position,r=b.circleRadius;if(p.x<t.left-r||p.x>t.left+t.bw+r||p.y<t.top-r||p.y>floor+r)continue;if(points.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<r+8))Matter.Sleeping.set(b,false)}
}
function drawPool(){
 ctx.save();ctx.fillStyle='#16483f';ctx.fillRect(18,184,W-36,60);ctx.fillStyle='#7de6ff';ctx.font='bold 19px system-ui';ctx.fillText('PISCINE À BALLES · '+Math.round(pool.progress*100)+' %',32,210);ctx.fillStyle='#334352';ctx.fillRect(32,224,W-64,9);ctx.fillStyle='#7de6ff';ctx.fillRect(32,224,(W-64)*pool.progress,9);
 if(pool.full){ctx.fillStyle='#16483f';ctx.fillRect(20,285,W-40,340);ctx.textAlign='center';ctx.fillStyle='#ffe3a1';ctx.font='bold 31px system-ui';ctx.fillText('PISCINE PLEINE !',W/2,329);ctx.font='21px system-ui';ctx.fillStyle='white';ctx.fillText('BRAVO AUX TOP DONNEURS',W/2,365);pool.winners.forEach((r,i)=>{ctx.fillStyle=['#ffdb69','#d4e3f1','#dca47d'][i];let size=30;const label=['🥇','🥈','🥉'][i]+' '+r.name;ctx.font='bold '+size+'px system-ui';while(ctx.measureText(label).width>W-80&&size>16)ctx.font='bold '+(--size)+'px system-ui';ctx.fillText(label,W/2,414+i*63);ctx.font='17px system-ui';ctx.fillStyle='#cfdeed';ctx.fillText(r.count+' points de dons',W/2,437+i*63)});ctx.font='16px system-ui';ctx.fillText('Nouvelle piscine pour recommencer',W/2,605)}ctx.restore();
}
$('mode').addEventListener('change',()=>{
 if(mode==='bubble'){document.querySelector('.guide h2').innerHTML='Vise en haut.<br>Fais tout éclater.';document.querySelector('.note').textContent='Les dons prennent une couleur encore présente. Relie au moins 3 bulles identiques ; les groupes détachés du plafond tombent.'}
 if(mode==='pool'){document.querySelector('.guide h2').innerHTML='Remplis la piscine.<br>Fête tes donneurs.';document.querySelector('.note').textContent='Ton corps repousse les dons uniquement dans ce mode. À 100 %, les trois meilleurs contributeurs du tour sont affichés en grand.'}
});

$('mode').addEventListener('change',()=>{const items=document.querySelectorAll('.guide li');if(items.length!==3)return;if(mode==='bubble'){items[0].innerHTML='<b>Charge une couleur</b><p>Chaque cadeau rejoint la file et reçoit une couleur présente dans le tableau.</p>';items[1].innerHTML='<b>Tends vers le bas</b><p>Saisis le cadeau chargé, tire vers le bas et ajuste ton angle.</p>';items[2].innerHTML='<b>Relâche vers le haut</b><p>Relie au moins 3 bulles de même couleur. Les bulles sans lien au plafond tombent.</p>'}if(mode==='pool'){items[0].innerHTML='<b>Accumule les cadeaux</b><p>Chaque don ajoute une balle et des points à son donateur.</p>';items[1].innerHTML='<b>Bouge dans la piscine</b><p>Les balles rebondissent sur le contour de ton corps. Pas besoin de les saisir.</p>';items[2].innerHTML='<b>Célèbre le top 3</b><p>À 100 %, les meilleurs donneurs du tour sont affichés en grand. Nouvelle piscine pour rejouer.</p>';document.querySelector('.mouse').textContent='La webcam active permet les collisions avec ton corps. Sans caméra, les cadeaux s’accumulent quand même.'}});

// Festive decoration uses the existing render loop: no extra timers or physics bodies.
function drawChristmas(now,front,festive=false){
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,t=reduced?0:now/1000;
 ctx.save();
 if(!front){
 if(festive){
  const sky=ctx.createLinearGradient(0,0,W,H);
  sky.addColorStop(0,'#9ee4fb');
  sky.addColorStop(.5,'#e2f8ef');
  sky.addColorStop(1,'#fff0bf');
  ctx.fillStyle=sky;
 }else ctx.fillStyle='#c9edf0';
 ctx.fillRect(0,0,W,H);ctx.fillStyle=festive?'#ffde8b':'#fff1ca';ctx.beginPath();ctx.arc(440,280,63,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#e9f8f2';ctx.beginPath();ctx.moveTo(0,590);ctx.lineTo(150,360);ctx.lineTo(280,590);ctx.lineTo(420,320);ctx.lineTo(W,550);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
 for(let i=0;i<7;i++){const x=i*91-20,y=610+(i%3)*65;ctx.fillStyle=festive?(i%2?'#8fd7b8':'#6ac3ac'):(i%2?'#c6e3d8':'#b4d9cd');ctx.beginPath();ctx.moveTo(x,y-150);ctx.lineTo(x-75,y+80);ctx.lineTo(x+75,y+80);ctx.closePath();ctx.fill()}
 for(let i=0;i<5;i++){const x=20+i*115,y=830-(i%2)*15;ctx.fillStyle=(festive?['#ee899c','#ffd082','#84cfde']:['#ecc8ca','#e8dcc0','#c8dfe4'])[i%3];ctx.fillRect(x,y,72,70);ctx.fillStyle='#fff8ea';ctx.beginPath();ctx.moveTo(x-9,y);ctx.lineTo(x+36,y-40);ctx.lineTo(x+81,y);ctx.closePath();ctx.fill();ctx.fillStyle='#ffe399';ctx.fillRect(x+12,y+18,15,18);ctx.fillRect(x+44,y+18,15,18);ctx.fillStyle='#c6a4a4';ctx.fillRect(x+30,y+43,17,27)}
 ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.moveTo(0,908);for(let x=0;x<=W;x+=20)ctx.lineTo(x,908+Math.sin(x*.018)*8);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
 }else{
 // Snow is deliberately sparse in the playing area to keep gestures legible.
 ctx.fillStyle='#ffffff';for(let i=0;i<32;i++){const x=(i*137.3+Math.sin(t*.55+i)*14+W)%W,y=(i*73+t*(13+i%5*5))%H;ctx.globalAlpha=.25+(i%4)*.12;ctx.beginPath();ctx.arc(x,y,1+i%3*.6,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
 ctx.strokeStyle='#245c42';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(0,62);for(let x=0;x<=W;x+=10)ctx.lineTo(x,60+Math.sin(x/W*Math.PI)*24);ctx.stroke();
 for(let i=0;i<18;i++){
  const x=10+i*31,y=66+Math.sin(x/W*Math.PI)*24;
  ctx.globalAlpha=.65+.35*Math.sin(t*2+i);
  const color=(festive?['#ff4274','#ffba40','#55e6a8','#c184ff','#4dcfff']:['#ff6475','#ffe38a','#7ce4c5'])[i%(festive?5:3)];
  ctx.fillStyle=color;
  if(festive){ctx.shadowColor=color;ctx.shadowBlur=15;}
  ctx.beginPath();ctx.arc(x,y,festive?7:4,0,Math.PI*2);ctx.fill();
 }
 ctx.shadowBlur=0;ctx.globalAlpha=1;
 // Candy-cane posts and a snow cap frame the court without changing collisions.
 for(const x of [0,W-6]){ctx.fillStyle='#fff4df';ctx.fillRect(x,180,6,720);ctx.fillStyle='#da3b50';for(let y=180;y<900;y+=25)ctx.fillRect(x,y,6,12)}
 ctx.font='22px system-ui';ctx.textAlign='center';ctx.fillText('🎄',24,938);ctx.fillText('🎁',W-24,938);
 if(giftReserve.length){ctx.fillStyle='#092b32ee';ctx.fillRect(120,864,300,27);ctx.font='bold 14px system-ui';ctx.fillStyle='#ffe3a1';ctx.fillText('🎁 '+giftReserve.length+' cadeaux en réserve',270,883)}
 }
 ctx.restore();
}

$('mode').addEventListener('change',()=>{if(mode==='camera'){document.querySelector('.guide h2').innerHTML='Une pause.<br>Juste toi et le live.';document.querySelector('.note').textContent='Caméra complète, sans détourage ni jeu. Les dons reçus attendent le prochain mode de jeu.';toast('🎄 Caméra seulement · les cadeaux restent en réserve.')}});

// Interaction cues always render above gifts, scenery and snow.
function drawAimOverlay(){
 ctx.save();ctx.lineCap='round';ctx.textAlign='left';
 if(isSlingMode()&&sling.loaded){
  const b=sling.loaded,p=b.position;
  if(held?.b===b){
   const v=slingVelocity(b);let x=p.x,y=p.y,vx=v.x,vy=v.y;const points=[];
   for(let i=0;i<32;i++){if(mode!=='bubble'){vx*=.997;vy=vy*.997+.375}x+=vx;y+=vy;if(i%2===0&&x>10&&x<W-10&&y>175&&y<floor)points.push({x,y})}
   for(const q of points){ctx.fillStyle='#143f39';ctx.beginPath();ctx.arc(q.x,q.y,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff7d5';ctx.beginPath();ctx.arc(q.x,q.y,2.5,0,Math.PI*2);ctx.fill()}
   ctx.fillStyle='#16483f';ctx.fillRect(18,610,224,38);ctx.font='bold 18px system-ui';ctx.fillStyle='#fff5d9';ctx.fillText('Tension : '+Math.round(Math.hypot(p.x-sling.x,p.y-sling.y)/sling.maxPull*100)+' %',30,635);
  }
 }
 for(const h of hands){
  ctx.beginPath();ctx.arc(h.x,h.y,25,0,Math.PI*2);ctx.strokeStyle='#143f39';ctx.lineWidth=9;ctx.stroke();ctx.strokeStyle=(isSlingMode()?h.pinched:h.closed)?'#ffd26d':'#ffffff';ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle='#16483f';ctx.fillRect(h.x-45,h.y+32,110,25);ctx.font='bold 14px system-ui';ctx.fillStyle='#fff5df';ctx.fillText(isSlingMode()?(h.pinched?'Pincé':'Pincer'):(h.closed?'Saisir':'Main ouverte'),h.x-38,h.y+50);
 }
 ctx.restore();
}

let lastSupportAudit=-Infinity;
function wakeUnsupportedTower(now){
 if(mode!=='tower'||now<towerReady||now-lastSupportAudit<200)return;lastSupportAudit=now;
 const pieces=[...blocks,...enemies],set=new Set(pieces),links=new Map(pieces.map(b=>[b,[]])),supported=new Set(),queue=[];
 for(const b of pieces)if(b.bounds.max.y>=floor-2&&b.bounds.min.y<floor+15){supported.add(b);queue.push(b)}
 for(const pair of engine.pairs.list){if(!pair.isActive)continue;const a=pair.bodyA.parent,b=pair.bodyB.parent;if(set.has(a)&&set.has(b)){links.get(a).push(b);links.get(b).push(a)}}
 for(let i=0;i<queue.length;i++)for(const b of links.get(queue[i]))if(!supported.has(b)){supported.add(b);queue.push(b)}
 for(const b of pieces)if(b.isSleeping&&!supported.has(b))Matter.Sleeping.set(b,false);
}

function syncUndo(){$('undoThrow').disabled=mode==='tictactoe'?!tttUndoHistory.length:mode==='tetris'?!tetrisUndo:!lastThrow;$('undoThrow').textContent=mode==='tictactoe'?'↶ Annuler le dernier O':mode==='tetris'?'↶ Annuler la dernière pièce':'↶ Annuler le dernier lancer'}
function saveThrow(b,origin=null){
 const snapshot=body=>({body,position:{...body.position},velocity:{...body.velocity},angle:body.angle,angularVelocity:body.angularVelocity,sleeping:body.isSleeping,hp:body.block?.hp??body.enemy?.hp,hits:body.block?new Set(body.block.hitGifts):null});
 lastThrow={mode,level,b,origin:origin||{x:sling.x,y:sling.y},score,blocks:blocks.map(snapshot),enemies:enemies.map(snapshot),cells:[...bubble.cells].map(([k,v])=>[k,{...v}]),lost:bubble.lost};syncUndo();
}
function undoThrow(){
 if(mode==='tictactoe'){undoTicTacToe();return}
 if(mode==='tetris'){undoTetris();return}
 const saved=lastThrow;if(!saved||saved.mode!==mode||saved.level!==level)return;
 if(held)release(false);lastThrow=null;syncUndo();won=false;nextLevelAt=0;particles=[];
 if(mode==='tower'){
  for(const body of [...blocks,...enemies])Composite.remove(engine.world,body);
  const restore=s=>{const b=s.body;Body.setPosition(b,s.position);Body.setAngle(b,s.angle);Body.setVelocity(b,s.velocity);Body.setAngularVelocity(b,s.angularVelocity);if(b.block){b.block.hp=s.hp;b.block.hitGifts=new Set(s.hits)}else b.enemy.hp=s.hp;Matter.Sleeping.set(b,s.sleeping);Composite.add(engine.world,b);return b};
  blocks=saved.blocks.map(restore);enemies=saved.enemies.map(restore);towerReady=performance.now()+200;
 }else if(mode==='bubble'){bubble.cells=new Map(saved.cells);bubble.lost=saved.lost}
 const b=saved.b;if(!gifts.includes(b))gifts.unshift(b);Composite.remove(engine.world,b);b.gift.launched=false;b.gift.cooldown=0;delete b.gift.restSince;
 Body.setVelocity(b,{x:0,y:0});Body.setAngularVelocity(b,0);Body.setAngle(b,0);
 if(isSlingMode()){
  if(sling.loaded&&sling.loaded!==b){sling.loaded.gift.state='queued';Composite.remove(engine.world,sling.loaded)}
  b.gift.state='loaded';sling.loaded=b;sling.reloadAt=0;Body.setStatic(b,true);Body.setPosition(b,{x:sling.x,y:sling.y});
 }else{b.gift.state='free';Body.setStatic(b,false);Body.setPosition(b,saved.origin)}
 b.force.x=0;b.force.y=0;b.torque=0;Matter.Sleeping.set(b,false);Composite.add(engine.world,b);Engine.clear(engine);setScore(saved.score);toast('Lancer annulé · '+b.gift.name+' peut rejouer.');
}
$('undoThrow').onclick=undoThrow;
$('mode').addEventListener('change',()=>{if(isSlingMode()){const items=document.querySelectorAll('.guide li');items[1].innerHTML='<b>Pince pour saisir</b><p>Rapproche le pouce et l’index près du cadeau, puis tire en gardant le pincement.</p>';items[2].innerHTML='<b>Écarte pour lancer</b><p>Sépare le pouce et l’index pour libérer le cadeau. Annuler le dernier lancer permet de récupérer un tir parti par erreur.</p>';document.querySelector('.note').textContent=mode==='bubble'?'Chaque niveau ajoute des bulles, puis des couleurs et des cibles plus petites.':'Les niveaux ajoutent des étages, des ennemis, des bastions et davantage de pierre. Le barème de casse du bois et de la pierre reste fixe.'}});

function tetrisHit(p){return p.x>=tetrisArea.x&&p.x<=tetrisArea.x+tetrisArea.width&&p.y>=tetrisArea.y&&p.y<=tetrisArea.y+tetrisArea.height}
function moveTetrisTo(x){if(!tetris.active)return;const desired=Math.round((x-tetrisArea.x)/tetrisArea.cell)-1;for(let i=0;i<10;i++){const dx=Math.sign(desired-tetris.active.x);if(!dx||!tetris.move(dx))break}}
function tetrisPieceCount(b){return Math.max(0,b.gift.profile.tetrisRemaining??b.gift.profile.pieces??(b.gift.profile.tier==='large'?6:b.gift.profile.tier==='medium'?3:1))}
function tickTetris(now){
 if(tetris.over)return;
 if(!tetris.active){const b=gifts.find(b=>b.gift.state==='queued');if(!b)return;b.gift.profile.tetrisRemaining??=tetrisPieceCount(b);if(!GiftTetris.shapes[b.gift.tetromino])b.gift.tetromino=tetris.next();if(!tetris.spawn(b.gift.tetromino,{name:b.gift.name})){tetrisGift=null;return}tetrisGift=b;b.gift.state='loaded';tetrisClock=now;return}
 if(now-tetrisClock>=tetris.delay){tetrisClock=now;if(!tetris.move(0,1))lockTetris()}
}
function lockTetris(){
 if(!tetris.active||!tetrisGift)return;
 tetrisUndo={grid:tetris.grid.map(row=>row.map(c=>c?{...c}:null)),piece:{...tetris.active,cells:tetris.active.cells.map(c=>[...c])},gift:tetrisGift,remaining:tetrisPieceCount(tetrisGift),lines:tetris.lines,score:tetris.score};
 const result=tetris.lock();tetrisGift.gift.profile.tetrisRemaining=tetrisPieceCount(tetrisGift)-1;if(tetrisGift.gift.profile.tetrisRemaining<=0)removeGift(tetrisGift);else{tetrisGift.gift.state='queued';delete tetrisGift.gift.tetromino}tetrisGift=null;tetrisPointer=null;tetrisPinch=false;setScore(tetris.score);level=tetris.level;syncUndo();
 if(result.cleared)burst(W/2,800,'#ffe3a1');
}
function dropTetris(){if(!tetris.active||tetris.over)return;const ghost=tetris.ghost();tetris.active.y=ghost.y;lockTetris()}
function restartTetris(){if(tetrisGift)tetrisGift.gift.state='queued';tetris.reset();tetrisGift=null;tetrisUndo=null;tetrisClock=0;tetrisPointer=null;tetrisPinch=false;setScore(0);level=1;syncUndo()}
function undoTetris(){
 const saved=tetrisUndo;if(!saved)return;if(tetrisGift)tetrisGift.gift.state='queued';tetris.grid=saved.grid;tetris.lines=saved.lines;tetris.score=saved.score;tetris.over=false;tetris.active={...saved.piece,x:3,y:0,cells:saved.piece.cells.map(c=>[...c])};if(!tetris.fits(tetris.active))tetris.active={...saved.piece,cells:saved.piece.cells.map(c=>[...c])};tetrisGift=saved.gift;tetrisGift.gift.profile.tetrisRemaining=saved.remaining;tetrisGift.gift.tetromino=saved.piece.type;
 if(!gifts.includes(tetrisGift))gifts.unshift(tetrisGift);tetrisGift.gift.state='loaded';tetrisUndo=null;tetrisClock=performance.now();tetrisPointer=null;tetrisPinch=false;level=tetris.level;setScore(tetris.score);syncUndo();
}
function controlTetrisHand(){const h=hands[0];if(!h||cameraDrag){tetrisPinch=false;return}if(h.pinched){if(!tetrisPinch){if(!h.canGrab)return;tetrisGripX=h.x;tetrisPieceX=tetris.active?.x||0}tetrisPinch=true;if(tetris.active){const desired=tetrisPieceX+Math.round((h.x-tetrisGripX)/20);for(let i=0;i<10;i++){const dx=Math.sign(desired-tetris.active.x);if(!dx||!tetris.move(dx))break}}}else if(h.pinchOpen)tetrisPinch=false;$('status').textContent='Tetris · pince et déplace ta main pour placer la pièce.'}
function drawTetris(){
 const {x,y,cell,rowHeight:rh,width,height}=tetrisArea;ctx.save();ctx.fillStyle='#16483f';ctx.fillRect(18,100,W-36,110);ctx.fillStyle='#ffe3a1';ctx.font='bold 23px system-ui';ctx.fillText('TETRIS DES CADEAUX · NIVEAU '+tetris.level,30,130);ctx.fillStyle='#fff5df';ctx.font='17px system-ui';ctx.fillText(tetris.lines+' lignes · '+gifts.reduce((n,b)=>n+tetrisPieceCount(b),0)+' pièces à placer',30,158);ctx.font='bold 19px system-ui';const donor=tetrisGift?.gift.name||'';ctx.fillText(donor?'Cadeau de '+donor+' · '+tetrisPieceCount(tetrisGift)+' pièce(s) restante(s)':'En attente du prochain cadeau…',30,189,W-60);
 ctx.fillStyle='#fff9ed';ctx.fillRect(x-4,y-4,width+8,height+8);ctx.fillStyle='#153f38';ctx.fillRect(x,y,width,height);ctx.strokeStyle='#42645b';ctx.lineWidth=1;for(let c=0;c<=10;c++){ctx.beginPath();ctx.moveTo(x+c*cell,y);ctx.lineTo(x+c*cell,y+height);ctx.stroke()}for(let r=0;r<=20;r++){ctx.beginPath();ctx.moveTo(x,y+r*rh);ctx.lineTo(x+width,y+r*rh);ctx.stroke()}
 const tile=(c,r,color,ghost=false)=>{if(r<0)return;ctx.fillStyle=color;if(ghost){ctx.strokeStyle='#fff3cc';ctx.lineWidth=2;ctx.strokeRect(x+c*cell+3,y+r*rh+3,cell-6,rh-6)}else{ctx.fillRect(x+c*cell+2,y+r*rh+2,cell-4,rh-4);ctx.fillStyle='#ffffff70';ctx.fillRect(x+c*cell+4,y+r*rh+4,cell-8,3)}};
 for(let r=0;r<20;r++)for(let c=0;c<10;c++)if(tetris.grid[r][c])tile(c,r,GiftTetris.colors[tetris.grid[r][c].type]);
 if(tetris.active){for(const p of tetris.cells(tetris.ghost()))tile(p.x,p.y,'#fff',true);for(const p of tetris.cells())tile(p.x,p.y,GiftTetris.colors[tetris.active.type]);const p=tetris.cells()[0],label=tetrisGift?.gift.name||'';ctx.font='bold 15px system-ui';const w=Math.min(width-8,ctx.measureText(label).width+16),lx=clamp(x+(p.x+1)*cell-w/2,x,x+width-w),ly=Math.max(y+4,y+p.y*rh-24);ctx.fillStyle='#fff5df';ctx.fillRect(lx,ly,w,22);ctx.fillStyle='#16483f';ctx.fillText(label,lx+8,ly+16,w-16)}
 if(tetris.over){ctx.fillStyle='#16483ff5';ctx.fillRect(x+5,y+230,width-10,146);ctx.textAlign='center';ctx.fillStyle='#ffe3a1';ctx.font='bold 25px system-ui';ctx.fillText('PILE PLEINE !',x+width/2,y+267);ctx.fillStyle='#fff5df';ctx.font='15px system-ui';ctx.fillText('Nouvelle partie pour rejouer',x+width/2,y+300);ctx.fillText('Les prochains dons sont conservés.',x+width/2,y+330,width-20)}
 drawBoardSidePanels();ctx.restore();
}
$('tetrisLeft').onclick=()=>tetris.move(-1);$('tetrisRight').onclick=()=>tetris.move(1);$('tetrisRotate').onclick=()=>tetris.rotate();$('tetrisDrop').onclick=dropTetris;
function handleTetrisKey(e){
 if(mode!=='tetris'||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)||e.target?.isContentEditable||e.ctrlKey||e.metaKey||e.altKey)return;
 const rotate=e.key==='ArrowUp'||e.key===' ',actions={ArrowLeft:()=>tetris.move(-1),ArrowRight:()=>tetris.move(1),ArrowUp:()=>tetris.rotate(),ArrowDown:()=>{if(tetris.active&&!tetris.move(0,1))lockTetris()},' ':()=>tetris.rotate()};
 if(actions[e.key]){e.preventDefault();if(rotate&&e.repeat)return;actions[e.key]();}
}
window.addEventListener('keydown',handleTetrisKey);
$('mode').addEventListener('change',()=>{if(mode==='tetris'){document.querySelector('.guide h2').innerHTML='Place les cadeaux.<br>Fais disparaître les lignes.';document.querySelector('.note').textContent='Petit don : 1 pièce, moyen : 3, gros : 6. Complète les lignes pour réduire la pile. Le rythme augmente toutes les cinq lignes.';const items=document.querySelectorAll('.guide li');items[0].innerHTML='<b>Des pièces classiques</b><p>Petit don : 1 pièce. Moyen : 3. Gros : 6. Le pseudo suit chaque pièce, une à la fois.</p>';items[1].innerHTML='<b>Déplace et tourne</b><p>Pince et déplace ta main, ou glisse dans la grille à la souris. Les boutons et les flèches permettent aussi de placer les pièces.</p>';items[2].innerHTML='<b>Complète les lignes</b><p>Une ligne pleine disparaît. ←/→ déplacent, ↑ ou Espace tournent, ↓ accélère. Poser fait tomber la pièce immédiatement. Annuler récupère la dernière pièce.</p>';document.querySelector('.mouse').textContent='Souris dans la grille : glisser pour déplacer, clic droit pour tourner. Les clics sur la caméra conservent leurs gestes de déplacement et de zoom hors de la grille.'}});

function cancelUnsafeHand(){
 if(!held||held.who==='mouse')return;
 if(isSlingMode()){releaseSling(false)}else{const {b,origin}=held;held=null;Body.setStatic(b,false);Body.setPosition(b,origin);Body.setVelocity(b,{x:0,y:0});b.gift.launched=false;b.gift.cooldown=performance.now()+650}
 handGuard.reset();toast('Prise ignorée · montre ta main ouverte, puis saisis le cadeau.');
}

const donationChime=new GiftAudio.Chime(()=>new (window.AudioContext||window.webkitAudioContext)());
function syncDonationSound(){donationChime.enabled=$('donationSound').checked;donationChime.volume=+$('donationVolume').value/100;$('donationVolumeValue').textContent=$('donationVolume').value+' %'}
function unlockDonationSound(){donationChime.unlock().then(ready=>{if(ready)$('donationSoundStatus').textContent='Carillon prêt pour les nouveaux dons.'})}
window.addEventListener('pointerdown',unlockDonationSound,{capture:true});window.addEventListener('keydown',unlockDonationSound,{capture:true});
$('donationSound').onchange=syncDonationSound;$('donationVolume').oninput=syncDonationSound;
$('testDonationSound').onclick=async()=>{await donationChime.unlock();syncDonationSound();const played=donationChime.play();$('donationSoundStatus').textContent=played?'Carillon prêt pour les nouveaux dons.':donationChime.enabled?'Clique encore pour autoriser le son.':'Carillon désactivé.'};
function countClayGift(event){
 if(previewMode||!event||event.isTest||!['tiktok','facebook'].includes(event.platform)
  ||!Number.isFinite(event.value)||event.value<=0||typeof event.name!=='string')return;
 const id=event.id||(Number.isFinite(event.sequence)?event.platform+'-'+event.sequence:null);
 if(id)clay.add(GiftTiers.describe(event,donationRates).cents,event.name,id);
}
window.hoopNotifyLiveGift=event=>{countClayGift(event);if(event&&(event.id||Number.isFinite(event.sequence)))creditDonor(event.id||'live-'+event.sequence,event.name,event.value,!!event.isTest);if(mode==='tetris')donationChime.play()};
syncDonationSound();

for(const platform of ['tiktok','facebook']){
 const input=$(platform+'DollarRate');input.value=donationRates[platform];input.onchange=()=>{const n=Number(input.value);if(!Number.isFinite(n)||n<=0||n>100){input.value=donationRates[platform];return}donationRates[platform]=n;try{localStorage.setItem('hoop-live-rates-v1',JSON.stringify(donationRates))}catch{}};
}

function tickNinja(){
 if(ninja.over)return;
 for(const b of gifts)if(b.gift.state==='queued'){b.gift.state='loaded';ninja.enqueue(b.gift.name,b.gift.profile,b)}
 ninja.update(1/120);
 for(const launch of ninja.launches){launch.tag.gift.profile.ninjaWavesRemaining=launch.remaining;launch.tag.gift.profile.ninjaItemsRemaining=launch.itemsRemaining;if(!launch.remaining)removeGift(launch.tag)}ninja.launches=[];if(score!==ninja.score)setScore(ninja.score);
}
function restartNinja(){ninjaFingerTracks.clear();for(const b of gifts)b.gift.state='queued';ninja.reset();ninjaPointer=null;setScore(0)}
function drawNinja(now){
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#d4eeee';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#b6d9c8';for(let i=0;i<10;i++){const x=i*110;ctx.beginPath();ctx.moveTo(x,H-240);ctx.lineTo(x-70,H);ctx.lineTo(x+70,H);ctx.closePath();ctx.fill()}
 if(stream&&video.readyState>=2)drawCamera();
 syncNinjaPanel();ctx.textAlign='left';
 const colors={small:'#ee8195',medium:'#f3c65b',large:'#9d83da'};
 for(const item of ninja.items){ctx.save();ctx.translate(item.x,item.y);ctx.rotate(item.angle);ctx.fillStyle=colors[item.tier];ctx.strokeStyle='#153f38';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,item.r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#fff5d5';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-item.r+5,0);ctx.lineTo(item.r-5,0);ctx.moveTo(0,-item.r+5);ctx.lineTo(0,item.r-5);ctx.stroke();ctx.fillStyle='#458a61';ctx.fillRect(-5,-item.r-6,12,7);ctx.restore();
  ctx.font='bold 15px system-ui';const width=Math.min(220,ctx.measureText(item.name).width+16);ctx.fillStyle='#16483f';ctx.fillRect(clamp(item.x-width/2,4,W-width-4),item.y-item.r-29,width,22);ctx.fillStyle='#fff5dd';ctx.fillText(item.name,clamp(item.x-width/2,4,W-width-4)+8,item.y-item.r-13,width-16);
 }
 for(const p of ninja.effects){ctx.save();ctx.globalAlpha=Math.min(1,p.life/.3);ctx.translate(p.x,p.y);ctx.rotate(p.angle+p.side*(.7-p.life)*4);ctx.fillStyle=colors[p.tier];ctx.strokeStyle='#fff7df';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,p.r,p.side<0?Math.PI/2:-Math.PI/2,p.side<0?Math.PI*1.5:Math.PI/2);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
 for(const h of ninjaVisualFingers){ctx.strokeStyle='#16483f';ctx.lineWidth=7;ctx.beginPath();ctx.arc(h.x,h.y,13,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#fff7dc';ctx.lineWidth=3;ctx.stroke();const p=ninja.hands.get(h.fingerId);if(p&&now-p.time<180){ctx.beginPath();ctx.moveTo(h.x-18,h.y+18);ctx.lineTo(h.x+18,h.y-18);ctx.stroke()}}
 drawNinjaBanner();drawCameraEditor();
}
function drawNinjaBanner(){
 ctx.save();const x=8,y=6,h=28,rankingWidth=W-140;
 ctx.fillStyle='rgba(22,72,63,.91)';ctx.fillRect(x,y,W-16,h);ctx.textBaseline='middle';ctx.textAlign='left';ctx.font='bold 13px system-ui';ctx.fillStyle='#fff4d6';
 ctx.save();ctx.beginPath();ctx.rect(x+10,y,rankingWidth,h);ctx.clip();const top=topDonors(),text='TOP 3 · '+(top.length?top.map((r,i)=>(i+1)+'. '+r.name+' ('+r.value+')').join('   ·   '):'En attente des premiers dons');ctx.fillText(text,x+10,y+h/2,rankingWidth-5);ctx.restore();
 ctx.textAlign='right';ctx.fillStyle='#ffabbc';ctx.font='bold 21px system-ui';ctx.fillText('♥'.repeat(ninja.lives)+'♡'.repeat(3-ninja.lives),W-18,y+h/2);ctx.restore();
}
$('mode').addEventListener('change',()=>{if(mode==='ninja'){document.querySelector('.guide h2').innerHTML='Coupe les cadeaux.<br>Garde tes trois vies.';document.querySelector('.note').textContent='Petit : 1 item. Moyen : 2 vagues de 2. Gros : 2 vagues de 6. La difficulté monte lentement vers 25–30 minutes.';const items=document.querySelectorAll('.guide li');items[0].innerHTML='<b>Un don lance une vague</b><p>Chaque item porte le pseudo de son donateur.</p>';items[1].innerHTML='<b>Tranche avec tes deux index</b><p>Pointe l’index de chaque main et traverse les cadeaux avec le bout des doigts. Les deux index peuvent parcourir toute la largeur, même en se croisant.</p>';items[2].innerHTML='<b>Survis le plus longtemps possible</b><p>Chaque item raté coûte une vie. Tu en as trois. Sans dons, pas de nouveaux items.</p>';document.querySelector('.mouse').textContent='Souris : maintiens le clic gauche et traverse les cadeaux. La webcam et le jeu occupent un cadre 16:9. Clic droit sur la caméra pour zoomer.'}});

let ninjaPanelCache='';
function syncNinjaPanel(){
 const clock=Math.floor(ninja.elapsed/60)+':'+String(Math.floor(ninja.elapsed%60)).padStart(2,'0'),ranking=topDonors().map((r,i)=>(i+1)+'. '+r.name+' · '+r.value+' points').join('\n');
 const message=ninja.over?'Partie terminée · Nouvelle partie Ninja pour rejouer.':ninja.started?'Coupe les cadeaux avec tes mains.':'En attente des prochains dons.';
 const key=[ninja.lives,ninja.score,clock,ninja.speed.toFixed(2),ranking,message].join('|');if(key===ninjaPanelCache)return;ninjaPanelCache=key;
 $('ninjaLives').textContent='♥'.repeat(ninja.lives)+'♡'.repeat(3-ninja.lives);$('ninjaStats').textContent=ninja.score+' points · '+clock+' · vitesse ×'+ninja.speed.toFixed(2);$('ninjaMessage').textContent=message;$('ninjaTopDonors').textContent=ranking||'Les premiers dons ouvrent le classement.';
}

function trackNinjaFingers(candidates,time){
 for(const [id,t] of ninjaFingerTracks)if(time-t.time>250){ninjaFingerTracks.delete(id);ninja.hands.delete(id)}
 const tracks=[...ninjaFingerTracks.values()],cost=(t,h)=>{const dt=Math.min(100,time-t.time);return Math.hypot(h.x-(t.x+t.vx*dt),h.y-(t.y+t.vy*dt))};
 let matches=[];
 if(candidates.length===2&&tracks.length===2){const straight=cost(tracks[0],candidates[0])+cost(tracks[1],candidates[1]),crossed=cost(tracks[0],candidates[1])+cost(tracks[1],candidates[0]);matches=straight<=crossed?tracks:[tracks[1],tracks[0]]}
 else if(candidates.length===2&&tracks.length===1){matches=cost(tracks[0],candidates[0])<=cost(tracks[0],candidates[1])?[tracks[0],null]:[null,tracks[0]]}
 else if(candidates.length===1&&tracks.length)matches=[tracks.reduce((a,b)=>cost(a,candidates[0])<cost(b,candidates[0])?a:b)];
 const seen=new Set();candidates.forEach((h,i)=>{let track=matches[i];if(!track){track={id:'index-'+(++ninjaFingerSerial),x:h.x,y:h.y,time,vx:0,vy:0,filter:new FingerTracking.Tip(),pointing:false};ninjaFingerTracks.set(track.id,track)}
  const dt=time-track.time;if(dt>0){track.vx=(h.x-track.x)/dt;track.vy=(h.y-track.y)/dt}Object.assign(track,{x:h.x,y:h.y,time});seen.add(track.id);h.fingerId=track.id;
  track.pointing=h.pointing;track.filter.sample(h,time);if(!track.pointing)ninja.hands.delete(track.id);
 });
 for(const id of ninjaFingerTracks.keys())if(!seen.has(id)&&time-ninjaFingerTracks.get(id).time>120){ninja.hands.delete(id);ninjaFingerTracks.delete(id)}
}

let ninjaVisualFingers=[];
function animateNinjaFingers(now){
 ninjaVisualFingers=[];if(cameraDrag)return;
 for(const [id,track]of ninjaFingerTracks){const p=track.filter.at(now);if(!p||!track.pointing){ninja.hands.delete(id);continue}const tip={...p,x:clamp(p.x,0,W),y:clamp(p.y,0,H),fingerId:id};ninjaVisualFingers.push(tip);if(p.age<=80)ninja.slice(id,tip,now)}
 if(score!==ninja.score)setScore(ninja.score);
}

function tttPending(){return gifts.filter(b=>b.gift.state==='queued')}
function tttHit(p){const x=48,y=355,cell=84;if(p.x<x||p.x>=x+cell*3||p.y<y||p.y>=y+cell*3)return null;return Math.floor((p.y-y)/cell)*3+Math.floor((p.x-x)/cell)}
function tttSelected(){const pending=tttPending();return pending.find(b=>b.gift.creditId===$('tttDonor').value)||pending[0]}
function playTicTacToe(cell,donor=null){
 if(mode!=='tictactoe')return false;
 const side=ticTacToe.turn,b=side==='O'?(donor||tttSelected()):null;if(side==='O'&&!b){tttMessage='Un don est nécessaire pour le prochain O.';return false}
 const undo=b?{gift:b,index:gifts.indexOf(b),cells:ticTacToe.cells.map(c=>c?{...c}:null),turn:ticTacToe.turn,result:ticTacToe.result,line:[...ticTacToe.line],score}:null;
 if(!ticTacToe.place(cell,side,b?.gift.name||'Moi')){tttMessage='Case occupée ou manche terminée · don conservé.';return false}
 if(b){tttUndoHistory.push(undo);removeGift(b)}syncUndo();tttRefreshConflicts();tttMessage=side+' en '+String.fromCharCode(65+Math.floor(cell/3))+(cell%3+1);if(ticTacToe.result==='X')setScore(score+1);return true;
}
function tttCoordinate(cell){return Number.isInteger(cell)?String.fromCharCode(65+Math.floor(cell/3))+(cell%3+1):'…'}
function tttRefreshConflicts(){const pending=tttPending();for(const conflict of GiftTicTacToe.conflicts(pending.map(b=>({id:b.gift.creditId,name:b.gift.name,cell:b.gift.profile.tttCell})),ticTacToe.cells)){const b=pending.find(b=>b.gift.creditId===conflict.id);b.gift.profile.tttConflict=conflict.reason}}
function tickTicTacToe(){
 tttRefreshConflicts();if(ticTacToe.result||ticTacToe.turn!=='O'||tttPending().some(b=>b.gift.profile.tttConflict==='reposition'))return;
 const b=tttPending().find(b=>Number.isInteger(b.gift.profile.tttCell)&&!b.gift.profile.tttConflict);if(b)playTicTacToe(b.gift.profile.tttCell,b);
}
window.hoopReceiveLiveComment=comment=>{
 if(mode==='comic'){window.comicReceiveComment?.(comment);return;}
 if(mode!=='tictactoe'||!comment||Date.now()-(comment.receivedAt||Date.now())>120000)return;
 const cell=GiftTicTacToe.coordinate(comment.comment);if(cell===null)return;
 const pending=tttPending(),own=pending.filter(b=>GiftTicTacToe.matches(b.gift.live||{platform:'test',name:b.gift.name},comment));
 const b=own.find(b=>b.gift.profile.tttConflict)||own.find(b=>!Number.isInteger(b.gift.profile.tttCell))||own[0];if(!b)return;
 delete b.gift.profile.tttConflict;b.gift.profile.tttCell=cell;tttMessage=b.gift.name+' → '+tttCoordinate(cell);tttRefreshConflicts();tickTicTacToe();
};
function restartTicTacToe(){tttUndoHistory.length=0;syncUndo();ticTacToe.reset();tttMessage='Nouvelle manche · placements conservés.'}
function drawTicTacToe(){
 ctx.save();ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle='#16483f';ctx.fillRect(18,100,W-36,110);ctx.fillStyle='#ffe3a1';ctx.font='bold 23px system-ui';ctx.fillText('TIC-TAC-TOE · TOI CONTRE LE PUBLIC',30,130,W-60);ctx.fillStyle='#fff5df';ctx.font='17px system-ui';ctx.fillText('Toi : X · Donateurs : O · '+tttPending().length+' dons en attente',30,158,W-60);const result=ticTacToe.result;ctx.font='bold 19px system-ui';ctx.fillText(result==='X'?'Tu gagnes !':result==='O'?'Les spectateurs gagnent !':result==='draw'?'Match nul':ticTacToe.turn==='X'?'À toi · place ton X':'Aux donateurs · placez un O',30,189,W-60);
 ctx.fillStyle='#16483f';ctx.fillRect(tetrisArea.x,tetrisArea.y,tetrisArea.width,tetrisArea.height);ctx.textAlign='center';ctx.fillStyle='#ffe3a1';ctx.font='bold 19px system-ui';ctx.fillText('ALIGNE TROIS X',170,275);ctx.fillStyle='#fff5df';ctx.font='14px system-ui';ctx.fillText('Un don = un O · choisis A1 à C3',170,303,260);
 ctx.font='bold 16px system-ui';for(let i=0;i<3;i++){ctx.fillText(String(i+1),90+i*84,341);ctx.fillText('ABC'[i],39,403+i*84)}
 for(let i=0;i<9;i++){const x=50+(i%3)*84,y=357+Math.floor(i/3)*84,c=ticTacToe.cells[i];ctx.fillStyle=ticTacToe.line.includes(i)?'#477d5e':'#285d51';ctx.fillRect(x,y,80,80);ctx.fillStyle='#ffffff55';ctx.font='bold 18px system-ui';ctx.fillText(String.fromCharCode(65+Math.floor(i/3))+(i%3+1),x+40,y+49);if(c){ctx.fillStyle=c.side==='X'?'#ffe3a1':'#ff9aaf';ctx.font='bold 45px system-ui';ctx.fillText(c.side,x+40,y+48);ctx.font='bold 10px system-ui';ctx.fillStyle='#fff5dd';ctx.fillText(c.name,x+40,y+70,74)}}
 ctx.fillStyle='#fff5df';ctx.font='14px system-ui';ctx.fillText(tttMessage||'Placements en réserve',170,646,256);const pending=tttPending();ctx.textAlign='left';ctx.font='bold 14px system-ui';pending.slice(0,4).forEach((b,i)=>{ctx.fillStyle=b.gift.profile.tttConflict?'#ffcf7b':'#fff5df';ctx.fillText((b.gift.profile.tttConflict?'⚠ ':'')+b.gift.name+' → '+tttCoordinate(b.gift.profile.tttCell),43,685+i*30,254)});if(pending.length>4){ctx.fillStyle='#fff5df';ctx.fillText('+'+(pending.length-4)+' en réserve',43,817)}ctx.restore();drawBoardSidePanels();ctx.save();ctx.fillStyle='#16483f';ctx.fillRect(18,883,W-36,38);ctx.fillStyle='#fff5df';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText('Envoie un cadeau, puis écris ta case : A2, par exemple.',W/2,907,W-56);ctx.restore();syncTicTacToe();
}
function syncTicTacToe(){syncUndo();const pending=tttPending(),key=pending.map(b=>b.gift.creditId+':'+b.gift.name+':'+b.gift.profile.tttCell+':'+b.gift.profile.tttConflict).join('|');if(key!==tttCache){tttCache=key;const previous=$('tttDonor').value,escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));$('tttDonor').innerHTML=pending.map(b=>'<option value="'+escape(b.gift.creditId)+'">'+escape(b.gift.name+' → '+tttCoordinate(b.gift.profile.tttCell))+'</option>').join('');if(pending.some(b=>b.gift.creditId===previous))$('tttDonor').value=previous;
 $('tttQueue').textContent=pending.map(b=>b.gift.name+' → '+tttCoordinate(b.gift.profile.tttCell)+(b.gift.profile.tttConflict?' ⚠':'')).join('\n');
 $('tttAlerts').innerHTML=pending.filter(b=>b.gift.profile.tttConflict).map(b=>'<div class="ttt-alert"><span>⚠ '+escape(b.gift.name)+' · '+tttCoordinate(b.gift.profile.tttCell)+' '+(b.gift.profile.tttConflict==='duplicate'?'déjà demandée':b.gift.profile.tttConflict==='reposition'?'à replacer':'occupée')+'</span><button data-ttt-donor="'+escape(b.gift.creditId)+'">Replacer son O</button></div>').join('');
 }

 $('tttStatus').textContent=ticTacToe.result?(ticTacToe.result==='draw'?'Match nul':ticTacToe.result==='X'?'Tu gagnes !':'Le public gagne !'):ticTacToe.turn==='X'?'À toi : clique une case pour ton X.':'Public : commente A1–C3 après le don, ou place son O à la souris.';
}
$('tttNew').onclick=restartTicTacToe;$('tttPlace').onclick=()=>{const cell=GiftTicTacToe.coordinate($('tttCell').value);if(cell!==null)playTicTacToe(cell)};
$('tttTestComment').onclick=()=>{const b=tttSelected();if(b)window.hoopReceiveLiveComment({...b.gift.live||{platform:'test',name:b.gift.name},comment:$('tttCell').value})};
$('mode').addEventListener('change',()=>{if(mode==='tictactoe'){$('tower').textContent='Nouvelle manche';document.querySelector('.guide h2').innerHTML='Toi contre<br>les donateurs.';const items=document.querySelectorAll('.guide li');items[0].innerHTML='<b>Un don, un coup</b><p>Chaque don permet au spectateur de placer un O.</p>';items[1].innerHTML='<b>Annonce la case</b><p>Le donateur écrit A1 à C3 sur TikTok. Tu peux aussi sélectionner son don et placer le jeton manuellement.</p>';items[2].innerHTML='<b>Aligne trois X</b><p>Après son O, place ton X à la souris. Une case occupée garde le don en attente. Nouvelle manche conserve les dons inutilisés.</p>';document.querySelector('.note').textContent='Un don donne un O. Son auteur commente A1 à C3. Les commentaires TikTok sont automatiques; Facebook se place manuellement. Tu joues les X à la souris.';document.querySelector('.mouse').textContent='Clique une case pour jouer ton X ou placer le O du donateur sélectionné. Une case occupée garde son don en attente.'}});

function drawBoardSidePanels(festive=false){ctx.save();ctx.textBaseline='alphabetic'; const cam=tetrisCamera;ctx.strokeStyle='#fff9ed';ctx.lineWidth=4;ctx.strokeRect(cam.x-2,cam.y-2,cam.width+4,cam.height+4);
 if(!stream){ctx.textAlign='center';ctx.fillStyle='#28594c';ctx.font='bold 20px system-ui';ctx.fillText('Ta caméra',cam.x+cam.width/2,cam.y+142);ctx.font='15px system-ui';ctx.fillText('Active ta webcam',cam.x+cam.width/2,cam.y+173);ctx.fillText('9:16',cam.x+cam.width/2,cam.y+201)}
 const panel=tetrisRanking;ctx.fillStyle=festive?'#fff2ce':'#16483f';ctx.fillRect(panel.x,panel.y,panel.width,panel.height);
 if(festive){ctx.strokeStyle='#d88d45';ctx.lineWidth=3;ctx.strokeRect(panel.x,panel.y,panel.width,panel.height);}ctx.textAlign='left';ctx.fillStyle=festive?'#912b46':'#ffe3a1';ctx.font='bold 17px system-ui';ctx.fillText('TOP DONATEURS',panel.x+12,panel.y+29);ctx.font='13px system-ui';ctx.fillStyle=festive?'#174a41':'#fff3d3';ctx.fillText('Valeur cumulée des dons',panel.x+12,panel.y+50,panel.width-24);
 const top=topDonors();if(!top.length){ctx.fillStyle=festive?'#174a41':'#fff5df';ctx.font='15px system-ui';ctx.fillText('Les premiers dons',panel.x+12,panel.y+96);ctx.fillText('ouvrent le classement.',panel.x+12,panel.y+119,panel.width-24)}
 top.forEach((r,i)=>{const yy=panel.y+88+i*67;ctx.fillStyle=(festive?['#922645','#1b6051','#895223']:['#ffdf8a','#e0ece6','#f4c2a2'])[i];ctx.font='bold 17px system-ui';ctx.fillText((i+1)+'. '+r.name,panel.x+12,yy,panel.width-24);ctx.font='14px system-ui';ctx.fillStyle=festive?'#174a41':'#fff5df';ctx.fillText(r.value+' points de dons',panel.x+12,yy+24,panel.width-24)});ctx.restore();}

$('tttAlerts').onclick=e=>{const button=e.target.closest('[data-ttt-donor]');if(!button)return;$('tttDonor').value=button.dataset.tttDonor;tttMessage='Choisis une case libre pour '+(tttSelected()?.gift.name||'ce donateur');};

function undoTicTacToe(){
 if(mode!=='tictactoe')return false;const saved=tttUndoHistory.pop();if(!saved)return false;
 Object.assign(ticTacToe,{cells:saved.cells.map(c=>c?{...c}:null),turn:saved.turn,result:saved.result,line:[...saved.line]});setScore(saved.score);
 const b=saved.gift;b.gift.state='queued';delete b.gift.profile.tttCell;b.gift.profile.tttConflict='reposition';
 if(!gifts.some(g=>g.gift.creditId===b.gift.creditId))gifts.splice(Math.min(saved.index,gifts.length),0,b);
 tttMessage=b.gift.name+' · O annulé, don à replacer.';tttCache='';tttRefreshConflicts();syncTicTacToe();$('tttDonor').value=b.gift.creditId;return true;
}

const NOVA_URL='https://tommyaudetcontact-wq.github.io/NovaLiveStream/';let novaRoom=null,novaPlayers=0,novaReady=false,novaCreateRequested=false;
function ensureNovaFrame(){fitNovaFrame();const frame=$('novaFrame');if(!frame.getAttribute('src')){const url=new URL(NOVA_URL);url.searchParams.set('embed','1');url.searchParams.set('parentOrigin',location.origin);frame.src=url.href}else if(novaReady)frame.contentWindow.postMessage({type:'nova:status'},new URL(NOVA_URL).origin)}
window.addEventListener('message',e=>{const frame=$('novaFrame');if(e.source!==frame.contentWindow||e.origin!==new URL(NOVA_URL).origin)return;
 if(e.data?.type==='nova:ready'){novaReady=true;frame.contentWindow.postMessage({type:novaCreateRequested?'nova:create':'nova:status'},e.origin);novaCreateRequested=false;}
 if(e.data?.type==='nova:state'&&/^\d{6}$/.test(String(e.data.code))){novaRoom=String(e.data.code);novaPlayers=Math.min(32,Math.max(0,Number(e.data.players)||0));const url=new URL(NOVA_URL);url.searchParams.set('room',novaRoom);$('novaJoin').href=url.href;$('novaStatus').textContent='Salon '+novaRoom+' · '+Math.min(32,Math.max(0,Number(e.data.players)||0))+'/32 joueurs';}
});
$('novaCreate').onclick=()=>{ensureNovaFrame();if(novaReady)$('novaFrame').contentWindow.postMessage({type:'nova:create'},new URL(NOVA_URL).origin);else{novaCreateRequested=true;$('novaStatus').textContent='Nova charge, puis le salon sera créé.'}};
$('novaCopy').onclick=async()=>{if(!novaRoom){$('novaStatus').textContent='Crée le salon Nova avant de copier son invitation.';return}try{await navigator.clipboard.writeText($('novaJoin').href);$('novaStatus').textContent='Invitation du salon '+novaRoom+' copiée.'}catch{$('novaStatus').textContent=$('novaJoin').href}};
$('mode').addEventListener('change',()=>{if(mode==='nova'){document.querySelector('.guide h2').innerHTML='Toi et tes viewers.<br>Une partie de Nova.';document.querySelector('.note').textContent='Crée le salon, scanne le QR avec ton téléphone et joue avec tes viewers. Les mains restent sur les téléphones. Les dons restent en réserve.';document.querySelector('.mouse').textContent='Garde la page hôte ouverte. Utilise la régie à droite pour les connexions et les dons.'}});

const requestedGame=typeof location!=='undefined'?new URLSearchParams(location.search).get('game'):null;if(requestedGame&&[...$('mode').options].some(o=>o.value===requestedGame)){$('mode').value=requestedGame;$('mode').dispatchEvent(new Event('change'))}

let novaPanelCache='';
function syncNovaDonationsPanel(){const last=giftReserve.at(-1),ranking=topDonors().map((r,i)=>(i+1)+'. '+r.name).join(' · '),key=giftReserve.length+'|'+last?.creditId+'|'+ranking;if(key===novaPanelCache)return;novaPanelCache=key;$('novaReserve').textContent=giftReserve.length+' cadeau(x) en réserve'+(last?' · dernier : '+last.name:'');$('novaDonors').textContent=ranking?'Top 3 · '+ranking:'Les premiers dons ouvrent le top 3.'}
$('mode').addEventListener('change',()=>{if(mode!=='nova')return;const items=document.querySelectorAll('.guide li');items[0].innerHTML='<b>Ouvre ton salon</b><p>Crée une partie sur l’écran hôte.</p>';items[1].innerHTML='<b>Scanne le QR</b><p>Toi et tes viewers rejoignez sur téléphone, jusqu’à 32 joueurs.</p>';items[2].innerHTML='<b>Joue sur ton téléphone</b><p>Les mains restent privées. Garde cet écran hôte ouvert.</p>'});

function fitNovaFrame(){if(typeof document==='undefined')return;const stage=$('stage');if(stage.getBoundingClientRect)$('novaFrame').style.transform='scale('+(stage.getBoundingClientRect().width/1080)+')'}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(fitNovaFrame).observe($('stage'));
window.addEventListener('resize',fitNovaFrame);
function drawNovaPortrait(now){ctx.clearRect(0,0,W,H);drawChristmas(now,false);ctx.fillStyle='#e7f3ed';ctx.fillRect(tetrisCamera.x,tetrisCamera.y,tetrisCamera.width,tetrisCamera.height);if(stream&&video.readyState>=2)drawCamera();drawChristmas(now,true);drawBoardSidePanels();drawCameraEditor();ctx.save();ctx.fillStyle='#16483f';ctx.fillRect(18,100,W-36,110);ctx.fillStyle='#ffe3a1';ctx.font='bold 24px system-ui';ctx.textAlign='left';ctx.fillText('NOVA · JOUE AVEC LE LIVE',30,130,W-60);ctx.fillStyle='#fff5df';ctx.font='18px system-ui';ctx.fillText(novaRoom?'Salon '+novaRoom+' · '+novaPlayers+'/32 joueurs':'Crée ton salon, puis partage le QR.',30,159,W-60);ctx.font='bold 18px system-ui';ctx.fillText(giftReserve.length+' cadeau(x) en réserve',30,189,W-60);ctx.fillStyle='#16483f';ctx.fillRect(18,883,W-36,38);ctx.fillStyle='#fff5df';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText('Scanne le QR et joue sur ton téléphone.',W/2,907,W-56);ctx.restore()}

function drawComicPortrait(now){ctx.clearRect(0,0,W,H);drawChristmas(now,false);ctx.fillStyle='#e7f3ed';ctx.fillRect(tetrisCamera.x,tetrisCamera.y,tetrisCamera.width,tetrisCamera.height);if(stream&&video.readyState>=2)drawCamera();drawChristmas(now,true);drawBoardSidePanels();drawCameraEditor();ctx.save();ctx.fillStyle='#16483f';ctx.fillRect(18,100,W-36,110);ctx.fillStyle='#ffe3a1';ctx.font='bold 24px system-ui';ctx.textAlign='left';ctx.fillText('LA BD DU LIVE',30,132,W-60);ctx.fillStyle='#fff5df';ctx.font='17px system-ui';ctx.fillText(window.comicTitle||'À vous d’écrire la suite !',30,162,W-60);ctx.fillText('Donne, puis écris : numéro de bulle + ton texte',30,186,W-60);ctx.font='13px system-ui';ctx.fillText('Dès 1 $ : priorité · sous 1 $ : proposition à valider',30,204,W-60);ctx.fillStyle='#16483f';ctx.fillRect(18,883,W-36,38);ctx.fillStyle='#fff5df';ctx.textAlign='center';ctx.font='bold 15px system-ui';ctx.fillText(window.comicVoteHelp||'Fais un don, puis écris : 1 ton texte',W/2,907,W-56);ctx.restore();}
window.liveComicContext={active:()=>mode==='comic',credit:(e)=>creditDonor(e.id||'live-'+e.sequence,e.name,e.value,!!e.isTest)};

// Runner inventory uses the shared persisted reserve: a delivery consumes exactly one gift.
function giveRunnerWatch(){if(mode!=='runner')return;runner.syncGifts(giftReserve);const id=runner.give();if(id){const index=giftReserve.findIndex(g=>g.creditId===id);if(index>=0)giftReserve.splice(index,1);persistGiftReserve();setScore(runner.delivered);}}
function drawRunner(now){const c=WatchRunner.palette;ctx.clearRect(0,0,W,H);ctx.fillStyle=c.cream;ctx.fillRect(0,0,W,H);ctx.strokeStyle=c.ink;ctx.lineWidth=5;ctx.strokeRect(10,10,W-20,H-20);ctx.fillStyle=c.ink;ctx.fillRect(24,40,W-48,140);ctx.fillStyle=c.cream;ctx.textAlign='left';ctx.font='bold 29px system-ui';ctx.fillText('LA COURSE DES MONTRES',38,80,W-76);ctx.font='17px system-ui';ctx.fillText('Un don → une montre → une vie de luxe',38,111,W-76);ctx.fillStyle=c.teal;ctx.font='bold 20px system-ui';ctx.fillText(runner.delivered+' offerte(s) · '+giftReserve.length+' don(s) en réserve',38,146,W-76);
ctx.fillStyle=c.teal;ctx.fillRect(334,230,180,320);if(stream&&video.readyState>=2)drawCamera();ctx.strokeStyle=c.ink;ctx.lineWidth=3;ctx.strokeRect(334,230,180,320);if(!stream){ctx.fillStyle=c.ink;ctx.textAlign='center';ctx.font='bold 21px system-ui';ctx.fillText('Ta caméra',424,370);ctx.font='16px system-ui';ctx.fillText('9:16',424,400);}ctx.fillStyle=c.ink;ctx.fillRect(26,230,286,190);ctx.fillStyle=c.cream;ctx.textAlign='left';ctx.font='bold 19px system-ui';ctx.fillText('TOP 3 DONATEURS',40,260);const top=topDonors();ctx.font='16px system-ui';if(!top.length)ctx.fillText('Les premiers dons ouvrent le top.',40,300,257);top.forEach((r,i)=>{ctx.fillStyle=c.cream;ctx.font='bold 17px system-ui';ctx.fillText((i+1)+'. '+r.name,40,294+i*39,253);ctx.fillStyle=c.teal;ctx.font='13px system-ui';ctx.fillText(r.value+' points de dons',40,310+i*39,253);});WatchRunner.receipt(ctx,runner,{x:26,y:436,width:286,height:114},runner.carried[0]?.donor||giftReserve[0]?.name);WatchRunner.draw(ctx,runner,{x:24,y:590,width:492,height:280},giftReserve.length,now);drawCameraEditor();ctx.fillStyle=c.ink;ctx.fillRect(24,886,492,44);ctx.fillStyle=c.cream;ctx.textAlign='center';ctx.font='bold 14px system-ui';ctx.fillText(runner.message,270,912,468);const text=runner.message+' · '+runner.carried.length+' portée(s) · '+giftReserve.length+' don(s) en réserve';if($('runnerStatus').textContent!==text)$('runnerStatus').textContent=text;}
function focusRunner(){canvas.focus?.({preventScroll:true});}
$('runnerStart').onclick=()=>{runner.toggle();focusRunner();};$('runnerRestart').onclick=()=>{runner.reset();runnerGiftRevision='';setScore(0)};$('runnerLeft').onclick=()=>{runner.move(-1);focusRunner();};$('runnerRight').onclick=()=>{runner.move(1);focusRunner();};$('runnerJump').onclick=()=>{runner.leap();focusRunner();};$('runnerGive').onclick=()=>{giveRunnerWatch();focusRunner();};
function runnerMovement(){runner.setMove((runnerKeys.has('arrowright')?1:0)-(runnerKeys.has('arrowleft')?1:0));}
function handleRunnerKey(e){if(mode!=='runner'||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)||e.target?.isContentEditable||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(!['arrowleft','arrowright','arrowup',' ','e','p'].includes(k))return;e.preventDefault();if(k==='arrowleft'||k==='arrowright'){runnerKeys.add(k);runnerMovement();return;}if(e.repeat)return;if(k==='arrowup'||k===' ')runner.leap();else if(k==='e')giveRunnerWatch();else runner.toggle();}
window.addEventListener('keydown',handleRunnerKey);
window.addEventListener('keyup',e=>{runnerKeys.delete(e.key.toLowerCase());if(mode==='runner')runnerMovement();});window.addEventListener('blur',()=>{runnerKeys.clear();runner.setMove(0);});
for(const [id,dir] of [['runnerLeft',-1],['runnerRight',1]]){$(id).addEventListener('pointerdown',()=>runner.setMove(dir));}window.addEventListener('pointerup',()=>{if(mode==='runner')runner.setMove(0);});
function syncRunnerMode(){const active=mode==='runner';$('controlRoot').classList?.toggle('runner-view',active);const title=document.querySelector('.control-panel h1'),intro=document.querySelector('.control-panel .intro');if(title){syncRunnerMode.originalTitle??=title.innerHTML;title.innerHTML=active?'Le bijoutier<br>du quartier.':syncRunnerMode.originalTitle;}if(intro){syncRunnerMode.originalIntro??=intro.innerHTML;intro.innerHTML=active?'Un side-scroller, des montres,<br>et des vies qui changent.':syncRunnerMode.originalIntro;}canvas.setAttribute?.('aria-label',active?'Side-scroller du bijoutier · déplacement manuel':'Terrain interactif');$('stage').classList?.toggle('runner-mode',active);$('runnerControls').hidden=mode!=='runner';if(mode!=='runner')return;$('tower').hidden=true;toast('← → avancer · Espace sauter · E offrir une montre');document.querySelector('.guide h2').textContent='La course des montres';const items=document.querySelectorAll('.guide li');items[0].innerHTML='<b>Un don, une montre</b><p>Une montre apparaît dans la rue avec le nom de son donateur.</p>';items[1].innerHTML='<b>Cours et évite les obstacles</b><p>Maintiens ← ou → pour avancer. Espace fait sauter les obstacles.</p>';items[2].innerHTML='<b>Offre les montres</b><p>Ramasse la montre, puis E près d’une personne couchée. Elle devient riche et repart en Lamborghini.</p>';document.querySelector('.note').textContent='Ville procédurale, déplacement manuel, trois vies. Les dons inutilisés restent conservés.';document.querySelector('.mouse').textContent='Les boutons de la régie fonctionnent aussi au toucher. P met la course en pause.';}
$('mode').addEventListener('change',()=>{syncRunnerMode();if(mode==='runner')focusRunner();});
canvas.addEventListener('pointerdown',()=>{if(mode==='runner')focusRunner();});if(mode==='runner'){syncRunnerMode();focusRunner();}

$('mode').addEventListener('change',()=>{
 const active=mode==='clay';
 clay.switchMode(active);
 $('stage').classList.toggle('clay-mode',active);
 $('controlRoot').classList.toggle('clay-view',active);
 if(!active)return;
 $('tower').hidden=true;
 document.querySelector('.guide h2').textContent='Jeu de l’argile';
 const [goal,star,tree]=document.querySelectorAll('.guide li');
 goal.innerHTML='<b>Façonne l’argile</b><p>Chaque don fait avancer l’objectif du stream.</p>';
 star.innerHTML='<b>Pose l’étoile</b><p>Ajoute l’étoile sur le sapin depuis la régie une fois l’objectif atteint.</p>';
 tree.innerHTML='<b>Décore le sapin</b><p>Tes dons en réserve deviennent des boules. Chaque nouveau don ajoute une boule.</p>';
 document.querySelector('.note').textContent='La partie reste enregistrée sur ce navigateur.';
 document.querySelector('.mouse').textContent='Lance le test rapide pour essayer les deux phases avec de faux dons.';
});

function santaCountdown() {
 const seconds=Math.ceil(santa.cooldownRemaining);
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}

function drawSantaPortrait(now) {
 ctx.clearRect(0,0,W,H);
 drawChristmas(now,false,true);
 ctx.fillStyle='#fff8e8';ctx.fillRect(334,230,180,320);
 if(stream&&video.readyState>=2)drawCamera();
 ctx.strokeStyle='#153f3b';ctx.lineWidth=3;ctx.strokeRect(334,230,180,320);
 if(!stream){ctx.fillStyle='#215c51';ctx.textAlign='center';ctx.font='bold 22px system-ui';ctx.fillText('Ta caméra',424,370);ctx.font='16px system-ui';ctx.fillText('9:16',424,401);}
 ctx.fillStyle='#16483f';ctx.fillRect(24,100,492,110);
 ctx.fillStyle='#fff3cf';ctx.textAlign='left';ctx.font='bold 23px system-ui';ctx.fillText('LA COLÈRE DU PÈRE NOËL',38,133,464);
 ctx.font='bold 16px system-ui';
 const mood=santa.anger>=1?'COLÈRE MAXIMALE !':santa.anger>.72?'Ça va barder…':santa.anger>.38?'Il commence à perdre patience…':'Tout va presque bien.';
 ctx.fillText(mood,38,160,464);
 ctx.fillStyle='#103c35';ctx.beginPath();ctx.roundRect(38,177,464,15,8);ctx.fill();
 if(santa.anger>0){ctx.fillStyle=santa.anger>=1?'#ff6c48':'#f2bd50';ctx.beginPath();ctx.roundRect(38,177,Math.max(15,464*santa.anger),15,8);ctx.fill();}
 ctx.fillStyle='#16483f';ctx.fillRect(26,230,286,190);ctx.fillStyle='#ffe3a1';ctx.font='bold 19px system-ui';ctx.fillText('TOP 3 DONATEURS',40,261,258);
 const top=topDonors();
 if(!top.length){ctx.fillStyle='#fff4d9';ctx.font='16px system-ui';ctx.fillText('Les premiers dons',40,302);ctx.fillText('ouvrent le classement.',40,326);}
 top.forEach((row,i)=>{ctx.fillStyle=['#ffe3a1','#e5f3e8','#f5bd95'][i];ctx.font='bold 17px system-ui';ctx.fillText((i+1)+'. '+row.name,40,294+i*39,257);ctx.font='13px system-ui';ctx.fillStyle='#d2eee1';ctx.fillText(row.value+' points de dons',40,310+i*39,257);});
 ctx.fillStyle='#fff4d9';ctx.beginPath();ctx.roundRect(26,436,286,114,13);ctx.fill();
 ctx.fillStyle='#a32540';ctx.font='bold 18px system-ui';ctx.fillText(santa.current?'Merci '+santa.current.entry.name:santa.cooldownRemaining>0?'Prochain lancer · '+santaCountdown():'Prêt pour le prochain don',40,466,256);
 ctx.fillStyle='#214f43';ctx.font='16px system-ui';ctx.fillText(santa.pending+' don(s) en file',40,496,256);ctx.fillText(santa.state.wins+' lutin(s) à la poubelle',40,522,256);
 drawSantaGame(ctx,santa,{x:24,y:574,width:492,height:320},santaBackground);
 ctx.strokeStyle='#153f3b';ctx.lineWidth=3;ctx.strokeRect(24,574,492,320);
 ctx.fillStyle='#16483f';ctx.fillRect(24,909,492,30);ctx.textAlign='center';ctx.fillStyle='#fff3cf';ctx.font='bold 14px system-ui';ctx.fillText(santa.message,270,930,470);
 drawCameraEditor();
 const phase=santa.current?.phase||'idle';
 const cooldown=santa.cooldownRemaining>0?'Pause '+(santa.state.cooldown.kind==='bin'?'poubelle':'après le coup')+' · '+santaCountdown()+' avant le prochain lancer':'Prêt pour le prochain lancer.';
 if($('santaCooldownStatus').textContent!==cooldown)$('santaCooldownStatus').textContent=cooldown;
 const status=(santa.paused?'En pause · ':'')+santa.pending+' en file · '+santa.state.hits+' coups · '+santa.state.wins+' poubelles · '+phase+(santa.cooldownRemaining>0?' · pause '+santaCountdown():'');
 if($('santaStatus').textContent!==status)$('santaStatus').textContent=status;
 if($('santaAudioStatus').textContent!==santaVoices.status)$('santaAudioStatus').textContent=santaVoices.status;
}

function syncSantaSound() {
 santaVoices.enabled=$('santaSound').checked;
 santaVoices.setVolume(Number($('santaVolume').value)/100);
 $('santaVolumeValue').textContent=$('santaVolume').value+' %';
}

async function unlockSantaVoices() {
 if(mode!=='santa')return;
 await santaVoices.unlock();
 syncSantaSound();
}

function simulateSanta(cents) {
 const id='santa-test-'+crypto.randomUUID();
 const live={id,platform:'tiktok',name:$('name').value||'Test local',amountCents:cents,
  value:cents,quantity:1,unit:'coins',giftName:'Don simulé',isTest:true};
 gift('rose',live.name,live,id,GiftTiers.describe(live,donationRates));
}

$('santaGoal').value=(santa.state.goal/100).toFixed(2);
$('santaGoal').onchange=()=>{if(!santa.setGoal(Math.round(Number($('santaGoal').value)*100)))$('santaGoal').value=(santa.state.goal/100).toFixed(2);};
for(const [id,kind] of [['santaHitDelay','hit'],['santaBinDelay','bin']]){
 const input=$(id);
 input.value=santa.state.cooldownSeconds[kind];
 input.oninput=()=>{if(input.value!=='')santa.setCooldownSeconds(kind,Number(input.value));};
 input.onchange=()=>{if(input.value===''||!santa.setCooldownSeconds(kind,Number(input.value)))input.value=santa.state.cooldownSeconds[kind];};
}
$('santaAudio').onclick=unlockSantaVoices;
$('santaSound').onchange=syncSantaSound;
$('santaVolume').oninput=syncSantaSound;
$('santaPause').onclick=()=>santa.togglePause();
$('santaReset').onclick=()=>santa.reset();
document.querySelectorAll('[data-santa-test]').forEach(button=>button.onclick=()=>simulateSanta(Number(button.dataset.santaTest)));
$('santaMax').onclick=()=>simulateSanta(Math.max(1,santa.state.goal-santa.state.total));
window.addEventListener('pointerdown',()=>{if(mode==='santa'&&!santaVoices.loading)void unlockSantaVoices();},{capture:true});
window.addEventListener('beforeunload',()=>santa.persist());
$('mode').addEventListener('change',()=>{
 const active=mode==='santa';
 $('santaControls').hidden=!active;
 $('stage').classList.toggle('santa-mode',active);
 if(!active)return;
 $('tower').hidden=true;
 toast('Un don, un coup · les lancements passent chacun leur tour.');
 document.querySelector('.guide h2').textContent='La colère du Père Noël';
 const items=document.querySelectorAll('.guide li');
 items[0].innerHTML='<b>Le lutin prend de l’assurance</b><p>Il répète ta réplique toutes les trois secondes, de plus en plus fort. Un coup le calme.</p>';
 items[1].innerHTML='<b>Un don, un coup</b><p>Le Père Noël dit Joyeux Noël, puis frappe. Les dons attendent chacun leur tour.</p>';
 items[2].innerHTML='<b>Jusqu’à la poubelle</b><p>La colère renforce les projections. Au maximum, chaque lutin rejoint la poubelle.</p>';
 document.querySelector('.note').textContent='Le lutin parle, puis le Père Noël répond et frappe. Sa voix monte avec la colère; les coups de pied déclenchent des flips variés. Les faux dons permettent de tout tester depuis la régie.';
 document.querySelector('.mouse').textContent='La scène se joue automatiquement. Tu peux déplacer ta caméra au clic gauche et zoomer au clic droit.';
 void unlockSantaVoices();
});

// A direct link opens the game after all shared controls are initialized.
if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('mode') === 'santa') {
 $('mode').value='santa';
 $('mode').dispatchEvent(new Event('change'));
}
