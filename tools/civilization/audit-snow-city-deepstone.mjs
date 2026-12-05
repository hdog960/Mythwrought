import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareCityServicePlacement, surveyCityServicePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { prepareOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillagePlot } from './village-plot-replay.mjs';

const [builder, ...extra] = process.argv.slice(2);
assert.ok(builder && !extra.length, 'Pass the pinned Builder checkout.');
const load = path => import(pathToFileURL(resolve(builder, path)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement }, { hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
]);
const id = 'r4:healers-house:snow:medium:01', { sourceVersion } = inherited.get(id);
const blueprint = await inherited.inspectBlueprint(id, sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
const { contract, overlay } = prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
const seed = -743, world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, 3, 4), before = world.save();
const origin = [2805, 8, 3701], turns = 0, [width, , depth] = blueprint.bounds;
const { candidate } = surveyCityServicePlot(world, site, contract, planBuildingPlacement, {
  centers: [[origin[0] + Math.floor(width / 2), origin[1], origin[2] + Math.floor(depth / 2)]], stride: 2, radius: 2,
  acceptPlacement(candidate) {
    const { plan } = candidate;
    return plan.turns === turns && plan.origin.every((value, axis) => value === origin[axis]) &&
      probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing);
  },
});
assert.ok(candidate);
const placementPreflight = prepareCityServicePlacement(() => world, site, contract, planBuildingPlacement, candidate);
assert.equal(placementPreflight.ok, true);
let record;
const replay = await replayVillagePlot({ world, overlay, plan: candidate.plan, approach: candidate.approaches[0],
  approachFill: candidate.approachFill, doorCrossing: hearthsDoorCrossing, site, measureUpper: true, placementPreflight,
  capture: value => { record = value; } });
assert.ok(record);
const { at } = housePositions(overlay, candidate.plan);
const cells = blueprint.cells.filter(({ asset }) => asset === 'live:deepstone');
assert.ok(cells.length > 0);
await inspectSavedVillageStage(record, reopened => {
  for (const cell of cells) assert.equal(reopened.get(...at(cell.at)), BLOCK.DEEPSTONE);
});
assert.deepEqual(world.save(), before);
console.log(JSON.stringify({ builderHead, id, sourceVersion, site, origin, turns, deepstoneCells: cells.length,
  nativeBlock: BLOCK.DEEPSTONE, stageSha256: sha(record), nativeSavePreserved: true, productionAdmitted: false, replay }, null, 2));
