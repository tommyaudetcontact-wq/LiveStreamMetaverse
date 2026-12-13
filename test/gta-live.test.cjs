const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createGtaLive,effectForCents}=require('../gta-live.cjs');
test('GTA: exact point boundaries select one exclusive effect',()=>{for(const [c,k]of [[0,null],[1,'fall'],[4,'fall'],[5,'brawler'],[9,'brawler'],[10,'car'],[99,'car'],[100,'rockets'],[499,'rockets'],[500,'chaos'],[1000,'chaos'],[-1,null],[NaN,null],[1.2,null]])assert.equal(effectForCents(c),k);});
test('GTA: active heartbeat, durable ordered queue, replay deduplication and acknowledged status',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'metaverse-gta-test-'));let now=100000;
 try{const status=(active,cursor=0,heartbeat=now)=>fs.writeFileSync(path.join(folder,'status.json'),JSON.stringify({active,cursor,heartbeat}));let g=createGtaLive({folder,clock:()=>now});const gift={id:'first',name:'Alice',platform:'tiktok',value:10,unit:'coins'};
 assert.equal(g.enqueue(gift),null);status(true);const first=g.enqueue({...gift,giftName:'Rose',quantity:10});assert.equal(first.kind,'car');assert.equal(first.giftName,'Rose');assert.equal(first.quantity,10);assert.equal(first.platform,'tiktok');assert.equal(first.name,'Alice');assert(g.enqueue(gift).duplicate);assert.equal(g.status().pending,1);
 g=createGtaLive({folder,clock:()=>now});assert(g.enqueue(gift).duplicate);assert.equal(g.enqueue({...gift,id:'second',unit:'points',value:1000}).kind,'chaos');
 const commands=JSON.parse(fs.readFileSync(path.join(folder,'commands.json'))).commands;assert.deepEqual(commands.map(c=>c.seq),[1,2]);assert.equal(commands[1].cents,1000);status(true,1);assert.equal(g.status().pending,1);
 assert.equal(g.enqueue({...gift,id:'test',isTest:true}),null);assert.equal(g.enqueue({...gift,id:'gta-test',isTest:true},true).kind,'car');status(false,2);assert.equal(g.enqueue({...gift,id:'off'}),null);status(true,2,now-11000);assert.equal(g.status().active,false);assert.equal(g.enqueue({...gift,id:'stale'}),null);
 }finally{if(path.resolve(folder).startsWith(path.resolve(os.tmpdir())+path.sep)&&path.basename(folder).startsWith('metaverse-gta-test-'))fs.rmSync(folder,{recursive:true,force:true});}
});
