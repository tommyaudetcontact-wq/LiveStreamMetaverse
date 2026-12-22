const sourceRoot=require('node:path').resolve(__dirname,'../public')+'/';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const elements=new Map();const el=id=>{if(!elements.has(id))elements.set(id,{value:({gain:'1.5',speed:'0',name:'Test'})[id]||'',checked:id!=="moveCamera",getContext:()=>({}),addEventListener(){}});return elements.get(id)};
const sandbox={console,performance,Math,setTimeout,clearTimeout,confirm:()=>true,requestAnimationFrame(){},document:{getElementById:el,querySelectorAll:()=>[]},window:{addEventListener(){}},navigator:{}};
const savedRanking=new Map();sandbox.localStorage={getItem:key=>savedRanking.get(key)||null,setItem:(key,value)=>savedRanking.set(key,value),removeItem:key=>savedRanking.delete(key)};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(sourceRoot+'assets/matter.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync(sourceRoot+'assets/party-modes.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync(sourceRoot+'assets/tetris.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync(sourceRoot+'assets/hand-safety.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync(sourceRoot+'assets/gift-audio.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync(sourceRoot+'assets/gift-tiers.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync(sourceRoot+'assets/watch-runner.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync(sourceRoot+'assets/ninja.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync(sourceRoot+'assets/finger-tracking.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync(sourceRoot+'assets/tic-tac-toe.js','utf8'),sandbox);
sandbox.matchMedia=()=>({matches:false});
sandbox.createClay=vm.runInContext('(()=>{'+fs.readFileSync(sourceRoot+'assets/clay.js','utf8').replace('export function createClay','function createClay')+';return createClay;})()',sandbox);
sandbox.URL=URL;
sandbox.structuredClone=structuredClone;
sandbox.Image=class { constructor(){this.complete=false;} };
const santaSource=fs.readFileSync(sourceRoot+'assets/santa-game.mjs','utf8')
 .replace(/export /g,'').replaceAll('import.meta.url',"'http://test/assets/santa-game.mjs'");
Object.assign(sandbox,vm.runInContext('(()=>{'+santaSource+';return {SantaGame,SantaVoices,drawSantaGame};})()',sandbox));
vm.runInContext(fs.readFileSync(sourceRoot+'app.js','utf8').replace(/^import[^\n]+\n/gm,''),sandbox);
vm.runInContext(`
 mode='santa';
 const santaEvent={id:'santa-integration',platform:'tiktok',value:100,name:'Donatrice',isTest:true};
 if(!window.hoopReceiveLiveGift(santaEvent))throw Error('Santa rejected live donation');
 if(santa.pending!==1||santa.state.queue[0].profile.cents!==100)throw Error('Santa amount or identity lost');
 window.hoopReceiveLiveGift(santaEvent);
 if(santa.pending!==1)throw Error('Santa duplicate donation');
 giftReserve.push(...santa.releaseWaiting());
 if(giftReserve.length!==1||giftReserve[0].creditId!==santaEvent.id)throw Error('Santa reserve release');
 restoreReserve();
 if(giftReserve.length||santa.pending!==1)throw Error('Santa reserve restore');
 santa.releaseWaiting();
 mode='basket';
`,sandbox);
vm.runInContext(`
gift('rose');gift('heart');gift('star');
if(!(gifts[0].mass<gifts[1].mass&&gifts[1].mass<gifts[2].mass))throw Error('Mass ordering');
const b=gifts[0];Body.setPosition(b,{x:120,y:500});acquire(120,500,'mouse');if(!held)throw Error('Grab');
held.history=[{x:100,y:500,t:0},{x:200,y:400,t:100}];release();if(b.velocity.x<=0||b.velocity.y>=0)throw Error('Throw velocity');
clear();gift('rose');const ball=gifts[0];Body.setPosition(ball,{x:485,y:329});Body.setVelocity(ball,{x:0,y:5});ball.gift.launched=true;physics(0);if(score!==3||gifts.length)throw Error('Basket score');
mode='tower';clear();const count=blocks.length;if(count<6||count>24||enemies.length<2)throw Error('Tower generation');
for(let i=0;i<600;i++)physics(i*8.333);if(blocks.length!==count)throw Error('Tower unstable without impact');
blocks[0].block.hp=0;physics(performance.now()+3000);if(blocks.length!==count-1||score!==10)throw Error('Destruction score');
mode='basket';clear();if(blocks.length||gifts.length||score)throw Error('Reset');
// A constant measured throw must preserve its speed after release and physics steps.
gift('rose');const thrown=gifts[0];Body.setPosition(thrown,{x:180,y:600});acquire(180,600,'mouse');
held.history=[{x:100,y:680,t:0},{x:120,y:660,t:20},{x:140,y:640,t:40},{x:160,y:620,t:60},{x:180,y:600,t:80}];
release();if(Math.abs(thrown.velocity.x-25)>0.01||Math.abs(thrown.velocity.y+25)>0.01)throw Error('Momentum transfer');
for(let i=0;i<12;i++)physics(0);
if(thrown.position.x<315||thrown.position.y>470||thrown.velocity.x<23)throw Error('Momentum not sustained');
// Stationary hand: no artificial launch. Dropped tracking: no invented velocity.
const still=estimateVelocity([{x:100,y:100,t:0},{x:100,y:100,t:40},{x:100,y:100,t:80}]);
if(Math.hypot(still.x,still.y)>1e-10)throw Error('Stationary velocity');
clear();gift('rose');Body.setPosition(gifts[0],{x:120,y:500});acquire(120,500,'mouse');
held.history=[{x:100,y:500,t:0},{x:150,y:450,t:40}];const dropped=held.b;release(false);
if(dropped.velocity.x||dropped.velocity.y)throw Error('Lost hand velocity');
// Opening at ratio 1.42 releases immediately: no need to reach the old 1.78 threshold.
clear();gift('rose');Body.setPosition(gifts[0],{x:120,y:500});acquire(120,500,'Left');holdAt=performance.now()-100;
held.minRatio=1.2;held.history=[{x:80,y:540,t:0},{x:100,y:520,t:30}];video.videoWidth=1280;video.videoHeight=720;
const landmarks=[[.5,.8],[.43,.75],[.4,.69],[.38,.63],[.36,.57],[.45,.65],[.45,.57],[.45,.5],[.45,.43],[.5,.63],[.5,.53],[.5,.46],[.5,.4],[.55,.65],[.55,.55],[.55,.49],[.55,.43],[.6,.69],[.6,.6],[.6,.54],[.6,.49]].map(([x,y])=>({x,y}));for(const k of [8,12,16,20])landmarks[k].y=.56;
applyHands({landmarks:[landmarks],handedness:[[{categoryName:'Left'}]]},60);
if(held)throw Error('Early opening did not release');
// Slow landmark cadence previously discarded every usable pair (>110ms apart).
clear();gift('rose');Body.setPosition(gifts[0],{x:120,y:650});acquire(120,650,'Left');held.history=[];
moveHeld(120,650,1000);moveHeld(250,480,1170);const sparse=held.b;release();
if(sparse.velocity.x<18||sparse.velocity.y>-24)throw Error('Sparse tracking lost momentum');
// A quick throw followed by missing landmarks still launches, instead of dropping at rest.
clear();gift('rose');Body.setPosition(gifts[0],{x:120,y:650});acquire(120,650,'Left');held.history=[];
moveHeld(120,650,1000);moveHeld(220,520,1050);const occluded=held.b;handSeenAt=performance.now()-200;
animateHeld(performance.now());if(held||!occluded.gift.launched||occluded.velocity.x<20||occluded.velocity.y>-25)throw Error('Occluded throw lost momentum');
// A long intentional pause must not resurrect an old throw.
clear();gift('rose');Body.setPosition(gifts[0],{x:120,y:650});acquire(120,650,'Left');held.history=[];
moveHeld(120,650,1000);moveHeld(220,520,1050);
for(let t=1100;t<=1500;t+=50)moveHeld(220,520,t);
const resting=held.b;releaseLostHand();if(resting.gift.launched||Math.hypot(resting.velocity.x,resting.velocity.y)>.01)throw Error('Stale momentum launched a stationary hand');
// Lateral walls apply at arbitrary height; the top remains open and gravity brings gifts back.
clear();gift('rose');const high=gifts[0];Body.setPosition(high,{x:W+80,y:-3000});Body.setVelocity(high,{x:12,y:-12});physics(0);
if(high.position.x>W-high.circleRadius||high.velocity.x>=0||high.position.y>=-3000)throw Error('Right wall above screen');
Body.setPosition(high,{x:-80,y:-2000});Body.setVelocity(high,{x:-12,y:0});physics(0);
if(high.position.x<high.circleRadius||high.velocity.x<=0)throw Error('Left wall above screen');
let returned=false;for(let i=0;i<2500;i++){physics(0);if(high.position.y>0){returned=true;break}}
if(!returned)throw Error('High gift never returned');
// Player video and hand coordinates share the same reduced 9:16 viewport.
video.videoWidth=1280;video.videoHeight=720;const tr=videoTransform(),center=point({x:.5,y:.5});
if(Math.abs(tr.bw/tr.bh-16/9)>1e-9||Math.abs(tr.bh-136.6875)>1e-9||Math.abs(center.x-tr.left-tr.bw/2)>1e-9||Math.abs(center.y-tr.top-tr.bh/2)>1e-9)throw Error('Player proportion or hand alignment');
// Every new structure differs in layout; protected targets determine victory, not blocks.
mode='tower';clear();const variants=new Set();let previous='';
for(let n=0;n<20;n++){makeTower();if(layoutName===previous||enemies.length<2)throw Error('Unchanged structure or missing targets');previous=layoutName;variants.add(layoutName);
 for(let i=0;i<360;i++)physics(0);
 if(enemies.some(b=>Math.abs(b.velocity.y)>1)||won)throw Error('Unstable targets at rest');
}
if(variants.size<3)throw Error('Too little structural variety');
for(const b of blocks)Composite.remove(engine.world,b);blocks=[];towerReady=0;updateEnemies();if(won)throw Error('Empty building incorrectly wins');
for(const b of enemies.slice(1))b.enemy.hp=0;updateEnemies();if(won||enemies.length!==1)throw Error('Premature victory');
const target=enemies[0];Body.setPosition(target,{x:400,y:600});gift('star');const missile=gifts.at(-1);Body.setStatic(missile,false);missile.gift.state='flying';sling.loaded=null;Body.setPosition(missile,{x:320,y:600});Body.setVelocity(missile,{x:25,y:0});missile.gift.launched=true;
for(let i=0;i<30&&!won;i++)physics(0);if(!won||enemies.length)throw Error('Direct enemy impact failed to win');
clear();if(enemies.length<2||won)throw Error('New round did not reset');mode='basket';clear();if(enemies.length||won)throw Error('Mode switch left enemies behind');
// Rank by successful baskets per name, keep ties deterministic and preserve across resets.
resetRanking();recordBasket('Alex');recordBasket('Alex');recordBasket('Camille');recordBasket('Camille');recordBasket('Camille');recordBasket('Jo');recordBasket('Sam');recordBasket('Sam');
const leaders=topBasketNames();if(leaders.map(r=>r.name).join(',')!=='Camille,Alex,Sam'||leaders[0].count!==3)throw Error('Top 3 sorting');
clear();if(topBasketNames().length!==3)throw Error('Terrain reset erased stream ranking');
const before=standings.get('Alex').count;gift('rose','Alex');const basket=gifts.at(-1);Body.setPosition(basket,{x:485,y:329});Body.setVelocity(basket,{x:0,y:5});basket.gift.launched=true;physics(0);
if(standings.get('Alex').count!==before+1||gifts.includes(basket))throw Error('Basket failed to credit donor exactly once');
for(let i=0;i<10;i++)physics(0);if(standings.get('Alex').count!==before+1)throw Error('Basket double counted');
gift('star','Raté');for(let i=0;i<30;i++)physics(0);if(standings.has('Raté'))throw Error('Miss counted as a basket');
if(JSON.parse(localStorage.getItem('hoop-live-baskets-v1')).find(r=>r.name==='Alex').count!==3)throw Error('Ranking not persisted');
resetRanking();if(topBasketNames().length||localStorage.getItem('hoop-live-baskets-v1'))throw Error('New stream failed to clear ranking');
// Slingshot queues gifts FIFO and fires from elastic displacement, even with no hand speed.
mode='tower';clear();gift('rose','Premier');gift('heart','Deuxième');gift('star','Troisième');
if(sling.loaded?.gift.name!=='Premier'||gifts.filter(b=>b.gift.state==='queued').length!==2)throw Error('FIFO load');
const first=sling.loaded,second=gifts[1],third=gifts[2];if(Composite.allBodies(engine.world).includes(second))throw Error('Queued gift has active physics');
acquire(sling.x,sling.y,'mouse');moveHeld(sling.x-60,sling.y+40);const pull=slingVelocity(first);release();
if(first.isStatic||first.gift.state!=='flying'||first.velocity.x<=0||first.velocity.y>=0||Math.abs(first.velocity.x-pull.x)>.01)throw Error('Slingshot launch');
if(sling.loaded)throw Error('Loaded next gift without delay');pumpQueue(sling.reloadAt+1);if(sling.loaded!==second)throw Error('FIFO second gift');
acquire(sling.x,sling.y,'mouse');moveHeld(-1000,2000);if(Math.hypot(second.position.x-sling.x,second.position.y-sling.y)>sling.maxPull+.001)throw Error('Elastic stretch unbounded');
releaseLostHand();if(held||sling.loaded!==second||!second.isStatic||Math.hypot(second.position.x-sling.x,second.position.y-sling.y)>1e-8)throw Error('Lost hand fired sling');
acquire(sling.x,sling.y,'mouse');release();if(sling.loaded!==second||!second.isStatic)throw Error('Untensioned sling fired');
// Large gifts retain greater mass at equal stretch; queue order does not depend on value.
acquire(sling.x,sling.y,'mouse');moveHeld(sling.x-60,sling.y+40);release();pumpQueue(sling.reloadAt+1);
if(sling.loaded!==third||third.mass!==Infinity)throw Error('FIFO third gift');
acquire(sling.x,sling.y,'mouse');moveHeld(sling.x-60,sling.y+40);release();if(third.mass<=first.mass||Math.abs(third.velocity.x-first.velocity.x)>.01)throw Error('Gift mass or equal tension speed');
mode='basket';clear();gift('rose','Basket');if(sling.loaded||gifts[0].isStatic||gifts[0].gift.state!=='free')throw Error('Basket changed by sling');
// A completed level advances exactly once and preserves score, loaded gift and FIFO queue.
mode='tower';clear();gift('rose','Suite 1');gift('heart','Suite 2');towerReady=0;
for(const e of enemies)e.enemy.hp=0;updateEnemies();const earned=score,deadline=nextLevelAt,loaded=sling.loaded;
if(!won||!deadline||level!==1)throw Error('Level completion not scheduled');
updateLevel(deadline-1);if(level!==1)throw Error('Premature level transition');
updateLevel(deadline+1);if(level!==2||won||score!==earned||sling.loaded!==loaded||gifts.find(b=>b.gift.name==='Suite 2')?.gift.state!=='queued')throw Error('Level progression lost state');
updateLevel(deadline+2);if(level!==2)throw Error('Level advanced twice');
// Compare a small physical nudge with a hard projectile impact on reinforced supports.
clear();for(let i=0;i<360;i++)physics(0);towerReady=0;
const support=blocks.find(b=>b.block.h>30),structureCount=blocks.length,linkCount=Composite.allConstraints(engine.world).length;
gift('rose','Petit choc');const nudge=sling.loaded;sling.loaded=null;Body.setStatic(nudge,false);nudge.gift.state='flying';nudge.gift.shotAt=performance.now();
Body.setPosition(nudge,{x:support.position.x-36,y:support.position.y});Body.setVelocity(nudge,{x:1.5,y:0});
for(let i=0;i<30;i++)physics(0);if(blocks.length!==structureCount||Composite.allConstraints(engine.world).length!==linkCount)throw Error('Small nudge destroyed reinforced structure');
removeGift(nudge);gift('star','Impact fort');const hit=sling.loaded;sling.loaded=null;Body.setStatic(hit,false);hit.gift.state='flying';hit.gift.shotAt=performance.now();
Body.setPosition(hit,{x:support.position.x-50,y:support.position.y});Body.setVelocity(hit,{x:30,y:0});
for(let i=0;i<50;i++)physics(0);if(blocks.length>=structureCount&&!blocks.some(b=>Math.abs(b.angle)>.12||Math.abs(b.position.y-b.block.initialY)>8))throw Error('Strong impact cannot move the structure');
mode='basket';clear();updateLevel(deadline+10000);if(level!==1||nextLevelAt||Composite.allConstraints(engine.world).length)throw Error('Mode reset retained level timer or joints');
// Normalized LIVE events become game gifts; connector tests cannot alter the reward ranking.
resetRanking();clear();const liveEvent={id:'facebook:1',platform:'facebook',name:'Donatrice',giftName:'Étoiles Facebook',quantity:100,value:100,unit:'stars',icon:'⭐',isTest:true};
const beforeGta=gifts.length;
window.hoopReceiveLiveGift({...liveEvent,id:'gta-exclusive',name:'Joueur GTA',target:'gta4',isTest:false});
window.hoopReceiveLiveGift({...liveEvent,id:'gta-exclusive',name:'Joueur GTA',target:'gta4',isTest:false});
if(gifts.length!==beforeGta||topDonors()[0]?.value!==100)throw Error('GTA gifts duplicated or leaked into web game');resetRanking();
if(!window.hoopReceiveLiveGift(liveEvent))throw Error('Live event refused');
const liveBall=gifts[0];if(liveBall.gift.name!=='Donatrice'||liveBall.gift.value!==100||liveBall.gift.live.quantity!==100)throw Error('Live donor metadata lost');
Body.setPosition(liveBall,{x:485,y:329});Body.setVelocity(liveBall,{x:0,y:5});liveBall.gift.launched=true;physics(0);if(topBasketNames().length)throw Error('Connector test polluted ranking');
for(let i=0;i<30;i++)gift('rose','Remplissage');const full=gifts.length;if(window.hoopReceiveLiveGift({...liveEvent,id:'facebook:2',isTest:false})||gifts.length!==full)throw Error('Live overflow not deferred');
mode='tower';clear();if(!window.hoopReceiveLiveGift({...liveEvent,isTest:false}))throw Error('Live sling event refused');
if(sling.loaded?.gift.name!=='Donatrice'||sling.loaded.gift.state!=='loaded')throw Error('Live event did not load sling');
window.hoopReceiveLiveGift({...liveEvent,name:'Suivant',id:'facebook:2'});if(gifts.find(b=>b.gift.name==='Suivant')?.gift.state!=='queued')throw Error('Live event not queued');
// Basket is fixed at all times, and hand mapping includes every corner of an uncropped webcam.
mode='basket';clear();const rimPositions=rim.map(b=>({...b.position}));for(const t of [0,1000,5000,100000])physics(t);
if(hoopY!==330||rim.some((b,i)=>Math.hypot(b.position.x-rimPositions[i].x,b.position.y-rimPositions[i].y)>1e-8))throw Error('Basket still moves');
const whole=videoTransform();for(const p of [{x:0,y:0},{x:1,y:1}]){const q=point(p);if(q.x<whole.left-1e-6||q.x>whole.left+whole.bw+1e-6||q.y<whole.top-1e-6||q.y>whole.top+whole.bh+1e-6)throw Error('Camera still crops edges')}
// Free tower pieces sleep at rest and have no glue constraints.
mode='tower';clear();for(let i=0;i<900;i++)physics(0);if(Composite.allConstraints(engine.world).length||blocks.filter(b=>b.isSleeping).length<blocks.length*.8)throw Error('Tower keeps shaking at rest');
const restingPositions=blocks.map(b=>({...b.position}));for(let i=0;i<120;i++)physics(0);if(blocks.some((b,i)=>Math.hypot(b.position.x-restingPositions[i].x,b.position.y-restingPositions[i].y)>.05))throw Error('Resting tower drifts');
// A Bubble Popper gift is queued, shot upward without gravity, snapped and resolved as match-3.
mode='bubble';clear();bubble.cells.clear();bubble.cells.set('0:5',{r:0,c:5,color:0});bubble.cells.set('0:6',{r:0,c:6,color:0});gift('rose','Pop');const popShot=sling.loaded;popShot.gift.bubbleColor=0;
acquire(sling.x,sling.y,'mouse');moveHeld(sling.x,sling.y+90);release();if(popShot.velocity.y>=0)throw Error('Bubble shot not upward');
gift('heart','Next');pumpQueue(sling.reloadAt+1);if(sling.loaded)throw Error('Bubble queue loads while shot is flying');
for(let i=0;i<300&&!won;i++)physics(0);if(!won||bubble.cells.size||score!==30||gifts.includes(popShot))throw Error('Bubble shot did not snap and pop');
// Pool accumulates past the old cap, celebrates a fixed top 3 and defers later live arrivals.
mode='pool';clear();for(let i=0;i<120&&!pool.full;i++)gift('star',['A','B','C'][i%3]);if(!pool.full||gifts.length<=30||pool.winners.length!==3||pool.winners[0].name!=='A')throw Error('Pool or podium failed');
if(window.hoopReceiveLiveGift({...liveEvent,isTest:false}))throw Error('Full pool accepted more donations');
// Body collision fixtures exist only in pool mode and disappear on a mode change.
clear();stream={};maskW=64;maskH=36;mask=new Float32Array(maskW*maskH);for(let y=6;y<30;y++)for(let x=18;x<46;x++)mask[y*maskW+x]=1;
updatePoolCollider();if(!poolBodies.length||!Composite.allBodies(engine.world).some(b=>b.label==='pool-person'))throw Error('Pool has no body collisions');
gift('rose','Contact');const contact=gifts[0],skin=poolBodies[0];Body.setPosition(contact,{...skin.position});for(let i=0;i<10;i++)physics(0);if(Math.hypot(contact.position.x-skin.position.x,contact.position.y-skin.position.y)<6)throw Error('Body collider did not repel pool gift');
mode='basket';clear();stream=null;mask=null;if(poolBodies.length||Composite.allBodies(engine.world).some(b=>b.label==='pool-person'))throw Error('Pool body collisions leaked into basket');

// Switching preserves names, values, FIFO and overflow across all four modes.
giftReserve=[];clear();gift('rose','First');gift('heart','Second',liveEvent);
switchMode('tower');if(gifts.length!==2||sling.loaded.gift.name!=='First'||gifts[1].gift.live.id!==liveEvent.id)throw Error('Switch lost gift metadata');
switchMode('bubble');if(gifts.length!==2||sling.loaded.gift.name!=='First')throw Error('Bubble switch lost queue');
switchMode('pool');for(let i=0;i<45;i++)gift('rose','Reserve '+i);const total=gifts.length;
switchMode('basket');if(gifts.length!==30||giftReserve.length!==total-30)throw Error('Overflow donations lost');
const pendingName=giftReserve[0].name;removeGift(gifts[0]);restoreReserve();if(gifts.length!==30||gifts.at(-1).gift.name!==pendingName)throw Error('Reserve did not refill');
switchMode('tower');switchMode('pool');if(gifts.length+giftReserve.length!==total-1)throw Error('Repeated switches duplicate or lose gifts');

// Camera mode retains arrivals and stops the game, then restores FIFO metadata.
giftReserve=[];mode='basket';clear();gift('rose','Waiting');switchMode('camera');gift('heart','During camera',liveEvent);physics(0);
if(gifts.length||giftReserve.length!==2)throw Error('Camera consumed donations');
video.videoWidth=1280;video.videoHeight=720;const cameraView=videoTransform();if(Math.abs(cameraView.bw/cameraView.bh-16/9)>.001)throw Error('Camera cropped');
switchMode('tower');if(gifts.length!==2||sling.loaded.gift.name!=='Waiting'||gifts[1].gift.live.id!==liveEvent.id)throw Error('Camera resume lost gifts');
// A single projectile cannot damage the same block again on a bouncing contact.
towerReady=0;const plank=blocks[0];plank.block.material='stone';plank.block.hp=6;plank.block.max=6;
const shot=gifts[0];shot.gift.state='flying';shot.gift.value=1;shot.gift.profile.power=1;Body.setStatic(shot,false);Body.setVelocity(shot,{x:12,y:0});
Events.trigger(engine,'collisionStart',{pairs:[{bodyA:plank,bodyB:shot}]});if(plank.block.hp!==4)throw Error('Small stone hit wrong');
Events.trigger(engine,'collisionStart',{pairs:[{bodyA:plank,bodyB:shot}]});if(plank.block.hp!==4)throw Error('Same shot counted twice');

// Camera transforms apply equally to pixels, hand points and pool fixtures.
mode='basket';cameraPlacement.x=null;cameraPlacement.y=null;cameraPlacement.zoom=1;const originalCam=videoTransform();
cameraPlacement.x=270;cameraPlacement.y=400;setCameraZoom(2);const movedCam=videoTransform();
if(Math.abs(movedCam.bw-originalCam.bw*2)>.01||Math.abs(movedCam.left+movedCam.bw/2-270)>.01||Math.abs(movedCam.top+movedCam.bh/2-400)>.01)throw Error('Camera move/zoom wrong');
const centerPoint=point({x:.5,y:.5});if(Math.abs(centerPoint.x-270)>.01||Math.abs(centerPoint.y-400)>.01)throw Error('Hand coordinates do not follow camera');
setCameraZoom(.01);if(cameraPlacement.zoom!==.25)throw Error('Zoom out bound');setCameraZoom(10);if(cameraPlacement.zoom!==3)throw Error('Zoom in bound');
cameraDrag={pointer:1,kind:'move'};clear();gift('rose');Body.setPosition(gifts[0],{x:120,y:500});acquire(120,500,'mouse');if(held)throw Error('Camera edit grabbed gift');cameraDrag=null;

// Unsupported sleeping islands must wake and fall, while floor stacks remain asleep.
cameraDrag=null;cameraPlacement.x=null;cameraPlacement.y=null;cameraPlacement.zoom=1;mode='tower';clear();towerReady=0;
for(const piece of [...blocks,...enemies])Composite.remove(engine.world,piece);blocks=[];enemies=[];
const floating=Bodies.rectangle(350,450,80,16);floating.block={hp:2,max:2,color:'#aaa'};blocks=[floating];Composite.add(engine.world,floating);Matter.Sleeping.set(floating,true);lastSupportAudit=-Infinity;wakeUnsupportedTower(performance.now());if(floating.isSleeping)throw Error('Floating piece stayed asleep');
const startY=floating.position.y;for(let i=0;i<40;i++)Engine.update(engine,1000/120);if(floating.position.y<startY+10)throw Error('Unsupported piece did not fall');
// Direct pointer gestures move and zoom only when the camera is hit.
stream={};video.readyState=2;video.videoWidth=1280;video.videoHeight=720;mode='camera';mask=null;canvas.getBoundingClientRect=()=>({left:0,top:0,width:W,height:H});canvas.setPointerCapture=()=>{};canvas.style={};
const pointer=(x,y,button=0)=>({clientX:x,clientY:y,button,pointerId:7,preventDefault(){}});
canvas.onpointerdown(pointer(270,480));canvas.onpointermove(pointer(310,510));canvas.onpointerup(pointer(310,510));if(cameraPlacement.x!==310||cameraPlacement.y!==510||cameraDrag)throw Error('Left drag failed');
canvas.onpointerdown(pointer(310,510,2));canvas.onpointermove(pointer(310,410,2));canvas.onpointerup(pointer(310,410,2));if(cameraPlacement.zoom<=1)throw Error('Right drag did not zoom in');
const bigger=cameraPlacement.zoom;canvas.onpointerdown(pointer(310,510,2));canvas.onpointermove(pointer(310,610,2));canvas.onpointerup(pointer(310,610,2));if(cameraPlacement.zoom>=bigger)throw Error('Right drag did not zoom out');

// Dragging the wooden handle moves the anchor and loaded gift without firing it.
stream=null;cameraDrag=null;mode='tower';clear();gift('rose','Handle drag');const loadedBefore=sling.loaded;const oldAnchor={x:sling.x,y:sling.y};
canvas.onpointerdown(pointer(sling.x,sling.y+55));canvas.onpointermove(pointer(oldAnchor.x+60,oldAnchor.y+25));canvas.onpointerup(pointer(oldAnchor.x+60,oldAnchor.y+25));
if(sling.x!==oldAnchor.x+60||sling.y!==oldAnchor.y-30||sling.loaded!==loadedBefore||loadedBefore.gift.state!=='loaded'||loadedBefore.position.x!==sling.x||slingDrag)throw Error('Sling translation failed');
const movedAnchor={x:sling.x,y:sling.y};switchMode('basket');switchMode('tower');if(sling.x!==movedAnchor.x||sling.y!==movedAnchor.y)throw Error('Sling position lost on mode switch');
if(slingHandleHit({x:sling.x,y:sling.y}))throw Error('Handle hit interferes with gift aiming');

// Pinching grabs sling gifts even with an open palm; opening the pinch releases.
mode='tower';clear();video.videoWidth=1280;video.videoHeight=720;cameraPlacement.x=null;cameraPlacement.y=null;cameraPlacement.zoom=1;
const lm=[[.5,.8],[.43,.75],[.4,.69],[.38,.63],[.36,.57],[.45,.65],[.45,.57],[.45,.5],[.45,.43],[.5,.63],[.5,.53],[.5,.46],[.5,.4],[.55,.65],[.55,.55],[.55,.49],[.55,.43],[.6,.69],[.6,.6],[.6,.54],[.6,.49]].map(([x,y])=>({x,y}));lm[4]={x:.36,y:.5};lm[8]={x:.52,y:.5};handGuard.reset();
applyHands({landmarks:[lm],handedness:[[{categoryName:'Left'}]]},850);applyHands({landmarks:[lm],handedness:[[{categoryName:'Left'}]]},880);lm[4]={x:.50,y:.50};
applyHands({landmarks:[lm],handedness:[[{categoryName:'Left'}]]},1000);if(!hands[0].pinched||hands[0].closed)throw Error('Pinch not independent from closed fist');
gift('rose','Pincher');sling.x=hands[0].x;sling.y=hands[0].y;Body.setPosition(sling.loaded,{x:sling.x,y:sling.y});applyHands({landmarks:[lm],handedness:[[{categoryName:'Left'}]]},1030);if(!held)throw Error('Pinch did not acquire');
const pinchedBall=held.b;holdAt=performance.now()-100;lm[4].y+=.1;lm[8].y+=.1;applyHands({landmarks:[lm],handedness:[[{categoryName:'Left'}]]},1070);if(!held)throw Error('Pinch released while pulling');
lm[8].x=.7;applyHands({landmarks:[lm],handedness:[[{categoryName:'Left'}]]},1100);if(held||pinchedBall.gift.state!=='flying')throw Error('Opening pinch did not fire');
// Undo restores removed wood/enemies and preserves subsequent donations.
const originalBlocks=lastThrow.blocks.length,originalEnemies=lastThrow.enemies.length;const victim=blocks[0];victim.block.hp=0;Composite.remove(engine.world,victim);blocks.shift();const dead=enemies.pop();Composite.remove(engine.world,dead);setScore(110);gift('heart','Arrived later');removeGift(pinchedBall);undoThrow();
if(blocks.length!==originalBlocks||enemies.length!==originalEnemies||score!==0||sling.loaded!==pinchedBall||pinchedBall.gift.state!=='loaded'||gifts.filter(b=>b===pinchedBall).length!==1||!gifts.some(b=>b.gift.name==='Arrived later')||lastThrow)throw Error('Tower undo incomplete');
// Undo bubble board changes and recover a projectile already removed after impact.
mode='bubble';clear();gift('rose','Retry');const retry=sling.loaded;acquire(sling.x,sling.y,'mouse');moveHeld(sling.x,sling.y+70);const beforeCells=JSON.stringify([...bubble.cells]);release();bubble.cells.clear();bubble.lost=true;removeGift(retry);gift('heart','Keep queue');setScore(50);undoThrow();
if(JSON.stringify([...bubble.cells])!==beforeCells||bubble.lost||sling.loaded!==retry||score!==0||!gifts.some(b=>b.gift.name==='Keep queue'))throw Error('Bubble undo incomplete');
// Target size changes propagate to existing queued gifts at the next level.
level=10;makeBubbleBoard();if(gifts.some(b=>Math.abs(b.circleRadius-bubble.radius)>.01))throw Error('Queued bubble radius stale');
// Tower progression increases total pieces and protected targets, with fixed material HP.
let early;for(const n of [1,3,7,12]){level=n;makeTower();const stats={pieces:blocks.length,targets:enemies.length};if(early&&(stats.pieces<early.pieces||stats.targets<early.targets))throw Error('Tower difficulty regressed');for(const b of blocks)if(b.block.max!==(b.block.material==='stone'?6:2))throw Error('Material hit counts changed');early=stats;}

// Tetris consumes exactly one donation per locked piece and keeps later donations.
giftReserve=[];stream=null;cameraDrag=null;mode='tetris';clear();gift('rose','First Tetris');gift('heart','Second Tetris');tickTetris(1000);if(!tetris.active||tetrisGift.gift.name!=='First Tetris')throw Error('Tetris FIFO spawn failed');
dropTetris();if(gifts.length!==1||!tetrisUndo||tetris.active)throw Error('Tetris did not consume locked gift');tickTetris(2000);gift('star','New arrival');undoTetris();if(tetrisGift.gift.name!=='First Tetris'||gifts.length!==3||tetris.grid.flat().some(Boolean)||tetrisUndo)throw Error('Tetris undo lost or duplicated donations');
switchMode('tower');if(gifts.length+giftReserve.length!==3)throw Error('Tetris switch lost donations');switchMode('tetris');if(gifts.length!==3)throw Error('Tetris return lost queue');tickTetris(3000);
// A full board preserves the blocked donor for a new game.
const current=tetrisGift;current.gift.state='queued';tetris.active=null;tetrisGift=null;for(let r=0;r<2;r++)tetris.grid[r].fill({type:'O',name:'old'});tickTetris(4000);if(!tetris.over||!gifts.includes(current))throw Error('Top out lost donor');restartTetris();tickTetris(5000);if(!tetris.active||tetrisGift!==current)throw Error('Restart did not preserve blocked gift');

// The reference layout separates the board, portrait camera and donor panel.
if(tetrisArea.x+tetrisArea.width>=tetrisCamera.x||tetrisCamera.y+tetrisCamera.height>=tetrisRanking.y||Math.abs(tetrisCamera.width/tetrisCamera.height-9/16)>.001||tetrisArea.y+tetrisArea.height>900||tetrisRanking.y+tetrisRanking.height>900)throw Error('Tetris panels overlap');
mode='basket';giftReserve=[];clear();donorTotals.clear();creditedGifts.clear();gift('rose','Small');gift('star','Big');gift('heart','Middle');gift('star','Fake',{...liveEvent,id:'test-ranking',isTest:true});
const totals=JSON.stringify(topDonors());if(topDonors().map(r=>r.name).join(',')!=='Big,Middle,Small')throw Error('Donor ranking not by gift value');switchMode('tetris');switchMode('tower');switchMode('tetris');if(JSON.stringify(topDonors())!==totals)throw Error('Mode transfer recounted donors');
// Portrait camera crops centrally and shares exactly the same transform with tracking.
video.videoWidth=1280;video.videoHeight=720;cameraPlacement.x=null;cameraPlacement.y=null;cameraPlacement.zoom=1;const portrait=videoTransform();if(Math.abs(portrait.bw/portrait.bh-9/16)>.001)throw Error('Tetris camera is not portrait');const portraitCenter=point({x:.5,y:.5});if(Math.abs(portraitCenter.x-(tetrisCamera.x+90))>.01||Math.abs(portraitCenter.y-(tetrisCamera.y+160))>.01)throw Error('Portrait tracking misaligned');
setCameraZoom(1.5);if(videoTransform().bw!==180||videoTransform().bh!==320)throw Error('Zoom changed the fixed portrait frame');

// Only donations create pieces; keyboard controls also work after clicking a button.
mode='tetris';giftReserve=[];clear();tickTetris(1000);if(tetris.active)throw Error('Piece appeared without donation');gift('rose','Keyboard');tickTetris(1100);const key=(key,target={tagName:'BUTTON'},repeat=false)=>({key,target,repeat,preventDefault(){}}),keyboardPiece=tetris.active,originalX=keyboardPiece.x;
handleTetrisKey(key('ArrowLeft'));if(keyboardPiece.x!==originalX-1)throw Error('Left keyboard failed after button focus');handleTetrisKey(key('ArrowRight'));if(keyboardPiece.x!==originalX)throw Error('Right keyboard failed');
// Use a non-square piece to test both rotation bindings.
tetris.active.type='T';tetris.active.cells=GiftTetris.shapes.T.map(p=>[...p]);const oldCells=JSON.stringify(tetris.active.cells),beforeY=tetris.active.y;handleTetrisKey(key(' '));if(JSON.stringify(tetris.active.cells)===oldCells||tetris.active.y!==beforeY)throw Error('Space dropped instead of rotated');
const rotated=JSON.stringify(tetris.active.cells);handleTetrisKey(key(' ',undefined,true));if(JSON.stringify(tetris.active.cells)!==rotated)throw Error('Held space repeated rotation');handleTetrisKey(key('ArrowUp'));if(JSON.stringify(tetris.active.cells)===rotated)throw Error('Up did not rotate');
handleTetrisKey(key('ArrowDown'));if(tetris.active.y!==beforeY+1)throw Error('Down did not descend');const focusedX=tetris.active.x;handleTetrisKey(key('ArrowLeft',{tagName:'INPUT'}));if(tetris.active.x!==focusedX)throw Error('Typing in form moved game');
dropTetris();tickTetris(99999);if(tetris.active||gifts.length)throw Error('Extra piece spawned without a new donation');

// A rejected face/ear detection cancels a held gift safely rather than launching it.
mode='tower';giftReserve=[];clear();gift('rose','Safe gift');acquire(sling.x,sling.y,'Left');moveHeld(sling.x-60,sling.y+40);const safeGift=held.b;const faceLandmarks=lm.map(p=>({...p}));const headFace={x:.3,y:.3,w:.5,h:.6};applyHands({landmarks:[faceLandmarks],handedness:[[{categoryName:'Left'}]]},3000,[headFace]);if(held||safeGift.gift.state!=='loaded'||safeGift.gift.launched||safeGift.position.x!==sling.x||safeGift.position.y!==sling.y)throw Error('Ear rejection fired or lost gift');

// Manual previews sound once; restoring a queued gift or undoing cannot sound again.
let chimeCount=0;donationChime.play=()=>{chimeCount++;return true};mode='tetris';giftReserve=[];clear();gift('rose','Chime');if(chimeCount!==1)throw Error('Manual donation missing carillon');switchMode('tower');switchMode('tetris');if(chimeCount!==1)throw Error('Mode change replayed carillon');tickTetris(1000);dropTetris();undoTetris();if(chimeCount!==1)throw Error('Undo replayed carillon');window.hoopNotifyLiveGift();if(chimeCount!==2)throw Error('New live donation missing carillon');mode='basket';window.hoopNotifyLiveGift();if(chimeCount!==2)throw Error('Carillon played outside Tetris');

// Shared donor standings persist across modes, game resets and page reload storage.
donorTotals.clear();creditedGifts.clear();persistDonors();mode='bubble';giftReserve=[];clear();gift('star','Persistent donor');gift('heart','Second donor');const sharedTop=JSON.stringify(topDonors());
for(const target of ['tower','tetris','pool','camera','bubble']){switchMode(target);if(JSON.stringify(topDonors())!==sharedTop)throw Error('Mode switch changed shared standings')}
clear();if(JSON.stringify(topDonors())!==sharedTop)throw Error('Game reset erased donors');const priorSerial=donorSerial;donorTotals.clear();creditedGifts.clear();loadDonors();if(JSON.stringify(topDonors())!==sharedTop||donorSerial!==priorSerial)throw Error('Ranking persistence failed');
window.hoopNotifyLiveGift({id:'ranking-queued',name:'Queued donor',value:500,isTest:false});const queuedValue=donorTotals.get('Queued donor').value;gift('star','Queued donor',{id:'ranking-queued',name:'Queued donor',value:500,icon:'⭐'});if(donorTotals.get('Queued donor').value!==queuedValue)throw Error('Pending donor counted twice');
resetRanking();if(topDonors().length)throw Error('Manual ranking reset failed');donorTotals.clear();loadDonors();if(topDonors().length)throw Error('Old donors returned after reset/reload');

// Donation values set physical strength independently from the icon.
mode='tower';giftReserve=[];clear();donationRates.tiktok=1;for(const [value,tier,pieces]of [[99,'small',1],[100,'medium',3],[499,'medium',3],[500,'large',6]]){const item=gift('rose','Tier '+value,{platform:'tiktok',id:'tier-test-'+value,name:'Tier',value,icon:'🌹'});if(item.gift.profile.tier!==tier||item.gift.profile.pieces!==pieces)throw Error('Tier determined by icon instead of amount')}
switchMode('tetris');tickTetris(1000);if(tetris.active.cells.length!==4)throw Error('Nonstandard tetromino');dropTetris();tickTetris(2000);if(tetrisPieceCount(tetrisGift)!==3||tetris.active.cells.length!==4)throw Error('Medium donation count');dropTetris();tickTetris(3000);dropTetris();tickTetris(4000);dropTetris();tickTetris(5000);if(tetris.active.cells.length!==4)throw Error('Nonstandard next donation');
// Ninja is landscape and returns to portrait cleanly, preserving unlaunched waves.
mode='basket';clear();giftReserve=[];switchMode('ninja');if(W!==960||H!==540||canvas.width!==960||canvas.height!==540)throw Error('Ninja aspect ratio wrong');ninja.random=()=>.5;gift('heart','Wave donor');tickNinja();if(ninja.items.length!==1||gifts.length!==1||gifts[0].gift.profile.ninjaWavesRemaining!==2||gifts[0].gift.profile.ninjaItemsRemaining!==1)throw Error('Ninja medium first wave wrong');switchMode('basket');if(W!==540||H!==960||gifts.length!==1)throw Error('Ninja switch lost pending wave');switchMode('ninja');ninja.random=()=>.5;tickNinja();if(ninja.items.length!==1||!gifts.length)throw Error('Ninja repeated or lost a wave');for(let i=0;i<1000&&gifts.length;i++){tickNinja();ninja.items=[]}if(gifts.length||ninja.serial!==3)throw Error('Ninja partial-wave count failed');switchMode('basket');

// Changing aspect ratio resizes the reused cutout buffer instead of cropping half the person.
mode='ninja';W=960;H=540;video.videoWidth=1280;video.videoHeight=720;mask=new Float32Array([1]);previousMask=mask;const mockPersonContext=new Proxy({},{get:()=>()=>{}});personCanvas={width:540,height:960,getContext:()=>mockPersonContext};alphaCanvas={};ctx.drawImage=()=>{};drawCamera();if(personCanvas.width!==960||personCanvas.height!==540)throw Error('Ninja cutout buffer still portrait');mode='basket';W=540;H=960;drawCamera();if(personCanvas.width!==540||personCanvas.height!==960)throw Error('Portrait cutout buffer not restored');

// Index tracks remain independent when handedness labels swap while hands cross.
mode='ninja';W=960;H=540;ninja.reset();ninjaFingerTracks.clear();const pointA=(x,y)=>({x,y,pointing:true,id:'Left'});let pair=[pointA(100,200),pointA(850,350)];trackNinjaFingers(pair,0);const firstId=pair[0].fingerId,secondId=pair[1].fingerId;pair=[pointA(400,200),pointA(550,350)];trackNinjaFingers(pair,80);pair=[pointA(250,350),pointA(700,200)];trackNinjaFingers(pair,160);if(pair[1].fingerId!==firstId||pair[0].fingerId!==secondId)throw Error('Index tracks swapped on crossing');
trackNinjaFingers([{x:700,y:200,pointing:false}],200);if(ninja.hands.size)throw Error('Folded index kept cutting');

// Ninja's displayed position is landmark 8, not the palm or pinch midpoint.
const tipHand=landmarks.map(p=>({...p}));tipHand[8].y=.42;handGuard.reset();ninjaFingerTracks.clear();cameraPlacement=cameraViews.ninja;cameraPlacement.x=null;cameraPlacement.y=null;cameraPlacement.zoom=1;video.videoWidth=1280;video.videoHeight=720;applyHands({landmarks:[tipHand],handedness:[[{categoryName:'Left'}]]},5000,[]);const expectedTip=point(tipHand[8]);if(!hands[0]?.pointing||Math.abs(hands[0].x-expectedTip.x)>.001||Math.abs(hands[0].y-expectedTip.y)>.001)throw Error('Ninja aim is not index tip');

// The same frame-by-frame fingertip drives the cursor and the cutting segment.
mode='ninja';W=960;H=540;ninja.reset();ninjaFingerTracks.clear();ninja.items=[{id:1,x:300,y:200,r:25,tier:'small'}];trackNinjaFingers([{x:200,y:200,pointing:true,indexRatio:2}],0);animateNinjaFingers(0);trackNinjaFingers([{x:400,y:200,pointing:true,indexRatio:2}],33);animateNinjaFingers(50);if(ninja.items.length||ninja.score!==10||!ninjaVisualFingers.length)throw Error('Smooth fingertip did not cut');animateNinjaFingers(200);if(ninjaVisualFingers.length||ninja.hands.size)throw Error('Lost fingertip kept cutting');
`,sandbox);console.log('PASS: masses, grab, release velocity, basket scoring, tower stability, destruction scoring, mode reset');


vm.runInContext(`
 mode='tictactoe';clear();ticTacToe.reset();
 const tttA=gift('rose','Alice',{id:'ttt-a',platform:'tiktok',handle:'alice',name:'Alice',value:1,quantity:1,icon:'🌹',isTest:true});
 const tttB=gift('rose','Bob',{id:'ttt-b',platform:'tiktok',handle:'bob',name:'Bob',value:1,quantity:1,icon:'🌹',isTest:true});
 window.hoopReceiveLiveComment({platform:'tiktok',handle:'spoof',name:'Alice',comment:'A2'});if(ticTacToe.cells[1])throw Error('Spoofed move');
 window.hoopReceiveLiveComment({platform:'tiktok',handle:'alice',name:'Alice',comment:'A2'});if(ticTacToe.cells[1]?.name!=='Alice'||gifts.includes(tttA)||!gifts.includes(tttB))throw Error('Donor comment consumption');
 if(!playTicTacToe(4))throw Error('Streamer turn');
 window.hoopReceiveLiveComment({platform:'tiktok',handle:'bob',name:'Bob',comment:'A2'});if(!gifts.includes(tttB)||ticTacToe.turn!=='O')throw Error('Occupied cell spent gift');
 restartTicTacToe();if(!gifts.includes(tttB))throw Error('New round lost pending gift');
 giftReserve=gifts.map(b=>({type:b.gift.type,name:b.gift.name,live:b.gift.live,creditId:b.gift.creditId,profile:b.gift.profile}));mode='camera';clear();mode='tictactoe';restoreReserve();if(!gifts.some(b=>b.gift.creditId==='ttt-b'))throw Error('Mode switch lost pending gift');
 `,sandbox);console.log('PASS: tic-tac-toe identity, automatic comments, occupied cells, manual turns and unspent gifts');

vm.runInContext(`
 mode='tictactoe';clear();giftReserve=[];ticTacToe.reset();ticTacToe.turn='X';
 const ra=gift('rose','Alice',{id:'reserve-a',platform:'tiktok',handle:'alice',name:'Alice',value:1,isTest:true}),rb=gift('rose','Bob',{id:'reserve-b',platform:'tiktok',handle:'bob',name:'Bob',value:1,isTest:true});
 window.hoopReceiveLiveComment({platform:'tiktok',handle:'alice',comment:'A2'});window.hoopReceiveLiveComment({platform:'tiktok',handle:'bob',comment:'A2'});
 if(ra.gift.profile.tttCell!==1||rb.gift.profile.tttCell!==1||rb.gift.profile.tttConflict!=='duplicate'||gifts.length!==2)throw Error('Duplicate reservation handling');
 restartTicTacToe();if(ra.gift.profile.tttCell!==1||rb.gift.profile.tttCell!==1)throw Error('New round erased placements');tickTicTacToe();if(ticTacToe.cells[1]?.name!=='Alice'||!gifts.includes(rb))throw Error('Reserved move lost');
 if(!playTicTacToe(4)||!playTicTacToe(8,rb)||gifts.includes(rb))throw Error('Manual conflict resolution');
 `,sandbox);console.log('PASS: duplicate reservations, preserved targets across rounds and manual replacement');

vm.runInContext(`
 mode='tictactoe';clear();giftReserve=[];restartTicTacToe();
 const tttBeforeGift=gift('rose','Avant'),tttPlacedGift=gift('rose','À replacer');
 if(!playTicTacToe(1,tttPlacedGift)||!playTicTacToe(4))throw Error('Undo setup failed');
 const tttAfterGift=gift('heart','Après'),tttOriginalQueueIds=gifts.map(b=>b.gift.creditId),tttCreditsBeforeUndo=creditedGifts.size;
 if(!undoTicTacToe())throw Error('Undo refused');
 if(!gifts.includes(tttBeforeGift)||!gifts.includes(tttAfterGift)||!gifts.includes(tttPlacedGift)||gifts.length!==3)throw Error('Undo lost or duplicated a donor');
 if(ticTacToe.cells.some(Boolean)||ticTacToe.turn!=='O')throw Error('Undo did not restore turn');
 tickTicTacToe();if(!gifts.includes(tttPlacedGift)||ticTacToe.cells.some(Boolean))throw Error('Undo auto-spent the restored gift');
 if(creditedGifts.size!==tttCreditsBeforeUndo)throw Error('Undo changed donor totals');
 if(!playTicTacToe(2,tttPlacedGift)||ticTacToe.cells[2]?.name!=='À replacer'||gifts.length!==2)throw Error('Replacement failed');
 restartTicTacToe();if(undoTicTacToe())throw Error('New round retained stale undo');
 `,sandbox);console.log('PASS: tic-tac-toe revert restores donor/turn, preserves earlier/later gifts and never credits twice');

vm.runInContext(`
 {
 for(const [type,expected]of [['rose',1],['heart',3],['star',6]]){
  mode='tetris';giftReserve=[];clear();const batch=gift(type,'Batch '+expected);let count=0;
  while(gifts.includes(batch)&&count<10){tickTetris(1000+count*1000);if(tetris.active?.cells.length!==4||!['I','O','T','S','Z','J','L'].includes(tetris.active.type))throw Error('Nonclassic donation piece');if(tetris.active.data.name!=='Batch '+expected)throw Error('Lost donor name');dropTetris();count++;tetris.grid=Array.from({length:20},()=>Array(10).fill(null));}
  if(count!==expected||gifts.includes(batch))throw Error('Wrong batch quantity '+expected+' / '+count);
 }
 mode='tetris';clear();const batch=gift('heart','Undo batch');tickTetris(1000);dropTetris();if(tetrisPieceCount(batch)!==2)throw Error('Batch not decremented');tickTetris(2000);const arrival=gift('rose','Later donor');undoTetris();if(tetrisPieceCount(batch)!==3||!gifts.includes(arrival)||tetris.active.cells.length!==4)throw Error('Batch undo lost quantity or later donor');dropTetris();tickTetris(3000);dropTetris();if(tetrisPieceCount(batch)!==1)throw Error('Batch remainder incorrect');
 switchMode('camera');switchMode('tetris');const restored=gifts.find(b=>b.gift.name==='Undo batch');if(!restored||tetrisPieceCount(restored)!==1)throw Error('Mode switch reset remaining batch');tickTetris(4000);if(tetris.active.cells.length!==4)throw Error('Restored nonclassic piece');dropTetris();if(gifts.some(b=>b.gift.name==='Undo batch')||!gifts.some(b=>b.gift.name==='Later donor'))throw Error('Restored batch consumed other donor');
 }
 `,sandbox);console.log('PASS: classic Tetris 1/3/6 batches, donor names, undo quantities and remaining pieces across modes');

vm.runInContext(`
 mode='nova';giftReserve=[];clear();const reserveBeforeCredits=creditedGifts.size;gift('rose','Nova viewer',{id:'nova-don',platform:'tiktok',name:'Nova viewer',value:1,quantity:1,icon:'🌹'});if(gifts.length!==0||giftReserve.length!==1||giftReserve[0].name!=='Nova viewer')throw Error('Nova donation not reserved');const reservedKey=giftReserve[0].creditId;mode='basket';restoreReserve();if(giftReserve.length||gifts.length!==1||gifts[0].gift.creditId!==reservedKey)throw Error('Nova donation not restored');if(creditedGifts.size!==reserveBeforeCredits+1)throw Error('Nova donor counted twice');
 `,sandbox);console.log('PASS: Nova gifts remain reserved and restore without losing donor identity or double credit');

vm.runInContext(`
 switchMode('nova');if(W!==540||H!==960)throw Error('Nova live is not portrait');const novaCameraForTest=videoTransform();if(novaCameraForTest.left!==tetrisCamera.x||novaCameraForTest.top!==tetrisCamera.y||novaCameraForTest.bw/novaCameraForTest.bh!==9/16)throw Error('Nova camera does not share the portrait sidebar');
 `,sandbox);console.log('PASS: Nova broadcast 9:16 and shared portrait webcam/sidebar layout');
// The comic studio owns only donations received while its mode is active.
vm.runInContext(`
mode='basket';clear();giftReserve=[];gift('rose','Before comic');
let comicEvent=null;window.comicReceiveGift=(event,profile)=>{comicEvent={event,profile};return true};
switchMode('comic');const beforeComicReserve=giftReserve.length;
if(beforeComicReserve!==1||gifts.length)throw Error('Comic drained other game reserves');
window.hoopReceiveLiveGift({id:'comic-live-25',platform:'tiktok',name:'Auteur',value:25,unit:'coins'});
if(comicEvent?.profile.cents!==25||comicEvent.event.name!=='Auteur'||gifts.length||giftReserve.length!==beforeComicReserve)throw Error('Comic gift routing or conversion');
let comicComment=null;window.comicReceiveComment=e=>comicComment=e;
window.hoopReceiveLiveComment({platform:'tiktok',handle:'auteur',comment:'1 Mon pigeon!'});
if(comicComment?.comment!=='1 Mon pigeon!')throw Error('Comic comment routing');
if(cameraViewKey('comic')!=='tetris')throw Error('Comic portrait camera mismatch');
switchMode('basket');if(!gifts.some(b=>b.gift.name==='Before comic'))throw Error('Comic lost old gift');
`,sandbox);
console.log('PASS: comic monetary tiers, comments, shared camera and preserved other-game reserves');
vm.runInContext(`
mode='runner';clear();giftReserve=[];gift('rose','Alice');gift('star','Bob');
if(giftReserve.length!==2||gifts.length)throw Error('Runner must receive one watch per gift');
restoreReserve();if(giftReserve.length!==2)throw Error('Runner reserve drained');
runner.toggle();runner.syncGifts(giftReserve);giveRunnerWatch();if(giftReserve.length!==2)throw Error('Failed handoff consumed gift');
runner.x=runner.watches[0].x;runner.update(.01);runner.objects=[{kind:'person',x:runner.x,name:'Sam',variant:0,done:false}];giveRunnerWatch();
if(giftReserve.length!==1||giftReserve[0].name!=='Bob'||runner.delivered!==1||runner.lastDelivery.donor!=='Alice')throw Error('Handoff must consume exactly the picked-up gift');
giveRunnerWatch();if(giftReserve.length!==1)throw Error('Duplicate handoff consumed gift');
switchMode('basket');if(gifts.length!==1||gifts[0].gift.name!=='Bob')throw Error('Mode switch lost watch');
switchMode('runner');if(giftReserve.length!==1||giftReserve[0].name!=='Bob'||!runner.paused)throw Error('Return to runner lost reserve or pause');
if(cameraViewKey('runner')!=='tetris')throw Error('Runner camera layout');
`,sandbox);
console.log('PASS: runner donations, atomic handoff and gifts preserved across modes');

vm.runInContext(`
mode='runner';runner.reset();runnerGiftRevision='';
const keyEvent={key:'ArrowRight',target:{tagName:'CANVAS'},preventDefault(){}};
handleRunnerKey(keyEvent);for(let i=0;i<30;i++)physics(i/120);
if(runner.x<=115||runner.paused)throw Error('Keyboard does not move/start runner');
runnerKeys.clear();runner.setMove(0);
handleRunnerKey({key:' ',target:{tagName:'CANVAS'},preventDefault(){}});physics(1);
if(runner.y<=0)throw Error('Keyboard jump does not reach physics');
runner.reset();handleRunnerKey({key:'ArrowRight',target:{tagName:'INPUT'},preventDefault(){throw Error('Typing intercepted')}});
if(!runner.paused||runner.input)throw Error('Text field steals runner controls');
`,sandbox);
console.log('PASS: keyboard movement, autostart, jump and editable-field protection');

vm.runInContext(`
  {
  mode='clay';
  $('clayReset').onclick();
  const key='metaverse-clay-v1';
  const snapshot=()=>JSON.parse(localStorage.getItem(key));
  const first={id:'clay-integration-1',platform:'tiktok',name:'Camille',value:1,amountCents:1000};
  window.hoopNotifyLiveGift(first);
  window.hoopReceiveLiveGift(first);
  if(snapshot().total!==1000||!$('clayMount').disabled)throw Error('Clay gift deduplication');
  gift('star','Faux don');
  if(snapshot().total!==1000)throw Error('Clay test touched live total');
  window.hoopReceiveLiveGift({...first,id:'clay-integration-2',platform:'facebook',name:'Alex'});
  if(snapshot().total!==2000)throw Error('Clay Facebook gift during demo');
  $('clayTest').onclick();
  if($('clayMount').disabled)throw Error('Clay goal reached while testing');
  window.hoopReceiveLiveGift({...first,id:'clay-integration-3',name:'Jo',amountCents:100});
  if(snapshot().waitingDonors.join(',')!=='Camille,Alex,Jo')throw Error('Clay reserve lost a donor or added a duplicate');
  const restored=createClay({preview:false,isActive:()=>true});
  $('clayMount').onclick();
  $('clayMount').onclick();
  if(snapshot().total!==2100||snapshot().waitingDonors.length||
   snapshot().balls.map(ball=>ball.name).join(',')!=='Camille,Alex,Jo')throw Error('Clay mount did not convert saved gifts exactly once');
  restored.add(100,'Jo','clay-integration-3');
  if(snapshot().balls.length!==3)throw Error('Clay replay after mount added a duplicate');
  for(let i=0;i<27;i++)restored.add(100,'Camille','clay-ball-'+i);
  const {balls,mounted}=snapshot();
  if(!mounted||balls.length!==30||balls.at(-1).tier!==3)throw Error('Clay tree tier expansion');
  if(new Set(balls.map(ball=>ball.tier+':'+ball.slot)).size!==30)throw Error('Overlapping ornaments');
  const reopened=createClay({preview:false,isActive:()=>true});
  if($('clayExport').disabled)throw Error('Clay tree restoration');
  if($('clayScrollControls').hidden)throw Error('Clay view choices missing after first new tier');
  $('clayScrollMode').checked=true;
  $('clayScrollMode').onchange();
  if(!reopened.scroll(1000,170,400)||Number($('clayScroll').value)!==Number($('clayScroll').max))throw Error('Clay scroll cannot reach bottom');
  $('clayScrollMode').checked=false;
  $('clayFitMode').onchange();
  if(!$('clayScrollRange').hidden||reopened.scroll(-1000,170,400))throw Error('Clay full view should not scroll');
  }
`,sandbox);
