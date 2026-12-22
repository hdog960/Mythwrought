import assert from 'node:assert/strict';
import test from 'node:test';
import { discoverProceduralSettlementSite, discoverSettlementSite, inspectPrimarySettlementSite, matchesPrimarySettlementBiome } from '../src/civilization/site-discovery.mjs';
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
      if (top === null) return BLOCK.AIR;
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
  ['center-bearing-missing', dry, (x,z) => x === cx && z === cz ? null : 12, report => assert.deepEqual([report.x, report.z], [cx, cz])],
  ['center-water', dry, (x,z) => x === cx && z === cz ? 'wet' : 12, report => assert.deepEqual([report.x, report.z], [cx, cz])],
  ['insufficient-dry-bearing', dry, (x,z) => x === cx && z === cz ? 12 : null, report => assert.deepEqual([report.bearingSamples,report.minimumBearingSamples],[1,19])],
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
  const forestHeight=(x,z) => x===fx&&z===fz?null:12;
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
  const world = fixture(seed, () => null), baseline = fixture(seed, () => null);
  let events = 0;
  const throwing = () => { events++; throw new Error('observer'); };
  assert.equal(discoverSettlementSite(world,...dry,throwing),discoverSettlementSite(baseline,...dry));
  assert.equal(world.reads(),baseline.reads());
  assert.equal(events,1);
  assert.equal(discoverSettlementSite(fixture(seed,()=>null),4,0,throwing),null);
  assert.equal(events,1);
});

for (const [classification, region, limit] of [['city', [-7,7], 8], ['town', [-10,-6], 7]]) {
  test(classification + ' exact primary prefilter and accepted output parity', () => {
    assert.equal(matchesPrimarySettlementBiome(seed,...region,'snow'),true);
    assert.equal(matchesPrimarySettlementBiome(seed,...region,'desert'),false);
    assert.equal(matchesPrimarySettlementBiome(seed,...region,'snow-stack'),false);
    const baseline=fixture(seed), instrumented=fixture(seed);
    const accepted=discoverSettlementSite(baseline,...region);
    assert.equal(accepted.classification,classification);
    assert.deepEqual(inspectPrimarySettlementSite(instrumented,...region),{site:accepted,refusal:null});
    assert.equal(instrumented.reads(),baseline.reads());
  });

  const [x,,z]=discoverSettlementSite(fixture(seed),...region).center;
  const atCenter=(sx,sz)=>sx===x&&sz===z;
  for (const [reason,height,evidence] of [
    ['center-bearing-missing',(sx,sz)=>atCenter(sx,sz)?null:12,{x,z}],
    ['center-water',(sx,sz)=>atCenter(sx,sz)?'wet':12,{x,z}],
    ['insufficient-dry-bearing',(sx,sz)=>atCenter(sx,sz)?12:null,{bearingSamples:1,minimumBearingSamples:19}],
    ['excess-relief',sx=>sx<x-8?9+limit:8,{minY:8,maxY:9+limit,maximumRelief:limit}],
  ]) test(classification + ' primary ' + reason, () => {
    const baseline=fixture(seed,height), instrumented=fixture(seed,height);
    assert.equal(discoverSettlementSite(baseline,...region,()=>assert.fail('legacy observer')),null);
    assert.deepEqual(inspectPrimarySettlementSite(instrumented,...region),{site:null,refusal:{
      site:['civ:surface-v1',seed,...region].join(':'), biome:'snow', reason,
      ...evidence, classification, centerXZ:[x,z],
    }});
    assert.equal(instrumented.reads(),baseline.reads());
  });
}

test('Four-Winds known primary passes all biome samples; mixed primary does not', () => {
  assert.equal(matchesPrimarySettlementBiome(1775983142,-11,6,'snow'),true);
  assert.equal(matchesPrimarySettlementBiome(seed,...mixed,'snow'),false);
  assert.equal(inspectPrimarySettlementSite({},0,0).refusal.reason,'invalid-discovery-scope');
});
