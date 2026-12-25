import test from 'node:test';import assert from 'node:assert/strict';
import {preparePendingSources} from '../tools/civilization/prestige-qualification-flow.mjs';
const bind=ids=>preparePendingSources({root:process.cwd(),builder:process.env.BUILDER,ids});
test('r3a workshops bind from the frozen source only, and grant nothing',{skip:!process.env.BUILDER&&'BUILDER=pinned Builder checkout'},async()=>{
  const {records}=await bind(['carpenter','stonemason','mining-workshop','armorer'].map(kind=>'r3a:'+kind+':desert:small:1'));
  assert.deepEqual(records.map(r=>[r.state,r.basis,r.grantsPlacementAuthority,r.admitted]),Array(4).fill(['source-bound-only','frozen-original-module',false,false]));
  // An r3a smithy is still held to the certified anvil and hearth assembly.
  const {records:[smithy]}=await bind(['r3a:blacksmith:mountain:large:2']);assert.equal(smithy.state,'refused');
});
test('no other lane or shape becomes an original ID',async()=>{
  for(const id of ['r3b:carpenter:desert:small:1','r3aa:carpenter:desert:small:1','r2a:carpenter:desert:small:1','r5:carpenter:desert:small:1','R3A:carpenter:desert:small:1'])await assert.rejects(preparePendingSources({root:process.cwd(),builder:'../builder',ids:[id]}),/distinct original IDs/);
});
