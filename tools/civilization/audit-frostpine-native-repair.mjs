import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthCityPlacement, surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { measureNorthRoofBudget } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { prepareProposedSnowHouse } from './proposed-snow-house-repair.mjs';
import { inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillagePlot } from './village-plot-replay.mjs';

const [builder, flag, ...extra] = process.argv.slice(2);
const stagePath = flag?.startsWith('--stage=') ? flag.slice('--stage='.length) : null;
assert.ok(builder && !extra.length && (!flag || stagePath), 'Pass pinned Builder and optionally --stage=PATH.');
const load = path => import(pathToFileURL(resolve(builder, path)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ inherited, builderHead }, { createHearthFixtureContract }, { planBuildingPlacement }, { validateBlueprint },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/unified/placement.mjs'), load('src/building-pool/roadmap-1a/legacy-schema.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
]);
const id = 'r1:house:snow:medium:004';
const { successor, sourceVersion, version, roof, shelf, oldMount, mountAt, backingAt } =
  await prepareProposedSnowHouse(inherited, id, validateBlueprint);
const originalRoof = measureNorthRoofBudget(roof);
assert.equal(originalRoof.smallestPeak, 14904);
assert.equal(originalRoof.viable.length, 0);
const contract = createHearthFixtureContract(successor, { sourceVersion: version, turns: 0,
  maxFoundationCells: successor.placements.filter(cell => cell.role === 'foundation').length * 4 });
const overlay = buildHearthsDoorSuccessor(successor);

const seed = -743, world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, 3, 4), before = world.save();
const origin = [2811, 8, 3713], [width, , depth] = contract.dimensions;
const { candidate } = surveyHearthCityPlot(world, site, contract, planBuildingPlacement, {
  centers: [[origin[0] + Math.floor(width / 2), origin[1], origin[2] + Math.floor(depth / 2)]],
  stride: 2, radius: 2, supportApproach: true,
  acceptPlacement(candidate) {
    return candidate.plan.origin.every((value, axis) => value === origin[axis]) &&
      probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing);
  },
});
assert.ok(candidate);
const placementPreflight = prepareHearthCityPlacement(() => world, site, contract, planBuildingPlacement, candidate, { supportApproach: true });
assert.equal(placementPreflight.ok, true);
let record;
const replay = await replayVillagePlot({ world, overlay, plan: candidate.plan, approach: candidate.approaches[0],
  approachFill: candidate.approachFill, doorCrossing: hearthsDoorCrossing, site, measureUpper: true, placementPreflight,
  capture: value => { record = value; } });
assert.equal(sha(record), 'a24cf860aa98f94dd152460281601ad857fa509eafbf446bb144f40b026988be');
const { at } = housePositions(overlay, candidate.plan);
const { shelfPlacement, mount } = await inspectSavedVillageStage(record, reopened => {
  for (const cell of roof) assert.equal(reopened.get(...at(cell.at)), BLOCK.WOOD);
  const entry = reopened.pack5Layer.cell(at(shelf.at));
  const repairedMount = reopened.manual14Layer.get(at(mountAt));
  assert.equal(entry.symbolicId, shelf.asset);
  assert.equal(entry.variant, 'scholar-oak-stack');
  assert.equal(repairedMount.asset, oldMount.asset);
  assert.equal(repairedMount.orientation, 3);
  assert.deepEqual(repairedMount.supports, [at(backingAt)]);
  assert.equal(reopened.get(...at(backingAt)), BLOCK.WOOD);
  return { shelfPlacement: { at: entry.anchor, asset: entry.symbolicId, variant: entry.variant },
    mount: { at: repairedMount.at, backing: repairedMount.supports[0], orientation: repairedMount.orientation,
      numericId: repairedMount.numericId } };
});
assert.deepEqual(world.save(), before);
if (stagePath) await writeFile(stagePath, record, { flag: 'wx' });
console.log(JSON.stringify({ builderHead, seed, site, id, sourceVersion, proposedVersion: version, origin, originalRoof,
  timberRoofCells: roof.length, roofWitness: at(roof[0].at), shelfPlacement, mount,
  accepted: { entrances: candidate.plan.entrances }, approachFill: candidate.approachFill,
  placementSha256: sha(record), untouchedSourceWorld: true, productionAdmitted: false, replay }, null, 2));
