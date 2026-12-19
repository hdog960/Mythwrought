import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthCityPlacement, surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { measureNorthRoofBudget } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { prepareProposedSnowHouse } from './proposed-snow-house-repair.mjs';
import { inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, frostpinePath, flag, ...extra] = process.argv.slice(2);
const stagePath = flag?.startsWith('--stage=') ? flag.slice('--stage='.length) : null;
assert.ok(builder && frostpinePath && !extra.length && (!flag || stagePath),
  'Pass pinned Builder, the native Frostpine stage, and optionally --stage=PATH.');
const load = path => import(pathToFileURL(resolve(builder, path)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ inherited, builderHead }, { createHearthFixtureContract }, { planBuildingPlacement }, { validateBlueprint },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, record, proof] = await Promise.all([
  openPinnedBuilderSources(builder), load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/unified/placement.mjs'), load('src/building-pool/roadmap-1a/legacy-schema.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), readFile(frostpinePath, 'utf8'),
  readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v328-frostpine-native-repair.json', import.meta.url), 'utf8').then(JSON.parse),
]);
assert.equal(sha(record), proof.placementSha256);
const scope = villagePlacementStageScope(record);
const { seed, generator } = scope;
const { stage: previous } = openVillagePlacementStage(record, scope);
assert.deepEqual(previous.plots, [{ canonicalId: proof.id, sourceVersion: proof.proposedVersion, origin: proof.origin, turns: 0 }]);
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, 3, 4), before = world.save();
assert.equal(site.id, scope.site);

function fixture({ successor, version }) {
  return { overlay: buildHearthsDoorSuccessor(successor), contract: createHearthFixtureContract(successor, { sourceVersion: version, turns: 0,
    maxFoundationCells: successor.placements.filter(cell => cell.role === 'foundation').length * 4 }) };
}
const frostpine = fixture(await prepareProposedSnowHouse(inherited, proof.id, validateBlueprint));
const [x, y, z] = proof.origin, [w, , d] = frostpine.contract.dimensions;
const { candidate: prior } = surveyHearthCityPlot(world, site, frostpine.contract, planBuildingPlacement, {
  centers: [[x + Math.floor(w / 2), y, z + Math.floor(d / 2)]], stride: 2, radius: 2, supportApproach: true,
  acceptPlacement: ({ plan }) => plan.origin.every((value, axis) => value === proof.origin[axis]),
});
assert.ok(prior);
assert.deepEqual(prior.plan.entrances, proof.accepted.entrances);
assert.deepEqual(prior.approachFill, proof.approachFill);
const reserved = hearthPlotReservation(prior);
const id = 'r1:house:snow:medium:003';
const material = await prepareProposedSnowHouse(inherited, id, validateBlueprint);
const originalRoof = measureNorthRoofBudget(material.roof);
assert.equal(originalRoof.smallestPeak, 16560);
assert.equal(originalRoof.viable.length, 0);
const { overlay, contract } = fixture(material);
const centers = [[2817, 9, 3720], [2824, 9, 3765], [2813, 8, 3486], [2804, 9, 3434], [2740, 9, 3574]];
let candidate, route, extension;
const replay = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256: proof.placementSha256,
  seed, site, extension: 'winterglass-snow-repair', planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing,
  predecessorHouse: { overlay: frostpine.overlay, plan: prior.plan, approach: prior.approaches[0] },
  preparePlot: prepareHearthCityPlacement, measureStage: true, captureStage: value => { extension = value; },
  additions(staged) {
    ({ candidate } = surveyHearthCityPlot(staged, site, contract, planBuildingPlacement, {
      centers, stride: 2, radius: 24, supportApproach: true, isReserved: reserved,
      acceptPlacement(plot) {
        if (!probeNaturalHearthEntrance(world, overlay, plot, hearthsDoorCrossing)) return false;
        const parcel = hearthPlotReservation(plot);
        const connection = findVillageConnection(staged, site, prior.approaches[0].at(-1), plot.approaches[0].at(-1),
          (x, z) => reserved(x, z) || parcel(x, z));
        if (!connection?.forward.ok || !connection.reverse.ok) return false;
        route = connection;
        return true;
      },
    }));
    assert.ok(candidate, 'No separate native Winterglass plot connected to Frostpine');
    return [{ blueprint: material.successor, contract, candidate, reserved, supportApproach: true, links: [route] }];
  },
});
const { at } = housePositions(overlay, candidate.plan);
const retained = await inspectSavedVillageStage(extension.record, loaded => {
  for (const cell of material.roof) assert.equal(loaded.get(...at(cell.at)), BLOCK.WOOD);
  const shelf = loaded.pack5Layer.cell(at(material.shelf.at));
  const mount = loaded.manual14Layer.get(at(material.mountAt));
  assert.equal(shelf.variant, 'scholar-oak-stack');
  assert.deepEqual(mount.supports, [at(material.backingAt)]);
  assert.equal(loaded.get(...at(material.backingAt)), BLOCK.WOOD);
  return { shelf: shelf.anchor, mount: mount.at, backing: mount.supports[0], timberRoofCells: material.roof.length };
});
assert.deepEqual(world.save(), before);
if (stagePath) await writeFile(stagePath, JSON.stringify({ predecessor: record, extension, approach: route.route }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, sourceVersion: material.sourceVersion, proposedVersion: material.version,
  origin: candidate.plan.origin, originalRoof, plan: candidate.plan, predecessorSha256: proof.placementSha256,
  connection: route.route.length, retained, productionAdmitted: false, replay }, null, 2));
