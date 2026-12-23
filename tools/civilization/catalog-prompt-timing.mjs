// Owner-side timing custody only. Neither this clock nor an admission ticket grants catalog authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=x=>createHash('sha256').update(x).digest('hex'),pin=/^[a-f0-9]{64}$/,commit=/^[a-f0-9]{40}$/;
const key=(id,version)=>{assert(typeof id==='string'&&id.length&&pin.test(version));return sha(JSON.stringify([id,version]));};
const date=()=>new Date().toISOString(),read=async p=>JSON.parse(await readFile(p));
const write=(p,x)=>writeFile(p,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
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
export async function observePublication({base,id,version,currentCommit,remoteReadback}){
 const verifiedAt=date(),d=dir(base,id,version),ib=await readFile(join(d,'dispatch-intent.json')),intent=JSON.parse(ib),cb=await readFile(join(d,'dispatch-confirmed.json')),confirm=JSON.parse(cb);
 assert.equal(confirm.intentSha256,sha(ib));assert.deepEqual([intent.id,intent.version,confirm.id,confirm.version],[id,version,id,version]);
 assert.equal(official(remoteReadback,currentCommit),intent.remoteRef);
 const old=approvals(intent.beforeCommit),latest=approvals(currentCommit);
 assert.equal(sha(old.bytes),intent.beforeApprovalsSha256);assert.equal(old.rows.length,intent.beforeCount);
 assert(old.rows.every((row,i)=>JSON.stringify(row)===JSON.stringify(latest.rows[i])),'Prior registry rows did not remain an exact prefix');
 const rows=matching(latest.rows,id,version);assert.equal(rows.length,1,'Exact source has not been independently read back from official catalog');
 const number=latest.rows.indexOf(rows[0])+1;assert(number>old.rows.length);
 const startMs=Date.parse(intent.preparedAt),confirmedMs=Date.parse(confirm.observedAt),endMs=Date.parse(verifiedAt);assert(startMs<=confirmedMs&&confirmedMs<=endMs);
 const event={schema:'mythwrought.catalog-timing-publication-observed.v1',id,version,number,verifiedAt,currentCommit,currentCount:latest.rows.length,approvalsSha256:sha(latest.bytes),remoteReadbackSha256:sha(remoteReadback),confirmSha256:sha(cb),dispatchPreparedAt:intent.preparedAt,dispatchConfirmedAt:confirm.observedAt,elapsedFromPreparedMs:endMs-startMs,elapsedFromConfirmedMs:endMs-confirmedMs,authority:false};
 await write(join(d,'published.json'),event);return event;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,base,id,version,a,b]=process.argv.slice(2);let result;
 if(mode==='begin')result=await beginTiming({base,id,version,promptBytes:await readFile(a),beforeCommit:b,remoteReadback:await readFile(process.argv[8])});
 else if(mode==='confirm')result=await confirmDispatched({base,id,version,promptBytes:await readFile(a),deliveryRef:b});
 else if(mode==='published')result=await observePublication({base,id,version,currentCommit:a,remoteReadback:await readFile(b)});
 else throw Error('begin LEDGER ID VERSION PROMPT_FILE BEFORE_COMMIT REMOTE_READBACK | confirm LEDGER ID VERSION PROMPT_FILE DELIVERY_REF | published LEDGER ID VERSION CURRENT_COMMIT REMOTE_READBACK');
 console.log(JSON.stringify(result));
}
