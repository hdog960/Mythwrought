import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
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

const [builder, linkedPath, flag, ...extra] = process.argv.slice(2);
const stagePath = flag?.startsWith('--stage=') ? flag.slice('--stage='.length) : null;
assert.ok(builder && linkedPath && !extra.length && (!flag || stagePath),
  'Pass pinned Builder, the linked Winterglass stage, and optionally --stage=PATH.');
const load = path => import(pathToFileURL(resolve(builder, path)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const evidenceRoot = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createHearthFixtureContract }, { planBuildingPlacement }, { validateBlueprint },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, linked, frostpine, winterglass] = await Promise.all([
  openPinnedBuilderSources(builder), load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/unified/placement.mjs'), load('src/building-pool/roadmap-1a/legacy-schema.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), read(linkedPath),
  read(new URL('v328-frostpine-native-repair.json', evidenceRoot)), read(new URL('v328-winterglass-linked-native.json', evidenceRoot)),
]);
const { scope } = winterglass, { seed, generator } = scope;
const record = linked.extension.record, predecessorSha256 = winterglass.replay.stage.sha256;
assert.equal(sha(linked.predecessor), frostpine.placementSha256);
assert.equal(sha(record), predecessorSha256);
assert.equal(linked.approach.length, winterglass.connection);
const { stage: previous } = openVillagePlacementStage(record, scope);
assert.deepEqual(previous.plots, [frostpine, winterglass].map(({ id, proposedVersion, origin }) =>
  ({ canonicalId: id, sourceVersion: proposedVersion, origin, turns: 0 })));
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, 3, 4), before = world.save();
assert.equal(site.id, scope.site);

const frostpineMaterial = await prepareProposedSnowHouse(inherited, frostpine.id, validateBlueprint);
const frostpineContract = createHearthFixtureContract(frostpineMaterial.successor, { sourceVersion: frostpine.proposedVersion, turns: 0,
  maxFoundationCells: frostpineMaterial.successor.placements.filter(cell => cell.role === 'foundation').length * 4 });
const [x, y, z] = frostpine.origin, [w, , d] = frostpineContract.dimensions;
const { candidate: first } = surveyHearthCityPlot(world, site, frostpineContract, planBuildingPlacement, {
  centers: [[x + Math.floor(w / 2), y, z + Math.floor(d / 2)]], stride: 2, radius: 2, supportApproach: true,
  acceptPlacement: ({ plan }) => plan.origin.every((value, axis) => value === frostpine.origin[axis]),
});
assert.ok(first);
const [second] = linked.extension.neighborhood;
assert.deepEqual(second.plan, winterglass.plan);
const parcels = [first, second].map(hearthPlotReservation);
const retainedPath = new Set(linked.approach.map(([x, , z]) => x + ',' + z));
const reserved = (x, z) => retainedPath.has(x + ',' + z) || parcels.some(reserves => reserves(x, z));
const id = 'r1:house:snow:medium:005', material = await prepareProposedSnowHouse(inherited, id, validateBlueprint);
const originalRoof = measureNorthRoofBudget(material.roof);
assert.equal(originalRoof.smallestPeak, 18216);
assert.equal(originalRoof.viable.length, 0);
const contract = createHearthFixtureContract(material.successor, { sourceVersion: material.version, turns: 0,
  maxFoundationCells: material.successor.placements.filter(cell => cell.role === 'foundation').length * 4 });
const overlay = buildHearthsDoorSuccessor(material.successor);
let candidate, route, stage;
const centers = [[2817, 9, 3720], [2824, 9, 3765], [2813, 8, 3486], [2804, 9, 3434], [2740, 9, 3574]];
const replay = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256: predecessorSha256,
  seed, site, extension: 'northglaze-snow-repair', planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing,
  preparePlot: prepareHearthCityPlacement, retainedRoutes: [linked.approach], measureStage: true,
  captureStage: value => { stage = value; },
  additions(staged) {
    ({ candidate } = surveyHearthCityPlot(staged, site, contract, planBuildingPlacement, {
      centers, stride: 2, radius: 24, supportApproach: true, isReserved: reserved,
      acceptPlacement(plot) {
        if (!probeNaturalHearthEntrance(world, overlay, plot, hearthsDoorCrossing)) return false;
        const end = plot.approaches[0].at(-1), parcel = hearthPlotReservation(plot);
        const distance = ([x, , z]) => Math.abs(x - end[0]) + Math.abs(z - end[2]);
        const starts = linked.approach.toSorted((a, b) => distance(a) - distance(b)).slice(0, 3);
        for (const start of starts) {
          const connection = findVillageConnection(staged, site, start, end, (x, z) => reserved(x, z) || parcel(x, z));
          if (connection?.forward.ok && connection.reverse.ok) { route = connection.route; return true; }
        }
        return false;
      },
    }));
    assert.ok(candidate, 'No separate native Northglaze plot connected to the earlier route');
    return [{ blueprint: material.successor, contract, candidate, reserved, supportApproach: true, links: [{ route }] }];
  },
});
const { at } = housePositions(overlay, candidate.plan);
const restored = await inspectSavedVillageStage(stage.record, loaded => {
  for (const cell of material.roof) assert.equal(loaded.get(...at(cell.at)), BLOCK.WOOD);
  const shelf = loaded.pack5Layer.cell(at(material.shelf.at));
  const mount = loaded.manual14Layer.get(at(material.mountAt));
  assert.equal(shelf.variant, 'scholar-oak-stack');
  assert.deepEqual(mount.supports, [at(material.backingAt)]);
  return { shelf: shelf.anchor, mount: mount.at, backing: mount.supports[0], timberRoofCells: material.roof.length };
});
assert.deepEqual(world.save(), before);
if (stagePath) await writeFile(stagePath, JSON.stringify({ predecessor: record, extension: stage, approach: route }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, sourceVersion: material.sourceVersion, proposedVersion: material.version,
  origin: candidate.plan.origin, originalRoof, predecessorSha256, junction: route[0], connection: route.length,
  restored, productionAdmitted: false, replay }, null, 2));
