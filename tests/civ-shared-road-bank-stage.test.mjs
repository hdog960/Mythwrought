import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import {openVillagePlacementStage,consecutiveVillageRoadStages,MAX_VILLAGE_PLACEMENT_STAGE_LENGTH} from '../src/civilization/placement-stage.mjs';
import {saveFingerprint} from '../src/persistence.mjs';
test('large actual road stage reconstructs exact unchanged banks within the original save budget',()=>{
 const pair=JSON.parse(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/pixel-moonbloom-job-ready/pair.json',import.meta.url)));
 const outer=JSON.parse(pair.paving),encoded=JSON.parse(outer.raw);
 assert.equal(outer.version,13);assert.equal(encoded.pack2Compacted,true);assert(pair.paving.length<MAX_VILLAGE_PLACEMENT_STAGE_LENGTH);
 const result=openVillagePlacementStage(pair.paving,pair.scope);assert(result.stage);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));
 assert.deepEqual(result.stage.before.pack2.map(v=>v?.length??0),[281038,307246,0]);assert.deepEqual(result.stage.staged.pack2.map(v=>v?.length??0),[281164,307384,281038]);
 for(const key of encoded.sharedBanks)assert.deepEqual(result.stage.before[key],result.stage.staged[key]);
 for(const mutate of [q=>q.sharedBanks.push('pack2'),q=>q.sharedBanks.push('base'),q=>q.sharedBanks.push(q.sharedBanks[0]),q=>q.pack2Compacted=false]){
  const bad=structuredClone(encoded);mutate(bad);const raw=JSON.stringify(bad);
  assert(!openVillagePlacementStage(JSON.stringify({version:13,checksum:saveFingerprint(raw),raw}),pair.scope).stage);
 }
});
