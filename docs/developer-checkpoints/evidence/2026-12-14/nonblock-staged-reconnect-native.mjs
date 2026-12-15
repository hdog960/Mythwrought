import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {runInNewContext} from 'node:vm';
const root=resolve(process.argv[2]??'.');
const worker=await readFile(resolve(root,'sw-nonblock-stage.js'),'utf8');
const manifestName='nonblock-stage-assets.json';
const original=await readFile(resolve(root,manifestName),'utf8');
const manifest=JSON.parse(original),origin='http://127.0.0.1:4173/';
const old=manifest.version,inc=(v,n)=>v.replace(/v(\d+)$/,(_,d)=>'v'+(Number(d)+n));
const stageName='sw-nonblock-stage.js',prefix='mythwrought-nonblock-stage-shell-';
const next=inc(old,2),bad=inc(old,1),future=prefix+inc(old,3);
const badAsset='/src/nonblock/candidate-effects.mjs';
const versionedScript=v=>worker.replace(/const STAGE_PREVIOUS_VERSION='[^']+'/, "const STAGE_PREVIOUS_VERSION='"+old+"'")
 .replace("const STAGE_VERSION='"+old+"'", "const STAGE_VERSION='"+v+"'");
const repaired=versionedScript(next)+`
self.addEventListener('message',event=>{
  if(event.data==='verify-staged-recovery-controller')event.ports[0]?.postMessage(STAGE_VERSION);
});
`;
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const bodies=new Map(),maps=new Map(),phases=[];
const fetchSource=(phase,version,script,path)=>path==='/'+stageName?script:
 path==='/'+manifestName?(phase==='original'?original:JSON.stringify({version,assets:{...manifest.assets,'./sw-nonblock-stage.js':digest(script)}})+'\n'):
 (bodies.get(path)??readFile(resolve(root,path==='/'?'index.html':'.'+path)).then(raw=>{bodies.set(path,raw);return raw;}));
const cacheFor=name=>{
 const bank=maps.get(name)??new Map();
 maps.set(name,bank);
 return {match:async key=>bank.get(key)?.clone(),put:async(key,resp)=>bank.set(key,resp)};
};
const caches={open:async name=>cacheFor(name),keys:async()=>[...maps.keys()],delete:async name=>maps.delete(name)};
await cacheFor(future).put(new URL('__future-bank',origin).href,new Response('pending'));
const run=async (phase,version,bytes,badBody,expected=null)=>{
 const events={},counters={fetches:0,skips:0,claims:0,mutated:0};
 const self={location:{href:origin+stageName+'?nonblock-staging=1'},registration:{scope:origin},
  addEventListener:(type,fn)=>events[type]=fn,
  skipWaiting:async()=>{counters.skips++;},clients:{claim:async()=>{counters.claims++;}}};
 async function fetch(request){
   const url=new URL(request.url);
   assert.equal(url.searchParams.get('mw-cache-install'),prefix+version);
   assert.equal(request.cache,'reload');
   counters.fetches++;
   const body=await fetchSource(phase,version,bytes,url.pathname);
   if(badBody&&url.pathname===badAsset){counters.mutated++;return new Response(Buffer.concat([body,
     Buffer.from('\n/* deliberately mismatched staged publish bytes */\n')]));}
   return new Response(body);
 }
 runInNewContext(bytes,{self,caches,fetch,URL,Request,Headers,Response,Uint8Array, crypto:webcrypto,console});
 const invoke=(type)=>{
   let promise;
   events[type]({waitUntil(task){promise=task;}});
   return promise;
 };
 if(expected)await assert.rejects(invoke('install'),expected);
 else {await invoke('install'); await invoke('activate');}
 const keys=[...maps.keys()].sort();
 if (version===next) {
   const workerUrl=new URL(stageName,origin).href;
   const cached=await cacheFor(prefix+next).match(workerUrl);
   assert.equal(digest(Buffer.from(await cached.arrayBuffer())),digest(bytes));
   let controllerVersion;
   events.message({data:'verify-staged-recovery-controller',ports:[{postMessage(value){controllerVersion=value;}}]});
   assert.equal(controllerVersion,next);
   assert.equal(maps.get(prefix+next).size,Object.keys(manifest.assets).length+1);
 }
 phases.push({phase,version,...counters,banks:keys});
};
await run('original',old,worker,false);
await run('reused',old,worker+'\n/* another worker under the published version */\n',false,/version already has a verified bank/);
await run('broken',bad,versionedScript(bad),true,/Staged asset changed.*candidate-effects/);
await run('repaired',next,repaired,false);
assert.deepEqual([...maps.keys()].sort(),[prefix+old,prefix+next,future].sort());
console.log(JSON.stringify({version:old,manifestAssets:Object.keys(manifest.assets).length,uniqueDiskAssets:bodies.size,
 digests:{worker:digest(worker),manifest:digest(original)},phases},null,2));
