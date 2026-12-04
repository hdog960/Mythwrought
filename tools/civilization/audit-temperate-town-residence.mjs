import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR } from '../../src/environment-ground.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, fixturePath, ...flags] = process.argv.slice(2);
const small = flags.includes('--small');
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.slice('--stage='.length);
assert.ok(builder && fixturePath && (!stageFlag || stagePath) &&
  new Set(flags).size === flags.length && flags.every(flag => flag === '--small' || flag === stageFlag),
  'Pass the pinned Builder checkout and exact v39 town service bundle. Use --small for the smaller alternative and --stage=PATH for its witness.');
const evidence = file => new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + file, import.meta.url);
const parse = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ builderHead, inherited }, bundle, qualification, hashes] = await Promise.all([
  openPinnedBuilderSources(builder), parse(fixturePath), parse(evidence('civ-v39-town-temple-native.json')),
  parse(evidence('civ-v39-town-service-stages.json')),
]);
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ createPlacementContract, planBuildingPlacement }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }] =
  await Promise.all([load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs')]);

const { site, connection, plots, replay: { service, extension } } = qualification;
assert.equal(qualification.builderHead, builderHead);
assert.equal(qualification.generator, WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR);
assert.equal(hash(bundle.placement), hashes.placement.sha256);
assert.equal(hash(bundle.service.record), hashes.service.sha256);
assert.equal(hash(bundle.secondService.record), hashes.secondService.sha256);
assert.equal(JSON.stringify(bundle.road.connection.route), JSON.stringify(connection));
const reservedPlots = [...plots.map((plot, i) => {
  const original = bundle.road.buildings[i];
  assert.equal(original.plan.canonicalId, plot.canonicalId);
  assert.deepEqual(original.plan.origin, plot.origin);
  assert.deepEqual(original.approaches, [plot.approach]);
  return original;
}), bundle.service.candidate, bundle.secondService.candidate].map(hearthPlotReservation);
const pathCells = new Map();
for (const route of [connection, ...[service, extension].flatMap(placement =>
  [placement.connection, ...placement.otherLinks.map(row => row.connection)])]) {
  for (const point of route) pathCells.set(point[0] + ',' + point[2], point);
}
const anchors = [...pathCells.values()];
const reserved = (x, z) => pathCells.has(x + ',' + z) || reservedPlots.some(covers => covers(x, z));

const pins = small ? [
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

const centers = [[3507, 8, 480], [3450, 8, 490], [3535, 8, 500], [3590, 8, 461],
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
        for (const point of anchors.toSorted((a, b) => distance(a) - distance(b)).slice(0, 6)) {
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
const residence = replayVillageExtension({ serviceFixture: bundle.secondService, expectedServiceSha256: hashes.secondService.sha256,
  seed: 180, site, additions, planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing,
  measureStage: true, preparePlot: prepareHearthTownPlacement, extension: 'town-residence',
  captureStage: stagePath ? stage => { captured = stage; } : undefined });
if (stagePath) {
  assert.ok(captured, 'No residence passed the stage budget');
  await writeFile(stagePath, JSON.stringify(captured) + '\n', { flag: 'wx' });
}
console.log(JSON.stringify({ builderHead, site: site.id, generator: qualification.generator, surveys, residence,
  productionAdmitted: false }, null, 2));
