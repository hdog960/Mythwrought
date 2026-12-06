import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, fixturePath, ...flags] = process.argv.slice(2);
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.slice('--stage='.length);
const previousFlag = flags.find(flag => flag.startsWith('--after-residence='));
const previousPath = previousFlag?.slice('--after-residence='.length);
assert.ok(builder && fixturePath && (!stageFlag || stagePath) && (!previousFlag || previousPath) &&
  new Set(flags).size === flags.length && flags.every(flag => flag === stageFlag || flag === previousFlag),
  'Pass pinned Builder and the four-building seed-19 desert town stage. Use --after-residence=PATH for a follow-up and --stage=PATH to export.');
const evidence = file => new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + file, import.meta.url);
const parse = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ builderHead, inherited }, bundle, qualification, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, previous, previousEvidence] = await Promise.all([
  openPinnedBuilderSources(builder), parse(fixturePath), parse(evidence('civ-v45-seed19-desert-town-provision-native.json')),
  load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs'),
  previousPath ? parse(previousPath) : null,
  previousPath ? parse(evidence('civ-v45-seed19-desert-town-residence-native.json')) : null,
]);
const { seed, generator, stageHashes } = qualification;
const { site, buildings, connection: { route: road } } = bundle.road;
assert.equal(builderHead, qualification.builderHead);
assert.equal(site.id, qualification.site);
assert.equal(hash(bundle.placement), stageHashes.placement);
assert.equal(hash(JSON.stringify(bundle.road)), stageHashes.road);
assert.equal(hash(bundle.service.record), stageHashes.service);
assert.equal(hash(bundle.secondService.record), stageHashes.secondService);
const predecessor = previousEvidence?.replay.stage.sha256 ?? stageHashes.secondService;
if (previous) {
  assert.equal(hash(previous.record), predecessor);
  assert.equal(previous.neighborhood.length, 1);
  assert.equal(previous.neighborhood[0].plan.canonicalId, previousEvidence.canonicalId);
  assert.deepEqual(previous.neighborhood[0].plan.origin, previousEvidence.origin);
  assert.equal(previous.neighborhood[0].routes[0].length, previousEvidence.replay.buildings[0].links[0].forward.reached);
}
const [id, version, origin, turns, center] = previous ? [
  'r1:house:desert:medium:015', 'b256f2e8b47e266823c8c33e2ceec5c7d4c23a42524473cb0745fb31105744e2',
  [2624, 9, 3435], 1, [2645, 9, 3450],
] : [
  'r1:house:desert:medium:010', '36770197b6debcb95140b6f3c8c6b39d0031c56874f15b0a5435be211e6ce2fc',
  [2651, 10, 3557], 0, [2670, 10, 3573],
];
const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
assert.equal(hash(JSON.stringify(blueprint)), version);
assert.equal(fixture.qualification, 'provisional');
assert.equal(await inherited.loadBlueprint(id, { settlement: 'town', version }), null);
const bytes = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
assert.equal(hash(bytes), fixture.testedSite.evidenceSha256);
const proof = JSON.parse(bytes).rows.find(row => row.canonicalId === id);
assert.equal(proof.replay.snapshotSha256, fixture.testedSite.snapshotSha256);
const contract = createPlacementContract(fixture.placement);

const retainedRoutes = [road, ...[qualification.replay.service, qualification.replay.extension]
  .flatMap(({ connection, otherLinks }) => [connection, ...otherLinks.map(link => link.connection)]),
  ...(previous?.neighborhood.flatMap(({ routes }) => routes) ?? [])];
const cells = new Map(retainedRoutes.flat().map(point => [point[0] + ',' + point[2], point]));
const reservations = [...buildings, bundle.service.candidate, bundle.secondService.candidate,
  ...(previous?.neighborhood ?? [])].map(hearthPlotReservation);
const reserved = (x, z) => cells.has(x + ',' + z) || reservations.some(contains => contains(x, z));
let captured, approachFill;
const replay = replayVillageExtension({
  sourceFixture: previous ?? bundle.secondService, expectedSourceSha256: predecessor, seed, site, retainedRoutes,
  planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing,
  preparePlot: prepareHearthTownPlacement, extension: previous ? 'desert-town-second-residence' : 'desert-town-residence', measureStage: true,
  captureStage: value => { captured = value; },
  additions(terrain) {
    let link;
    const { candidate } = surveyHearthTownPlot(terrain, site, contract, planBuildingPlacement, {
      centers: [center], radius: 4, isReserved: reserved, supportApproach: true,
      acceptPlacement(plot) {
        if (plot.plan.turns !== turns || !origin.every((value, i) => value === plot.plan.origin[i])) return false;
        const footprint = hearthPlotReservation(plot);
        const end = plot.approaches[0].at(-1);
        const distance = ([x, , z]) => Math.abs(x - end[0]) + Math.abs(z - end[2]);
        const anchors = [...cells.values()].sort((a, b) => distance(a) - distance(b));
        for (const from of anchors.slice(0, 10)) {
          const route = findVillageConnection(terrain, site, from, end, (x, z) => reserved(x, z) || footprint(x, z));
          if (route?.forward.ok && route.reverse.ok) {
            link = route;
            return true;
          }
        }
        return false;
      },
    });
    assert.ok(candidate, 'The original house must fit the supported plot and connect to the signed town.');
    approachFill = candidate.approachFill;
    assert.ok(approachFill.length > 0);
    return [{ blueprint, contract, candidate, reserved, supportApproach: true, links: [link] }];
  },
});
assert.ok(captured, 'The town residence must pass the native placement and save gates.');
if (stagePath) await writeFile(stagePath, JSON.stringify(captured) + '\n', { flag: 'wx' });
console.log(JSON.stringify({
  builderHead, seed, generator, site: site.id, profile: blueprint.title, canonicalId: id,
  sourceVersion: version, origin, predecessor, approachFill, replay, productionAdmitted: false,
}, null, 2));
