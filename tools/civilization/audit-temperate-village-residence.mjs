import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, fixturePath, ...flags] = process.argv.slice(2);
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.slice('--stage='.length);
const previousFlag = flags.find(flag => flag.startsWith('--after-residence='));
const previousPath = previousFlag?.slice('--after-residence='.length);
const shared = flags.includes('--shared-world');
assert.ok(builder && fixturePath && (!stageFlag || stagePath) && (!previousFlag || previousPath) &&
  new Set(flags).size === flags.length && flags.every(flag => flag === stageFlag || flag === previousFlag || flag === '--shared-world'),
  'Pass pinned Builder and the v45 village theater stage. Use --shared-world for the three-settlement save, --after-residence=PATH for the sixth building, and --stage=PATH to export.');

const evidence = file => new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + file, import.meta.url);
const parse = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ builderHead, inherited }, bundle, qualification, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, previous, previousEvidence] = await Promise.all([
  openPinnedBuilderSources(builder), parse(fixturePath), parse(evidence(shared ? 'v292-three-settlements-services-native.json' : 'civ-v45-temperate-village-theater-native.json')),
  load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs'),
  previousPath ? parse(previousPath) : null,
  previousPath ? parse(evidence(shared ? 'v292-shared-first-residence-native.json' : 'civ-v45-temperate-village-residence-native.json')) : null,
]);
const { seed, generator, stageHashes } = qualification;
const { site, buildings, connection: { route: road } } = bundle.road;
assert.equal(site.id, qualification.site);
assert.equal(hash(bundle.placement), stageHashes.placement);
assert.equal(hash(JSON.stringify(bundle.road)), stageHashes.road);
assert.equal(hash(bundle.service.record), stageHashes.service);
assert.equal(hash(bundle.secondService.record), stageHashes.secondService);

const supportApproach = Boolean(previous);
const predecessor = previousEvidence?.replay.stage.sha256 ?? stageHashes.secondService;
if (previous) {
  assert.equal(hash(previous.record), predecessor);
  assert.equal(previous.neighborhood.length, 1);
  assert.equal(previous.neighborhood[0].plan.canonicalId, previousEvidence.canonicalId);
  assert.deepEqual(previous.neighborhood[0].plan.origin, previousEvidence.origin);
  assert.equal(previous.neighborhood[0].routes[0].length, previousEvidence.replay.buildings[0].links[0].forward.reached);
}
const [id, version, origin, turns, center] = supportApproach ? [
  'r1:house:temperate:medium:012', 'bb395fc10401ef8f2161badabf276de75dcb4e0c234dda502e2f81ef871f593e',
  [3514, 9, -1157], 3, [3530, 9, -1134],
] : [
  'r1:house:temperate:small:017', '924e2f3cf5c0bd59a772473b5cce5fc01d80980e809eb2dd9bd1b47f46fe3708',
  [3403, 11, -1187], 0, [3420, 11, -1172],
];
const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
assert.equal(hash(JSON.stringify(blueprint)), version);
assert.equal(fixture.qualification, 'provisional');
assert.equal(await inherited.loadBlueprint(id, { settlement: 'village', version }), null);
const sourceEvidence = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
assert.equal(hash(sourceEvidence), fixture.testedSite.evidenceSha256);
const proof = JSON.parse(sourceEvidence).rows.find(row => row.canonicalId === id);
assert.equal(proof.replay.snapshotSha256, fixture.testedSite.snapshotSha256);
const contract = createPlacementContract(fixture.placement);

const serviceRoutes = [qualification.road.service, qualification.road.extension]
  .flatMap(({ connection, otherLinks }) => [connection, ...otherLinks.map(link => link.connection)]);
const retainedRoutes = [road, ...serviceRoutes, ...(previous?.neighborhood.flatMap(row => row.routes) ?? [])];
const cells = new Map(retainedRoutes.flat().map(point => [point[0] + ',' + point[2], point]));
const reservations = [...buildings, bundle.service.candidate, bundle.secondService.candidate,
  ...(previous?.neighborhood ?? [])].map(hearthPlotReservation);
const reserved = (x, z) => cells.has(x + ',' + z) || reservations.some(contains => contains(x, z));
let captured;
let approachFill;
const replay = replayVillageExtension({
  sourceFixture: previous ?? bundle.secondService, expectedSourceSha256: predecessor, seed, site, retainedRoutes,
  planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing,
  preparePlot: prepareHearthVillagePlacement,
  extension: supportApproach ? 'village-supported-residence' : 'temperate-village-residences', measureStage: true,
  captureStage: value => { captured = value; },
  additions(terrain) {
    let link;
    const exactPlot = ({ plan }) => plan.turns === turns && origin.every((value, i) => value === plan.origin[i]);
    const search = { centers: [center], radius: 4, isReserved: reserved };
    if (supportApproach) {
      const ungraded = surveyHearthVillagePlot(terrain, site, contract, planBuildingPlacement,
        { ...search, acceptPlacement: exactPlot });
      assert.equal(ungraded.candidate, null);
      assert.ok(ungraded.refusals.entrance > 0);
    }
    const { candidate } = surveyHearthVillagePlot(terrain, site, contract, planBuildingPlacement, {
      ...search, supportApproach,
      acceptPlacement(plot) {
        if (!exactPlot(plot)) return false;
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
    assert.ok(candidate, 'The original house plot and connection must pass on the signed terrain.');
    if (supportApproach) {
      approachFill = candidate.approachFill;
      assert.ok(approachFill.length > 0);
    }
    return [{ blueprint, contract, candidate, reserved, supportApproach, links: [link] }];
  },
});
assert.ok(captured, 'The village residence must pass the native placement and save gates.');
if (stagePath) await writeFile(stagePath, JSON.stringify(captured) + '\n', { flag: 'wx' });
console.log(JSON.stringify({
  builderHead, seed, generator, site: site.id, profile: blueprint.title,
  canonicalId: id, sourceVersion: version, origin, predecessor, ...(approachFill ? { approachFill } : {}), replay,
  productionAdmitted: false,
}, null, 2));
