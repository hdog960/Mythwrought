import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { prepareTownRoad } from '../../src/civilization/village-road.mjs';
import { replayVillageCohort, replayVillagePlot, replayVillageRoad } from './village-plot-replay.mjs';
import { connectTownService, openTownService } from './town-service-survey.mjs';

const [builder, mode, ...flags] = process.argv.slice(2);
const district = mode === '--district';
const serviceRequested = flags.includes('--service');
const secondServiceRequested = flags.includes('--second-service');
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.slice('--stage='.length);
assert.ok(builder && [undefined, '--bramblebend', '--district'].includes(mode) && (!stageFlag || stagePath) &&
  (district || flags.length === 0) && (!secondServiceRequested || serviceRequested) &&
  new Set(flags).size === flags.length && flags.every(flag => [stageFlag, '--service', '--second-service'].includes(flag)),
  'Pass the pinned Builder checkout with --bramblebend, or --district with optional --service, --second-service and --stage=PATH.');
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ createPlacementContract, planBuildingPlacement }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }] =
  await Promise.all([load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs')]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [id, version] = (mode === '--bramblebend' || district) ?
  ['r1:house:temperate:medium:016', 'd17ee7cac759a3bb70d804be80bb1895b0f729a4f382e59db56830cfd341f859'] :
  ['r1:house:temperate:medium:011', '841d225a4010f9808d7ffa0531e68ec1ada2a896fdf5978989a1d4350c4df125'];
async function openResidence(id, version) {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(hash(JSON.stringify(blueprint)), version);
  assert.equal(fixture.qualification, 'provisional');
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'town', version }), null);
  const original = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
  assert.equal(hash(original), fixture.testedSite.evidenceSha256);
  assert.equal(JSON.parse(original).rows.find(row => row.canonicalId === id).replay.snapshotSha256, fixture.testedSite.snapshotSha256);
  return { blueprint, contract: createPlacementContract(fixture.placement) };
}

const { blueprint, contract } = await openResidence(id, version);

const distribution = JSON.parse(await readFile(
  new URL('../../docs/developer-checkpoints/evidence/2026-12-04/civ-site-distribution.json', import.meta.url), 'utf8'));
const temperedSites = distribution.firstWitnesses['temperate/town'];
const shortlisted = district ? temperedSites.filter(row => row.id === 'civ:surface-v1:-743:2:0') :
  temperedSites.filter(row => row.id !== 'civ:surface-v1:180:4:0' && row.maxY - row.minY <= 5).slice(0, 3);
assert.ok(shortlisted.length);
const surveys = [];
for (const source of shortlisted) {
  const [seed, rx, rz] = source.id.split(':').slice(2).map(Number);
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const site = discoverSettlementSite(world, rx, rz);
  assert.equal(site?.id, source.id);
  const before = { base: world.save(), pack2: world.pack2Snapshot() };
  const [x, y, z] = site.center;
  const centers = [site.center, [x - 32, y, z], [x + 32, y, z], [x, y, z + 32], [x, y, z - 32]];
  const { candidate, attempts, refusals } = surveyHearthTownPlot(world, site, contract,
    planBuildingPlacement, { radius: 24, centers });
  const evidence = { site: site.id, attempts, refusals };
  if (candidate) {
    assert.ok(prepareHearthTownPlacement(() => world, site, contract, planBuildingPlacement, candidate).ok);
    const { plan, approaches } = candidate;
    const overlay = buildHearthsDoorSuccessor(blueprint);
    evidence.placement = { origin: plan.origin, turns: plan.turns, foundationCells: plan.foundationCells, approaches };
    const plot = { overlay, plan, approach: approaches[0] };
    if (district) {
      assert.deepEqual(plan.origin, [1902, 7, 367]);
      evidence.district = await connectDistrict(world, site, candidate, plot);
    } else {
      evidence.replay = await replayVillagePlot({ world, ...plot, doorCrossing: hearthsDoorCrossing });
    }
  }
  assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
  surveys.push(evidence);
  if (candidate) break;
}
console.log(JSON.stringify({ builderHead, generator, id, version, surveys, productionAdmitted: false }, null, 2));

async function connectDistrict(world, site, first, firstPlot) {
  const entries = [
    ['r1:house:temperate:medium:019', 'bb41fcde7b7581216f5b602cd6fce60af2827858e730f4a48b6004a5fdebd850'],
    ['r1:house:temperate:medium:012', 'bb395fc10401ef8f2161badabf276de75dcb4e0c234dda502e2f81ef871f593e'],
    ['r1:house:temperate:medium:015', 'a016cb6a9f1da45d9a0cd4880896dffbd9c9f4c9f8fc27908bf5d9d2662682eb'],
  ];
  const reserveFirst = hearthPlotReservation(first);
  const begin = first.approaches[0].at(-1);
  const [x, y, z] = site.center;
  const centers = [[x - 26, y, z - 48], [x, y, z - 54], [x - 70, y, z - 72], [x - 60, y, z + 10],
    [x + 55, y, z - 44], [x + 38, y, z + 30], [x + 35, y, z + 61], site.center];
  const surveys = [];
  for (const [id, version] of entries) {
    const { blueprint, contract } = await openResidence(id, version);
    let connection;
    const { candidate, attempts, refusals } = surveyHearthTownPlot(world, site, contract, planBuildingPlacement, {
      radius: 32, centers, isReserved: reserveFirst,
      acceptPlacement(plot) {
        const reserveSecond = hearthPlotReservation(plot);
        const route = findVillageConnection(world, site, begin, plot.approaches[0].at(-1),
          (x, z) => reserveFirst(x, z) || reserveSecond(x, z));
        if (!route?.forward.ok || !route.reverse.ok) return false;
        connection = route;
        return true;
      },
    });
    surveys.push({ id, version, attempts, refusals });
    if (!candidate) continue;
    const reserveSecond = hearthPlotReservation(candidate);
    assert.ok(prepareHearthTownPlacement(() => world, site, contract, planBuildingPlacement, candidate,
      { isReserved: reserveFirst }).ok);
    const plans = [firstPlot, { overlay: buildHearthsDoorSuccessor(blueprint), plan: candidate.plan, approach: candidate.approaches[0] }];
    for (const [x, , z] of connection.route.slice(1, -1)) assert.ok(!reserveFirst(x, z) && !reserveSecond(x, z));
    const road = connection.route;
    const reserved = (x, z) => reserveFirst(x, z) || reserveSecond(x, z);
    const services = [];
    const service = serviceRequested ? await surveyDistrictService(world, site, road, reserved, services) : undefined;
    const secondServices = [];
    const extendService = secondServiceRequested ? await openSecondDistrictService(site, road, reserved, service, secondServices) : undefined;
    const capture = {};
    const native = stagePath || serviceRequested ? await replayVillageRoad({
      world, plots: plans, site, route: road, doorCrossing: hearthsDoorCrossing, prepareRoad: prepareTownRoad, reserved, service, extendService,
      capture: stagePath ? records => Object.assign(capture, records) : undefined,
    }) : await replayVillageCohort({ world, plots: plans, connection: road, doorCrossing: hearthsDoorCrossing });
    if (secondServiceRequested) assert.ok(native.extension, JSON.stringify(secondServices));
    if (stagePath) await writeFile(stagePath, JSON.stringify(capture) + '\n', { flag: 'wx' });
    return { surveys, ...(serviceRequested ? { services } : {}),
      ...(secondServiceRequested ? { secondServices } : {}),
      ...(stagePath ? { placementSha256: hash(capture.placement),
        ...(capture.service ? { serviceSha256: hash(capture.service.record) } : {}),
        ...(capture.secondService ? { secondServiceSha256: hash(capture.secondService.record) } : {}) } : {}), second: { id, version, origin: candidate.plan.origin, foundationCells: candidate.plan.foundationCells,
      approaches: candidate.approaches }, route: connection.route, replay: native };
  }
  return { surveys };
}

async function surveyDistrictService(terrain, site, road, reserved, surveys) {
  const roadCells = new Set(road.map(([x, , z]) => x + ',' + z));
  const isReserved = (x, z) => reserved(x, z) || roadCells.has(x + ',' + z);
  const anchors = [.15, .45, .7, .9].map(ratio => road[Math.floor((road.length - 1) * ratio)]);
  const centers = anchors.flatMap(([x, y, z]) => [[x - 34, y, z + 15], [x + 25, y, z - 30]]);
  const pins = [
    ['r2:jeweler:temperate:medium:01', '91e8b4e5945930be671f835b76ab354e1166730a0f987c24e0eed4f5ea737dd1'],
    ['r2:theater:temperate:small:02', '201dcda08cd99de5fe3d21953f574ddb9ffadcdc63abed2a5d05346de515aa4b'],
  ];
  for (const [id, version] of pins) {
    const source = await openTownService({ builder, inherited, createPlacementContract }, id, version);
    const result = connectTownService({ terrain, site, source, road, centers, isReserved, planBuildingPlacement,
      reserveApproaches: true });
    surveys.push({ id, version, attempts: result.attempts, refusals: result.refusals });
    if (result.candidate) return result;
  }
}

async function openSecondDistrictService(site, road, reserved, service, surveys) {
  assert.ok(service?.candidate, 'The first district service must qualify before its extension');
  const access = [...road, ...service.connections.flatMap(({ route }) => route)];
  const byColumn = new Map(access.map(point => [`${point[0]},${point[2]}`, point]));
  const linkAnchors = [...byColumn.values()];
  const serviceReservation = hearthPlotReservation(service.candidate);
  const isReserved = (x, z) => reserved(x, z) || serviceReservation(x, z) || byColumn.has(`${x},${z}`);
  const anchors = [.1, .4, .7, .94].map(ratio => road[Math.floor((road.length - 1) * ratio)]);
  const centers = anchors.flatMap(([x, y, z]) => [[x + 32, y, z + 30], [x - 30, y, z - 30]]);
  const pins = [
    ['r2:theater:temperate:small:02', '201dcda08cd99de5fe3d21953f574ddb9ffadcdc63abed2a5d05346de515aa4b'],
    ['r2:temple:temperate:small:03', '8ed1cf1ba89fe17bfbdbb3d881bebc6df0e2b13f78c50b3df3d8504bade3edf1'],
  ];
  const priorId = service.contract.canonicalId;
  const sources = await Promise.all(pins.filter(([id]) => id !== priorId)
    .map(pin => openTownService({ builder, inherited, createPlacementContract }, ...pin)));
  return terrain => {
    for (const source of sources) {
      const result = connectTownService({ terrain, site, source, road, centers, isReserved, planBuildingPlacement,
        reserveApproaches: true, anchors: linkAnchors });
      surveys.push({ id: source.contract.canonicalId, attempts: result.attempts, refusals: result.refusals });
      if (result.candidate) return result;
    }
    return null;
  };
}
