import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite, readSettlementBearingColumn } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, regionalBundle, greenbriarBundle, stageFlag, ...extra] = process.argv.slice(2);
const stagePath = stageFlag?.startsWith('--stage=') && stageFlag.slice('--stage='.length);
assert.ok(builder && regionalBundle && greenbriarBundle && !extra.length && (stageFlag === undefined || stagePath),
  'Pass the pinned Builder checkout, regional and Greenbriar bundles and optionally --stage=PATH.');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const load = path => import(pathToFileURL(resolve(builder, path)));
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement }, { createHearthFixtureContract },
  { hearthsDoorCrossing }, regional, greenbriar, proof, shortlist] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'), load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  read(regionalBundle), read(greenbriarBundle), read(new URL('v302-woodland-greenbriar-native.json', archive)),
  read(new URL('v300-woodland-clearing-reconnaissance.json', archive)),
]);
assert.equal(hash(regional.placement), proof.originalPlacement);
assert.equal(hash(regional.extension.record), proof.priorExtension);
assert.equal(hash(greenbriar.extension.record), proof.replay.stage.sha256);
const scope = villagePlacementStageScope(greenbriar.extension.record);
const { seed, generator } = scope;
const [rx, rz] = scope.site.split(':').slice(-2).map(Number);
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, rx, rz);
assert.equal(site?.id, proof.site);
assert.equal(site.biome, 'enchanted-forest');
const prior = openVillagePlacementStage(greenbriar.extension.record, scope).stage;
const neighborhood = greenbriar.extension.neighborhood[0];
const trails = neighborhood.routes;
assert.deepEqual(trails.map(route => ({ from: route[0], to: route.at(-1), positions: route.length })), proof.links);

const residence = shortlist.pinnedFixturePlotProbes.serviceFirstExactEnvelopes.accepted.find(plot =>
  plot.canonicalId === 'r1:house:enchanted-forest:small:010');
const { fixture } = await inherited.inspectPlacementSource(residence.canonicalId, residence.sourceVersion);
const originalContract = createPlacementContract(fixture.placement);
const [w, , d] = originalContract.dimensions, [x, y, z] = residence.origin;
const residencePlot = surveyHearthVillagePlot(world, site, originalContract, planBuildingPlacement, {
  centers: [[x + Math.floor(d / 2), y, z + Math.floor(w / 2)]], radius: 2, stride: 2, supportApproach: true,
  acceptPlacement: ({ plan }) => plan.turns === residence.turns && plan.origin.every((value, axis) => value === residence.origin[axis]),
}).candidate;
assert.ok(residencePlot);
const oldPlots = [residencePlot, ...regional.extension.builds.map(build => build.candidate), neighborhood];
const trailsAt = new Set(trails.flatMap(route => route.map(([x, , z]) => x + ',' + z)));
const sources = [];
for (const id of ['r1:bathhouse:enchanted-forest:small:001', 'r1:greenhouse:enchanted-forest:small:001']) {
  const entry = inherited.get(id);
  const { blueprint } = await inherited.inspectPlacementSource(id, entry.sourceVersion);
  assert.equal(hash(JSON.stringify(blueprint)), entry.sourceVersion);
  assert.ok(blueprint.placements.every(cell => cell.role !== 'door'));
  const contract = createHearthFixtureContract(blueprint, { sourceVersion: entry.sourceVersion, turns: 0,
    maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4 });
  sources.push({ blueprint, contract, overlay: { original: blueprint, staticPlacements: blueprint.placements, doors: [] } });
}
const evidence = [];
let extension;
const replay = replayVillageExtension({ sourceFixture: greenbriar.extension, expectedSourceSha256: proof.replay.stage.sha256,
  seed, site, extension: 'woodland-pocket-services', planBuildingPlacement,
  buildHearthsDoorSuccessor: blueprint => sources.find(source => source.blueprint === blueprint).overlay,
  hearthsDoorCrossing, retainedRoutes: trails, measureStage: true, captureStage: value => { extension = value; },
  additions(staged) {
    const reservations = oldPlots.map(hearthPlotReservation);
    const checkpoints = trails.flatMap(route => route.filter((_, index) => index % 12 === 0 || index === route.length - 1));
    const columns = new Map();
    const bearingColumnAt = (x, z) => {
      const key = x + ',' + z;
      if (!columns.has(key)) columns.set(key, readSettlementBearingColumn(staged, x, z));
      return columns.get(key);
    };
    const additions = [];
    for (const { blueprint, contract, overlay } of sources) {
      const taken = [...reservations], priorTrailCells = new Set(trailsAt);
      const occupied = (x, z) => taken.some(check => check(x, z));
      const reserved = (x, z) => occupied(x, z) || priorTrailCells.has(x + ',' + z);
      const centers = [trails[1].at(-1), trails[2][Math.floor(trails[2].length / 2)],
        trails[1][Math.floor(trails[1].length / 2)], trails[0][Math.floor(trails[0].length / 2)],
        trails[2].at(-1), trails[0].at(-1), trails[1][Math.floor(trails[1].length / 4)], site.center];
      let connection;
      const refusals = { entrance: 0, gpu: 0, link: 0 };
      const fit = surveyHearthVillagePlot(staged, site, contract, planBuildingPlacement, {
        centers, radius: 28, stride: 1, supportApproach: true, isReserved: reserved, bearingColumnAt,
        acceptPlacement(candidate) {
          try {
            if (!probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing)) {
              refusals.entrance++;
              return false;
            }
          } catch (error) {
            if (!error.message.startsWith('Manual 1/4 pre-save GPU chunk vertex budget exceeded:')) throw error;
            refusals.gpu++;
            return false;
          }
          const entrance = candidate.approaches[0].at(-1);
          const distance = ([x, , z]) => Math.abs(x - entrance[0]) + Math.abs(z - entrance[2]);
          const junctions = checkpoints.toSorted((a, b) => distance(a) - distance(b)).slice(0, 3);
          const parcel = hearthPlotReservation(candidate);
          for (const junction of junctions) {
            const link = findVillageConnection(staged, site, entrance, junction,
              (x, z) => occupied(x, z) || parcel(x, z), { bearingColumnAt });
            if (link?.forward.ok && link.reverse.ok) {
              connection = link;
              return true;
            }
          }
          refusals.link++;
          return false;
        },
      });
      assert.ok(fit.candidate, JSON.stringify({ id: blueprint.id, terrain: fit.refusals, native: refusals }));
      reservations.push(hearthPlotReservation(fit.candidate));
      for (const [x, , z] of connection.route) trailsAt.add(x + ',' + z);
      additions.push({ blueprint, contract, candidate: fit.candidate, reserved, supportApproach: true, links: [connection] });
      evidence.push({ id: blueprint.id, title: blueprint.title, plan: fit.candidate.plan,
        approach: fit.candidate.approaches[0], connection: connection.route, attempts: fit.attempts, refusals });
    }
    return additions;
  },
});
const { stage } = openVillagePlacementStage(extension.record, scope);
assert.deepEqual(stage.before, prior.staged);
assert.equal(stage.plots.length, 6);
assert.equal(replay.retainedRoutes.length, 3);
const greenhouse = sources[1].overlay;
const { at } = housePositions(greenhouse, evidence[1].plan);
const originalPlanters = greenhouse.staticPlacements.filter(cell => cell.asset === 'live:dirt').map(cell => at(cell.at));
assert.equal(originalPlanters.length, 18);
const authoredSoil = new Set(JSON.parse(stage.staged.base[0]).edits.filter(cell => cell[3] === BLOCK.DIRT)
  .map(cell => cell.slice(0, 3).join(',')));
assert.ok(originalPlanters.every(cell => authoredSoil.has(cell.join(','))));
if (stagePath) await writeFile(stagePath, JSON.stringify({ placement: regional.placement,
  extensions: [regional.extension.record, greenbriar.extension.record, extension.record] }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, site: scope.site, scope, placements: evidence, originalPlanters, retainedLinks: trails.map(route => route.length), replay }, null, 2));
