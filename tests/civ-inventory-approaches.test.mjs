import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { originalInventoryInspections } from '../src/civilization/original-inventory-inspection.mjs';
import { seedApproachLength } from '../src/civilization/village-plot.mjs';
import { authorizeOrdinaryInstitutionHill, ordinaryTheaterHillDoorLanes } from '../src/civilization/ordinary-theater-hill.mjs';
import { intrinsicHearthContract } from '../tools/civilization/qualify-residential-building-family.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';

const root = process.env.BUILDER;
test('inspection approaches preserve each original north opening, terrain limits and biome',
  { skip: !root && 'set BUILDER to the frozen checkout' }, async () => {
    const { sources, inherited } = await openPinnedBuilderSources(root);
    const load = path => import(pathToFileURL(resolve(root,path)));
    const { createHearthFixtureContract } = await load('tools/building-pool/fixture-placement-contracts.mjs');
    const { createPlacementContract } = await load('src/building-pool/unified/placement.mjs');
    for (const row of originalInventoryInspections) {
      const { blueprint } = await readPinnedBlueprint(inherited, sources.get(row.canonicalId));
      const c = intrinsicHearthContract(blueprint, row.sourceVersion, 0, createHearthFixtureContract, createPlacementContract);
      const site = { classification: 'town', biome: blueprint.biome };
      assert.equal(createHash('sha256').update(JSON.stringify(c)).digest('hex'), row.placementContractSha256);
      const openings = blueprint.portals.filter(p => p.from === 'outside').map(p => p.at);
      assert.deepEqual(c.entrances, openings.map(at => ({ at, facing: 'north', road: true })));
      assert.equal(seedApproachLength(c,site,5), Math.max(5, openings[0][2] + 4));
      assert.equal(seedApproachLength(c,site,20),20);
      const lanes = ordinaryTheaterHillDoorLanes(c, { origin: [100,10,200], turns: 0 });
      assert.deepEqual(lanes, new Set(openings.flatMap(([x,,z]) =>
        Array.from({length:8}, (_,i) => [100+x, 200+z-i-1].join(',')))));
      assert.ok(await authorizeOrdinaryInstitutionHill(site,blueprint,c));
      for (const other of [{...site,classification:'city'}, {...site,biome:'foreign'}]) {
        assert.equal(seedApproachLength(c,other,5),5);
        assert.equal(await authorizeOrdinaryInstitutionHill(other,blueprint,c),null);
      }
      for (const mutation of [{sourceVersion:'0'.repeat(64)}, {orientations:[1]}, {setbacks:0},
          {maxFoundationDepth:5}, {maxSurfaceRise:5}, {foundations:c.foundations.slice(1)},
          {entrances:c.entrances.map(e => ({...e,road:false}))}]) {
        const altered = {...c,...mutation};
        assert.equal(seedApproachLength(altered,site,5),5);
        assert.equal(await authorizeOrdinaryInstitutionHill(site,blueprint,altered),null);
      }
    }
  });
