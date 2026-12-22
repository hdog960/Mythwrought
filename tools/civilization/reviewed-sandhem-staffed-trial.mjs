import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';

const id='r2:tailor:desert:large:03', version='0ed399b39aeb380e5cd52e238b23cfc087fb28879d9dde78e1a0d1619f510639';
const seal='9e55af65443815aae2906702779a9d473209fb31baf3d7c6d6acb636b2e51e56';
const sha=b=>createHash('sha256').update(b).digest('hex');
const proofs=new Map([
  ['civ:surface-v1:1467945716:3:-1',['1115ad7d34be3ed25523f3bc7d6378ff4c9f2574ecef2036eaa590d2775618dc','17b6e82be8b6378e6cc641e8e1ce80022be1fec232d3cd448fdebac99fa0fb88']],
  ['civ:surface-v1:1417612859:0:-4',['4e6d270c46152dbba030443906ee795ed6e631991207f2c7a70cf9ba3f7acf5e','311b34b9b0e81532973683d6a5e9154fad107c7c5bd37b87e3d3ce71d808c0cf']],
]);

/** Checks the exact two detached owner-trial records; never accepts a claimed job-ready flag alone. */
export function verifySandhemStaffedTrial({ entry, evidence, placementContract, nativeReport }) {
  assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.role,entry.classes,entry.placement.orientations],
    [id,version,'staffed-workday',['city'],[1]]);
  assert.equal(sha(JSON.stringify(entry.placement)),placementContract);
  assert.equal(placementContract,'b8a5cb5788236272621dbf2024fab5f52a445d72f1fc011b73f9a07635dad6c6');
  assert.equal(sha(nativeReport),'9ecbb76357c8e4996c2fdc86447f84b8b1e53992c889ee249a440d29042553db');
  const native=JSON.parse(nativeReport);
  assert.equal(evidence.length,2);
  assert.equal(new Set(evidence.map(x=>x.site)).size,2);
  return evidence.map(({site,warmBytes,coldBytes,placement,paving})=>{
    const expected=proofs.get(site);assert.ok(expected);
    assert.deepEqual([sha(warmBytes),sha(coldBytes)],expected);
    const w=JSON.parse(warmBytes),c=JSON.parse(coldBytes),n=native.sites.find(row=>row.scope.site===site);
    const pair=[sha(placement),sha(paving)];
    assert.deepEqual(pair,[n.placementSha256,n.pavingSha256]);
    assert.ok(consecutiveVillageRoadStages(placement,paving,n.scope));
    assert.equal(settlementClassForSite(site),'city');
    const {stage}=openVillagePlacementStage(paving,n.scope), plot=stage.plots.find(x=>x.canonicalId===id);
    assert.ok(plot&&stage.road.length&&plot.sourceVersion===version&&plot.turns===1);
    assert.deepEqual([w.scope,c.scope,w.pair,c.pair,w.sealSha,c.sealSha],[n.scope,n.scope,pair,pair,seal,seal]);
    assert.deepEqual([w.ok,c.ok,w.catalogAuthority,c.catalogAuthority,w.settingsSave,c.originClosed],
      [true,true,false,false,'World edits verified and saved','ECONNREFUSED']);
    assert.deepEqual(w.errors,[]);assert.deepEqual(c.errors,[]);
    assert.deepEqual(w.saved,c.saved);
    assert.deepEqual(w.saved.rev,[1,2]);assert.deepEqual(w.saved.placement,pair);
    assert.equal(Object.keys(w.saved.owners).length,5);assert.deepEqual(w.saved.owners,w.owners);
    const actor=w.stockWait.samples.at(-1).worker;
    assert.ok(actor.actor.grounded && actor.completedCycles>=1);
    assert.deepEqual([actor.id,actor.placementRevision,actor.registrationRevision,actor.intent],
      [site+':sandhem:tailor',1,1,'staff-tailor-counter']);
    assert.ok(w.saved.schedule && w.saved.supply.length>0 && w.saved.actions.length===1);
    const action=w.saved.actions[0], request=JSON.parse(action.request.evidence), paid=JSON.parse(action.outcome);
    assert.equal(action.request.expectedRevision,action.revision-1);
    assert.equal(action.claim,action.request.attemptId);
    assert.deepEqual([action.request.source,request.scope.worldId,request.scope.profileId,request.scope.generation,
      request.expectedStockPolicyRevision,request.expectedCatalogRevision,request.expectedValuationRevision],
      ['civ:commerce:action','world:'+n.scope.seed+':'+site,n.scope.generator,'combined-civ-placement-v1',
       'adventure:ad6:sandhem-workday-v1','civ:sandhem:wares-v1','adventure:ad5:sandhem-v1']);
    assert.deepEqual([paid.kind,paid.merchantId,paid.itemId,paid.side,paid.quantity,paid.currencyRef,paid.totalUnits],
      ['adventure-trade',id,'artifice:material:sandhem-finished-robe','buy',1,'adventure:coin',120]);
    assert.deepEqual([w.beforeConfirm.wallet,w.saved.wallet,w.beforeConfirm.commerce.stock,w.saved.commerce.stock,
      w.beforeConfirm.inventory,w.saved.inventory,w.saved.pending],[1000,880,1,0,0,1,null]);
    return Object.freeze({site,warm:expected[0],cold:expected[1],placement:pair[0],paving:pair[1],trade:sha(JSON.stringify(action))});
  });
}
