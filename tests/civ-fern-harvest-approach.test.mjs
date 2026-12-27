import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BLOCK } from '../src/voxel.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { fernharvestApproachLength, originalTownGrainBarns } from '../src/civilization/original-grain-barns.mjs';
import { hearthPlotReservation, inspectExactTradePlotApproaches } from '../src/civilization/village-plot.mjs';

const canonicalId = 'r1:farm-barn:enchanted-forest:large:003';
const sourceVersion = 'f41877251d5ec8f585cf61453b4020fbd35ba4cdb27fcfc3bd84c38b1377bfad';
const site = { classification: 'town', biome: 'enchanted-forest' };
const rectangle = (x, z, width, depth) => Array.from({ length: width * depth },
  (_, i) => [x + Math.floor(i / depth), z + i % depth]);
const contract = {
  canonicalId, sourceVersion, dimensions: [82,19,84],
  foundations: [...rectangle(10,30,60,15), ...rectangle(12,7,20,23), ...rectangle(47,12,22,18),
    ...rectangle(10,45,18,28), ...rectangle(34,45,17,19), ...rectangle(55,45,15,32)],
  entrances: [{ at: [20,1,7], facing: 'north', road: true }],
  orientations: [0], surfaceKinds: ['enchanted'], setbacks: 1,
  maxFoundationDepth: 4, maxFoundationCells: 12252, maxSurfaceRise: 4,
};

test('only the pinned Town grain barn and original north lane receive extra treads', () => {
  const rows = originalTownGrainBarns.filter(row => row.canonicalId === canonicalId);
  assert.equal(rows.length, 1);
  const [barn] = rows;
  assert(allowsNewAlphaBuilding(barn));
  assert.equal(barn.sourceVersion, sourceVersion);
  assert.equal(createHash('sha256').update(JSON.stringify(contract)).digest('hex'), barn.placementContractSha256);
  assert.equal(barn.occupation, 'barn-worker');
  assert.deepEqual(barn.fixtures.map(f => [f.at, f.asset, f.numericId]), [
    [[14,1,9], 'pack4:058', 171], [[36,1,42], 'pack4:059', 172],
  ]);
  assert.deepEqual([barn.routeOffset[0], barn.routeOffset.at(-1), barn.publicCell],
    [[43.5,1,37.5], [22.5,1,18.5], [21,1,18]]);
  assert.equal(fernharvestApproachLength(contract, site, 5), 11);
  assert.equal(fernharvestApproachLength(contract, site, 12), 12);
  const [door] = contract.entrances;
  for (const change of [{ sourceVersion: '0'.repeat(64) }, { canonicalId: 'r1:farm-barn:enchanted-forest:large:002' },
    { dimensions: [81,19,84] }, { orientations: [0,1] }, { setbacks: 0 }, { maxSurfaceRise: 5 },
    { entrances: [door, door] }, { entrances: [{ ...door, at: [20,1,8] }] }, { entrances: [{ ...door, road: false }] },
    { entrances: [{ ...door, facing: 'south' }] }, { foundations: [[20,6], ...contract.foundations.slice(1)] }])
    assert.equal(fernharvestApproachLength({ ...contract, ...change }, site, 5), 5);
  for (const change of [{ classification: 'village' }, { biome: 'temperate' }])
    assert.equal(fernharvestApproachLength(contract, { ...site, ...change }, 5), 5);
});

test('the stock approach checks each tread and retains the whole setback on a synthetic plane', () => {
  const world = { seed: 1417612859, edits: new Map(), naturalUnderworldCutAt: () => false,
    environmentCaves: { get: () => undefined }, get: (x, y, z) => y <= 9 ? BLOCK.STONE : BLOCK.AIR };
  const [x, z] = [-4929, -4936];
  const pose = { origin: [x,9,z], turns: 0 };
  const trace = options => inspectExactTradePlotApproaches(world, site, contract, pose, options)[0].route;
  const lane = trace();
  assert.deepEqual(lane, Array.from({ length: 11 }, (_, i) => [x + 20, 10, z + 6 - i]));
  const reserved = hearthPlotReservation({ plan: { bounds: { min: [x-1,9,z-1], max: [x+83,28,z+85] } },
    approaches: [lane] });
  assert(reserved(x+19, z-1));
  assert(reserved(x+20, z-4));
  assert(!reserved(x+20, z-5));
  assert.equal(trace({ isReserved: (a, b) => a === x + 20 && b === z - 2 }).length, 8);
  world.surfaceLandmarkReserved = (a, y, b) => a === x + 20 && b === z - 4;
  assert.equal(trace().length, 10);
});
