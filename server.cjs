const {createBridgeAuth}=require('./bridge-auth.cjs');const bridgeAuth=createBridgeAuth();
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {normalizeTikTok,normalizeFacebook,normalizeComment,createDeduper}=require('./live-events.cjs');
const bridgeId=require('node:crypto').randomUUID();
const gtaLive=require('./gta-live.cjs').createGtaLive();
const ROOT=path.join(__dirname,'public'),PORT=Number(process.env.PORT)||8765,clients=new Set(),history=[],accept=createDeduper();
let serial=Date.now()*1000,tiktok=null,tikfinity=null,streamlabs=null,tkGeneration=0,fbGeneration=0;
const states={tiktok:{status:'disconnected',message:'TikTok non connecté',username:'flamingo_jon'},facebook:{status:'disconnected',message:'Streamlabs non connecté'}};
function state(source,status,message,extra={}){states[source]={...states[source],...extra,status,message};broadcast('status',states)}
function broadcast(type,data,id){const wire=`${id?'id: '+id+'\n':''}event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;for(const res of clients)res.write(wire)}
function publish(gift){if(!gift||!accept(gift.id))return;const entry={...gift,sequence:++serial,receivedAt:Date.now()};try{if(gtaLive.enqueue(entry))entry.target='gta4';}catch(e){console.error('GTA queue:',e.message);}history.push(entry);if(history.length>5000)history.shift();broadcast('gift',entry,entry.sequence)}
function publishComment(input){const comment=normalizeComment(input);if(!comment||!accept(comment.id))return;const entry={...comment,eventType:'comment',sequence:++serial,receivedAt:Date.now()};history.push(entry);if(history.length>5000)history.shift();broadcast('comment',entry,entry.sequence)}
async function stopTikTok(){tkGeneration++;const old=tiktok;tiktok=null;if(old){try{await old.disconnect()}catch{}}if(tikfinity){tikfinity.onclose=null;tikfinity.close();tikfinity=null}state('tiktok','disconnected','TikTok non connecté')}
async function connectTikTok(config){
 await stopTikTok();const generation=tkGeneration;
 const username=String(config.username||'flamingo_jon').replace(/^https?:\/\/(?:www\.)?tiktok\.com\/@/,'').replace(/^@/,'').split(/[/?#]/)[0];
 if(!/^[a-zA-Z0-9_.]{1,32}$/.test(username))throw Error('Pseudo TikTok invalide');
 state('tiktok','connecting','Connexion au LIVE de @'+username+'…',{username,method:config.method==='tikfinity'?'tikfinity':'direct'});
 if(config.method==='tikfinity'){
  const socket=new WebSocket('ws://127.0.0.1:21213/');tikfinity=socket;
  socket.onopen=()=>{if(generation===tkGeneration)state('tiktok','connected','TikFinity connecté · vérifie que @'+username+' est le LIVE actif dans TikFinity')};
  socket.onmessage=e=>{if(generation!==tkGeneration)return;try{const data=JSON.parse(e.data);if(data.event==='gift')publish(normalizeTikTok(data));else if(data.event==='chat')publishComment(data)}catch{}};
  socket.onerror=()=>{if(generation===tkGeneration)state('tiktok','error','TikFinity Desktop doit être ouvert et connecté à ton LIVE (port 21213).')};
  socket.onclose=()=>{if(generation===tkGeneration)state('tiktok','disconnected','Connexion TikFinity fermée')};return;
 }
 const {TikTokLiveConnection}=await import('tiktok-live-connector');
 if(generation!==tkGeneration)return;
 const connection=new TikTokLiveConnection(username,{enableExtendedGiftInfo:false,processInitialData:false,authenticateWs:false,fetchRoomInfoOnConnect:true,...(config.signKey?{signApiKey:String(config.signKey)}:{})});tiktok=connection;
 connection.on('gift',d=>{if(generation===tkGeneration)publish(normalizeTikTok(d))});
 connection.on('chat',d=>{if(generation===tkGeneration)publishComment(d)});
 connection.on('error',()=>{if(generation===tkGeneration)state('tiktok','error','Connexion TikTok en erreur. Réessaie ou utilise TikFinity Desktop.')});
 connection.on('disconnected',()=>{if(generation===tkGeneration)state('tiktok','disconnected','Connexion TikTok interrompue · clique sur Connecter pour reprendre')});
 connection.on('streamEnd',()=>{if(generation===tkGeneration)state('tiktok','disconnected','Le LIVE TikTok est terminé')});
 try{const result=await connection.connect();if(generation!==tkGeneration){await connection.disconnect();return}state('tiktok','connected','LIVE @'+username+' connecté · en attente de cadeaux',{roomId:String(result.roomId||'')})}
 catch(e){if(generation!==tkGeneration)return;const kind=String(e?.name||'');state('tiktok','error',/offline|isn.t online|not.*online|not.*live/i.test(kind+' '+e?.message)?'@'+username+' n’est pas en LIVE actuellement.':/sign|api.?key|rate|429|401|403/i.test(kind+' '+e?.message)?'Accès TikTok refusé ou limité. Utilise TikFinity Desktop ou renseigne une clé Euler Stream.':'Connexion TikTok impossible pour le moment. Réessaie ou utilise TikFinity Desktop.');}
}
function stopFacebook(){fbGeneration++;if(streamlabs){streamlabs.removeAllListeners();streamlabs.close();streamlabs=null}state('facebook','disconnected','Streamlabs non connecté')}
function connectFacebook(token){
 if(typeof token!=='string'||token.trim().length<8||token.length>4096)throw Error('Colle le Socket API Token de Streamlabs');
 stopFacebook();const generation=fbGeneration;state('facebook','connecting','Connexion à Streamlabs…');
 const io=require('socket.io-client');const socket=io('https://sockets.streamlabs.com',{query:{token:token.trim()},transports:['websocket'],forceNew:true,reconnection:true,reconnectionAttempts:Infinity,reconnectionDelay:1500,timeout:15000});streamlabs=socket;
 socket.on('connect',()=>{if(generation===fbGeneration)state('facebook','connected','Streamlabs connecté · en attente d’étoiles Facebook')});
 socket.on('disconnect',()=>{if(generation===fbGeneration)state('facebook','reconnecting','Streamlabs déconnecté · reconnexion en cours…')});
 socket.on('connect_error',()=>{if(generation===fbGeneration)state('facebook','error','Connexion Streamlabs impossible : vérifie le Socket API Token et Internet.')});
 socket.on('error',()=>{if(generation===fbGeneration)state('facebook','error','Streamlabs refuse la connexion. Vérifie le Socket API Token.')});
 socket.on('event',e=>{if(generation===fbGeneration)for(const gift of normalizeFacebook(e))publish(gift)});
}
function reply(res,code,body){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body))}
function authorizedOrigin(req){if(req.headers['sec-fetch-site']==='cross-site')return false;const origin=req.headers.origin;if(!origin)return true;try{return new URL(origin).origin===new URL('http://'+req.headers.host).origin}catch{return false}}
async function body(req){let text='';for await(const chunk of req){text+=chunk;if(text.length>16384)throw Error('Requête trop volumineuse')}return JSON.parse(text||'{}')}
const server=http.createServer(async(req,res)=>{
 if(!['localhost','127.0.0.1','[::1]'].some(h=>req.headers.host===h+':'+PORT)){reply(res,403,{error:'Accès local seulement'});return}
 const trustedRemote=bridgeAuth.cors(req,res);if(req.method==='OPTIONS'){res.writeHead(trustedRemote?204:403);res.end();return}
 const url=new URL(req.url,'http://localhost:'+PORT);
 // Allow top-level navigation to the public UI. API requests still require authorization.
 const opensPublicPage=req.method==='GET'&&url.pathname==='/'&&
  req.headers['sec-fetch-mode']==='navigate'&&req.headers['sec-fetch-dest']==='document';
 if(!opensPublicPage&&!bridgeAuth.authorized(req)){reply(res,403,{error:'Relie cette page à la passerelle locale.'});return}
 if(url.pathname==='/api/pair'){if(trustedRemote){reply(res,403,{error:'Ouvre la passerelle locale pour relier la régie.'});return}reply(res,200,{token:bridgeAuth.token});return}
 if(url.pathname==='/api/gta/status'){reply(res,200,gtaLive.status());return}
 if(url.pathname==='/api/status'){reply(res,200,{states,sequence:serial,bridgeId});return}
 if(url.pathname==='/api/events'&&req.method==='GET'){
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive'});res.write('retry: 1500\n\nevent: bridge\ndata: '+JSON.stringify({bridgeId})+'\n\nevent: status\ndata: '+JSON.stringify(states)+'\n\n');clients.add(res);
  const cursor=Number(req.headers['last-event-id']||url.searchParams.get('after')||0);
  for(const e of history)if(e.sequence>cursor)res.write(`id: ${e.sequence}\nevent: ${e.eventType||'gift'}\ndata: ${JSON.stringify(e)}\n\n`);
  const heartbeat=setInterval(()=>res.write(': heartbeat\n\n'),15000);req.on('close',()=>{clearInterval(heartbeat);clients.delete(res)});return;
 }
 if(url.pathname.startsWith('/api/')){
  if(req.method!=='POST'){reply(res,405,{error:'Méthode non autorisée'});return}
  if(!String(req.headers['content-type']).startsWith('application/json')){reply(res,415,{error:'JSON requis'});return}
  try{const data=await body(req);
   if(url.pathname==='/api/gta/test'){if(!gtaLive.status().active){reply(res,409,{error:'Active le mod dans GTA IV avant le test.'});return}const cents=Number(data.points??data.cents);if(!Number.isSafeInteger(cents)||cents<1||cents>100000){reply(res,400,{error:'Montant invalide'});return}const result=gtaLive.enqueue({id:'gta-test:'+require('node:crypto').randomUUID(),name:'Test régie',value:cents,unit:'points'},true);reply(res,200,{ok:true,kind:result.kind});return}
   if(url.pathname==='/api/tiktok/connect'){connectTikTok(data).catch(()=>state('tiktok','error','Connecteur TikTok indisponible.'));reply(res,202,{ok:true});return}
   if(url.pathname==='/api/tiktok/disconnect'){await stopTikTok();reply(res,200,{ok:true});return}
   if(url.pathname==='/api/facebook/connect'){connectFacebook(data.token);reply(res,202,{ok:true});return}
   if(url.pathname==='/api/facebook/disconnect'){stopFacebook();reply(res,200,{ok:true});return}
   if(url.pathname==='/api/test'){const platform=data.platform==='facebook'?'facebook':'tiktok';publish({id:'test:'+Date.now()+':'+Math.random(),platform,name:'Test connexion',giftName:platform==='facebook'?'Étoiles Facebook (TEST)':'Rose (TEST)',quantity:platform==='facebook'?100:1,value:platform==='facebook'?100:1,unit:platform==='facebook'?'stars':'coins',icon:platform==='facebook'?'⭐':'🌹',isTest:true});reply(res,200,{ok:true});return}
   reply(res,404,{error:'Route inconnue'});
  }catch{reply(res,400,{error:'Réglages invalides. Vérifie le pseudo ou la clé.'})}return;
 }
 if(req.method!=='GET'&&req.method!=='HEAD'){reply(res,405,{error:'Méthode non autorisée'});return}
 let relative;try{relative=decodeURIComponent(url.pathname)}catch{reply(res,400,{error:'Chemin invalide'});return}
 if(relative==='/'||relative==='/index.html')relative='/index.html';
 // Serve only public game files, never bridge source, dependencies, or account settings.
 if(!/^\/(?:index\.html|app\.js|style\.css|tracking-worker\.js|live-ui\.js|live-config\.js|assets\/[\w./-]+)$/.test(relative)||relative.includes('..')){reply(res,404,{error:'Introuvable'});return}
 const file=path.join(ROOT,relative),ext=path.extname(file),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.mp3':'audio/mpeg','.webp':'image/webp','.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png'}[ext]||'application/octet-stream';
 try{const stat=await fs.promises.stat(file);if(!stat.isFile())throw Error();res.writeHead(200,{'Content-Type':mime,'Content-Length':stat.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res)}catch{reply(res,404,{error:'Introuvable'})}
});
if(require.main===module)server.listen(PORT,'127.0.0.1',()=>console.log('LiveStream Metaverse prêt : http://localhost:'+PORT));
module.exports={server,normalizeTikTok,normalizeFacebook};
