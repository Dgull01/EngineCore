import test from 'node:test';
import assert from 'node:assert/strict';
import {createCafe} from '../server.mjs';
async function harness(t,env={}) {
  let clock=0;
  const server=await createCafe({env,now:()=>clock});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());
  const origin='http://127.0.0.1:'+server.address().port;
  const req=async(method,path,data,token,headers={})=>fetch(origin+path,{method,headers:{origin,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{}),...headers},body:data===undefined?undefined:JSON.stringify(data)});
  const start=async()=>{const res=await req('POST','/api/session',{});assert.equal(res.status,201);return res.json();};
  return {req,start,advance:ms=>clock+=ms};
}
test('Each visitor starts at the Café seed, saves with its own token and can reset only its own draft',async t=>{
  const {req,start}=await harness(t);
  const a=await start(),b=await start();
  assert.notEqual(a.token,b.token);assert.deepEqual(a.state,{});assert.equal(a.config.aiQueries,0);
  const write={revision:0,patch:{evidenceNote:'Fictional equipment record'}};
  assert.equal((await req('PATCH','/api/session',write,a.token)).status,200);
  assert.deepEqual((await (await req('GET','/api/session',undefined,b.token)).json()).state,{});
  assert.equal((await req('PATCH','/api/session',write,a.token)).status,409);
  assert.equal((await req('POST','/api/reset',{revision:0},b.token)).status,200);
  const saved=await (await req('GET','/api/session',undefined,a.token)).json();assert.equal(saved.state.evidenceNote,write.patch.evidenceNote);
  assert.deepEqual((await (await req('POST','/api/reset',{revision:1},a.token)).json()).state,{});
});
test('Session service enforces origin, credentials, scope, expiry, shapes and byte limits',async t=>{
  const {req,start,advance}=await harness(t,{DEMO_SESSION_SECONDS:'2'});
  const a=await start();
  assert.equal((await req('GET','/api/session')).status,401);
  assert.equal((await req('POST','/api/session',{},undefined,{origin:'https://other.example.invalid'})).status,403);
  for (const patch of [{companyId:'fictional'},{contactCustomer:true},{laborHours:9000},{lighting:{fixtures:Array(9).fill({})}},{inspection:{answers:{other:'Pass'},saved:true}}]) {
    assert.equal((await req('PATCH','/api/session',{revision:0,patch},a.token)).status,422);
  }
  assert.equal((await req('PATCH','/api/session',{revision:0,patch:{evidenceNote:'z'.repeat(17000)}},a.token)).status,413);
  advance(2001);assert.equal((await req('GET','/api/session',undefined,a.token)).status,401);
  const b=await start();assert.deepEqual(b.state,{});
});
test('Per-client starts, session writes and global concurrent sessions have hard ceilings',async t=>{
  const h=await harness(t,{DEMO_STARTS_PER_10_MIN:'1',DEMO_WRITES_PER_MIN:'1'});const a=await h.start();
  assert.equal((await h.req('POST','/api/session',{})).status,429);
  assert.equal((await h.req('PATCH','/api/session',{revision:0,patch:{laborHours:1}},a.token)).status,200);
  assert.equal((await h.req('PATCH','/api/session',{revision:1,patch:{laborHours:2}},a.token)).status,429);
  h.advance(61000);assert.equal((await h.req('PATCH','/api/session',{revision:1,patch:{laborHours:2}},a.token)).status,200);
  const cap=await harness(t,{DEMO_MAX_SESSIONS:'1'});await cap.start();assert.equal((await cap.req('POST','/api/session',{})).status,429);
});
test('Only selected tools can write; disabled demo and absent operational capabilities',async t=>{
  const off=await harness(t,{DEMO_ENABLED:'false'});assert.equal((await off.req('POST','/api/session',{})).status,503);
  const h=await harness(t,{DEMO_GUIDED:'false',DEMO_VIEWS:'site,inspection'});const s=await h.start();assert.equal(s.config.guided,false);
  assert.deepEqual(s.config.views,['site','inspection']);
  assert.equal((await h.req('PATCH','/api/session',{revision:0,patch:{evidenceNote:'demo'}},s.token)).status,422);
  for(const route of ['/api/companies','/api/customers','/api/pricing','/api/notifications','/api/work-orders','/api/authorizations','/api/odek/files','/api/billing','/api/admin','/api/ai']) assert.equal((await h.req('GET',route,undefined,s.token)).status,404);
  const html=await h.req('GET','/showcase/');assert.equal(html.status,200);assert.match(html.headers.get('content-security-policy'),/connect-src 'self'/);
  assert.equal(html.headers.get('referrer-policy'),'no-referrer');assert.equal(html.headers.get('permissions-policy').includes('microphone=()'),true);
});
test('Static hourly delivery allowance bounds egress and recovers in the next window',async t=>{
  const h=await harness(t,{DEMO_STATIC_MIB_PER_HOUR:'1'});
  let response;
  for (let i=0;i<30;i++) {response=await h.req('GET','/showcase/site/kitchen.webp');await response.arrayBuffer();if(response.status===429)break;}
  assert.equal(response.status,429);h.advance(3600001);assert.equal((await h.req('GET','/showcase/site/kitchen.webp')).status,200);
});
test('Full session reads are rate-limited and share the delivery allowance',async t=>{
  const h=await harness(t,{DEMO_READS_PER_MIN:'1'}),s=await h.start();
  assert.equal((await h.req('GET','/api/session',undefined,s.token)).status,200);
  assert.equal((await h.req('GET','/api/session',undefined,s.token)).status,429);
  h.advance(60001);assert.equal((await h.req('GET','/api/session',undefined,s.token)).status,200);
});

test('System Builder preserves a bounded list of placed and unplaced devices in the inspection visit',async t=>{
  const h=await harness(t),a=await h.start(),b=await h.start();
  const nozzle={id:'cafe-nozzle-1',kind:'nozzle',preset:'straight-down',x:40,notes:'Café schematic',marking:'Café sample',protects:'F-1'};
  const link={id:'cafe-link-1',kind:'link',preset:'',x:null,notes:''};
  const save=(devices,revision=0)=>h.req('PATCH','/api/session',{revision,patch:{systemBuilder:{devices}}},a.token);
  assert(a.config.views.includes('system-builder'));
  for (const devices of [[nozzle,nozzle],[{...nozzle,x:121}],[{...link,preset:'duct-up'}],
    [{...nozzle,notes:'a'.repeat(161)}],[{...nozzle,marking:'X'.repeat(33)}],[{...link,marking:'X'}],
    [{...nozzle,protects:'G-2'}],[{...nozzle,preset:'plenum-left'}],[{...link,extra:true}],Array.from({length:17},(_,i)=>({...link,id:'d-'+i}))]) {
    assert.equal((await save(devices)).status,422);
  }
  const saved=await save([nozzle,link]);assert.equal(saved.status,200);
  assert.deepEqual((await saved.json()).state.systemBuilder.devices,[nozzle,link]);
  assert.deepEqual((await (await h.req('GET','/api/session',undefined,b.token)).json()).state,{});
  assert.equal((await save([],1)).status,200);
  assert.deepEqual((await (await h.req('POST','/api/reset',{revision:2},a.token)).json()).state,{});
  const noBuilder=await harness(t,{DEMO_VIEWS:'site,inspection'}),s=await noBuilder.start();
  assert.equal((await noBuilder.req('PATCH','/api/session',{revision:0,patch:{systemBuilder:{devices:[nozzle]}}},s.token)).status,422);
});
