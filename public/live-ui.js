(() => {
 if(new URLSearchParams(location.search).has('preview')||new URLSearchParams(location.search).has('pair'))return;
 const bridge=window.LiveBridge||{ready:true,remote:false,url:p=>p,headers:()=>({})};
 const $=id=>document.getElementById(id);let source=null,pending=[],lastSequence=0,bridgeId=null;
 try{const saved=JSON.parse(localStorage.getItem('hoop-live-incoming-v1')||'null');if(saved){lastSequence=Number(saved.cursor)||0;bridgeId=saved.bridgeId||null;pending=Array.isArray(saved.pending)?saved.pending:[]}}catch{}
 function persist(){try{localStorage.setItem('hoop-live-incoming-v1',JSON.stringify({bridgeId,cursor:lastSequence,pending}))}catch{}}
 const status=(id,text)=>$(id).textContent=text;
 function badges(states){for(const [key,id] of [['tiktok','tiktokStatus'],['facebook','facebookStatus']])if(states[key]){status(id,states[key].message);$(id).dataset.state=states[key].status}const live=Object.values(states).some(s=>s.status==='connected');document.querySelector('.badge').textContent=live?'LIVE CONNECTÉ':'MODE TEST';}
 async function api(path,data={}){const response=await fetch(bridge.url('/api/'+path),{method:'POST',headers:{'Content-Type':'application/json',...bridge.headers()},body:JSON.stringify(data)});const result=await response.json();if(!response.ok)throw Error(result.error||'Connexion impossible');return result}
 async function connectBridge(){
  if(!bridge.ready){status('bridgeStatus','Démarre Lancer.bat, puis clique Relier la passerelle locale.');return}
  try{const response=await fetch(bridge.url('/api/status'),{cache:'no-store',headers:bridge.headers()});if(!response.ok)throw Error();const data=await response.json();if(data.bridgeId!==bridgeId){bridgeId=data.bridgeId;lastSequence=0;persist()}badges(data.states);source?.close();source=bridge.remote?new RemoteEvents('/api/events?after='+lastSequence):new EventSource('/api/events?after='+lastSequence);
   source.addEventListener('bridge',e=>{try{if(JSON.parse(e.data).bridgeId!==bridgeId){source.close();connectBridge()}}catch{}});
   source.addEventListener('status',e=>{try{badges(JSON.parse(e.data))}catch{}});
   source.addEventListener('gift',e=>{try{const item=JSON.parse(e.data);if(item.sequence<=lastSequence)return;lastSequence=item.sequence;pending.push(item);window.hoopNotifyLiveGift?.(item);persist();drain()}catch{}});
   source.addEventListener('comment',e=>{try{const item=JSON.parse(e.data);if(item.sequence<=lastSequence)return;lastSequence=item.sequence;drain();window.hoopReceiveLiveComment?.(item);persist()}catch{}});
   source.onerror=()=>status('bridgeStatus','Liaison au serveur interrompue · reconnexion automatique…');
   source.onopen=()=>status('bridgeStatus','Réception des événements prête.');
  }catch{status('bridgeStatus','Pour les vrais dons, relance le jeu avec Lancer.bat (serveur Node).')}
 }
 function drain(){
  if(!window.hoopReceiveLiveGift)return;
  while(pending.length&&window.hoopReceiveLiveGift(pending[0])){pending.shift();persist()}
  status('incomingStatus',pending.length?pending.length+' événement(s) en attente de place dans le jeu.':'Les prochains dons apparaîtront automatiquement.');
 }
 $('tiktokConnect').onclick=async()=>{try{status('tiktokStatus','Connexion…');await api('tiktok/connect',{username:$('tiktokName').value,method:$('tiktokMethod').value,signKey:$('signKey').value});$('signKey').value=''}catch(e){status('tiktokStatus',e.message)}};
 $('tiktokDisconnect').onclick=()=>api('tiktok/disconnect').catch(e=>status('tiktokStatus',e.message));
 $('facebookConnect').onclick=async()=>{const token=$('streamlabsToken').value;try{status('facebookStatus','Connexion…');await api('facebook/connect',{token})}catch(e){status('facebookStatus',e.message)}finally{$('streamlabsToken').value=''}};
 $('facebookDisconnect').onclick=()=>api('facebook/disconnect').catch(e=>status('facebookStatus',e.message));
 document.querySelectorAll('[data-live-test]').forEach(b=>b.onclick=()=>api('test',{platform:b.dataset.liveTest}).catch(e=>status('bridgeStatus',e.message)));
 function methodHelp(){const direct=$('tiktokMethod').value==='direct';$('signKeyLabel').hidden=!direct;$('tiktokHelp').textContent=direct?'Connexion directe au LIVE public. Laisser la clé Euler vide pour commencer ; TikFinity Desktop reste une alternative.':'Ouvre TikFinity Desktop et connecte-le à @'+$('tiktokName').value.replace(/^@/,'')+' en LIVE. Ensuite clique ici sur Connecter TikTok. Aucune clé Euler n’est nécessaire avec cette méthode.';} $('tiktokMethod').onchange=methodHelp;methodHelp();
 window.addEventListener('live-bridge-paired',connectBridge);queueMicrotask(connectBridge);
 setInterval(drain,300);window.addEventListener('beforeunload',()=>source?.close());
 class RemoteEvents{
  constructor(path){this.path=path;this.listeners=new Map();this.closed=false;this.pump()}
  addEventListener(type,fn){this.listeners.set(type,fn)}
  close(){this.closed=true;clearTimeout(this.retry);this.abort?.abort()}
  async pump(){try{this.abort=new AbortController();const r=await fetch(bridge.url(this.path),{headers:bridge.headers(),signal:this.abort.signal});if(!r.ok||!r.body)throw Error('Passerelle indisponible');this.onopen?.();const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='';while(!this.closed){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let index;while((index=buffer.indexOf('\n\n'))>=0){const raw=buffer.slice(0,index);buffer=buffer.slice(index+2);const type=/^event: (.+)$/m.exec(raw)?.[1],data=raw.split('\n').filter(l=>l.startsWith('data: ')).map(l=>l.slice(6)).join('\n');if(type&&!this.closed)this.listeners.get(type)?.({data})}}}catch{if(!this.closed)this.onerror?.()}finally{if(!this.closed)this.retry=setTimeout(()=>this.pump(),1500)}}
 }
 async function refreshGta(){if(!bridge.ready)return;try{const r=await fetch(bridge.url('/api/gta/status'),{cache:'no-store',headers:bridge.headers()});if(!r.ok)return;const s=await r.json();if($('gtaStatus'))$('gtaStatus').textContent=(s.active?'GTA LIVE ACTIF · ':s.online?'GTA connecté · désactivé · ':'')+s.message+' · '+s.pending+' effet(s) en attente.';}catch{}}
 document.querySelectorAll('[data-gta-test]').forEach(b=>b.onclick=async()=>{try{await api('gta/test',{points:Number(b.dataset.gtaTest)});$('gtaTestStatus').textContent='Effet de test envoyé à GTA.';}catch(e){$('gtaTestStatus').textContent=e.message;}});setInterval(refreshGta,3000);refreshGta();
})();
