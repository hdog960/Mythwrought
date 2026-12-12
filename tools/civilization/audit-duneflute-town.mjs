import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { dunefluteWorkdayCourse } from '../../src/civilization/duneflute-citizen.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { collides } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillage, openPavedSettlementSource, replaySettlementRoad, replayVillageExtension, replayVillagePlot } from './village-plot-replay.mjs';

const [builder, ...flags] = process.argv.slice(2);
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const residenceFlag = flags.find(flag => flag.startsWith('--residence-stage='));
const roadFlag = flags.find(flag => flag.startsWith('--road-stage='));
const priorFlag = flags.find(flag => flag.startsWith('--after-paving='));
const stagePath = stageFlag?.slice('--stage='.length);
const residencePath = residenceFlag?.slice('--residence-stage='.length);
const roadPath = roadFlag?.slice('--road-stage='.length);
const priorPath = priorFlag?.slice('--after-paving='.length);
assert.ok(builder && (!stageFlag || stagePath) && (!residenceFlag || residencePath) &&
  (!roadFlag || roadPath && residencePath) && (!priorFlag || priorPath) && new Set(flags).size === flags.length &&
  flags.every(flag => flag === stageFlag || flag === residenceFlag || flag === roadFlag || flag === priorFlag),
  'Pass pinned Builder and optionally --stage=PATH, --residence-stage=PATH, --road-stage=PATH and --after-paving=PATH');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, 'src/building-pool', path)));
const [{ builderHead, inherited }, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), load('unified/placement.mjs'),
  load('builder-b-hearths/session08-door-successors.mjs'),
]);
const canonicalId = 'r1:tavern:desert:large:002';
const sourceVersion = 'bc09cf4463eb94efe17346a5394f074f1a596462af9dcf7a8cdbe5944ca40b04';
const { blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
assert.equal(fixture.qualification, 'provisional');
assert.equal(await inherited.loadBlueprint(canonicalId, { settlement: 'town', version: sourceVersion }), null);
const builderProof = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
assert.equal(hash(builderProof), fixture.testedSite.evidenceSha256);
const { replay: original } = JSON.parse(builderProof).rows.find(row => row.canonicalId === canonicalId);
assert.equal(original.snapshotSha256, fixture.testedSite.snapshotSha256);

const seed = 180;
const { world, priorSave, predecessor } = priorPath ? await openPavedSettlementSource(priorPath,
  { seed, generator, site: 'civ:surface-v1:180:3:3' }) :
  { world: new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator))) };
const site = discoverSettlementSite(world, 3, 3);
assert.equal(site.classification, 'town');
assert.equal(site.biome, 'desert');
const contract = createPlacementContract(fixture.placement);
const [x, y, z] = site.center;
const options = { radius: 24, stride: 4, supportApproach: true,
  centers: [[x, y, z], [x - 25, y, z], [x + 25, y, z], [x, y, z - 25], [x, y, z + 25]] };
const { candidate, attempts, refusals } = surveyHearthTownPlot(world, site, contract, planBuildingPlacement, options);
assert.deepEqual(candidate.plan.origin, [2532, 12, 2703]);
assert.equal(prepareHearthTownPlacement(() => world, site, contract, planBuildingPlacement, candidate, options).ok, true);
const before = { base: world.save(), pack2: world.pack2Snapshot() };
let placement;
const overlay = buildHearthsDoorSuccessor(blueprint);
const replay = await replayVillagePlot({ world, overlay, plan: candidate.plan,
  approach: candidate.approaches[0], approachFill: candidate.approachFill, doorCrossing: hearthsDoorCrossing,
  site, priorSave, measureUpper: true, capture: record => { placement = record; } });
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
assert.equal(replay.walkableCellsChecked, blueprint.walkable.length);
assert.equal(replay.doorPairsChecked, 10);
const placementSha256 = hash(placement);
let residence;
if (residencePath) {
  const residenceId = 'r1:house:desert:medium:011';
  const residenceVersion = '912ba45cad6d17792ed1cd0dfcfb7e36754c425335ee8650f6cc94a46eb7bcf4';
  const { sourceVersion: indexedResidenceVersion } = inherited.get(residenceId);
  assert.equal(indexedResidenceVersion, residenceVersion);
  const { blueprint: houseBlueprint, fixture: houseFixture } = await inherited.inspectPlacementSource(residenceId, residenceVersion);
  assert.equal(hash(JSON.stringify(houseBlueprint)), residenceVersion);
  assert.equal(houseFixture.qualification, 'provisional');
  const proof = await readFile(resolve(builder, 'docs/building-pool/unified', houseFixture.testedSite.evidence));
  assert.equal(hash(proof), houseFixture.testedSite.evidenceSha256);
  const { replay: originalHouse } = JSON.parse(proof).rows.find(row => row.canonicalId === residenceId);
  assert.equal(originalHouse.snapshotSha256, houseFixture.testedSite.snapshotSha256);
  const houseContract = createPlacementContract(houseFixture.placement);
  const reserved = hearthPlotReservation(candidate);
  const predecessorHouse = { overlay, plan: candidate.plan, approach: candidate.approaches[0] };
  let captured;
  const neighborhood = replayVillageExtension({ sourceFixture: { record: placement }, expectedSourceSha256: placementSha256,
    seed, site, planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing, preparePlot: prepareHearthTownPlacement,
    predecessorHouse,
    extension: 'duneflute-residence', measureStage: true, captureStage: value => { captured = value; },
    additions(terrain) {
      let connection;
      const survey = surveyHearthTownPlot(terrain, site, houseContract, planBuildingPlacement, {
        radius: 20, stride: 2, supportApproach: true, isReserved: reserved,
        centers: [[2504, 10, 2724], [2550, 10, 2670], [2594, 10, 2712], [2542, 10, 2771]],
        acceptPlacement(proposed) {
          const exclude = hearthPlotReservation(proposed);
          const link = findVillageConnection(terrain, site, proposed.approaches[0].at(-1),
            candidate.approaches[0].at(-1), (x, z) => reserved(x, z) || exclude(x, z));
          if (!link?.forward.ok || !link.reverse.ok) return false;
          connection = link;
          return true;
        },
      });
      const home = survey.candidate;
      assert.deepEqual(home.plan.origin, [2479, 8, 2717]);
      assert.equal(connection.route.length, 105);
      residence = { canonicalId: residenceId, sourceVersion: residenceVersion, origin: home.plan.origin,
        turns: home.plan.turns, attempts: survey.attempts, refusals: survey.refusals,
        approachFill: home.approachFill, route: connection.route };
      return [{ blueprint: houseBlueprint, contract: houseContract, candidate: home, reserved, supportApproach: true, links: [connection] }];
    },
  });
  residence.replay = neighborhood;
  residence.workday = inspectSavedVillage(captured, world => {
    const ledger = blueprint.placements.find(row => row.asset === 'pack5:086' && row.variant === 'ledger-service');
    const desk = ledger.at.map((coordinate, axis) => coordinate + candidate.plan.origin[axis]);
    const live = world.pack5Layer.cell(desk);
    assert.deepEqual([live.symbolicId, live.variant, live.anchor], [ledger.asset, ledger.variant, desk]);
    const course = dunefluteWorkdayCourse.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
    const forward = traverseRetainedDescent(world, course);
    const reverse = traverseRetainedDescent(world, course.toReversed());
    assert.ok(forward.ok && reverse.ok);
    assert.equal(forward.reached, course.length);
    assert.equal(reverse.reached, course.length);
    const [x, feet, z] = dunefluteWorkdayCourse.at(-1);
    assert.equal(collides(world, x, feet, z + 2), false);
    assert.equal(collides(world, x, feet - .002, z + 2), true);
    return { desk, sourceVariant: ledger.variant, course: dunefluteWorkdayCourse, forward, reverse };
  });
  await writeFile(residencePath, JSON.stringify(captured), { flag: 'wx' });
  if (roadPath) {
    const [{ overlay, plan }] = captured.builds;
    const [home] = captured.neighborhood;
    const homeReservation = hearthPlotReservation(home);
    let roadRecord;
    residence.road = await replaySettlementRoad({ sourceRecord: captured.record, expectedSourceSha256: neighborhood.stage.sha256,
      predecessorExtension: 'duneflute-residence', site, route: residence.route,
      reserved: (x, z) => reserved(x, z) || homeReservation(x, z), doorCrossing: hearthsDoorCrossing,
      plots: [predecessorHouse, { overlay, plan, approach: home.approaches[0] }],
      captureStage: record => { roadRecord = record; } });
    assert.equal(residence.road.roadCells, 103);
    await writeFile(roadPath, roadRecord, { flag: 'wx' });
  }
}
if (stagePath) await writeFile(stagePath, JSON.stringify({ placement }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, generator, seed, site, canonicalId, sourceVersion, title: blueprint.title,
  accepted: candidate.plan, attempts, refusals, approachFill: candidate.approachFill, replay, placementSha256,
  ...(predecessor ? { predecessor } : {}),
  sourceSavePreserved: true, productionAdmitted: false, ...(residence ? { residence } : {}) }, null, 2));
