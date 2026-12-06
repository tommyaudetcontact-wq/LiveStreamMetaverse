(()=>{
 const remote=!['localhost','127.0.0.1','[::1]'].includes(location.hostname),base=remote?'http://localhost:8765':location.origin,key='metaverse-bridge-key';let popup=null;
 const getKey=()=>{try{return sessionStorage.getItem(key)||''}catch{return ''}};
 window.LiveBridge={remote,get ready(){return !remote||!!getKey()},url:p=>base+p,headers:()=>remote?{'X-Live-Token':getKey()}:{} };
 const button=document.getElementById('pairBridge');if(button){button.hidden=!remote;button.onclick=()=>{popup=window.open(base+'/?pair=1','metaverse-pair','width=650,height=500');if(!popup)document.getElementById('bridgeStatus').textContent='Autorise la fenêtre pour relier la passerelle locale.'}};
 window.addEventListener('message',e=>{if(e.origin!==base||e.source!==popup||e.data?.type!=='metaverse:paired'||!/^[a-f0-9]{64}$/.test(e.data.token||''))return;sessionStorage.setItem(key,e.data.token);window.dispatchEvent(new Event('live-bridge-paired'))});
 if(!remote&&new URLSearchParams(location.search).has('pair')){fetch('/api/pair').then(r=>{if(!r.ok)throw Error();return r.json()}).then(({token})=>{if(!window.opener)return;window.opener.postMessage({type:'metaverse:paired',token},'https://tommyaudetcontact-wq.github.io');document.getElementById('bridgeStatus').textContent='Régie reliée. Tu peux fermer cette fenêtre.';window.close()}).catch(()=>{document.getElementById('bridgeStatus').textContent='Impossible de relier la passerelle.'})}
})();
