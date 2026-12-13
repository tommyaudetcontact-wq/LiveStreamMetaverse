const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
function effectForPoints(points){if(!Number.isSafeInteger(points)||points<1)return null;return points>=500?'chaos':points>=100?'rockets':points>=10?'car':points>=5?'brawler':'fall';}
const effectForCents=effectForPoints;
function createGtaLive(options={}){
 const folder=options.folder||path.join(process.env.LOCALAPPDATA||os.homedir(),'LiveStreamMetaverse','gta4'),clock=options.clock||Date.now;
 fs.mkdirSync(folder,{recursive:true});let state={serial:0,commands:[]};try{const saved=JSON.parse(fs.readFileSync(path.join(folder,'commands.json'),'utf8'));if(Array.isArray(saved.commands)&&Number.isSafeInteger(saved.serial))state=saved;}catch{}
 function status(){try{const s=JSON.parse(fs.readFileSync(path.join(folder,'status.json'),'utf8'));const online=Number.isFinite(s.heartbeat)&&clock()-s.heartbeat>=0&&clock()-s.heartbeat<10000;return {online,active:online&&s.active===true,message:online?String(s.message||'GTA IV connecté'):'Mod GTA IV non connecté',pending:state.commands.filter(c=>c.seq>(Number(s.cursor)||0)).length,cursor:Number(s.cursor)||0,wantedRemainingMs:Math.max(0,Number(s.wantedRemainingMs)||0),chaosRemainingMs:Math.max(0,Number(s.chaosRemainingMs)||0),activeCars:Math.max(0,Number(s.activeCars)||0),projectiles:Math.max(0,Number(s.projectiles)||0)};}catch{return {online:false,active:false,message:'Lance GTA IV puis téléphone + L (secours F10)',pending:state.commands.length,cursor:0};}}
 function write(next){const file=path.join(folder,'commands.json'),temp=file+'.node-tmp';fs.writeFileSync(temp,JSON.stringify(next));fs.renameSync(temp,file);state=next;}
 function enqueue(gift,force=false){
  const current=status();if(!current.active&&!force)return null;
  if(gift.isTest&&!force)return null;
  const value=Number(gift.value);if(!Number.isFinite(value)||value<=0)return null;
  // A TikTok coin or Facebook star is one gameplay point, independent of its cash price.
  // The serialized cents field is retained for compatibility with the installed mod queue.
  const cents=Math.round(gift.unit==='dollars'?value*100:['points','cents','coins','stars'].includes(gift.unit)?value:0),kind=effectForPoints(cents);if(!kind)return null;
  const id=String(gift.id||'bridge:'+gift.sequence);if(state.commands.some(c=>c.id===id))return {duplicate:true};
  const command={seq:state.serial+1,id,kind,cents,name:String(gift.name||'Anonyme').slice(0,80),platform:String(gift.platform||''),giftName:String(gift.giftName||'Don').slice(0,80),quantity:Math.max(1,Number(gift.quantity)||1),createdAt:clock(),test:!!force};
  // Keep the source identities for replay deduplication, including acknowledged commands.
  write({serial:command.seq,commands:[...state.commands,command]});return command;
 }
 return {folder,status,enqueue,effectForCents};
}
module.exports={createGtaLive,effectForCents,effectForPoints};
