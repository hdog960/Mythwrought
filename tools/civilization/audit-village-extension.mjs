import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { surveyVillageOases } from './village-oasis-survey.mjs';
import { privateRedwashPlacementFor } from '../../src/civilization/redwash-counter.mjs';

const [source, mode, servicePath, extensionPath, ...extra] = process.argv.slice(2);
const connectedGalleries = mode === '--connected-galleries-oasis-stage';
const alphaOasis = connectedGalleries || mode === '--alpha-oasis-stage';
const oasis = alphaOasis || ['--oasis-replay', '--oasis-stage'].includes(mode);
const staging = alphaOasis || ['--stage', '--oasis-stage'].includes(mode);
assert.ok(source && !extra.length && (staging ? servicePath && extensionPath :
  ['--replay', '--oasis-replay'].includes(mode) ? servicePath && !extensionPath : !mode && !servicePath),
  'Pass pinned Builder and optional --replay or --stage with a Redwash fixture. Use --oasis-replay or --oasis-stage for legacy seed 42, --alpha-oasis-stage for v43, or --connected-galleries-oasis-stage for v45.');
const sourceHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = file => import(pathToFileURL(resolve(source, 'src/building-pool/unified', file)));
const [{ openUnifiedBuildingCatalog }, { createPlacementContract, planBuildingPlacement }] = await Promise.all([
  load('catalog.mjs'), load('placement.mjs'),
]);
const json = async url => JSON.parse(await readFile(url, 'utf8'));
const catalog = await openUnifiedBuildingCatalog({ readJson: json });
const sha256 = value => createHash('sha256').update(value).digest('hex');
const evidence = file => json(new URL('../../docs/civilization/' + file, import.meta.url));
const oasisStages = oasis ? await json(servicePath) : null;
const archived = oasis ? await json(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/civ-' +
  (connectedGalleries ? 'v45-' : alphaOasis ? 'v43-' : '') + 'oasis-redwash-native.json', import.meta.url)) : null;
const waterVillage = archived?.candidate;
const bases = oasis ? { sourceHead: archived.sourceHead, seed: 42, generator: archived.generator, witness: oasisStages.road } :
  await evidence('VILLAGE_COHORT_EVIDENCE.json');
const redwash = oasis ? { ...waterVillage.replay.service, sourceHead: archived.sourceHead, site: waterVillage.site.id,
  roadLink: { route: waterVillage.replay.service.connection } } : await evidence('VILLAGE_REDWASH_PLOT_EVIDENCE.json');
const { seed, generator, witness: { site, buildings, connection } } = bases;
assert.equal(bases.sourceHead, sourceHead);
assert.equal(redwash.sourceHead, sourceHead);
assert.equal(redwash.site, site.id);
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const snapshot = JSON.stringify(world.save());
const expectedServiceSha256 = alphaOasis ? waterVillage.stageHashes.service : privateRedwashPlacementFor(seed, generator)?.digest;
assert.ok(expectedServiceSha256);
if (oasis) assert.equal(sha256(oasisStages.service.record), expectedServiceSha256);
if (alphaOasis) {
  assert.equal(sha256(oasisStages.placement), waterVillage.stageHashes.placement);
  assert.equal(sha256(JSON.stringify(oasisStages.road)), waterVillage.stageHashes.road);
}

async function inspect(id, version) {
  const { blueprint, fixture } = await catalog.inspectPlacementSource(id, version);
  assert.equal(sha256(JSON.stringify(blueprint)), version);
  assert.equal(fixture.qualification, 'provisional');
  assert.equal(await catalog.loadBlueprint(id, { settlement: 'village', version }), null);
  const bytes = await readFile(resolve(source, 'docs/building-pool/unified', fixture.testedSite.evidence));
  assert.equal(sha256(bytes), fixture.testedSite.evidenceSha256);
  return { blueprint, contract: createPlacementContract(fixture.placement), testedSite: fixture.testedSite };
}

const { contract: redwashContract } = await inspect(redwash.canonicalId, redwash.sourceVersion);
const [x, y, z] = redwash.origin, [width, height, depth] = redwashContract.dimensions;
const margin = redwashContract.setbacks;
const footprints = [...buildings.map(building => building.plan.bounds), {
  min: [x - margin, y, z - margin], max: [x + depth + margin, y + height, z + width + margin],
}];
const contains = ({ min, max }, x, z) => x >= min[0] && x < max[0] && z >= min[2] && z < max[2];
const columnKey = (x, z) => x + ',' + z;
const path = new Map();
const protectedWater = new Set(waterVillage?.route.map(([x, , z]) => columnKey(x, z)) ?? []);
let waterAccess;
if (waterVillage) {
  const [wx, , wz] = waterVillage.oasis;
  for (let x = wx - 7; x <= wx + 7; x++) for (let z = wz - 7; z <= wz + 7; z++) protectedWater.add(columnKey(x, z));
  const { oases } = surveyVillageOases(world, waterVillage.route.at(-1));
  const natural = oases.find(candidate => candidate.center.every((coordinate, index) => coordinate === waterVillage.oasis[index]));
  assert.ok(natural);
  waterAccess = { route: waterVillage.route, oasis: natural };
}
function remember(routes) {
  for (const route of routes) for (const point of route) path.set(columnKey(point[0], point[2]), point);
}
remember(oasis ? [connection.route, ...redwash.approaches, redwash.roadLink.route, ...buildings.flatMap(building => building.approaches)] :
  [connection.route, redwash.roadLink.route, ...redwash.approaches, ...buildings.flatMap(building => building.approaches)]);
const reserved = (x, z) => footprints.some(bounds => contains(bounds, x, z)) ||
  path.has(columnKey(x, z)) || protectedWater.has(columnKey(x, z));
const north = connection.route[0], south = connection.route.at(-1), east = redwash.roadLink.route.at(-1);
const centers = oasis ? [[2101, 10, -481], [2148, 8, -452], [2070, 8, -529], [2120, 8, -507],
  [2120, 8, -361], [1980, 8, -535], [1960, 8, -558], [1940, 8, -500]] :
  [east, south, site.center, [north[0] - 48, north[1], north[2]], [north[0], north[1], north[2] + 48],
    [south[0], south[1], south[2] - 48], [east[0] + 48, east[1], east[2]]];
const pins = [
  ['r2:temple:desert:small:03', 'd5e3680e2e4f388ac9e639deddfb076de5eea070258547847331330bea515ff0', true],
  ['r1:house:desert:small:012', '215f985769bf82253eee01497b30eaf9b7128a139a78c52af6d0be8adfbd0e33', false],
  ['r1:house:desert:small:011', 'b5e99f21e34862c4285010c1b2c853158833096b994dc92cfbb2af3973858c84', false],
];
const placements = [], additions = [];
for (const [id, version, tradeApproach] of pins) {
  const { blueprint, contract, testedSite } = await inspect(id, version);
  const signed = oasis ? { 'r2:temple:desert:small:03': [2099, 11, -392], 'r1:house:desert:small:012': [2072, 7, -435] }[id] : null;
  const [width, , depth] = contract.dimensions;
  const searchCenters = signed ? [[signed[0] + Math.floor(depth / 2), signed[1], signed[2] + Math.floor(width / 2)]] : centers;
  let links;
  function connect({ plan, approaches }) {
    const localApproaches = new Set(approaches.flat().map(([x, , z]) => columnKey(x, z)));
    const blocked = (x, z) => reserved(x, z) || contains(plan.bounds, x, z) || localApproaches.has(columnKey(x, z));
    const answer = [];
    for (const lane of approaches) {
      const end = lane.at(-1);
      const distance = ([a, , b]) => Math.abs(a - end[0]) + Math.abs(b - end[2]);
      const anchors = [...path.values()].sort((a, b) => distance(a) - distance(b)).slice(0, 6);
      let found;
      for (const start of anchors) {
        const result = findVillageConnection(world, site, start, end, blocked);
        if (result?.forward.ok && result.reverse.ok) { found = result; break; }
      }
      if (!found) return false;
      answer.push(found);
    }
    links = answer;
    return true;
  }
  const result = surveyHearthVillagePlot(world, site, contract, planBuildingPlacement,
    { radius: signed ? 4 : 32, centers: searchCenters, isReserved: reserved, tradeApproach, acceptPlacement: connect });
  if (!result.candidate) {
    placements.push({ id, version, attempts: result.attempts, refusals: result.refusals });
    continue;
  }
  const checked = prepareHearthVillagePlacement(() => world, site, contract, planBuildingPlacement, result.candidate,
    { isReserved: reserved, tradeApproach });
  assert.ok(checked.ok);
  const { plan, approaches, approachFill = [] } = result.candidate;
  if (mode) {
    const oldBounds = [...footprints], oldPaths = new Set(path.keys());
    const priorReserved = (x, z) => oldPaths.has(columnKey(x, z)) || protectedWater.has(columnKey(x, z)) ||
      oldBounds.some(bounds => contains(bounds, x, z));
    additions.push({ blueprint, contract, candidate: result.candidate, reserved: priorReserved, tradeApproach, links });
  }
  footprints.push(plan.bounds);
  remember([...approaches, ...links.map(link => link.route)]);
  placements.push({ id, version, inheritedSnapshot: testedSite.snapshotSha256, attempts: result.attempts, refusals: result.refusals,
    plan: { origin: plan.origin, turns: plan.turns, bounds: plan.bounds, foundationCells: plan.foundationCells,
      entrances: plan.entrances }, approaches, approachFill, links });
}
assert.equal(JSON.stringify(world.save()), snapshot);
assert.equal(placements.filter(row => row.plan).length, 3, JSON.stringify(placements.filter(row => !row.plan)));
assert.deepEqual(placements.map(row => row.plan.origin), oasis ?
  [[2099, 11, -392], [2072, 7, -435], [2165, 10, -489]] :
  [[-2726, 8, -1923], [-2588, 13, -1890], [-2634, 11, -2044]]);
let replay;
if (mode) {
  const [serviceFixture, { replayVillageExtension }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }, { traceTradeNavigation }] =
    await Promise.all([
      oasis ? oasisStages.service : json(servicePath), import('./village-plot-replay.mjs'),
      import(pathToFileURL(resolve(source, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs'))),
      import(pathToFileURL(resolve(source, 'tools/building-pool/trace-trade-navigation.mjs'))),
    ]);
  let fixture;
  replay = replayVillageExtension({ sourceFixture: serviceFixture, expectedSourceSha256: expectedServiceSha256, seed, site, additions, planBuildingPlacement, waterAccess,
    buildHearthsDoorSuccessor, hearthsDoorCrossing, traceTradeNavigation,
    captureStage: extensionPath ? result => { fixture = result; } : undefined, measureStage: alphaOasis });
  if (extensionPath) await writeFile(extensionPath, JSON.stringify(fixture) + '\n', { flag: 'wx' });
}
console.log(JSON.stringify({ sourceHead, seed, generator, site: site.id, centers, placements,
  connectedBuildings: buildings.length + 1 + placements.length, productionAdmitted: false, ...(replay ? { replay } : {}) }, null, 2));
