import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createCafe} from '../server.mjs';
import {existsSync} from 'node:fs';
const packed=existsSync(new URL('../clients/fe.json',import.meta.url));
async function browser(t,extra={}){
  let now=1000;
  const app=await createCafe({env:extra,now:()=>now});
  await new Promise(r=>app.listen(0,'127.0.0.1',r));
  t.after(()=>app.close());
  const origin='http://127.0.0.1:'+app.address().port;
  const request=(route,token='',method='GET',body)=>fetch(origin+route,{method,headers:{origin,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body});
  const start=async()=>{const res=await request('/api/session','','POST','{}');assert.equal(res.status,201);return res.json()};
  return {request,start,advance:ms=>now+=ms};
}
test('Form packets cannot be requested as public files, with no visit or after expiry',async t=>{
 const {request,start,advance}=await browser(t,{DEMO_SESSION_SECONDS:'3'});
 const s=await start();
 for(const tool of ['fe','ws','sa']){
  assert.equal((await request('/clients/'+tool+'.json')).status,404);
  assert.equal((await request('/api/forms/'+tool)).status,401);
  assert.equal((await request('/api/forms/'+tool,s.token,'POST','{}')).status,405);
 }
 assert.equal((await request('/api/forms/other',s.token)).status,404);
 advance(3500);
 assert.equal((await request('/api/forms/fe',s.token)).status,401);
});
test('View and service switches prevent opening disabled forms',async t=>{
 const {request,start}=await browser(t,{DEMO_VIEWS:'site,inspection'});
 const s=await start();
 assert.equal((await request('/api/forms/fe',s.token)).status,404);
 assert.equal((await request('/api/forms/sa',s.token)).status,404);
 const closed=await browser(t,{DEMO_ENABLED:'false'});
 assert.equal((await closed.request('/api/forms/ws',s.token)).status,405);
});
test('Packaged forms use matching hashes, opaque sandbox and no outbound permission',{skip:!packed},async t=>{
 const {request,start}=await browser(t);
 const a=await start(),b=await start();
 assert.deepEqual(a.config.clients.sort(),['fe','sa','ws']);
 const parent=await request('/showcase/');
 const policy=parent.headers.get('content-security-policy');
 assert(!policy.includes("script-src 'unsafe-inline'")&&!policy.includes("'unsafe-eval'"));
 for(const k of a.config.clients){
  const r=await request('/api/forms/'+k,a.token);
  assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
  assert.equal(r.headers.get('content-encoding'),'gzip');
  const {html}=await r.json();
  const codes=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(codes.length,1);
  const hash="'sha256-"+createHash('sha256').update(codes[0][1]).digest('base64')+"'";
  assert(policy.includes(hash)&&html.includes('script-src '+hash));
  for(const rule of ['connect-src','form-action','object-src','base-uri','frame-src','worker-src'])assert(html.includes(rule+" 'none'"));
  assert(!/enginecore\.org|<script[^>]+src=|<iframe\s/i.test(html));
  assert(!html.includes(a.token)&&!html.includes(b.token));
  const second=await request('/api/forms/'+k,b.token);
  assert.equal((await second.json()).html===html,true);
 }
 const ui=await (await request('/showcase/forms.js')).text();
 assert(ui.includes("'sandbox','allow-scripts allow-forms allow-modals'"));
 assert(!ui.includes('allow-same-origin'));
 for(let n=3;n<18;n++)assert.equal((await request('/api/forms/ws',a.token)).status,200);
 assert.equal((await request('/api/forms/ws',a.token)).status,429);
 assert.equal((await request('/api/forms/ws',b.token)).status,200);
});
