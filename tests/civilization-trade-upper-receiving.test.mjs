import assert from 'node:assert/strict';
import test from 'node:test';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../src/civilization/settlement-materializer.mjs';
import { SettlementLayoutRefusal } from '../src/civilization/settlement-fit.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { openVillageDraft } from '../tools/civilization/village-plot-replay.mjs';

const seed = -88, generator = 'mythwrought-world-ascension-v45';
const canonicalId = 'r2:temple:mountain:medium:02', sourceVersion = 'a'.repeat(64);
const site = { id: 'civ:surface-v1:' + seed + ':0:0', classification: 'village' };

async function stageTrade(side) {
  const fresh = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const { storage, staged: source, before } = await openVillageDraft(fresh);
  const sourcePlan = { ok: true, canonicalId, sourceVersion, origin: [0, 20, 0], turns: 0, foundation: [] };
  const voxels = [
    { x: 0, y: 0, z: 0, material: 'pack1:002' },
    { x: 1, y: 0, z: 0, material: 'pack1:002' },
  ];
  // The original Four-Beacon source uses these Pack 2 rails above its
  // foundation. This isolated reducer has no upper Pack 5 furnishing.
  for (let x = 0; x < side; x++) for (let z = 0; z < side; z++) for (let y = 1; y < 5; y++)
    voxels.push({ x, y, z, material: 'pack2:015' });
  const blueprint = { id: canonicalId, category: 'temple', extents: { x: 16, y: 5, z: 16 }, voxels, openings: [],
    nativeMaterialOverrides: [{ at: [0, 0, 0], asset: 'live:stone' }] };
  const survey = { site, plots: [{ candidate: { plan: sourcePlan, approaches: [], approachFill: [] } }], isCurrent: () => true };
  const materializer = await prepareSettlementMaterializer({ world: source, survey, catalog: { loadBlueprint: () => blueprint } });
  return { before, storage, materializer };
}

test('an oversized original-material trade section refuses before the detached stage can publish', async () => {
  const { before, storage, materializer } = await stageTrade(16);
  let published = false;
  assert.throws(() => materializer.stage(storage, () => { published = true; }), error =>
    error instanceof SettlementLayoutRefusal && error.sectionKey === 'sky:0,0,0' &&
    error.message === 'Upper mesh exceeds original staging budget');
  assert.equal(published, false);
  assert.deepEqual(readVillagePlacementSave(storage, seed), before);
});

test('the accepted trade draft keeps source bytes and cold-reopens the same upper Pack 2 and Manual 1/4 owners', async () => {
  const { before, storage, materializer } = await stageTrade(2);
  let verified;
  const draft = materializer.stage(storage, result => { verified = result; });
  assert.equal(draft.ok, true);
  assert.deepEqual(readVillagePlacementSave(storage, seed), before);
  const { stage } = openVillagePlacementStage(draft.record, draft.scope);
  assert.deepEqual(stage.before, before);
  assert.deepEqual(stage.staged, readVillagePlacementSave(verified.storage, seed));
  const reopened = openM2World(verified.storage, planM2WorldChoice(String(seed)));
  assert.equal(reopened.source, 'primary');
  const layers = mountSettlementConstruction(reopened.world, verified.storage);
  assert.equal(layers.manual14.layer.size(), 1);
  assert.equal(reopened.world.pack2Snapshot().cells.length, 16);
});
