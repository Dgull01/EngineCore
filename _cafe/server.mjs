import http from 'node:http';
import {gzipSync} from 'node:zlib';
import {createHash, randomBytes} from 'node:crypto';
import {readdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const publicDir = fileURLToPath(new URL('./public/', import.meta.url));
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.pdf':'application/pdf','.woff2':'font/woff2'};
const allViews = ['site','inspection','system-builder','finding','evidence','quote','package','history','drawing','lighting','extinguishers','studio','submittal','academy','odek'];
const fields = {finding:'finding',inspection:'inspection',systemBuilder:'system-builder',lighting:'lighting',annotation:'evidence',annotationX:'evidence',annotationY:'evidence',evidenceNote:'evidence',quoteOption:'quote',laborHours:'quote',academyAnswer:'academy',studio:'studio',feEntries:'extinguishers'};
const blockedKeys = new Set(['__proto__','constructor','prototype']);
const failure = (code,message) => Object.assign(new Error(message),{code});
const jsonObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const size = value => Buffer.byteLength(JSON.stringify(value));

function boundedTree(value,depth=0) {
  if (typeof value === 'string') return value.length <= 1800 && !/[\u0000-\u0008]/.test(value);
  if (typeof value === 'number') return Number.isFinite(value) && Math.abs(value) <= 1_000_000;
  if (typeof value === 'boolean' || value === null) return true;
  if (depth >= 4 || typeof value !== 'object') return false;
  return Object.keys(value).length <= 32 && Object.entries(value).every(([k,v]) =>
    /^[\w.-]{1,60}$/.test(k) && !blockedKeys.has(k) && boundedTree(v,depth+1));
}
function validField(k,v) {
  if (k === 'systemBuilder') return validSystemBuilder(v);
  if (k === 'annotation') return ['arrow','highlight','dimension'].includes(v);
  if (k === 'quoteOption') return ['review','survey'].includes(v);
  if (k === 'laborHours') return typeof v === 'number' && v >= .25 && v <= 8 && Number.isInteger(v*4);
  if (['annotationX','annotationY'].includes(k)) return typeof v === 'number' && v>=0 && v<=100;
  if (k === 'evidenceNote') return typeof v === 'string' && v.length <= 400;
  if (k === 'academyAnswer') return ['register','memory','address'].includes(v);
  if (k === 'feEntries') return Array.isArray(v) && v.length>=3 && v.length<=4 && v.every((row,i)=>
    jsonObject(row) && Object.keys(row).every(key=>['number','type','location','observed','followup','inspected'].includes(key)) && row.number===i+1 && ['ABC 5#','WET CHEM 6L','ABC 10#','CO2 5#'].includes(row.type) && ['front','kitchen','rear','counter'].includes(row.location) && typeof row.inspected==='boolean' && [row.observed,row.followup].every(s=>typeof s==='string' && s.length<=240));
  if (!jsonObject(v) || !boundedTree(v)) return false;
  if (k === 'studio') return Object.keys(v).length===3 && Number.isInteger(v.fryer) && v.fryer>=60 && v.fryer<=100 && Number.isInteger(v.run) && v.run>=12 && v.run<=96 && ['iso','flat'].includes(v.view);
  if (k === 'lighting') return Object.keys(v).length===1 && Array.isArray(v.fixtures) && v.fixtures.length>=3 && v.fixtures.length<=8 && v.fixtures.every((f,i)=>
    jsonObject(f) && f.tag==='L'+(i+1) && Object.entries(f).every(([key,val])=>['tag','fixtureType','location','make','inspectionType','visualResult','functionResult','durationResult','durationSeconds','measurementMethod','deficiency'].includes(key) && typeof val==='string' && val.length<=300));
  if (k === 'inspection') return v.saved===true && Object.keys(v).length===2 && jsonObject(v.answers) && Object.entries(v.answers).every(([key,val])=>['approved-layout','changes-since-service','nozzle-position','appliance-lineup'].includes(key) && ['Pass','Deficient','N/A','Not Tested'].includes(val));
  if (k === 'finding') return typeof v.observedCondition==='string' && Boolean(v.observedCondition.trim()) && Object.entries(v).every(([key,val])=> key==='photo' ? typeof val==='boolean' : ['observedCondition','measurement','component','location','classification','correctiveAction','status'].includes(key) && typeof val==='string');
  return false;
}

function validSystemBuilder(layout) {
  if (!jsonObject(layout) || Object.keys(layout).length!==1 || !Array.isArray(layout.devices) || layout.devices.length>16) return false;
  const ids=new Set();
  return layout.devices.every(device=>{
    if (!jsonObject(device) || Object.keys(device).some(key=>!['id','kind','preset','x','notes','marking','protects'].includes(key))) return false;
    const {id,kind,preset,x,notes,marking,protects}=device;
    if (typeof id!=='string' || !/^[A-Za-z0-9-]{1,48}$/.test(id) || ids.has(id)) return false;
    ids.add(id);
    const validPreset=kind==='nozzle'?['straight-down','duct-up','plenum-right','plenum-left'].includes(preset):['link','firestat'].includes(kind) && preset==='';
    if (marking!==undefined && (kind!=='nozzle' || typeof marking!=='string' || marking.length>32 || !boundedTree(marking))) return false;
    if (protects!==undefined && (kind!=='nozzle' || preset!=='straight-down' || !['','G-1','F-1'].includes(protects))) return false;
    return validPreset && (x===null || (Number.isInteger(x) && x>=0 && x<=120)) && typeof notes==='string' && notes.length<=160 && boundedTree(notes);
  });
}
function numberSetting(env,key,defaultValue,min,max) {
  const n=Number(env[key] ?? defaultValue);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error('Invalid setting '+key);
  return n;
}
async function loadAssets(dir,base='') {
  const assets=new Map();
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const url=base+'/'+entry.name, file=path.join(dir,entry.name);
    if (entry.isDirectory()) {
      if (url==='/showcase/extinguishers')continue;
      for (const [key,value] of await loadAssets(file,url)) assets.set(key,value);
    } else if (entry.isFile() && types[path.extname(file)]) {
      const bytes=await readFile(file);
      assets.set(url,{bytes,type:types[path.extname(file)],etag:'"'+createHash('sha256').update(bytes).digest('hex')+'"'});
    }
  }
  return assets;
}
async function body(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw failure(415,'Use a JSON request.');
  const chunks=[]; let length=0;
  for await (const chunk of req) {
    length+=chunk.length;
    if (length>16384) throw failure(413,'This demo entry is too large.');
    chunks.push(chunk);
  }
  try {return JSON.parse(Buffer.concat(chunks).toString());}
  catch {throw failure(400,'Enter a valid demo record.');}
}

// Only the release image has these reviewed browser bundles. They are outside
// public/, include no runtime services and require a current demonstration token.
const fieldViews={fe:['extinguishers','lighting'],sa:['inspection','system-builder'],ws:['site']};
async function loadFieldClients(views) {
  const forms=new Map();
  for (const [name,required] of Object.entries(fieldViews)) {
    if (!required.every(v=>views.includes(v))) continue;
    const bytes=await readFile(new URL('./clients/'+name+'.json',import.meta.url)).catch(error=>{
      if(error.code==='ENOENT')return null;
      throw error;
    });
    if(!bytes)continue;
    const {html}=JSON.parse(bytes);
    const script=html.match(/<script>([\s\S]*?)<\/script>/);
    if (!script || bytes.length>5_000_000)throw Error('Invalid field client.');
    const hash="'sha256-"+createHash('sha256').update(script[1]).digest('base64')+"'";
    if(!html.includes('script-src '+hash)||!html.includes("connect-src 'none'"))throw Error('Missing client isolation.');
    forms.set(name,{bytes,gzip:gzipSync(bytes,{level:8}),hash});
  }
  return forms;
}

export async function createCafe({env=process.env,now=Date.now}={}) {
  const assets=await loadAssets(publicDir);
  const enabled=env.DEMO_ENABLED !== 'false';
  const views=(env.DEMO_VIEWS||allViews.join(',')).split(',').map(v=>v.trim()).filter(v=>allViews.includes(v));
  if (!views.includes('site')) throw Error('The site is the entry point and must be enabled.');
  const forms=await loadFieldClients(views);
  if (env.RAILWAY_PUBLIC_DOMAIN && Object.entries(fieldViews).some(([key,required])=>required.every(view=>views.includes(view))&&!forms.has(key))) {
    throw Error('Release image lacks a required practice client.');
  }
  const hashes=Array.from(forms.values(),f=>f.hash).join(' ');
  const shell=assets.get('/showcase/index.html');
  if(shell) shell.etag='"'+createHash('sha256').update(shell.bytes).update(hashes).digest('hex')+'"';
  const config={views,guided:env.DEMO_GUIDED!=='false',seedVersion:forms.size?'cafe-2':'cafe-1',aiQueries:0,clients:[...forms.keys()]};
  const ttl=numberSetting(env,'DEMO_SESSION_SECONDS',1800,2,7200)*1000;
  const maxSessions=numberSetting(env,'DEMO_MAX_SESSIONS',256,1,1500);
  const createLimit=numberSetting(env,'DEMO_STARTS_PER_10_MIN',24,1,100);
  const mutationLimit=numberSetting(env,'DEMO_WRITES_PER_MIN',40,1,120);
  const readsPerMinute=numberSetting(env,'DEMO_READS_PER_MIN',30,1,120);
  const hourBytes=numberSetting(env,'DEMO_STATIC_MIB_PER_HOUR',128,1,2048)*1048576;
  let downloads={start:now(),bytes:0};
  let traffic={start:now(),count:0};
  const sessions=new Map(), clients=new Map(), salt=randomBytes(32);
  const counts={started:0,saved:0,resets:0,expired:0,limited:0,errors:0};
  function sweep(t) {
    for (const [key,s] of sessions) if (s.expires<=t) {sessions.delete(key);counts.expired++;}
    for (const [key,entry] of clients) if (entry.until<=t) clients.delete(key);
  }
  function limit() {counts.limited++;throw failure(429,'The demonstration is busy. Please try again in a minute.');}
  function chargeBytes(bytes) {
    if (now()-downloads.start>=3600000) downloads={start:now(),bytes:0};
    if (downloads.bytes+bytes>hourBytes) limit();
    downloads.bytes+=bytes;
  }
  function startAllowed(req,t) {
    const address=(env.RAILWAY_ENVIRONMENT_ID && req.headers['x-real-ip']) || req.socket.remoteAddress || 'local';
    const key=createHash('sha256').update(salt).update(String(address)).digest('base64url');
    let bucket=clients.get(key);
    if (!bucket || bucket.until<=t) {
      if (!bucket && clients.size>=4096) limit();
      bucket={until:t+600000,starts:0};clients.set(key,bucket);
    }
    if (bucket.starts>=createLimit || sessions.size>=maxSessions) limit();
    bucket.starts++;
  }
  function sessionFor(req) {
    const key=req.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
    const s=key && sessions.get(key);
    if (!s || s.expires<=now()) throw failure(401,'Your demo session has ended. Start a fresh visit.');
    return s;
  }
  const send=(res,code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  const summarize=s=>({state:s.state,revision:s.revision,expiresAt:s.expires,remainingMs:Math.max(0,s.expires-now()),config});
  const server=http.createServer({requestTimeout:10000,headersTimeout:8000,maxHeaderSize:8192},async(req,res)=>{
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()');
    res.setHeader('Content-Security-Policy',`default-src 'none'; script-src 'self' ${hashes}; frame-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'`);
    try {
      const route=new URL(req.url,'http://cafe.invalid').pathname;
      if (route==='/health' && req.method==='GET') return send(res,200,{status:'ok',release:config.seedVersion});
      if(now()-traffic.start>=60000) traffic={start:now(),count:0};
      if(++traffic.count>6000) limit();
      if (route.startsWith('/api/forms/')) {
        if (!enabled || req.method!=='GET') throw failure(405,'This demo action is unavailable.');
        const session=sessionFor(req);
        const file=forms.get(route.slice('/api/forms/'.length));
        if(!file)throw failure(404,'This tool is unavailable.');
        if((session.formReads=(session.formReads||0)+1)>18)limit();
        const compressed=/\bgzip\b(?!\s*;\s*q=0(?:\.0*)?\b)/i.test(req.headers['accept-encoding']||'');
        const bytes=compressed?file.gzip:file.bytes;
        chargeBytes(bytes.length);
        res.setHeader('Content-Type','application/json; charset=utf-8');
        res.setHeader('Cache-Control','private, no-store');
        res.setHeader('Vary','Authorization, Accept-Encoding');
        if(compressed)res.setHeader('Content-Encoding','gzip');
        res.setHeader('Content-Length',bytes.length);
        return res.end(bytes);
      }
      if (route==='/api/session' || route==='/api/reset') {
        if (!enabled) throw failure(503,'The Café is closed for a demo update. Please visit again soon.');
        const t=now();
        if (req.method==='GET' && route==='/api/session') {
          const s=sessionFor(req);
          if (t-s.readWindow>=60000) {s.readWindow=t;s.reads=0;}
          if (++s.reads>readsPerMinute) limit();
          const snapshot=summarize(s);chargeBytes(size(snapshot));return send(res,200,snapshot);
        }
        if (!['POST','PATCH'].includes(req.method)) throw failure(405,'Unsupported demo action.');
        const origin=env.DEMO_ORIGIN || (env.RAILWAY_PUBLIC_DOMAIN?'https://'+env.RAILWAY_PUBLIC_DOMAIN:'http://'+req.headers.host);
        if (req.headers.origin!==origin) throw failure(403,'Open the demo to make this change.');
        const data=await body(req);
        if (!jsonObject(data)) throw failure(400,'Enter a valid demo record.');
        if (route==='/api/session' && req.method==='POST') {
          if (Object.keys(data).length) throw failure(422,'Start with the Café seed.');
          sweep(t);startAllowed(req,t);
          const token=randomBytes(32).toString('base64url');
          const s={expires:t+ttl,state:{},revision:0,window:t,writes:0,readWindow:t,reads:0};
          chargeBytes(size({token,...summarize(s)}));
          sessions.set(token,s);counts.started++;return send(res,201,{token,...summarize(s)});
        }
        const s=sessionFor(req);
        if (t-s.window>=60000) {s.window=t;s.writes=0;}
        if (++s.writes>mutationLimit) limit();
        if (data.revision!==s.revision) throw failure(409,'This draft has changed. Reopen the current step.');
        if (route==='/api/reset' && req.method==='POST') {
          chargeBytes(size(summarize({...s,state:{}}))+8);
          s.state={};s.revision++;counts.resets++;return send(res,200,summarize(s));
        }
        const patch=data.patch;
        if (route!=='/api/session' || req.method!=='PATCH') throw failure(405,'Unsupported demo action.');
        if (!jsonObject(patch) || !Object.keys(patch).length || !Object.entries(patch).every(([k,v])=>Object.hasOwn(fields,k) && views.includes(fields[k]) && validField(k,v))) throw failure(422,'Use the fields available in this demonstration.');
        const next={...s.state,...patch};
        if (size(next)>24576) throw failure(413,'This demo draft has reached its size limit.');
        chargeBytes(size(summarize({...s,state:next}))+8);
        s.state=next;s.revision++;counts.saved++;return send(res,200,summarize(s));
      }
      if (!['GET','HEAD'].includes(req.method)) throw failure(405,'This action is unavailable.');
      const url=route==='/' || route==='/showcase' || route==='/showcase/'?'/showcase/index.html':route;
      const file=assets.get(url);
      if (!file) throw failure(404,'This demo resource is unavailable.');
      res.setHeader('Content-Type',file.type);res.setHeader('ETag',file.etag);
      res.setHeader('Cache-Control','public, max-age=0, must-revalidate');
      if (req.headers['if-none-match']===file.etag) {res.writeHead(304);return res.end();}
      if (req.method==='GET') chargeBytes(file.bytes.length);
      res.setHeader('Content-Length',file.bytes.length);res.end(req.method==='HEAD'?undefined:file.bytes);
    } catch (error) {
      const status=Number.isInteger(error.code)?error.code:500;
      if (status>=500) counts.errors++;
      if (status===429) res.setHeader('Retry-After','60');
      if (!res.headersSent) send(res,status,status===500?{error:'The demo could not complete this action.'}:{error:error.message});
      else res.end();
    }
  });
  const cleanup=setInterval(()=>{
    sweep(now());
    if (Object.values(counts).some(v=>v>0)) {
      console.log(JSON.stringify({event:'cafe_usage',active:sessions.size,...counts}));
      for (const k of Object.keys(counts)) counts[k]=0;
    }
  },60000).unref();
  server.on('close',()=>clearInterval(cleanup));
  server.maxConnections=128;
  return server;
}
if (import.meta.url===pathToFileURL(process.argv[1] || '').href) {
  const server=await createCafe();
  server.listen(Number(process.env.PORT||8080),'0.0.0.0');
}
