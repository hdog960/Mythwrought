import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR } from '../../src/environment-ground.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, fixturePath, ...flags] = process.argv.slice(2);
const small = flags.includes('--small');
const secondTown = flags.includes('--second-town');
const alpha = flags.includes('--alpha-profile');
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.slice('--stage='.length);
const previousFlag = flags.find(flag => flag.startsWith('--after-residence='));
const previousPath = previousFlag?.slice('--after-residence='.length);
assert.ok(builder && fixturePath && (!stageFlag || stagePath) && (!previousFlag || (secondTown || alpha) && previousPath) &&
  !(alpha && secondTown) && new Set(flags).size === flags.length &&
  flags.every(flag => ['--small', '--second-town', '--alpha-profile', stageFlag, previousFlag].includes(flag)),
  'Pass pinned Builder and the exact town service bundle. Use --alpha-profile for v43, --after-residence=PATH for a follow-up, and --stage=PATH for its witness.');
const evidence = file => new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + file, import.meta.url);
const parse = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ builderHead, inherited }, bundle, qualification, hashes, previous, previousEvidence] = await Promise.all([
  openPinnedBuilderSources(builder), parse(fixturePath), parse(evidence(secondTown ?
    'civ-v39-second-town-four-buildings-native.json' : alpha ? 'civ-v43-town-temple-native.json' : 'civ-v39-town-temple-native.json')),
  secondTown || alpha ? null : parse(evidence('civ-v39-town-service-stages.json')),
  previousPath ? parse(previousPath) : null,
  previousPath ? parse(evidence(alpha ? 'civ-v43-town-residence-native.json' : 'civ-v39-second-town-residence-native.json')) : null,
]);
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ createPlacementContract, planBuildingPlacement }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }] =
  await Promise.all([load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs')]);

assert.equal(qualification.builderHead, builderHead);
assert.equal(qualification.generator, alpha ? WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR : WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR);
const { site, buildings: priorHouses } = bundle.road;
const seed = secondTown ? -743 : 180;
const district = secondTown ? qualification.surveys.at(-1).district : null;
assert.equal(site.id, secondTown ? qualification.surveys.at(-1).site : qualification.site.id);
const { service, extension } = district?.replay ?? qualification.replay;
const connection = district?.route ?? qualification.connection;
const stageHashes = qualification.stageHashes ?? hashes;
const expectedService = district?.secondServiceSha256 ?? stageHashes?.secondService.sha256;
assert.equal(hash(bundle.placement), district?.placementSha256 ?? stageHashes?.placement.sha256);
assert.equal(hash(bundle.service.record), district?.serviceSha256 ?? stageHashes?.service.sha256);
if (alpha) assert.equal(hash(JSON.stringify(bundle.road)), stageHashes.road.sha256);
assert.equal(hash(bundle.secondService.record), expectedService);
assert.deepEqual(bundle.road.connection.route, connection);
if (!secondTown) for (const [i, plot] of qualification.plots.entries()) {
  assert.equal(priorHouses[i].plan.canonicalId, plot.canonicalId);
  assert.deepEqual(priorHouses[i].plan.origin, plot.origin);
  assert.deepEqual(priorHouses[i].approaches, [plot.approach]);
}
if (previous) {
  assert.equal(hash(previous.record), previousEvidence.residence.stage.sha256);
  assert.equal(previous.neighborhood?.length, 1);
  const { plan, routes } = previous.neighborhood[0];
  assert.equal(plan.canonicalId, previousEvidence.residence.buildings[0].id);
  assert.deepEqual(plan.origin, previousEvidence.surveys.at(-1).origin);
  assert.equal(routes[0].length, previousEvidence.residence.buildings[0].links[0].forward.reached);
}
const occupiedPlots = [...priorHouses, bundle.service.candidate, bundle.secondService.candidate, ...(previous?.neighborhood ?? [])];
const reservedPlots = occupiedPlots.map(hearthPlotReservation);
const pathCells = new Map();
for (const route of [connection, ...[service, extension].flatMap(placement =>
  [placement.connection, ...placement.otherLinks.map(row => row.connection)]),
  ...(previous?.neighborhood.flatMap(({ routes }) => routes) ?? [])]) {
  for (const point of route) pathCells.set(point[0] + ',' + point[2], point);
}
const anchors = [...pathCells.values()];
const reserved = (x, z) => pathCells.has(x + ',' + z) || reservedPlots.some(covers => covers(x, z));

const pins = previous && small ? [
  ['r1:house:temperate:small:009', 'e4f0fa10104fe8f78bef2f4c31d0ddd94c8b8b95b4a3187f497e2ccbd201075d'],
  ['r1:house:temperate:small:016', 'f92764ab8b901e96edb7f0f5835e2566e8fa87118edab4213685e8762e982ac7'],
] : secondTown && !small ? [
  ['r1:house:temperate:medium:011', '841d225a4010f9808d7ffa0531e68ec1ada2a896fdf5978989a1d4350c4df125'],
  ['r1:house:temperate:medium:012', 'bb395fc10401ef8f2161badabf276de75dcb4e0c234dda502e2f81ef871f593e'],
  ['r1:house:temperate:medium:015', 'a016cb6a9f1da45d9a0cd4880896dffbd9c9f4c9f8fc27908bf5d9d2662682eb'],
] : small ? [
  ['r1:house:temperate:small:017', '924e2f3cf5c0bd59a772473b5cce5fc01d80980e809eb2dd9bd1b47f46fe3708'],
] : [
  ['r1:house:temperate:medium:011', '841d225a4010f9808d7ffa0531e68ec1ada2a896fdf5978989a1d4350c4df125'],
  ['r1:house:temperate:medium:016', 'd17ee7cac759a3bb70d804be80bb1895b0f729a4f382e59db56830cfd341f859'],
  ['r1:house:temperate:medium:019', 'bb41fcde7b7581216f5b602cd6fce60af2827858e730f4a48b6004a5fdebd850'],
];
const sources = [];
for (const [id, version] of pins) {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(hash(JSON.stringify(blueprint)), version);
  assert.equal(fixture.qualification, 'provisional');
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'town', version }), null);
  const bytes = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
  assert.equal(hash(bytes), fixture.testedSite.evidenceSha256);
  const proof = JSON.parse(bytes).rows.find(row => row.canonicalId === id);
  assert.equal(proof.replay.snapshotSha256, fixture.testedSite.snapshotSha256);
  sources.push({ blueprint, contract: createPlacementContract(fixture.placement) });
}

const centers = previous && alpha ? [[3473, 8, 405], [3501, 8, 384], [3457, 8, 469], [3524, 8, 518],
  [3573, 8, 483], [3507, 8, 474], [3602, 8, 382], [3492, 8, 344]] :
  previous ? [[1932, 11, 501], [1965, 11, 496], [1865, 10, 475], [1828, 9, 446],
  [1904, 8, 395], [1986, 8, 367], [2000, 9, 457], [2030, 9, 431]] : secondTown ? [[1890, 8, 408], [1914, 8, 439], [1945, 9, 459], [1989, 9, 464],
  [1943, 8, 342], [1980, 9, 361], [2017, 9, 393], [1834, 8, 388]] : [[3507, 8, 480], [3450, 8, 490], [3535, 8, 500], [3590, 8, 461],
  [3600, 8, 340], [3490, 8, 358], [3408, 8, 396], [3465, 8, 340]];
const surveys = [];
function additions(terrain) {
  for (const { blueprint, contract } of sources) {
    let link;
    const result = surveyHearthTownPlot(terrain, site, contract, planBuildingPlacement, {
      radius: small ? 48 : 32, centers, isReserved: reserved,
      acceptPlacement(candidate) {
        const own = hearthPlotReservation(candidate);
        const end = candidate.approaches[0].at(-1);
        const distance = ([x, , z]) => Math.abs(x - end[0]) + Math.abs(z - end[2]);
        const nearby = anchors.toSorted((a, b) => distance(a) - distance(b));
        const starts = nearby.slice(0, 6);
        if (secondTown) {
          for (const point of nearby) {
            if (starts.length === 18) break;
            if (starts.every(([x, , z]) => Math.abs(x - point[0]) + Math.abs(z - point[2]) >= 6)) starts.push(point);
          }
        }
        for (const point of starts) {
          const route = findVillageConnection(terrain, site, point, end, (x, z) => reserved(x, z) || own(x, z));
          if (route?.forward.ok && route.reverse.ok) {
            link = route;
            return true;
          }
        }
        return false;
      },
    });
    const { candidate, ...summary } = result;
    surveys.push({ canonicalId: contract.canonicalId, ...summary,
      ...(candidate ? { origin: candidate.plan.origin, foundationCells: candidate.plan.foundationCells } : {}) });
    if (candidate) return [{ blueprint, contract, candidate, reserved, links: [link] }];
  }
  return [];
}

let captured;
const residence = replayVillageExtension({ sourceFixture: previous ?? bundle.secondService,
  expectedSourceSha256: previousEvidence?.residence.stage.sha256 ?? expectedService,
  seed, site, additions, planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing,
  measureStage: true, preparePlot: prepareHearthTownPlacement, extension: previous ? 'town-residence-followup' : 'town-residence',
  retainedRoutes: previous?.neighborhood.flatMap(({ routes }) => routes),
  captureStage: stagePath ? stage => { captured = stage; } : undefined });
if (stagePath) {
  assert.ok(captured, `No residence passed the site and stage gates: ${JSON.stringify(surveys)}`);
  await writeFile(stagePath, JSON.stringify(captured) + '\n', { flag: 'wx' });
}
console.log(JSON.stringify({ builderHead, site: site.id, generator: qualification.generator, surveys, residence,
  productionAdmitted: false }, null, 2));
