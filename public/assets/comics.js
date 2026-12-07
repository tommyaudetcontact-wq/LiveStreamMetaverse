(function(root){
 const stories=[['Le souper presque parfait','couple'],['Le sauvetage de trop','hero'],['Juste un petit débouchage','plumber'],['Encore cinq minutes','gamer']].map(([title,id],s)=>({title,id,pages:Array.from({length:3},(_,p)=>'assets/comics-v2/page-'+String(s*3+p+1).padStart(2,'0')+'.png')}));
 const clone=x=>JSON.parse(JSON.stringify(x));
 const identity=(a,b)=>a.platform===b.platform&&(a.handle&&b.handle?a.handle.toLowerCase()===b.handle.toLowerCase():a.name===b.name);
 function parse(text){const m=/^\s*([1-9])\s+([\s\S]+)$/.exec(String(text||''));return m&&m[2].trim()?{bubble:+m[1],text:m[2].trim().slice(0,180)}:null}
 class Studio{
  constructor(saved={}){
   this.seenIds=saved.seenIds||[];this.credits=clone(saved.credits||[]).map(c=>({...c,priority:c.cents>=100}));this.comments=clone(saved.comments||[]);this.votingOpen=!!saved.votingOpen;this.draft=clone(saved.draft||{});this.serial=saved.serial||0;this.page=saved.page||0;this.early=[];
   const initialStory=saved.story||0;this._story=initialStory;this.chosen=clone(saved.chosen||{});this.winners=clone(saved.winners||{});
   this.versions=clone(saved.versions||stories.map((_,story)=>({id:'v-'+story,story,name:'Version 1',slots:Object.fromEntries(Object.entries(saved.slots||{}).filter(([key])=>key.startsWith(story+':'))),layouts:Object.fromEntries(Object.entries(saved.layouts||{}).filter(([key])=>key.startsWith(story+':'))),votes:{}})));
   this.activeId=saved.activeId||this.versions.find(v=>v.story===initialStory)?.id||this.versions[0].id;this._story=this.active.story;
   const migrate=a=>({...a,versionId:a.versionId||'v-'+(a.key?+a.key.split(':')[0]:a.creditBefore?.story??initialStory)});
   this.history=clone(saved.history||[]).map(migrate);this.future=clone(saved.future||[]).map(migrate);
  }
  get active(){return this.versions.find(v=>v.id===this.activeId)||this.versions[0]}
  get slots(){return this.active.slots}
  get layouts(){return this.active.layouts}
  get story(){return this._story}
  set story(next){next=+next;if(!stories[next])return;const v=this.versions.find(v=>v.id===this.chosen[next]&&v.story===next)||this.versions.find(v=>v.story===next);if(v){this.activeId=v.id;this._story=next;this.chosen[next]=v.id;}}
  selectVersion(id){const v=this.versions.find(v=>v.id===id);if(!v)return false;this.activeId=v.id;this._story=v.story;this.chosen[v.story]=id;this.page=0;return true}
  newVersion(copy=false){const previous=this.active,count=this.versions.filter(v=>v.story===this.story).length+1,v={id:'version-'+Date.now()+'-'+(++this.serial),story:this.story,name:'Version '+count,slots:copy?clone(previous.slots):{},layouts:clone(previous.layouts),votes:{}};this.versions.push(v);this.selectVersion(v.id);return v}
  renameVersion(name){this.active.name=String(name).trim().slice(0,60)||this.active.name}
  vote(event,versionId){const v=this.versions.find(v=>v.id===versionId);if(!v||v.story!==this.story)return false;this.comments.push({...event,voteVersion:versionId,receivedAt:Date.now()});const voter=event.platform+':'+(event.handle||event.name);for(const item of this.versions.filter(x=>x.story===this.story))delete item.votes[voter];v.votes[voter]={name:event.name,at:Date.now()};return true}
  chooseWinner(){this.winners[this.story]=this.activeId;return this.active}
  restorePreservingIncoming(saved){
   const next=new Studio(saved),known=new Set(next.credits.map(c=>c.id)),map=new Map();next.serial=Math.max(next.serial,this.serial);
   for(const v of this.versions){const old=next.versions.find(x=>x.id===v.id);if(Object.keys(v.slots).length&&JSON.stringify(old?.slots)!==JSON.stringify(v.slots)){const copy=clone(v);copy.id='recovered-'+Date.now()+'-'+(++next.serial);copy.name+=' · session courante';next.versions.push(copy);map.set(v.id,copy.id)}}
   for(const c of this.credits)if(!known.has(c.id)){const copy=clone(c);if(map.has(copy.versionId))copy.versionId=map.get(copy.versionId);next.credits.push(copy)}
   next.comments=[...new Map([...next.comments,...this.comments].map(c=>[JSON.stringify(c),c])).values()];next.seenIds=[...new Set([...next.seenIds,...this.seenIds])];
   for(const a of this.history)if(map.has(a.versionId)||a.id&&!known.has(a.id)){const copy=clone(a);copy.versionId=map.get(copy.versionId)||copy.versionId;next.history.push(copy)}
   Object.assign(this,next);
  }
  reset(){const serial=this.serial,ids=[...(this.seenIds||[]),...this.credits.map(c=>c.id)];Object.assign(this,new Studio());this.serial=serial;this.seenIds=ids;}

  key(bubble,story=this.story){return story+':'+bubble}
  addGift(event,cents){const id=String(event.id||'live-'+event.sequence);if(this.credits.some(c=>c.id===id)||this.seenIds?.includes(id))return false;const c={id,platform:event.platform,handle:event.handle||'',name:event.name,cents,priority:cents>=100,status:'waiting',receivedAt:event.receivedAt||Date.now(),isTest:!!event.isTest};this.credits.push(c);const e=this.early.find(e=>identity(e,c)&&Date.now()-e.at<60000);if(e){this.early.splice(this.early.indexOf(e),1);this.propose(c,e.parsed)}return true}
  propose(c,p){c.story=this.story;c.versionId=this.activeId;c.bubble=p.bubble;c.text=p.text;c.status='pending';return c}
  comment(event){const parsed=parse(event.comment);if(!parsed||Date.now()-(event.receivedAt||Date.now())>120000)return null;this.comments.push({...event,receivedAt:event.receivedAt||Date.now()});const c=this.credits.find(c=>['waiting','retry'].includes(c.status)&&identity(c,event));if(c)return this.propose(c,parsed);this.early=this.early.filter(e=>Date.now()-e.at<60000);this.early.push({...event,parsed,at:Date.now()});this.early=this.early.slice(-100);return null}
  record(action){action.versionId=this.activeId;this.history.push(action);this.future=[];}
  apply(id,text,bubble,story,replace=false){const c=this.credits.find(c=>c.id===id);if(!c||!['waiting','retry','pending'].includes(c.status))return {error:'Ce don a déjà été traité.'};text=String(text||'').trim().slice(0,180);bubble=+bubble;story=+story;if(!text||!Number.isInteger(bubble)||bubble<1||bubble>9||!stories[story])return {error:'Choisis une bulle et un texte.'};this.story=story;const key=this.key(bubble,story),before=this.slots[key]||null;if(before&&!replace)return {error:'Bulle déjà remplie : replace le texte ou confirme le remplacement.'};const old=clone(c),after={text,name:c.name,creditId:id};this.slots[key]=after;c.status='accepted';c.versionId=this.activeId;c.story=story;c.bubble=bubble;c.text=text;this.record({kind:'placement',id,key,before:clone(before),after,creditBefore:old,creditAfter:clone(c)});return {ok:true}}
  moderate(id,status){const c=this.credits.find(c=>c.id===id);if(!c||c.status==='accepted')return;const before=clone(c);c.status=status;this.record({kind:'credit',id,before,after:clone(c)});}
  edit(key,text){const before=clone(this.slots[key]||null),after=text.trim()?{...(before||{name:'Régie'}),text:text.trim().slice(0,180)}:null;if(after)this.slots[key]=after;else delete this.slots[key];this.record({kind:'slot',key,before,after});}
  layout(key,value){const before=clone(this.layouts[key]||null);this.layouts[key]=clone(value);this.record({kind:'layout',key,before,after:clone(value)});}
  move(action,forward){if(action.versionId)this.selectVersion(action.versionId);if(action.key)this.page=Math.floor((+action.key.split(':')[1]-1)/3);const side=forward?'after':'before';if(action.kind==='placement'){if(action[side])this.slots[action.key]=clone(action[side]);else delete this.slots[action.key];const c=this.credits.find(c=>c.id===action.id);if(c)Object.assign(c,clone(action[forward?'creditAfter':'creditBefore']));}else if(action.kind==='credit'){const c=this.credits.find(c=>c.id===action.id);if(c)Object.assign(c,clone(action[side]));}else{const target=action.kind==='layout'?this.layouts:this.slots;if(action[side])target[action.key]=clone(action[side]);else delete target[action.key];}}
  undo(){const a=this.history.pop();if(!a)return false;this.move(a,false);this.future.push(a);return true}
  redo(){const a=this.future.pop();if(!a)return false;this.move(a,true);this.history.push(a);return true}
  save(){return clone({schemaVersion:2,draft:this.draft,votingOpen:this.votingOpen,credits:this.credits,comments:this.comments,slots:this.slots,layouts:this.layouts,versions:this.versions,activeId:this.activeId,chosen:this.chosen,winners:this.winners,history:this.history,future:this.future,serial:this.serial,story:this.story,page:this.page,seenIds:this.seenIds||[]})}
 }
 function textLayout(story,bubble,custom,areas){const measured=areas?.[story*3+Math.floor((bubble-1)/3)]?.[(bubble-1)%3];return custom?.artVersion===2?custom:{...(measured||{x:58,y:Math.floor((bubble-1)%3)*100/3+4,w:32,h:7}),font:custom?.font||12,artVersion:2}}
 function validateSave(s){
  if(!s||typeof s!=='object'||Array.isArray(s)||s.schemaVersion>2)return false;
  const map=v=>v&&typeof v==='object'&&!Array.isArray(v),key=k=>/^[0-3]:[1-9]$/.test(k);
  const slots=v=>map(v)&&Object.entries(v).every(([k,x])=>key(k)&&map(x)&&typeof x.text==='string'&&x.text.length<=180);
  const layouts=v=>map(v)&&Object.entries(v).every(([k,x])=>key(k)&&map(x)&&['x','y','w','h','font'].every(n=>Number.isFinite(x[n])));
  if(s.credits!==undefined&&(!Array.isArray(s.credits)||!s.credits.every(c=>map(c)&&typeof c.id==='string'&&typeof c.name==='string'&&Number.isFinite(c.cents))))return false;
  if(s.slots!==undefined&&!slots(s.slots)||s.layouts!==undefined&&!layouts(s.layouts))return false;
  if(s.comments!==undefined&&(!Array.isArray(s.comments)||!s.comments.every(map)))return false;
  if(s.versions!==undefined&&(!Array.isArray(s.versions)||!s.versions.length||!s.versions.every(v=>map(v)&&typeof v.id==='string'&&typeof v.name==='string'&&Number.isInteger(v.story)&&v.story>=0&&v.story<4&&slots(v.slots)&&layouts(v.layouts)&&map(v.votes))))return false;
  if(s.versions&&s.activeId&&!s.versions.some(v=>v.id===s.activeId))return false;
  for(const name of ['history','future'])if(s[name]!==undefined&&(!Array.isArray(s[name])||!s[name].every(a=>map(a)&&['placement','credit','slot','layout'].includes(a.kind)&&(!a.key||key(a.key)))))return false;
  return true;
 }
 const api={Studio,stories,parse,identity,textLayout,validateSave};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LiveComics=api;
})(globalThis);
