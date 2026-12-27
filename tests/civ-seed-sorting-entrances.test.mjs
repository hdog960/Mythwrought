import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { originalSeedSorting } from '../src/civilization/original-seed-sorting.mjs';
import { seedApproachLength } from '../src/civilization/village-plot.mjs';
import { authorizeOrdinaryInstitutionHill, ordinaryTheaterHillDoorLanes,
  supportsOrdinaryInstitutionHillSite } from '../src/civilization/ordinary-theater-hill.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { intrinsicHearthContract } from '../tools/civilization/qualify-residential-building-family.mjs';

const expected = new Map([
  ['r1:farm-barn:enchanted-forest:medium:002', [25, 3, 'north', 7]],
  ['r1:greenhouse:mountain:medium:002', [15, 3, 'north', 7]],
  ['r1:greenhouse:mountain:large:003', [18, 5, 'north', 9]],
  ['r1:greenhouse:temperate:large:004', [30, 1, 'north', 5]],
  ['r1:greenhouse:desert:large:003', [12, 48, 'south', 7]],
  ['r1:greenhouse:enchanted-forest:large:003', [39, 10, 'north', 14]],
  ['r1:greenhouse:snow:large:004', [44, 4, 'north', 8]],
]);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('only the seven exact seed originals are registered for their own Town biome', () => {
  assert.equal(originalSeedSorting.length, expected.size);
  assert.deepEqual(new Set(originalSeedSorting.map(row => row.canonicalId)), new Set(expected.keys()));
  for (const row of originalSeedSorting) {
    const site = { classification: 'town', biome: row.canonicalId.split(':')[2] };
    assert.equal(supportsOrdinaryInstitutionHillSite(site, row), true);
    assert.equal(supportsOrdinaryInstitutionHillSite({ ...site, classification: 'city' }, row), false);
    assert.equal(supportsOrdinaryInstitutionHillSite({ ...site, biome: 'foreign' }, row), false);
    assert.equal(supportsOrdinaryInstitutionHillSite(site, { ...row, sourceVersion: '0'.repeat(64) }), false);
    assert.equal(seedApproachLength({ ...row, canonicalId: 'foreign' }, site, 5), 5);
  }
});

const root = process.env.BUILDER;
let pinned;
async function openBuilder() {
  const load = path => import(pathToFileURL(resolve(root, path)));
  const { createHearthFixtureContract } = await load('tools/building-pool/fixture-placement-contracts.mjs');
  const { createPlacementContract } = await load('src/building-pool/unified/placement.mjs');
  return { ...await openPinnedBuilderSources(root), createHearthFixtureContract, createPlacementContract };
}

for (const row of originalSeedSorting) {
  const { canonicalId, sourceVersion } = row;
  test(row.building + ' retains its pinned threshold and authenticates the whole hill contract',
    { skip: !root && 'set BUILDER to the frozen checkout' }, async () => {
      const { sources, inherited, createHearthFixtureContract, createPlacementContract } = await (pinned ??= openBuilder());
      const source = sources.get(canonicalId);
      assert.equal(source.version, sourceVersion);
      const { blueprint } = await readPinnedBlueprint(inherited, source);
      const contract = intrinsicHearthContract(blueprint, sourceVersion, 0, createHearthFixtureContract, createPlacementContract);
      assert.equal(digest(contract), row.placementContractSha256);
      const [x, z, facing, length] = expected.get(canonicalId);
      const site = { classification: 'town', biome: blueprint.biome };
      assert.deepEqual(contract.entrances, [{ at: [x, 1, z], facing, road: true }]);
      assert.equal(seedApproachLength(contract, site, 5), length);
      assert.equal(seedApproachLength(contract, site, 20), 20);
      const dir = facing === 'north' ? -1 : 1;
      const lanes = ordinaryTheaterHillDoorLanes(contract, { origin: [100, 10, 200], turns: 0 });
      assert.deepEqual(lanes, new Set(Array.from({ length: 8 }, (_, i) => [100 + x, 200 + z + dir * (i + 1)].join(','))));
      assert.equal(ordinaryTheaterHillDoorLanes(contract, { origin: [100, 10, 200], turns: 1 }), null);
      const clear = ([cx, , cz]) => cx === x && dir * (cz - z) > 0;
      assert.equal(blueprint.placements.some(p => clear(p.at)), false);
      assert.ok(await authorizeOrdinaryInstitutionHill(site, blueprint, contract));

      for (const change of [{ classification: 'village' }, { classification: 'city' }, { biome: 'foreign' }]) {
        const other = { ...site, ...change };
        assert.equal(seedApproachLength(contract, other, 5), 5);
        assert.equal(await authorizeOrdinaryInstitutionHill(other, blueprint, contract), null);
      }
      for (const mutate of [
        c => { c.sourceVersion = '0'.repeat(64); }, c => { c.canonicalId += '-copy'; },
        c => { c.dimensions[1]++; }, c => { c.setbacks++; }, c => { c.orientations = [1]; },
        c => { c.entrances[0].at[0]++; }, c => { c.entrances[0].road = false; },
        c => { c.entrances[0].facing = 'east'; }, c => { c.entrances.push(c.entrances[0]); },
        c => { c.maxSurfaceRise++; }, c => { c.maxFoundationDepth++; }, c => { c.maxFoundationCells++; },
        c => { c.surfaceKinds = ['foreign']; }, c => { c.foundations.pop(); },
        c => { c.foundations[0] = [x, z + dir]; },
      ]) {
        const changed = structuredClone(contract);
        mutate(changed);
        assert.equal(seedApproachLength(changed, site, 5), 5);
        assert.equal(await authorizeOrdinaryInstitutionHill(site, blueprint, changed), null);
      }
      // A changed contact outside the approach is still rejected by the full digest.
      const moved = structuredClone(contract);
      moved.foundations.reverse();
      assert.equal(await authorizeOrdinaryInstitutionHill(site, blueprint, moved), null);
      const closed = structuredClone(blueprint);
      closed.portals.find(p => p.from === 'outside').passable = false;
      assert.equal(await authorizeOrdinaryInstitutionHill(site, closed, contract), null);
    });
}
