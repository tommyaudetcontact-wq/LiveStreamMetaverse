(function(root){
 const types={small:{type:'rose',power:1,pieces:1,label:'Petit'},medium:{type:'heart',power:10,pieces:3,label:'Moyen'},large:{type:'star',power:100,pieces:6,label:'Gros'}};
 function describe(event,rates={},manual='rose'){
  let cents;
  if(event){if(Number.isFinite(event.amountCents)&&event.amountCents>0)cents=Math.round(event.amountCents);else{const per100=event.platform==='facebook'?(rates.facebook??1):(rates.tiktok??1);cents=Math.max(1,Math.round(event.value*per100))}}
  else cents=manual==='star'?500:manual==='heart'?100:1;
  const tier=cents>=500?'large':cents>=100?'medium':'small';return {...types[tier],tier,cents};
 }
 const api={describe};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GiftTiers=api;
})(globalThis);
