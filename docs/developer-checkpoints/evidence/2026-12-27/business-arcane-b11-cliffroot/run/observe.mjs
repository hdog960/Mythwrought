import {readFileSync as read,writeFileSync as save,appendFileSync as append,existsSync}from'node:fs';
import {createHash}from'node:crypto';
import {setTimeout as delay}from'node:timers/promises';
const run=process.argv[2],dir=run+'/profile',shots=run+'-pictures/',file=dir+'/DevToolsActivePort',trace=shots+'observed.jsonl';
const pre=read(process.argv[3],'utf8').split('\n').find(l=>l.startsWith('{')&&l.includes('"workerId"'));
const {workerId:worker,scope,station,counter,front}=JSON.parse(pre);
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
 const expression=`(()=>{const g=window.__mythwroughtTest;if(!g||!location.search.includes('alpha-preview'))return;const q=g.prestigeQualificationEcologyStatus?.();if(!q?.active)return;const w=g.ordinaryVillageWorkday('shopkeeper',${JSON.stringify(scope.site)}),player=g.m5ObservedPose(),mob=g.mobStatus();return{now:performance.now(),visibility:document.visibilityState,focused:document.hasFocus(),q,pending:mob===null,authority:mob?.healthAuthority,health:mob?.health,elapsed:mob?.elapsed,player,w,dialog:document.querySelector('dialog.stock-commerce-dialog[open]')?.innerText?.slice(0,550),status:document.querySelector('#status')?.textContent};})()`;
 while(ws.readyState===1){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,silent:true});const v=r?.result?.value;
  if(v?.q?.active)addHealth(v,label);
  if(!v?.w||v.w.id!==worker||v.pending||!Number.isFinite(v.elapsed)){await delay(225);continue;}
  const rec={label,observedAt:Date.now(),...v};let name;
  const at=v.w.actor?.position,dist=at?Math.hypot(at[0]-station[0],at[2]-station[2]):Infinity;
  if(v.visibility==='visible'&&v.focused&&v.health===100){
    if(label==='warm'&&v.status==='World edits verified and saved')name='settings-save';
    else if(v.dialog?.includes('Trade confirmed.'))name='confirmed-trade';
    else if(v.dialog?.includes('confirm to trade.'))name='offer';
    else if(!v.dialog&&v.w.completedCycles>=1&&dist<.21&&v.w.actor.grounded&&Math.hypot(v.player.x-counter[0]-.5,v.player.z-counter[2]-.5)<.24)name=label+(label==='warm'&&v.w.completedCycles>=2?'-refill':'-worker');
    else if(!v.dialog&&v.player.onGround&&label==='warm'&&v.player.z>front.at[2]+8&&v.player.z<counter[2]-1)name='entry';
    else if(!v.dialog&&v.player.onGround&&label==='cold'&&v.w.restored&&dist<.26&&v.w.actor?.grounded)name='cold-interior';
  }
  if(name&&!seen.has(name)){
    const cap=await send('Page.captureScreenshot',{format:'png',fromSurface:true});
    if(cap?.data){const b=Buffer.from(cap.data,'base64');rec.image=name+'.png';save(shots+rec.image,b);rec.sha256=createHash('sha256').update(b).digest('hex');seen.add(name);console.log(label,rec.image,v.w.intent,v.w.completedCycles)}
  }
  append(trace,JSON.stringify(rec)+'\n');
  await delay(v.dialog||v.w.completedCycles>=2?175:550);
 }
};
for(const end=Date.now()+900000;Date.now()<end&&!existsSync(run+'/report.json');){
 try{if(existsSync(file))await observe();}catch{}
 await delay(350);
}
