import assert from 'node:assert/strict';
import test from 'node:test';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../src/civilization/settlement-materializer.mjs';
import { SettlementLayoutRefusal } from '../src/civilization/settlement-fit.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, VoxelWorld } from '../src/voxel.mjs';
import { meshManual14Chunk } from '../src/builder-assets/manual14-mesh.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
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

test('indexed surface construction preflights the actual combined backing before publication', () => {
  const make=(dense)=>{
    const world=new Pack2LiveWorld(new VoxelWorld(180));
    if(dense)for(let x=48;x<64;x++)for(let z=48;z<64;z++)for(let y=-3;y<17;y++)
      assert.equal(world.set(x,y,z,(x+y+z)%2?BLOCK.STONE:BLOCK.AIR),true);
    const values=new Map(),storage={
      getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key),
    };
    const construction=mountSettlementConstruction(world,storage,{ allowCompactPack1:true });
    const fittings=Array.from({length:13},(_,i)=>({asset:'pack4:057',at:[48+i,18,48]}));
    const masonry=Array.from({length:10},(_,i)=>({asset:'pack1:007',at:[48+i,18,49]}));
    const rows=[...fittings,...masonry].map(row=>{
      const shape=resolveManualFivePackAsset(row.asset);
      for(const offset of shape.supportOffsets){
        const at=row.at.map((value,i)=>value+offset[i]);
        assert.equal(world.set(...at,BLOCK.STONE),true);
      }
      return { ...row,numericId:shape.numericId,orientation:shape.orientation,
        ...(shape.variant!==null&&{variant:shape.variant}) };
    });
    assert.equal(construction.manual14.placeMany(rows).ok,true);
    assert.ok(meshManual14Chunk(construction.manual14.layer,3,3,0).indexedOpaque);
    const reopen=()=>mountSettlementConstruction(new Pack2LiveWorld(VoxelWorld.restore(world.save()),
      world.pack2Snapshot().cells),storage,{ allowCompactPack1:true });
    return { construction,values,reopen };
  };
  const small=make(false);
  assert.deepEqual(small.construction.validateUpperFurnishings(),[]);
  assert.deepEqual(small.reopen().validateUpperFurnishings(),[]);
  const busy=make(true),before=[...busy.values];
  const refused=error=>error instanceof SettlementLayoutRefusal&&error.sectionKey==='3,3'&&
    error.message==='Indexed upper terrain exceeds the staging budget';
  assert.throws(()=>busy.construction.validateUpperFurnishings(),refused);
  assert.throws(()=>busy.reopen().validateUpperFurnishings(),refused);
  assert.deepEqual([...busy.values],before);
});
