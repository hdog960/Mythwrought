import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { buildFrostlineCityWall, buildMossarchCityWall, buildSunrackCityWall }
  from '../../src/building-pool/unified/session58-medium-walls.mjs';
import { buildReedcrossCityWall, buildShalegateCityWall } from '../../src/building-pool/unified/regional-city-walls.mjs';
import { createWallPlacementContract, planWallPlacement } from '../../src/building-pool/unified/wall-placement.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const origin = [1024, 80, 1024];
const facings = ['north', 'east', 'south', 'west'];
const released = process.argv.includes('--session58');
const walls = released ? [buildSunrackCityWall, buildMossarchCityWall, buildFrostlineCityWall]
  : [buildShalegateCityWall, buildReedcrossCityWall];
const rows = walls.map(wall => wall()).map(blueprint => {
  const canonicalId = blueprint.id;
  const sourceVersion = digest(blueprint);
  const contactColumns = blueprint.modules.find(module => module.role === 'foundation').cells.length;
  const surfaceKind = released && blueprint.biome === 'enchanted-forest' ? 'enchanted' : blueprint.biome;
  const criteria = {
    sourceVersion, orientations: [0, 1, 2, 3], surfaceKinds: [surfaceKind],
    maxFoundationDepth: 1, maxFoundationCells: contactColumns, maxSurfaceRise: 0,
  };
  const contract = createWallPlacementContract(blueprint, criteria);
  const siteAdapter = {
    surfaceAt: () => ({ bearing: true, kind: surfaceKind, topY: origin[1] - 2 }),
    isClear: () => true, canUseEntrance: () => true, canConnectRoad: () => true,
  };
  const rotations = facings.map((facing, turns) => {
    const site = { origin, turns };
    const result = planWallPlacement(contract, site, siteAdapter);
    assert.equal(result.ok, true);
    assert.equal(result.foundationCells, contactColumns);
    assert.equal(result.entrances.length, 2 * blueprint.openings.length);
    assert.ok(result.entrances.every(anchor => anchor.facing === facing));
    assert.ok(result.reservations.every(box => box.min.every((value, axis) =>
      value >= result.envelope.min[axis] && box.max[axis] <= result.envelope.max[axis])));
    return {
      turns, envelope: result.envelope, entrances: result.entrances,
      reservationsSha256: digest(result.reservations), foundationSha256: digest(result.foundation),
    };
  });
  assert.deepEqual(planWallPlacement(contract, { origin, turns: 0 }, {
    ...siteAdapter,
    canConnectRoad: () => false,
  }), { ok: false, reason: 'road' });
  assert.deepEqual(planWallPlacement(contract, { origin, turns: 0 }, {
    ...siteAdapter,
    isClear: ({ min }) => min[1] !== origin[1] - 1,
  }), { ok: false, reason: 'foundation-clearance' });
  return {
    canonicalId, sourceVersion, criteria, contactColumns, origin,
    occupiedSpans: contract.occupiedSpanCount, routeClearances: contract.clearance.length - contract.occupiedSpanCount,
    blockedRoadAndFoundationRefused: true, rotations,
  };
});

const scope = 'Exact source placement contracts on disposable flat bearing adapters, covering oriented gate lanes and physical reservations.';
const filename = released ? 'session58-medium-walls' : 'regional-city-wall';
const output = new URL(`../../docs/building-pool/unified/qualification/${filename}-placement.json`, import.meta.url);
const expected = JSON.stringify({ scope, rows }, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(expected, await readFile(output, 'utf8'));
else await writeFile(output, expected);
console.log(`Verified ${rows.length} exact-version wall contracts across four orientations each.`);
