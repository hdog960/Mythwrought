import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceLocalThree,exactSourceLocalLineage} from '../src/civilization/exact-source-local-three-lineage.mjs';
import {alphaBuildingDisposition,frozenAlphaBuildingDisposition} from '../src/civilization/alpha-building-scope.mjs';
import {sourceLocalDeveloperRequest,verifySourceLocalDeveloperRequest} from '../tools/civilization/pending-source-local-three.mjs';

test('frozen census keeps the old exact identities, only the reviewed successors are intake eligible',()=>{
  for(const r of sourceLocalThree){
    assert.equal(frozenAlphaBuildingDisposition(r.id,r.old),'alpha');
    assert.equal(frozenAlphaBuildingDisposition(r.id,r.next),undefined);
    assert.equal(alphaBuildingDisposition(r.id,r.old),undefined);
    assert.equal(alphaBuildingDisposition(r.id,r.next),'alpha');
    assert.equal(alphaBuildingDisposition(r.id,'0'.repeat(64)),undefined);
    assert.equal(exactSourceLocalLineage(r.id),r);
  }
});
test('the exact source-local developer request is only a source identity, never authority',()=>{
  for(const r of sourceLocalThree){
    const x=sourceLocalDeveloperRequest(r.id);
    assert.equal(verifySourceLocalDeveloperRequest(x),r);
    assert.equal(x.authority,false);assert.equal(x.admitted,false);assert.equal(x.jobReady,false);
    for(const y of [{...x,canonicalId:'missing'},{...x,sourceVersion:r.old},{...x,predecessor:'0'.repeat(64)},{...x,placementContractSha256:'f'.repeat(64)},{...x,recipeSha256:'f'.repeat(64)},{...x,turns:2},{...x,settlement:'city'},{...x,authority:true},{...x,admitted:true},{...x,jobReady:true},{...x,grantsPlacementAuthority:true}])assert.throws(()=>verifySourceLocalDeveloperRequest(y));
  }
  assert.equal(sourceLocalDeveloperRequest('r2:magic-shop:mountain:medium:01'),undefined);
});
