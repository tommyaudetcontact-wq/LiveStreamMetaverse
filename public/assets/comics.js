(function(root){
 const stories=[['Le rendez-vous du pigeon','couple'],['Super Ventouse','hero'],['Le royaume du tuyau','plumber'],['La grande évasion glacée','gamer']].map(([title,id],s)=>({title,id,pages:Array.from({length:3},(_,p)=>'assets/comics/page-'+String(s*3+p+1).padStart(2,'0')+'.png')}));
 const clone=x=>JSON.parse(JSON.stringify(x));
 const identity=(a,b)=>a.platform===b.platform&&(a.handle&&b.handle?a.handle.toLowerCase()===b.handle.toLowerCase():a.name===b.name);
 function parse(text){const m=/^\s*([1-9])\s+([\s\S]+)$/.exec(String(text||''));return m&&m[2].trim()?{bubble:+m[1],text:m[2].trim().slice(0,180)}:null}
 class Studio{
  constructor(saved={}){this.credits=saved.credits||[];this.slots=saved.slots||{};this.layouts=saved.layouts||{};this.history=saved.history||[];this.future=saved.future||[];this.serial=saved.serial||0;this.story=saved.story||0;this.page=saved.page||0;this.early=[];}
  key(bubble,story=this.story){return story+':'+bubble}
  addGift(event,cents){const id=String(event.id||'live-'+event.sequence);if(this.credits.some(c=>c.id===id))return false;const c={id,platform:event.platform,handle:event.handle||'',name:event.name,cents,priority:cents>=25,status:'waiting',receivedAt:event.receivedAt||Date.now(),isTest:!!event.isTest};this.credits.push(c);const e=this.early.find(e=>identity(e,c)&&Date.now()-e.at<60000);if(e){this.early.splice(this.early.indexOf(e),1);this.propose(c,e.parsed)}return true}
  propose(c,p){c.story=this.story;c.bubble=p.bubble;c.text=p.text;c.status='pending';return c}
  comment(event){const parsed=parse(event.comment);if(!parsed||Date.now()-(event.receivedAt||Date.now())>120000)return null;const c=this.credits.find(c=>['waiting','retry'].includes(c.status)&&identity(c,event));if(c)return this.propose(c,parsed);this.early=this.early.filter(e=>Date.now()-e.at<60000);this.early.push({...event,parsed,at:Date.now()});this.early=this.early.slice(-100);return null}
  record(action){this.history.push(action);this.future=[];}
  apply(id,text,bubble,story,replace=false){const c=this.credits.find(c=>c.id===id);if(!c||!['waiting','retry','pending'].includes(c.status))return {error:'Ce don a déjà été traité.'};text=String(text||'').trim().slice(0,180);bubble=+bubble;story=+story;if(!text||!Number.isInteger(bubble)||bubble<1||bubble>9||!stories[story])return {error:'Choisis une bulle et un texte.'};const key=this.key(bubble,story),before=this.slots[key]||null;if(before&&!replace)return {error:'Bulle déjà remplie : replace le texte ou confirme le remplacement.'};const old=clone(c),after={text,name:c.name,creditId:id};this.slots[key]=after;c.status='accepted';c.story=story;c.bubble=bubble;c.text=text;this.record({kind:'placement',id,key,before:clone(before),after,creditBefore:old,creditAfter:clone(c)});return {ok:true}}
  moderate(id,status){const c=this.credits.find(c=>c.id===id);if(!c||c.status==='accepted')return;const before=clone(c);c.status=status;this.record({kind:'credit',id,before,after:clone(c)});}
  edit(key,text){const before=clone(this.slots[key]||null),after=text.trim()?{...(before||{name:'Régie'}),text:text.trim().slice(0,180)}:null;if(after)this.slots[key]=after;else delete this.slots[key];this.record({kind:'slot',key,before,after});}
  layout(key,value){const before=clone(this.layouts[key]||null);this.layouts[key]=clone(value);this.record({kind:'layout',key,before,after:clone(value)});}
  move(action,forward){const side=forward?'after':'before';if(action.kind==='placement'){if(action[side])this.slots[action.key]=clone(action[side]);else delete this.slots[action.key];const c=this.credits.find(c=>c.id===action.id);if(c)Object.assign(c,clone(action[forward?'creditAfter':'creditBefore']));}else if(action.kind==='credit'){const c=this.credits.find(c=>c.id===action.id);if(c)Object.assign(c,clone(action[side]));}else{const target=action.kind==='layout'?this.layouts:this.slots;if(action[side])target[action.key]=clone(action[side]);else delete target[action.key];}}
  undo(){const a=this.history.pop();if(!a)return false;this.move(a,false);this.future.push(a);return true}
  redo(){const a=this.future.pop();if(!a)return false;this.move(a,true);this.history.push(a);return true}
  save(){return clone({credits:this.credits,slots:this.slots,layouts:this.layouts,history:this.history,future:this.future,serial:this.serial,story:this.story,page:this.page})}
 }
 const api={Studio,stories,parse,identity};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LiveComics=api;
})(globalThis);
