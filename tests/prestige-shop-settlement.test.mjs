// Offline dispatch only. Reopen authentic committed input bytes with no grant of ownership.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from '../tools/civilization/prestige-owner-claims.mjs';
import {orderFreshSites,verifySource,verifyReplacement} from '../tools/civilization/fresh-prestige-lots.mjs';

const base='docs/developer-checkpoints/evidence/2026-12-26/business-pool-02-arcane-b05-verified/';
const read=p=>JSON.parse(readFileSync(p));
function original(key){
  const dir=base+key+'/',receipt=dir+'job-ready-receipt.json',job=read(receipt);
  const contractPath=dir+'contract.json',firstPair=dir+'native-pair.json';
  const result=verifySource({id:job.canonicalId,version:job.version,receipt,receiptSha256:digest(readFileSync(receipt)),
    contractPath,contractSha256:job.placementContractSha256,geometry:dir+'original-source.json',
    firstPair,firstPairSha256:job.nativePairSha256,dimensions:read(contractPath).dimensions,
    blockedSite:job.scope.site,blockedOrigin:job.origin});
  return {...result,pair:read(firstPair),report:read(dir+'native-report.json'),elapsedMs:90000};
}
for(const [key,expected] of [['snowspire','town'],['ironpine','town'],['moonmoss-alchemy','town'],['mossglyph','village']]){
  test(key+' accepts the archived class, keeps original seed and replacement gates',()=>{
    const data=original(key),{first,report:{site,seed}}=data;
    assert.equal(site.classification,expected);
    // Only the ordering control supplies an alternate excluded seed.
    const prior={owner:first.owner,version:first.version,seed:seed+1};
    const row={site,seed},other=expected==='town'?'village':'town';
    assert.deepEqual(orderFreshSites([{seed,site:{...site,classification:other}},row],prior),[row]);
    assert.deepEqual(orderFreshSites([row],first),[]);
    assert.throws(()=>orderFreshSites([row],{...prior,version:'0'.repeat(64)}),/registration/);
    assert.throws(()=>verifyReplacement(data),/Original seed/);
    assert.throws(()=>verifyReplacement({...data,elapsedMs:90001}),/deadline/);
    assert.throws(()=>verifyReplacement({...data,report:{...data.report,site:{...site,classification:other}}}),/settlement/);
  });
}
