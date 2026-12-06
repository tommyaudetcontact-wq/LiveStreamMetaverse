const test=require('node:test'),assert=require('node:assert/strict');
const {normalizeTikTok,normalizeFacebook,createDeduper}=require('../live-events.cjs');
test('TikTok: count a streak once, only at its final total',()=>{
 const base={giftType:1,giftId:5655,groupId:'group1',repeatCount:5,diamondCount:1,uniqueId:'viewer',nickname:'Camille',giftName:'Rose'};
 assert.equal(normalizeTikTok({...base,repeatEnd:false}),null);
 const gift=normalizeTikTok({...base,repeatEnd:true});assert.equal(gift.name,'Camille');assert.equal(gift.quantity,5);assert.equal(gift.value,5);assert.equal(gift.icon,'🌹');
 const accepts=createDeduper();assert.equal(accepts(gift.id),true);assert.equal(accepts(normalizeTikTok({...base,repeatEnd:true,msgId:'different-final-id'}).id),false);
});
test('TikTok: accept nested current-schema gift metadata',()=>{
 const gift=normalizeTikTok({common:{msgId:'123'},giftId:7,user:{nickname:'Sam',uniqueId:'sam'},giftDetails:{name:'Heart',diamondCount:10,giftType:0},repeatCount:2});
 assert.equal(gift.value,20);assert.equal(gift.icon,'💖');assert.equal(gift.id,'tiktok:123:7');
});
test('Facebook: accept stars only, retaining donor, amount, tests and event identifiers',()=>{
 const result=normalizeFacebook({type:'stars',for:'facebook_account',event_id:'fb1',message:[{name:'Jo',amount:'100',_id:'payment1'},{name:'Alex',amount:50,isTest:true}]});
 assert.equal(result.length,2);assert.equal(result[0].name,'Jo');assert.equal(result[0].quantity,100);assert.equal(result[0].value,100);assert.equal(result[0].id,'facebook:payment1');assert.equal(result[1].isTest,true);
 for(const type of ['follow','like','share','donation','bits'])assert.deepEqual(normalizeFacebook({type,for:'facebook_account',message:[{amount:100}]}),[]);
 assert.deepEqual(normalizeFacebook({type:'stars',for:'twitch_account',message:[{amount:100}]}),[]);
 assert.deepEqual(normalizeFacebook({type:'stars',for:'facebook_account',message:[{amount:-1},{amount:'not a number'}]}),[]);
});
test('Duplicates are dropped by provider ID; unidentified distinct events remain accepted',()=>{
 const accepts=createDeduper();assert.equal(accepts('facebook:one'),true);assert.equal(accepts('facebook:one'),false);assert.equal(accepts('facebook:two'),true);assert.equal(accepts(null),true);assert.equal(accepts(null),true);
});
