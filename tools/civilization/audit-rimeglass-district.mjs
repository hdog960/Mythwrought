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
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { measureNorthRoofBudget } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { prepareProposedSnowHouse } from './proposed-snow-house-repair.mjs';
import { inspectSavedVillage, inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, hospitalPath, winterglassPath, northglazePath, flag, ...extra] = process.argv.slice(2);
const output = flag?.startsWith('--stage=') ? flag.slice('--stage='.length) : null;
assert.ok(builder && hospitalPath && winterglassPath && northglazePath && !extra.length && (!flag || output),
  'Pass pinned Builder, the hospital, Winterglass and Northglaze stages, and optionally --stage=PATH.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { planBuildingPlacement }, { validateBlueprint }, { createHearthFixtureContract },
  { hearthsDoorCrossing, buildHearthsDoorSuccessor }, hospital, winterglass, northglaze, hospitalProof, winterProof, northProof] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'), load('src/building-pool/roadmap-1a/legacy-schema.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'), load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  read(hospitalPath), read(winterglassPath), read(northglazePath), read(new URL('v328-snow-district-infirmary-native.json', evidence)),
  read(new URL('v328-winterglass-linked-native.json', evidence)), read(new URL('v328-northglaze-linked-native.json', evidence)),
]);
const { scope } = hospitalProof, { record } = hospital;
const predecessorSha256 = hospitalProof.replay.stage.sha256;
assert.equal(sha(record), predecessorSha256);
assert.equal(sha(winterglass.extension.record), winterProof.replay.stage.sha256);
assert.equal(sha(northglaze.extension.record), northProof.replay.stage.sha256);
const { stage: previous } = openVillagePlacementStage(record, scope);
const world = await inspectSavedVillageStage(record, loaded => loaded);
const site = discoverSettlementSite(world, 3, 4), before = world.save();
assert.equal(site.id, scope.site);
const routes = [winterglass.approach, northglaze.approach, hospitalProof.link];
assert.deepEqual(routes.map(route => route.length), [65, 258, 14]);
const occupied = new Set([...before.edits, ...world.pack2Snapshot().cells, ...routes.flat()].map(([x, , z]) => x + ',' + z));
const reserved = (x, z) => occupied.has(x + ',' + z);

const id = 'r1:house:snow:large:002';
const material = await prepareProposedSnowHouse(inherited, id, validateBlueprint);
const { successor, version } = material;
const originalRoof = measureNorthRoofBudget(material.roof);
assert.equal(originalRoof.viable.length, 0);
const origin = [2799, 10, 3781], turns = 2;
const contract = createHearthFixtureContract(successor, { sourceVersion: version, turns,
  maxFoundationCells: successor.placements.filter(cell => cell.role === 'foundation').length * 4 });
const overlay = buildHearthsDoorSuccessor(successor), [width, , depth] = contract.dimensions;
const { candidate } = surveyHearthCityPlot(world, site, contract, planBuildingPlacement, {
  centers: [[origin[0] + Math.floor(width / 2), origin[1], origin[2] + Math.floor(depth / 2)]],
  stride: 2, radius: 2, supportApproach: true, isReserved: reserved,
  acceptPlacement(candidate) {
    return candidate.plan.origin.every((value, axis) => value === origin[axis]) &&
      probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing);
  },
});
assert.ok(candidate);
const junction = [2820, 9, 3749], neighbor = [2819, 9, 3749];
assert.equal(world.get(junction[0], junction[1] - 1, junction[2]), VILLAGE_ROAD_PAVING_ID);
const parcel = hearthPlotReservation(candidate);
const connected = findVillageConnection(world, site, neighbor, candidate.approaches[0].at(-1),
  (x, z) => reserved(x, z) || parcel(x, z));
assert.ok(connected?.forward.ok && connected.reverse.ok);
const link = [junction, ...connected.route];
assert.equal(link.length, 107);
let fixture;
const replay = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256: predecessorSha256,
  seed: scope.seed, site, additions: [{ blueprint: successor, contract, candidate, reserved, supportApproach: true, links: [{ route: link }] }],
  planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing, preparePlot: prepareHearthCityPlacement,
  extension: 'rimeglass-snow-repair', retainedRoutes: routes, measureStage: true, captureStage: value => { fixture = value; } });
assert.equal(replay.stage.sha256, '128f835b776c8f449c98d5bfe914811eb05bcd4cdca4f3944285cae5053bfda1');
const { stage } = openVillagePlacementStage(fixture.record, scope);
assert.deepEqual(stage.before, previous.staged);
assert.deepEqual(stage.plots, [...previous.plots, { canonicalId: id, sourceVersion: version, origin, turns }]);
const { at } = housePositions(overlay, candidate.plan);
const fixtures = await inspectSavedVillage(fixture, reopened => {
  for (const cell of material.roof) assert.equal(reopened.get(...at(cell.at)), BLOCK.WOOD);
  const shelf = reopened.pack5Layer.cell(at(material.shelf.at)), mount = reopened.manual14Layer.get(at(material.mountAt));
  assert.equal(shelf.variant, 'scholar-oak-stack');
  assert.deepEqual(mount.supports, [at(material.backingAt)]);
  assert.equal(reopened.get(...at(material.backingAt)), BLOCK.WOOD);
  return { shelf: shelf.anchor, mount: mount.at, backing: mount.supports[0], timberRoofCells: material.roof.length };
});
assert.deepEqual(world.save(), before);
if (output) await writeFile(output, JSON.stringify({ ...fixture, scope }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, title: successor.title, sourceVersion: material.sourceVersion,
  proposedVersion: version, originalRoof, origin, turns, junction, link, fixtures, predecessorSha256,
  stockEntrance: { anchor: candidate.plan.entrances[0], from: fixture.access.from }, productionAdmitted: false, replay }, null, 2));
