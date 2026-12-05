import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareCityServicePlacement } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { connectCityService, openTownService } from './town-service-survey.mjs';
import { auditSavedTradeMaterials, inspectSavedVillageStage, probeNaturalTradeEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, gateStage, stageFlag, ...extra] = process.argv.slice(2);
const stagePath = stageFlag?.startsWith('--stage=') && stageFlag.slice(8);
assert.ok(builder && gateStage && !extra.length && (!stageFlag || stagePath),
  'Pass the pinned Builder and connected Duneclasp gate witness, with optional --stage=PATH.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement }, sourceFixture, district, gates] = await Promise.all([
  openPinnedBuilderSources(builder), import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs'))), read(gateStage),
  read(new URL('v320-duneclasp-district-native.json', archive)), read(new URL('v321-duneclasp-connected-gates-native.json', archive)),
]);
assert.equal(builderHead, district.builderHead);
assert.equal(sha(sourceFixture.record), gates.witness.sha256);
const { scope } = gates;
const { stage: predecessor } = openVillagePlacementStage(sourceFixture.record, scope);
assert.equal(sha(JSON.stringify(predecessor.staged)), gates.saveSha256);
const world = await inspectSavedVillageStage(sourceFixture.record, world => world);
const site = discoverSettlementSite(world, -9, 10);
assert.ok(site?.classification === 'city' && site.id === scope.site);
const before = world.save();
const spot = (x, z) => x + ',' + z;
const occupied = new Set(before.edits.map(([x, , z]) => spot(x, z)));
for (const [x, , z] of world.pack2Snapshot().cells) occupied.add(spot(x, z));
const reserves = [];
const inside = (x, z) => x >= -6664 && x < -6316 && z > 7959 && z < 8297;
const blocked = (x, z) => !inside(x, z) || occupied.has(spot(x, z));
const [x, y, z] = site.center;
const centers = [[-130, 95], [-90, 135], [-145, 165], [-35, 110], [-60, 145], [-110, 205], [-150, 235], [-105, 260]]
  .map(([dx, dz]) => [x + dx, y, z + dz]);
const road = district.placed.map(({ approach }) => approach.at(-1));
const additions = [], surveys = [];
let traceTradeNavigation;
for (const id of ['r2:market-square:desert:medium:04', 'r2:bookshop:desert:medium:04']) {
  const { sourceVersion } = inherited.get(id);
  const source = await openTownService({ builder, inherited, createPlacementContract }, id, sourceVersion, 'city');
  traceTradeNavigation = source.traceTradeNavigation;
  const priorReservations = [...reserves];
  const reserved = (x, z) => blocked(x, z) || priorReservations.some(check => check(x, z));
  let blockedEntrance = 0;
  const result = connectCityService({ terrain: world, site, source, road, centers, radius: 8, stride: 2, isReserved: reserved,
    planBuildingPlacement, reserveApproaches: true,
    acceptPlacement(candidate) {
      if (probeNaturalTradeEntrance(world, source, candidate)) return true;
      blockedEntrance++;
      return false;
    },
  });
  const { candidate, attempts, refusals } = result;
  assert.ok(candidate, JSON.stringify({ id, attempts, refusals, blockedEntrance }));
  additions.push({ ...source, candidate, reserved, tradeApproach: true });
  reserves.push(hearthPlotReservation(candidate));
  surveys.push({ id, sourceVersion, attempts, refusals, blockedEntrance, origin: candidate.plan.origin, turns: candidate.plan.turns,
    foundations: candidate.plan.foundationCells });
}
// Both footprints are selected before fixing their final routes. A later
// footprint can occupy ground that the first provisional route used.
const reservedLink = (x, z) => blocked(x, z) || reserves.some(check => check(x, z));
for (const [index, addition] of additions.entries()) {
  addition.links = addition.candidate.approaches.map(lane => {
    const endpoint = lane.at(-1);
    const distance = ([x, , z]) => Math.abs(x - endpoint[0]) + Math.abs(z - endpoint[2]);
    for (const from of road.toSorted((a, b) => distance(a) - distance(b))) {
      const result = findVillageConnection(world, site, from, endpoint, reservedLink);
      if (result?.forward.ok && result.reverse.ok) return { route: result.route };
    }
    assert.fail('Both exact trade plots need connected approaches ' + addition.blueprint.id);
  });
  surveys[index].linkLengths = addition.links.map(({ route }) => route.length);
}
let fixture;
const replay = replayVillageExtension({ sourceFixture, expectedSourceSha256: gates.witness.sha256, seed: scope.seed, site,
  additions, planBuildingPlacement, traceTradeNavigation, preparePlot: prepareCityServicePlacement,
  extension: 'duneclasp-trade-district', measureStage: true, captureStage: closure => { fixture = closure; } });
assert.deepEqual(world.save(), before);
assert.equal(replay.buildings.length, 2);
assert.equal(replay.priorConstructionRetained, true);
const materials = await auditSavedTradeMaterials(fixture);
const { stage } = openVillagePlacementStage(fixture.record, scope);
assert.equal(stage.plots.length, predecessor.plots.length + additions.length);
assert.deepEqual(stage.plots.slice(0, predecessor.plots.length), predecessor.plots);
if (stagePath) await writeFile(stagePath, JSON.stringify({ ...fixture, scope, links: additions.flatMap(row => row.links) }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, source: gates.witness.sha256, surveys, replay, materials,
  saveSha256: sha(JSON.stringify(stage.staged)), productionAdmitted: false }, null, 2));
