import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareHarvestGIRequest as prepare,matchHarvestGIReceipt as match} from '../src/age-of-harvest/gi2-review.mjs';
const h={version:'harvest-activity-v1',world:'w',profile:'p',actor:'a',source:'s',attempt:'t',kind:'fishing',cell:[1,2,3],expectedRevision:7,outcome:'catch-request'};
const scope={worldId:'w',profileId:'p',generation:'g'};
const owner={authorized:true,generation:'g',actorId:'a',source:'s',sourceRevision:7,attemptId:'t',aggregateRevision:2,bytes:'fixture-only'};
test('GI2 translation separates source revision and aggregate revision',()=>{
 const p=prepare(h,scope,owner);assert.equal(p.ok,true);assert.equal(p.reviewOnly,true);assert.equal(p.request.sourceRevision,'7');assert.equal(p.request.expectedRevision,2);assert.equal(p.request.actorId,'a');assert.equal(p.request.attemptId,'t');assert.equal(JSON.parse(p.request.evidence).generation,'g');assert.equal(JSON.parse(p.request.evidence).cell.join(','),'1,2,3');
 for(const [kind,outcome] of [['foraging','harvest-request'],['excavation','extraction-request']])assert.equal(prepare({...h,kind,outcome},scope,owner).ok,true);
});
test('translation rejects mismatched scope, source and unapproved evidence',()=>{
 for(const patch of [{authorized:false},{generation:'other'},{actorId:'other'},{source:'other'},{sourceRevision:8},{attemptId:'other'},{aggregateRevision:-1},{bytes:''},{bytes:'x'.repeat(64001)}])assert.equal(prepare(h,scope,{...owner,...patch}).ok,false);
 for(const patch of [{worldId:'other'},{profileId:'other'},{generation:'other'}])assert.equal(prepare(h,{...scope,...patch},owner).ok,false);
 for(const patch of [{kind:'unknown'},{outcome:'extraction-request'},{cell:[0,257,0]},{attempt:'x'.repeat(129)},{expectedRevision:-1}])assert.equal(prepare({...h,...patch},scope,owner).ok,false);
});
test('exact receipt matching never confers XP or treats denial as success',()=>{
 const p=prepare(h,scope,owner),r={ok:true,replayed:false,receipt:{revision:3,request:p.request,claim:'fixture-claim',outcome:'fixture-result'}};
 const v=match(p,r);assert.equal(v.receiptMatched,true);assert.equal(v.eligibleForXp,false);assert.equal(v.reviewOnly,true);assert.equal(match(p,{...r,replayed:true}).replayed,true);
 for(const patch of [{revision:4},{claim:''},{outcome:null},{request:{...p.request,evidence:'other'}},{request:{...p.request,expectedRevision:3}},{request:{...p.request,sourceRevision:'8'}},{request:{...p.request,attemptId:'other'}}])assert.equal(match(p,{...r,receipt:{...r.receipt,...patch}}).ok,false);
 assert.equal(match(p,{ok:false,reason:'not-committed'}).ok,false);assert.equal(match(p,null).ok,false);
});
