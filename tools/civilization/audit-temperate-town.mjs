import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR, WORLD_ASCENSION_PEAKS_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { prepareTownRoad, prepareVillageRoad } from '../../src/civilization/village-road.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageCohort, replayVillageRoad } from './village-plot-replay.mjs';

const [builder, ...flags] = process.argv.slice(2);
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.startsWith('--stage=') && stageFlag.slice('--stage='.length);
const theater = flags.includes('--theater');
const temple = flags.includes('--temple');
const current = flags.includes('--current-profile');
const knownFlags = [stageFlag, '--theater', '--temple', '--current-profile'];
assert.ok(builder && (!stageFlag || stagePath) && (!theater || stagePath) &&
  new Set(flags).size === flags.length && flags.every(flag => knownFlags.includes(flag)),
  'Pass the detached Builder checkout, with --stage=PATH and optional --theater, or --temple for the native extension. Append --current-profile for v39.');
const generator = current ? WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR : WORLD_ASCENSION_PEAKS_GENERATOR;
const { builderHead, builderTree, inherited } = await openPinnedBuilderSources(builder);
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ createPlacementContract, planBuildingPlacement }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }] =
  await Promise.all([load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs')]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

const seed = 180, world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, 4, 0);
assert.equal(site?.id, 'civ:surface-v1:180:4:0');
assert.equal(site.classification, 'town');
assert.equal(site.biome, 'temperate');
const before = { base: world.save(), pack2: world.pack2Snapshot() };
const specs = [
  ['r1:house:temperate:small:009', 'e4f0fa10104fe8f78bef2f4c31d0ddd94c8b8b95b4a3187f497e2ccbd201075d'],
  ['r1:house:temperate:small:016', 'f92764ab8b901e96edb7f0f5835e2566e8fa87118edab4213685e8762e982ac7'],
];
const sources = [];
for (const [id, version] of specs) {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(hash(JSON.stringify(blueprint)), version);
  assert.equal(fixture.qualification, 'provisional');
  const original = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
  assert.equal(hash(original), fixture.testedSite.evidenceSha256);
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'town', version }), null);
  sources.push({ contract: createPlacementContract(fixture.placement), overlay: buildHearthsDoorSuccessor(blueprint) });
}

const stable = ({ approaches: [lane] }) => lane.slice(0, 3).every(([, y]) => y === lane[0][1]);
const [first, second] = sources;
assert.equal(surveyHearthVillagePlot(world, site, first.contract, planBuildingPlacement).attempts, 0);
const initial = surveyHearthTownPlot(world, site, first.contract, planBuildingPlacement, { radius: 32, acceptPlacement: stable });
assert.ok(initial.candidate, JSON.stringify(initial.refusals));
assert.deepEqual(initial.candidate.plan.origin, [3516, 9, 430]);
const lane = initial.candidate.approaches[0], start = lane.at(-1);
const covers = ({ min, max }, x, z) => x >= min[0] && x < max[0] && z >= min[2] && z < max[2];
const reserved = (x, z) => covers(initial.candidate.plan.bounds, x, z) || lane.some(([a, , b]) => a === x && b === z);
const [x, y, z] = site.center;
let road;
const added = surveyHearthTownPlot(world, site, second.contract, planBuildingPlacement, {
  radius: 32, centers: [site.center, [x + 44, y, z], [x - 44, y, z], [x, y, z - 44]],
  isReserved: reserved,
  acceptPlacement(candidate) {
    if (!stable(candidate)) return false;
    const link = findVillageConnection(world, site, start, candidate.approaches[0].at(-1),
      (x, z) => reserved(x, z) || covers(candidate.plan.bounds, x, z));
    if (!link?.forward.ok || !link.reverse.ok) return false;
    road = link.route;
    return true;
  },
});
assert.ok(added.candidate && road);
assert.deepEqual(added.candidate.plan.origin, [3555, 8, 415]);
assert.equal(road.length, 61);
assert.ok(prepareHearthTownPlacement(() => world, site, first.contract, planBuildingPlacement, initial.candidate).ok);
assert.ok(prepareHearthTownPlacement(() => world, site, second.contract, planBuildingPlacement, added.candidate,
  { isReserved: reserved }).ok);
const plots = [initial, added].map(({ candidate }, index) => ({ plan: candidate.plan, approach: candidate.approaches[0],
  overlay: sources[index].overlay }));
let replay;
if (stagePath || temple) {
  const secondLane = added.candidate.approaches[0];
  const roadReserved = (x, z) => reserved(x, z) || covers(added.candidate.plan.bounds, x, z) ||
    secondLane.some(([a, , b]) => x === a && z === b);
  const pavedLink = findVillageConnection(world, site, start, secondLane.at(-1), roadReserved);
  assert.ok(pavedLink?.forward.ok && pavedLink.reverse.ok);
  road = pavedLink.route;
  assert.equal(prepareVillageRoad(world, { site, route: road, reserved: roadReserved }), null);
  const roadCells = new Set(road.map(([x, , z]) => x + ',' + z));
  const districtReserved = (x, z) => roadReserved(x, z) || roadCells.has(x + ',' + z);

  async function openService(id, version) {
    const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
    assert.equal(hash(JSON.stringify(blueprint)), version);
    assert.equal(fixture.qualification, 'provisional');
    assert.equal(await inherited.loadBlueprint(id, { settlement: 'town', version }), null);
    const original = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
    assert.equal(hash(original), fixture.testedSite.evidenceSha256);
    const native = JSON.parse(original).rows.find(row => row.canonicalId === id);
    assert.equal(native.replay.snapshotDigest, fixture.testedSite.snapshotSha256);
    const { traceTradeNavigation } = await import(pathToFileURL(resolve(builder, 'tools/building-pool/trace-trade-navigation.mjs')));
    return { blueprint, contract: createPlacementContract(fixture.placement), traceTradeNavigation,
      expectedNavigation: native.replay.navigation.reachedPositions };
  }

  function connectService(terrain, source, centers, isReserved, { radius = 32, reserveApproaches = false } = {}) {
    const { contract } = source;
    let connections;
    const report = surveyHearthTownPlot(terrain, site, contract, planBuildingPlacement, {
      radius, centers, isReserved, tradeApproach: true,
      acceptPlacement(candidate) {
        const { plan, approaches } = candidate;
        const ownReservation = reserveApproaches ? hearthPlotReservation(candidate) : (x, z) => covers(plan.bounds, x, z);
        const links = [];
        for (const lane of approaches) {
          const end = lane.at(-1);
          const distance = ([x, , z]) => Math.abs(x - end[0]) + Math.abs(z - end[2]);
          let link;
          for (const point of road.toSorted((a, b) => distance(a) - distance(b)).slice(0, 6)) {
            const found = findVillageConnection(terrain, site, point, end,
              (x, z) => isReserved(x, z) || ownReservation(x, z));
            if (found?.forward.ok && found.reverse.ok) {
              link = { roadIndex: road.indexOf(point), route: found.route };
              break;
            }
          }
          if (!link) return false;
          links.push(link);
        }
        connections = links;
        return true;
      },
    });
    const { candidate } = report;
    if (!candidate) return report;
    return { ...report, ...source, connections,
      prepare: getWorld => prepareHearthTownPlacement(getWorld, site, contract, planBuildingPlacement, candidate,
        { isReserved, tradeApproach: true }) };
  }

  let service, extendService;
  if (theater || temple) {
    const source = await openService('r2:theater:temperate:small:02',
      '201dcda08cd99de5fe3d21953f574ddb9ffadcdc63abed2a5d05346de515aa4b');
    const centers = [[3500, 8, 390], [3535, 8, 370], [3580, 8, 363], [3485, 8, 425],
      [3600, 8, 397], [3580, 8, 470], [3495, 8, 473], [3518, 8, 500]];
    service = connectService(world, source, centers, districtReserved);
    assert.ok(service.candidate, JSON.stringify(service.refusals));
    assert.deepEqual(service.candidate.plan.origin, [3558, 8, 358]);
    assert.equal(service.candidate.plan.turns, 2);
  }
  const templeSearch = [];
  if (temple) {
    const candidates = [
      ['r2:temple:temperate:small:04', '64886c2c85c58a9355fe36e5a6429acce2e774c7e83a09a4cccdae3a56bb921e'],
      ['r2:temple:temperate:small:03', '8ed1cf1ba89fe17bfbdbb3d881bebc6df0e2b13f78c50b3df3d8504bade3edf1'],
    ];
    const sources = await Promise.all(candidates.map(pin => openService(...pin)));
    const centers = [[3500, 8, 451], [3540, 8, 490], [3600, 8, 457], [3600, 8, 400],
      [3500, 8, 377], [3460, 8, 415], [3550, 8, 335], [3600, 8, 344]];
    extendService = (terrain, prior) => {
      const occupied = hearthPlotReservation(prior.candidate);
      const approachLinks = new Set(prior.connections.flatMap(({ route }) => route.map(([x, , z]) => x + ',' + z)));
      const isReserved = (x, z) => districtReserved(x, z) || occupied(x, z) || approachLinks.has(x + ',' + z);
      for (const source of sources) {
        const result = connectService(terrain, source, centers, isReserved, { radius: 48, reserveApproaches: true });
        templeSearch.push({ canonicalId: source.contract.canonicalId, attempts: result.attempts, refusals: result.refusals });
        if (result.candidate) return result;
      }
      return null;
    };
  }
  const stages = {};
  replay = await replayVillageRoad({ world, site, plots, route: road, reserved: roadReserved, doorCrossing: hearthsDoorCrossing,
    prepareRoad: prepareTownRoad, service, extendService, capture: stagePath ? records => Object.assign(stages, records) : undefined });
  assert.equal(replay.roadCells, road.length - 2);
  if (temple) replay.templeSearch = templeSearch;
  // Browser staging ends with the existing Theater receipt. The temple
  // extension is reported by its native replay until its receipt is wired.
  if (stagePath) await writeFile(stagePath, JSON.stringify(stages) + '\n', { flag: 'wx' });
} else {
  replay = await replayVillageCohort({ world, site, plots, connection: road, doorCrossing: hearthsDoorCrossing });
}
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
console.log(JSON.stringify({ builderHead, builderTree, generator, site,
  plots: [initial, added].map(({ attempts, refusals, candidate }) => ({ attempts, refusals, orientation: candidate.plan.turns,
    origin: candidate.plan.origin, foundationCells: candidate.plan.foundationCells, approach: candidate.approaches[0],
    canonicalId: candidate.plan.canonicalId, sourceVersion: candidate.plan.sourceVersion })),
  connection: road, replay, productionAdmitted: false }, null, 2));
