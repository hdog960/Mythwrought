// Runs the stock reviewed Wispglass owner lifecycle (recover, rebind, native Save, cold reopen, mutation revoke)
// on one exact archived pair and records its own output with every input pin. Read-only for the checkout.
// Node has no Web Locks API, so when it is absent this installs the same single-process lock shim the stock
// owner tests use. Nothing else is replaced. The record is evidence for review, never a grant or a receipt.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
export const lifecycleSchema='mythwrought.reviewed-archive-lifecycle.v1';
export const lifecycleHarness='tests/reviewed-wispglass-owner-lifecycle.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const root=fileURLToPath(new URL('../../',import.meta.url));
export function lifecycleBuild(){
 const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root}).toString().trim();
 return {commit,seal:sha(execFileSync('git',['show',commit+':nonblock-stage-assets.json'],{cwd:root,maxBuffer:1<<26}))};
}
export async function recordReviewedArchiveLifecycle({pairFile,sourceFile,measurementFile}){
 const [pair,source,measurement,harness]=await Promise.all([pairFile,sourceFile,measurementFile,resolve(root,lifecycleHarness)]
  .map(f=>f?readFile(f):undefined));
 const lines=[],log=console.log,argv=process.argv;
 const shim=typeof globalThis.navigator?.locks?.request!=='function';
 if(shim)Object.defineProperty(navigator,'locks',{configurable:true,value:{request:(name,{mode},run)=>run({name,mode})}});
 process.argv=[argv[0],resolve(root,lifecycleHarness),pairFile,sourceFile,...(measurementFile?[measurementFile]:[])];
 console.log=(...a)=>lines.push(a.join(' '));
 try{await import(pathToFileURL(resolve(root,lifecycleHarness)).href+'?run='+sha(pair));}
 finally{console.log=log;process.argv=argv;if(shim)delete navigator.locks;}
 assert.equal(lines.length,1,'Stock lifecycle must print exactly one result');
 return {schema:lifecycleSchema,harnessSha256:sha(harness),pairSha256:sha(pair),sourceSha256:sha(source),
  measurementSha256:measurement?sha(measurement):null,build:lifecycleBuild(),lockManager:shim?'single-process-stock-test-shim':'platform',
  output:JSON.parse(lines[0]),authority:false};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [pairFile,sourceFile,measurementOrOut,maybeOut,...extra]=process.argv.slice(2);
 const out=maybeOut??measurementOrOut,measurementFile=maybeOut?measurementOrOut:undefined;
 assert(pairFile&&sourceFile&&out&&!extra.length,'PAIR.json SOURCE.json [MEASUREMENT.json] NEW_LIFECYCLE.json');
 const record=await recordReviewedArchiveLifecycle({pairFile,sourceFile,measurementFile});
 const bytes=Buffer.from(JSON.stringify(record)+'\n');await writeFile(out,bytes,{flag:'wx'});
 console.log(JSON.stringify({lifecycleSha256:sha(bytes),output:record.output}));
}
