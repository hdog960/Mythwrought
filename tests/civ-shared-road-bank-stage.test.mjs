import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import {openVillagePlacementStage,consecutiveVillageRoadStages,MAX_VILLAGE_PLACEMENT_STAGE_LENGTH} from '../src/civilization/placement-stage.mjs';
import {saveFingerprint} from '../src/persistence.mjs';
import { prepareManual14Expansion } from '../src/builder-assets/manual14-expanded-store.mjs';
import { villagePlacementWitnessKey, withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { encodeVillagePlacementStage, villagePlacementIncludesConstructionFence, villagePlacementIncludesPack3 }
  from '../src/civilization/placement-stage.mjs';
import { writeStagedVillagePaving } from '../src/civilization/road-placement.mjs';

const archive = new URL('../docs/developer-checkpoints/evidence/2026-12-24/pixel-moonbloom-job-ready/pair.json',import.meta.url);
test('large actual road stage reconstructs exact unchanged banks within the original save budget',()=>{
 const pair=JSON.parse(fs.readFileSync(archive));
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

test('v13 paving keeps its fenced writer through shared-bank reconstruction', async () => {
  // In-memory codec control. Expand the archived road's unchanged Manual14 bank on both sides.
  const { scope, paving } = JSON.parse(fs.readFileSync(archive));
  const { seed } = scope;
  assert.equal(villagePlacementIncludesConstructionFence(paving), false);
  assert.equal(villagePlacementIncludesPack3(paving), true);
  const { stage } = openVillagePlacementStage(paving, scope);
  const conversion = await prepareManual14Expansion(draftVillagePlacementStorage(seed, stage.before), scope);
  const { primary, previousGood, fence } = conversion.staged;
  assert.deepEqual(stage.before.manual14, stage.staged.manual14);
  const expand = image => ({ ...image, manual14: [primary, previousGood], constructionFence: [fence] });
  const before = expand(stage.before), staged = expand(stage.staged);
  const record = encodeVillagePlacementStage({ ...scope, plans: stage.plots, road: stage.road, before, staged });
  const envelope = JSON.parse(record);
  assert.equal(envelope.version, 13);
  assert.deepEqual(openVillagePlacementStage(record, scope).stage.staged, staged);

  for (const fault of ['none', 'lease', 'witness']) {
    const storage = draftVillagePlacementStorage(seed, before);
    const read = () => readVillagePlacementSave(storage, seed, { includePack3: true, includeConstructionFence: true });
    let held = true;
    const verifyWriteAuthority = i => held && i.seed === seed && i.site === scope.site && i.generator === scope.generator;
    await withVillagePlacementOwner({ storage, scope, isolated: false, verifyWriteAuthority }, async owner => {
      assert.equal((await owner.prepare(record)).state, 'prior');
      const apply = () => owner.apply(port => {
        if (fault === 'lease') held = false;
        if (fault === 'witness') storage.removeItem(villagePlacementWitnessKey(seed));
        writeStagedVillagePaving(port, scope, record);
      });
      if (fault === 'none') {
        assert.equal((await apply()).state, 'staged');
        assert.deepEqual(read(), staged);
      } else {
        await assert.rejects(apply(), /fenced village paving could not be applied/);
        assert.deepEqual(read(), before);
      }
    });
  }
  assert.equal(villagePlacementIncludesConstructionFence(record), true);
  assert.equal(villagePlacementIncludesPack3(record), true);
  const raw = JSON.stringify({ ...JSON.parse(envelope.raw), constructionFence: false });
  const corrupt = JSON.stringify({ ...envelope, raw, checksum: saveFingerprint(raw) });
  assert.equal(openVillagePlacementStage(corrupt, scope).state, 'invalid-stage');
  assert.equal(villagePlacementIncludesConstructionFence(corrupt), false);
  assert.equal(villagePlacementIncludesPack3(corrupt), false);
});
