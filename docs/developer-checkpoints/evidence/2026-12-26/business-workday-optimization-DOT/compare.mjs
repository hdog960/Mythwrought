// Inputs must already have passed the stock job verifier in their matching checkout.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync as read} from 'node:fs';
import {digest,measure} from './measure.mjs';
function sample(dir,receiptPath){
  const load=name=>read(join(dir,name));
  const receipt=JSON.parse(read(receiptPath)),bytes=load('report.json'),raw=JSON.parse(bytes);
  assert(receipt.verifiedFunctional&&receipt.installedFunctional&&receipt.candidateOnly&&!receipt.admitted);
  assert.equal(digest(bytes),receipt.pins.report);
  for(const [key,name] of Object.entries({ledger:'ledger',workday:'workday',coldLedger:'cold-ledger',
     coldWorkday:'cold-workday',visitAudit:'visit-audit'}))assert.equal(digest(load(name+'.json')),receipt.pins[key]);
  for(const [name,pin] of Object.entries(receipt.screenshots))assert.equal(digest(load(name)),pin);
  assert.equal(receipt.wallSeconds,raw.wallSeconds);
  assert.equal(receipt.pins.runner,raw.runnerSha256);
  return {raw,data:measure(bytes)};
}
const [before,after,controlReceipt,trialReceipt]=process.argv.slice(2);
const a=sample(before,controlReceipt),b=sample(after,trialReceipt);
for(const key of ['canonicalId','sourceVersion','scope','plot','pairSha256','nativeReportSha256','manifestSha256','workerId','route',
    'counter','browser','browserVersion','policy','item','initial','account','inventory','saved','boots']){
  assert.deepEqual(a.raw[key],b.raw[key],key);
}
assert.notEqual(a.raw.runnerSha256,b.raw.runnerSha256);
assert.equal(a.raw.scope.seed,27051);
assert.notEqual(a.raw.custody.origin,b.raw.custody.origin);
assert.deepEqual(a.raw.customerWalk.steps.map(s=>s.point),b.raw.customerWalk.steps.map(s=>s.point));
const timing=b.raw.serviceTiming;
assert.deepEqual(timing.map(p=>p.phase),['first-staffed','first-stock','Buy-quoted','Buy-paid','Sell-quoted','Sell-paid',
  'Buy-quoted','Buy-paid','stepped-aside','next-cycle-off-counter','refill-staffed']);
assert(timing.every((p,i)=>Number.isSafeInteger(p.ms)&&p.ms>(timing[i-1]?.ms??0)));
const delta=(a,b)=>Object.fromEntries(Object.keys(a).filter(k=>typeof a[k]==='number'&&k!=='seed').map(k=>[k,+(a[k]-b[k]).toFixed(3)]));
console.log(JSON.stringify({control:a.data,trial:b.data,savedSeconds:{...delta(a.data,b.data),
  traceSeconds:delta(a.data.traceSeconds,b.data.traceSeconds)}},null,2));
