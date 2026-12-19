import assert from 'node:assert/strict';
import test from 'node:test';
import { discoverProceduralSettlementSite, discoverSettlementSite } from '../src/civilization/site-discovery.mjs';
import { BLOCK } from '../src/voxel.mjs';

const generator = 'mythwrought-world-ascension-v120';
function fixture(seed, height = () => 12) {
  let reads = 0;
  return { seed, generationProfile: { generator }, edits: new Map(), environmentCaves: new Map(),
    naturalUnderworldCutAt: () => false, shatteredPeaksTerraceTopY: () => undefined, shatteredPeaksDiscoveryReserves: () => false, reads: () => reads,
    getPack2State: () => ({ source: true }),
    get(x, y, z) {
      reads++;
      const top = height(x, z);
      if (top === 'wet') return y === 12 ? 76 : BLOCK.AIR;
      return y <= top ? BLOCK.STONE : BLOCK.AIR;
    },
  };
}
// Tiny synthetic flat voxel fixtures exercise stock predicates only, never real terrain/admission.
const seed = 0;
const dry = [-7, -16], mixed = [-16, -13], forest = [-16, -16];
const [cx, , cz] = discoverSettlementSite(fixture(seed), ...dry).center;

for (const [reason, region, height, expected] of [
  ['biome-mismatch', mixed, undefined, report => assert.notEqual(report.expectedBiome, report.actualBiome)],
  ['center-bearing-missing', dry, (x,z) => x === cx && z === cz ? 0 : 12, report => assert.deepEqual([report.x, report.z], [cx, cz])],
  ['center-water', dry, (x,z) => x === cx && z === cz ? 'wet' : 12, report => assert.deepEqual([report.x, report.z], [cx, cz])],
  ['insufficient-dry-bearing', dry, (x,z) => x === cx && z === cz ? 12 : 0, report => assert.deepEqual([report.bearingSamples,report.minimumBearingSamples],[1,19])],
  ['excess-relief', dry, x => x < cx ? 12 : 19, report => assert.deepEqual([report.minY,report.maxY,report.maximumRelief],[12,19,6])],
]) test(reason, () => {
  const baseline = fixture(seed, height), instrumented = fixture(seed, height), events = [];
  assert.equal(discoverProceduralSettlementSite(baseline,...region), null);
  assert.equal(discoverProceduralSettlementSite(instrumented,...region,0, report => events.push(report)), null);
  assert.equal(instrumented.reads(),baseline.reads());
  assert.equal(events.length,1);
  assert.equal(events[0].reason,reason);
  assert.equal(events[0].site, ['civ:surface-v1',seed,...region].join(':'));
  expected(events[0]);
});

test('accepted primary and Forest alternate retain exact results and reads', () => {
  const [fx,,fz] = discoverSettlementSite(fixture(seed),...forest).center;
  const forestHeight=(x,z) => x===fx&&z===fz?0:12;
  for (const [region,height,expectedEvents] of [[dry,undefined,0],[forest,forestHeight,1]]) {
    const baseline=fixture(seed,height), instrumented=fixture(seed,height), events=[];
    const original=discoverProceduralSettlementSite(baseline,...region);
    assert.ok(original);
    assert.deepEqual(discoverProceduralSettlementSite(instrumented,...region,0,event=>events.push(event)),original);
    assert.equal(instrumented.reads(),baseline.reads());
    assert.equal(events.length,expectedEvents);
    if (expectedEvents) {
      assert.equal(events[0].reason,'center-bearing-missing');
      assert.notDeepEqual([original.center[0],original.center[2]],[fx,fz]);
    }
  }
});

test('throwing observer cannot change refusal, and non-Village primary emits nothing', () => {
  const world = fixture(seed, () => 0), baseline = fixture(seed, () => 0);
  let events = 0;
  const throwing = () => { events++; throw new Error('observer'); };
  assert.equal(discoverSettlementSite(world,...dry,throwing),discoverSettlementSite(baseline,...dry));
  assert.equal(world.reads(),baseline.reads());
  assert.equal(events,1);
  assert.equal(discoverSettlementSite(fixture(seed,()=>0),4,0,throwing),null);
  assert.equal(events,1);
});
