const number=(v,fallback=1)=>{const n=Number(v);return Number.isFinite(n)&&n>0?Math.min(n,1e9):fallback};
const text=(v,fallback='Anonyme',limit=80)=>typeof v==='string'&&v.trim()?v.trim().slice(0,limit):fallback;
function normalizeTikTok(input){
 const d=input?.event==='gift'?input.data:input;if(!d||typeof d!=='object')return null;
 const details=d.giftDetails||d.extendedGiftInfo||d.gift||{};
 const giftType=Number(d.giftType??details.giftType??details.type);
 if(giftType===1&&d.repeatEnd!==true&&d.repeatEnd!==1)return null;
 const quantity=Math.floor(number(d.repeatCount)),unit=number(d.diamondCount??details.diamondCount??details.diamond_count);
 const uniqueId=text(d.uniqueId??d.user?.uniqueId??d.user?.unique_id,'',64);
 const name=text(d.nickname??d.user?.nickname,uniqueId||'Anonyme',24);
 const giftName=text(d.giftName??details.name,'Cadeau TikTok');
 const group=d.groupId??d.group_id,rawId=d.msgId??d.common?.msgId??d.transactionId;
 const id=group?`tiktok:combo:${d.userId??d.user?.userId??uniqueId}:${d.giftId??details.id}:${group}`:rawId?`tiktok:${rawId}:${d.giftId??details.id??''}`:null;
 return {id,platform:'tiktok',name,handle:uniqueId,giftName,quantity,value:Math.min(unit*quantity,1e9),unit:'coins',icon:/rose/i.test(giftName)?'🌹':/heart|cœur|coeur/i.test(giftName)?'💖':/star|étoile/i.test(giftName)?'⭐':'🎁',isTest:false};
}
function normalizeFacebook(event){
 if(event?.type!=='stars'||!['facebook_account','facebook'].includes(event.for??event.platform))return [];
 const list=Array.isArray(event.message)?event.message:[];
 return list.flatMap((m,index)=>{
  const amount=Number(m.amount??m.stars);if(!Number.isFinite(amount)||amount<=0)return [];
  const rawId=m._id??m.id??(event.event_id?`${event.event_id}:${index}`:null);
  return [{id:rawId?`facebook:${rawId}`:null,platform:'facebook',name:text(m.name??m.from,'Anonyme',24),handle:text(m.from_user_id,'',64),giftName:'Étoiles Facebook',quantity:Math.floor(amount),value:Math.min(amount,1e9),unit:'stars',icon:'⭐',isTest:!!(event.isTest||event.is_test||m.isTest||m.is_test)}];
 });
}
function createDeduper(max=20000){const seen=new Set();return id=>{if(!id)return true;if(seen.has(id))return false;seen.add(id);if(seen.size>max)seen.delete(seen.values().next().value);return true}}
function normalizeComment(input){
 const d=input?.event==='chat'?input.data:input;if(!d||typeof d!=='object')return null;const comment=text(d.comment??d.content,'',190);if(!/^[abc][123]$/i.test(comment)&&!/^\s*[1-9]\s+\S[\s\S]{0,179}$/u.test(comment))return null;
 const handle=text(d.uniqueId??d.user?.uniqueId??d.user?.unique_id,'',64),name=text(d.nickname??d.user?.nickname,handle||'Anonyme',24),rawId=d.msgId??d.common?.msgId;
 return {id:rawId?'tiktok:chat:'+rawId:null,platform:'tiktok',name,handle,comment:/^[abc][123]$/i.test(comment)?comment.toUpperCase():comment};
}
module.exports={normalizeTikTok,normalizeFacebook,normalizeComment,createDeduper};
