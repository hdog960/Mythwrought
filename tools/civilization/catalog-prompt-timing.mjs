// Owner-side timing custody only. Neither this clock nor an admission ticket grants catalog authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile,rmdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=x=>createHash('sha256').update(x).digest('hex'),pin=/^[a-f0-9]{64}$/,commit=/^[a-f0-9]{40}$/;
const key=(id,version)=>{assert(typeof id==='string'&&id.length&&pin.test(version));return sha(JSON.stringify([id,version]));};
const date=()=>new Date().toISOString();
const write=(p,x)=>writeFile(p,JSON.stringify(x,null,2)+'\n',{flag:'wx',mode:0o444});
const approvalPath='assets/civilization/ordinary-desert-production/production-approvals.json.gz';
function git(...args){return execFileSync('git',args,{cwd:process.cwd(),maxBuffer:64*1024*1024});}
function approvals(at){assert(commit.test(at));const bytes=git('cat-file','blob',at+':'+approvalPath);return {bytes,rows:JSON.parse(gunzipSync(bytes)).admissions};}
function matching(rows,id,version){return rows.filter(x=>x.canonicalId===id&&x.sourceVersion===version);}
function official(raw,at){assert(commit.test(at));const row=raw.toString('utf8').trim().split(/\r?\n/);assert.equal(row.length,1,'Supply the independent exact remote branch readback only');assert.match(row[0],new RegExp('^'+at+'\\s+refs/heads/[^\\s]+$'),'Verified remote branch did not point to expected commit');return row[0].split(/\s+/)[1];}
const dir=(base,id,version)=>join(base,key(id,version));
export async function beginTiming({base,id,version,promptBytes,beforeCommit,remoteReadback}){
 const preparedAt=date(),ref=official(remoteReadback,beforeCommit),a=approvals(beforeCommit);
 assert.equal(matching(a.rows,id,version).length,0,'Source already published; do not create a retroactive dispatch');
 assert(promptBytes.length>0);
 const d=dir(base,id,version);await mkdir(base,{recursive:true});await mkdir(d); // one source identity, no reset
 const event={schema:'mythwrought.catalog-timing-dispatch-intent.v1',id,version,preparedAt,promptSha256:sha(promptBytes),beforeCommit,beforeCount:a.rows.length,beforeApprovalsSha256:sha(a.bytes),remoteRef:ref,remoteReadbackSha256:sha(remoteReadback),authority:false};
 await write(join(d,'dispatch-intent.json'),event);return event;
}
export async function confirmDispatched({base,id,version,promptBytes,deliveryRef}){
 const observedAt=date(),d=dir(base,id,version),intentBytes=await readFile(join(d,'dispatch-intent.json')),intent=JSON.parse(intentBytes);
 assert.equal(sha(promptBytes),intent.promptSha256);assert(typeof deliveryRef==='string'&&deliveryRef.trim().length>0,'Actual successful delivery reference is required');
 const event={schema:'mythwrought.catalog-timing-dispatch-confirmed.v1',id,version,observedAt,deliveryRef,intentSha256:sha(intentBytes),authority:false};
 await write(join(d,'dispatch-confirmed.json'),event);return event;
}
const order=['staged','worker','writer'];
const optional=path=>readFile(path).catch(error=>{if(error.code!=='ENOENT')throw error;return null;});

// One owner clock per exact source. A checkpoint observes bytes only and never attests their contents.
async function observe({base,id,version},action){
 const d=dir(base,id,version),lock=join(d,'.observing');
 await mkdir(lock); // serialize the last phase against publication, including concurrent CLI calls
 try{
  assert(!(await optional(join(d,'published.json'))),'Publication already recorded');
  const ib=await readFile(join(d,'dispatch-intent.json')),intent=JSON.parse(ib);
  const cb=await readFile(join(d,'dispatch-confirmed.json')),confirm=JSON.parse(cb);
  assert.equal(confirm.intentSha256,sha(ib));
  assert.deepEqual([intent.id,intent.version,confirm.id,confirm.version],[id,version,id,version]);
  const now=date(),binding={id,version,intentSha256:sha(ib),confirmSha256:sha(cb)};
  let last=Date.parse(confirm.observedAt),previousSha256=null,next=0;
  assert(Date.parse(intent.preparedAt)<=last);
  const phases={staged:null,worker:null,writer:null};
  function checkpoint(phase,observedAt,artifactSha256){
   assert.equal(phase,order[next],'Missing, repeated or out-of-order timing phase');
   assert(pin.test(artifactSha256)&&last<=Date.parse(observedAt)&&Date.parse(observedAt)<=Date.parse(now),'Invalid phase pin or time');
   const event={schema:'mythwrought.catalog-timing-phase.v1',...binding,phase,observedAt,sincePreviousMs:Date.parse(observedAt)-last,artifactSha256,previousSha256,authority:false};
   return {...event,checkpointSha256:sha(JSON.stringify(event))};
  }
  for(const phase of order){
   const bytes=await optional(join(d,phase+'.json'));
   if(!bytes)continue;
   const event=JSON.parse(bytes);
   assert.deepEqual(event,checkpoint(phase,event.observedAt,event.artifactSha256),'Phase custody differs');
   phases[phase]=event;previousSha256=sha(bytes);last=Date.parse(event.observedAt);next++;
  }
  return await action({d,intent,confirm,now,binding,phases,checkpoint});
 }finally{await rmdir(lock);}
}
export async function recordPhase({base,id,version,phase,artifactBytes}){
 assert(order.includes(phase)&&artifactBytes?.length>0,'Pass staged, worker or writer and a nonempty artifact');
 return observe({base,id,version},async({d,now,checkpoint})=>{
  const event=checkpoint(phase,now,sha(artifactBytes));
  await write(join(d,phase+'.json'),event);return event;
 });
}
export async function observePublication({base,id,version,currentCommit,remoteReadback}){
 return observe({base,id,version},async({d,intent,confirm,now:verifiedAt,binding,phases})=>{
  assert.equal(official(remoteReadback,currentCommit),intent.remoteRef);
  const old=approvals(intent.beforeCommit),latest=approvals(currentCommit);
  assert.equal(sha(old.bytes),intent.beforeApprovalsSha256);assert.equal(old.rows.length,intent.beforeCount);
  assert(old.rows.every((row,i)=>JSON.stringify(row)===JSON.stringify(latest.rows[i])),'Prior registry rows did not remain an exact prefix');
  const rows=matching(latest.rows,id,version);assert.equal(rows.length,1,'Exact source has not been independently read back from official catalog');
  const number=latest.rows.indexOf(rows[0])+1;assert(number>old.rows.length);
  const startMs=Date.parse(intent.preparedAt),confirmedMs=Date.parse(confirm.observedAt),endMs=Date.parse(verifiedAt);assert(startMs<=confirmedMs&&confirmedMs<=endMs);
  const event={schema:'mythwrought.catalog-timing-publication-observed.v1',id,version,number,verifiedAt,currentCommit,currentCount:latest.rows.length,approvalsSha256:sha(latest.bytes),remoteReadbackSha256:sha(remoteReadback),confirmSha256:binding.confirmSha256,phases,writerToReadbackMs:phases.writer?endMs-Date.parse(phases.writer.observedAt):null,dispatchPreparedAt:intent.preparedAt,dispatchConfirmedAt:confirm.observedAt,elapsedFromPreparedMs:endMs-startMs,elapsedFromConfirmedMs:endMs-confirmedMs,authority:false};
  await write(join(d,'published.json'),event);return event;
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,base,id,version,a,b]=process.argv.slice(2);let result;
 if(mode==='begin')result=await beginTiming({base,id,version,promptBytes:await readFile(a),beforeCommit:b,remoteReadback:await readFile(process.argv[8])});
 else if(mode==='confirm')result=await confirmDispatched({base,id,version,promptBytes:await readFile(a),deliveryRef:b});
 else if(mode==='phase')result=await recordPhase({base,id,version,phase:a,artifactBytes:await readFile(b)});
 else if(mode==='published')result=await observePublication({base,id,version,currentCommit:a,remoteReadback:await readFile(b)});
 else throw Error('begin LEDGER ID VERSION PROMPT_FILE BEFORE_COMMIT REMOTE_READBACK | confirm LEDGER ID VERSION PROMPT_FILE DELIVERY_REF | phase LEDGER ID VERSION PHASE FILE | published LEDGER ID VERSION CURRENT_COMMIT REMOTE_READBACK');
 console.log(JSON.stringify(result));
}
