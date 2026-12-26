// Usage from the evidence directory: node checks/proof-controls.mjs /path/to/patched-development
import {mkdtempSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {verifyLedgerJob}=await import(pathToFileURL(resolve(process.argv[2],'tools/civilization/reviewed-ledger-job.mjs')));
const home = resolve('ready/bank-desert'), other=resolve('ready/bank-mountain'), attempt=mkdtempSync(join(tmpdir(),'ledger-controls-'));
function restore(key,src=home){copyFileSync(join(src,key),join(attempt,key))}
const files=['actual-job-report.json','original.json','native-report.json','native-pair.json','private-manifest.json','workday.json','ledger.json','cold-audit.json','actual-installed-runner.mjs','front.png','interior.png','journal.png','cold-clerk.png','settings-save.png'];
for(const key of files)restore(key);
const change=async(key,label,edit)=>{
 const p=join(attempt,key);
 edit(p);
 await assert.rejects(verifyLedgerJob(attempt),e=>e.code==='ERR_ASSERTION');
 restore(key); console.log('Refused',label);
};
const jsonEdit=transform=>p=>{const d=JSON.parse(readFileSync(p));transform(d);writeFileSync(p,JSON.stringify(d))};
await change('native-pair.json','different bank pair',()=>restore('native-pair.json',other));
await change('original.json','different original',()=>restore('original.json',other));
await change('private-manifest.json','modified manifest',jsonEdit(d=>{delete d.assets['./src/main.mjs']}));
await change('actual-installed-runner.mjs','different runner bytes',p=>writeFileSync(p,' '));
await change('actual-job-report.json','unclosed origin',jsonEdit(d=>{d.originClosed=null}));
await change('actual-job-report.json','failed offline probe',jsonEdit(d=>{d.network[1].blocked=false}));
await change('cold-clerk.png','different restored clerk screenshot',()=>restore('cold-clerk.png',other));
await change('cold-audit.json','substituted cold launch audit',()=>restore('cold-audit.json',other));
