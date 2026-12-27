import {readFileSync as read,writeFileSync as save,appendFileSync as append,existsSync}from'node:fs';
import {createHash}from'node:crypto';
import {setTimeout as delay}from'node:timers/promises';
const run=process.argv[2],dir=run+'/profile',shots=run+'-pictures/',file=dir+'/DevToolsActivePort',trace=shots+'observed.jsonl';
const pre=read(process.argv[3],'utf8').split('\n').find(l=>l.startsWith('{')&&l.includes('"workerId"'));
const {workerId:worker,scope,station,counter,front}=JSON.parse(pre);
const {S,W,C,M}=process.env,tag=run.split('/').at(-2),key=tag==='c0'?'cliffroot':'mossvial';
const {storefrontRows}=await import(S+'/tools/civilization/reviewed-general-store.mjs'),{generalStoreSources}=await import(S+'/src/civilization/original-general-store.mjs'),{visualFrameHandoff}=await import(S+'/tests/helpers/civ-prestige-visual-handoff.mjs');
const {shopWarmFrameReady}=await import(S+'/tools/civilization/shop-warm-exterior-plan.mjs');
const config=JSON.parse(read(W+'/'+tag+'/verified-preflight.json')).preflight;
const bp=JSON.parse(read((tag==='c0'?C:M)+'/sources/'+key+'/original-source.json'));
const rows=storefrontRows(generalStoreSources.find(q=>q.key===key),bp).map(({x,y,z})=>({at:config.plot.origin.map((a,i)=>a+[x,y,z][i])}));
const target=station.slice();target[1]+=1.4;
const addHealth=(v,label)=>append(shots+'health.jsonl',JSON.stringify({label,observedAt:Date.now(),q:v.q,authority:v.authority??null,health:v.health??null,elapsed:v.elapsed??null,pending:v.pending,focused:v.focused,visibility:v.visibility,now:v.now})+'\n');
let active,phase=0,seen=new Set();
const observe=async()=>{
 const port=Number(read(file,'utf8').split('\n')[0]);if(!(port>0&&port<=65535))return;
 const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(1200)})).json();
 const tab=targets.find(t=>t.type==='page'&&/^http:\/\/127\.0\.0\.1:\d+\/\?alpha-preview$/.test(t.url));
 if(!tab||!tab.webSocketDebuggerUrl.startsWith('ws://127.0.0.1:'+port+'/'))return;
 const ws=new WebSocket(tab.webSocketDebuggerUrl);const waits=new Map();let i=0;
 ws.onmessage=({data})=>{const m=JSON.parse(data);waits.get(m.id)?.(m.result);waits.delete(m.id)};
 ws.onclose=()=>{for(const f of waits.values())f(null);};
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 const send=(method,params)=>new Promise(resolve=>{if(ws.readyState!==1)return resolve(null);waits.set(++i,resolve);ws.send(JSON.stringify({id:i,method,params}))});
 if(tab.id!==active){active=tab.id;phase++;console.log('Observing',phase,tab.url)}
 const label=phase===1?'warm':'cold';
 const expression=`(()=>{const g=window.__mythwroughtTest,frame=g?.civVisualWitnessFrame?.();if(!frame)return;const w=g.ordinaryVillageWorkday('shopkeeper',${JSON.stringify(scope.site)}),mob=g.mobStatus();if(!w?.actor?.grounded||w.id!==${JSON.stringify(worker)}||w.intent!=='staff-sales-counter'||mob?.healthAuthority!=='canonical'||mob.health!==100)return;return {w,frame,health:mob.health,authority:mob.healthAuthority,faults:g.gpuUploadFaults(),pack5Pending:Number(document.getElementById('scene').dataset.pack5PendingPages),now:performance.now()};})()`;
 while(ws.readyState===1){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,silent:true});const v=r?.result?.value;
  if(v){
   const name=v.w.restored?'cold':'warm';
   if(!seen.has(name))seen.add(name);
   const list=observations[name];
   const view=visualFrameHandoff(rows,v.frame,{target});
   if(!shopWarmFrameReady(view,'complete-union')||v.faults.length||v.pack5Pending){await delay(350);continue;}
   if(list.length<6 && list.at(-1)?.frame.frame!==v.frame.frame){list.push(v);save(shots+'indoor-drawn-'+name+'.json',JSON.stringify(list)+'\n');console.log(name,v.frame.frame,v.w.completedCycles,v.health)}
   if(list.length>=6 && name==='cold'){ws.close();return;}
  }
  await delay(v?350:900);
 }
};
const observations={warm:[],cold:[]};
for(const end=Date.now()+900000;Date.now()<end&&!existsSync(run+'/report.json');){
 try{if(existsSync(file))await observe();}catch{}
 await delay(350);
}
