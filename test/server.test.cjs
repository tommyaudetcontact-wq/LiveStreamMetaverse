const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const {server}=require('../server.cjs');
test('Hosted hub pairing, CORS, donation events and private server files',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const port=server.address().port;
 const request=(path,{method='GET',headers={},data}={})=>new Promise((resolve,reject)=>{const req=http.request({hostname:'127.0.0.1',port,path,method,headers:{host:'localhost:8765',...headers}},res=>{let body='';res.on('data',b=>body+=b);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}))});req.on('error',reject);if(data)req.write(JSON.stringify(data));req.end()});
 let stream;
 try{
  const origin='https://tommyaudetcontact-wq.github.io';
  assert.equal((await request('/api/status')).status,200);
  assert.equal((await request('/api/status',{headers:{origin}})).status,403);
  assert.equal((await request('/api/gta/status',{headers:{origin}})).status,403);
  assert.equal((await request('/api/gta/status')).status,200);
  assert.equal((await request('/integrations/gta4/src/GtaLiveChaos.cs')).status,404);
  const paired=await request('/api/pair'),token=JSON.parse(paired.body).token;assert.match(token,/^[a-f0-9]{64}$/);
  const headers={origin,'x-live-token':token};
  const hosted=await request('/api/status',{headers});assert.equal(hosted.status,200);assert.equal(hosted.headers['access-control-allow-origin'],origin);
  assert.equal((await request('/api/pair',{headers})).status,403);
  assert.equal((await request('/server.cjs')).status,404);
  assert.equal((await request('/api/status',{method:'OPTIONS',headers:{origin}})).status,204);
  assert.equal((await request('/api/test',{method:'POST',headers:{...headers,'content-type':'application/json'},data:{platform:'tiktok'}})).status,200);
  const event=await new Promise((resolve,reject)=>{stream=http.get({hostname:'127.0.0.1',port,path:'/api/events?after=0',headers:{host:'localhost:8765',...headers}},res=>{let text='';res.on('data',chunk=>{text+=chunk;if(text.includes('event: gift\n')){resolve(text);res.destroy()}})});stream.on('error',reject)});
  assert.match(event,/Rose \(TEST\)/);assert(!event.includes(token));
 }finally{stream?.destroy();server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
});
