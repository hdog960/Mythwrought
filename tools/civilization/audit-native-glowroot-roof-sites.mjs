import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverProceduralSettlementSite, readSettlementBearingColumn } from '../../src/civilization/site-discovery.mjs';
import { surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { measureNorthRoofBudget } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, region, ...extra] = process.argv.slice(2);
assert.ok(builder && /^-?\d+,-?\d+,-?\d+$/.test(region ?? '') && !extra.length,
  'Pass the pinned Builder checkout and the admitted v55 Enchanted Forest town seed,regionX,regionZ.');
const [seed, rx, rz] = region.split(',').map(Number);
assert.ok(seed === (seed | 0) && [rx, rz].every(value => Number.isSafeInteger(value) && Math.abs(value) <= 1_000_000));
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ builderHead, inherited }, { createPlacementContract, planBuildingPlacement }, { createHearthFixtureContract },
  { resolvePack4BuilderBlueprint }] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'), load('src/block-packs/pack-4/builder-handoff.mjs'),
]);
const canonicalId = 'r1:house:enchanted-forest:small:001';
const { sourceVersion } = inherited.get(canonicalId);
const { blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), sourceVersion);
assert.equal(await inherited.loadBlueprint(canonicalId, { settlement: 'town', version: sourceVersion }), null);
assert.ok(!fixture || fixture.placement.orientations.includes(0));
const contract = fixture ? createPlacementContract({ ...fixture.placement, orientations: [0] }) : createHearthFixtureContract(blueprint, {
  sourceVersion, turns: 0, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
});
assert.deepEqual(contract.orientations, [0]);
const { viable, vertexLimit } = measureNorthRoofBudget(blueprint.placements);
const yByPhase = new Map();
for (const { x, y, z } of viable) {
  const key = x + ',' + z;
  const heights = yByPhase.get(key) ?? new Set();
  heights.add(y);
  yByPhase.set(key, heights);
}
const { placements } = resolvePack4BuilderBlueprint(blueprint);
const occupied = new Set(blueprint.placements.map(cell => cell.at.join(',')));
const supportGaps = placements.filter(row => row.supportAt && !occupied.has(row.supportAt.join(',')))
  .map(({ at, asset, candidateId, supportAt }) => ({ at, asset, candidateId, supportAt }));
const previewWindowChoices = placements.filter(row => row.asset === 'pack4:031').map(({ at, candidateId }) => ({ at, candidateId }));

const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const before = world.save(), water = world.pack2Snapshot();
const site = discoverProceduralSettlementSite(world, rx, rz);
assert.equal(site?.classification, 'town');
assert.equal(site.biome, 'enchanted-forest');
const [cx, cy, cz] = site.center, [width, , depth] = contract.dimensions;
const halfW = Math.floor(width / 2), halfD = Math.floor(depth / 2), reach = 48;
const phase = value => value - Math.floor(value / CHUNK_SIZE) * CHUNK_SIZE;
const columns = new Map(), surfaceRefusals = {}, candidateFootings = [];
const bearingColumnAt = (x, z) => {
  const key = x + ',' + z;
  if (!columns.has(key)) columns.set(key, readSettlementBearingColumn(world, x, z));
  return columns.get(key);
};
let tested = 0;
for (let centerZ = cz - reach; centerZ <= cz + reach; centerZ++) {
  for (let centerX = cx - reach; centerX <= cx + reach; centerX++) {
    const x = centerX - halfW, z = centerZ - halfD;
    const heights = yByPhase.get(phase(x) + ',' + phase(z));
    if (!heights) continue;
    tested++;
    let refusal = null;
    const result = surveyHearthTownPlot(world, site, contract, (source, pose, terrain) => {
      if (pose.origin[0] === x && pose.origin[2] === z && !heights.has(pose.origin[1])) {
        refusal = 'roof-footing-height';
        return { ok: false, reason: refusal };
      }
      return planBuildingPlacement(source, pose, terrain);
    }, {
      radius: 1, stride: 1, centers: [[centerX, cy, centerZ]], supportApproach: true, detourApproach: true,
      bearingColumnAt, acceptPlacement: ({ plan }) => plan.origin[0] === x && plan.origin[2] === z,
    });
    if (result.candidate) {
      const { plan, approaches } = result.candidate;
      candidateFootings.push({ origin: plan.origin, turns: plan.turns, foundationCells: plan.foundationCells, approaches });
    } else {
      const reason = refusal ?? 'native-plot';
      surfaceRefusals[reason] = (surfaceRefusals[reason] ?? 0) + 1;
    }
  }
}
assert.deepEqual(world.save(), before);
assert.deepEqual(world.pack2Snapshot(), water);
console.log(JSON.stringify({ builderHead, site, canonicalId, sourceVersion, reach, vertexLimit, tested,
  roofAlignments: viable, candidateFootings, surfaceRefusals, nativeBearingColumns: columns.size,
  previewWindowChoices, supportGaps, sourceSavePreserved: true, productionAdmitted: false }, null, 2));
