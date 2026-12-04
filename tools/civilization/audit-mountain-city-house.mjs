import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_PEAKS_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { surveyHearthCityPlot, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, mode, ...extra] = process.argv.slice(2);
assert.ok(builder && !extra.length && [undefined, '--district'].includes(mode),
  'Pass the clean detached Builder checkout and optional --district');
const { builderHead, builderTree, inherited: catalog } = await openPinnedBuilderSources(builder);
const { createPlacementContract, planBuildingPlacement } = await import(pathToFileURL(resolve(builder,
  'src/building-pool/unified/placement.mjs')));
const canonicalId = 'r1:house:mountain:medium:010';
const sourceVersion = 'bceb2a314b84ec634ca4f7444ae0fe7059e950ad52d1fef02fa6e12d5f626e1e';
const sha = value => createHash('sha256').update(value).digest('hex');
const { entry, blueprint, fixture } = await catalog.inspectPlacementSource(canonicalId, sourceVersion);
assert.equal(entry.size, 'medium');
assert.equal(fixture.qualification, 'provisional');
assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
const sourceReceipt = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
assert.equal(sha(sourceReceipt), fixture.testedSite.evidenceSha256);
assert.equal(await catalog.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion }), null);

const contract = createPlacementContract(fixture.placement);
const seed = 10301, world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, -4, 1);
assert.equal(site?.id, 'civ:surface-v1:10301:-4:1');
assert.equal(site.classification, 'city');
assert.equal(site.biome, 'mountain');
const original = { base: world.save(), pack2: world.pack2Snapshot() };
assert.equal(surveyHearthVillagePlot(world, site, contract, planBuildingPlacement).attempts, 0);
const [cx, cy, cz] = site.center;
const options = mode === '--district' ? { radius: 24,
  centers: [[cx - 80, cy, cz], [cx + 80, cy, cz], [cx, cy, cz - 80], [cx, cy, cz + 80]] } : {};
const { candidate, ...survey } = surveyHearthCityPlot(world, site, contract, planBuildingPlacement, {
  ...options,
  acceptPlacement: ({ approaches }) => approaches.every(approach => {
    const route = approach.map(([x, feet, z]) => ({ x, feet, z }));
    return traverseRetainedDescent(world, route).ok && traverseRetainedDescent(world, route.toReversed()).ok;
  }),
});
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, original);
const accepted = candidate ? {
  origin: candidate.plan.origin, turns: candidate.plan.turns, approaches: candidate.approaches,
  foundationCells: candidate.plan.foundationCells, contactColumns: candidate.plan.foundation.length,
  footprint: candidate.plan.bounds,
} : null;
console.log(JSON.stringify({ builderHead, builderTree, generator, seed, site, canonicalId, sourceVersion, sourceDimensions: entry.dimensions,
  foundationLimits: { count: contract.maxFoundationCells, depth: contract.maxFoundationDepth, rise: contract.maxSurfaceRise },
  search: { radius: options.radius ?? site.radius, centers: options.centers ?? [site.center] },
  ...survey, accepted, productionAdmitted: false, savePreserved: true }, null, 2));
