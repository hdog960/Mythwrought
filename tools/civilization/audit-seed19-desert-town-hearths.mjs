import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, fixturePath, residencePath, secondResidencePath, theaterPath, templePath, ...flags] = process.argv.slice(2);
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.slice('--stage='.length);
const tavernFlag = flags.find(flag => flag.startsWith('--after-tavern='));
const tavernPath = tavernFlag?.slice('--after-tavern='.length);
assert.ok(builder && fixturePath && residencePath && secondResidencePath && theaterPath && templePath &&
  (!stageFlag || stagePath) && (!tavernFlag || tavernPath) && new Set(flags).size === flags.length &&
  flags.every(flag => flag === stageFlag || flag === tavernFlag),
  'Pass pinned Builder and the seed-19 provision, two residences, Theater and Temple stages. Use --after-tavern=PATH for the stable and --stage=PATH to export.');
const evidence = name => new URL('../../docs/developer-checkpoints/evidence/2026-12-04/civ-v45-seed19-desert-town-' +
  name + '-native.json', import.meta.url);
const parse = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const stages = [[residencePath, 'residence'], [secondResidencePath, 'second-residence'], [theaterPath, 'theater'], [templePath, 'temple']];
if (tavernPath) stages.push([tavernPath, 'tavern']);
const [{ builderHead, inherited }, bundle, qualification, prior, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), parse(fixturePath), parse(evidence('provision')),
  Promise.all(stages.map(async ([file, name]) => ({
    stage: await parse(file), proof: await parse(evidence(name)),
  }))),
  load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs'),
]);
const { seed, generator, stageHashes } = qualification;
const { site, buildings, connection: { route: road } } = bundle.road;
assert.equal(builderHead, qualification.builderHead);
assert.equal(site.id, qualification.site);
assert.equal(hash(bundle.placement), stageHashes.placement);
assert.equal(hash(JSON.stringify(bundle.road)), stageHashes.road);
assert.equal(hash(bundle.service.record), stageHashes.service);
assert.equal(hash(bundle.secondService.record), stageHashes.secondService);
let predecessor = stageHashes.secondService;
const retainedRoutes = [road, ...[qualification.replay.service, qualification.replay.extension]
  .flatMap(({ connection, otherLinks }) => [connection, ...otherLinks.map(link => link.connection)])];
const occupied = [...buildings, bundle.service.candidate, bundle.secondService.candidate];
for (const { stage, proof } of prior) {
  assert.equal(proof.predecessor, predecessor);
  predecessor = hash(stage.record);
  assert.equal(predecessor, proof.replay.stage.sha256);
  assert.equal(stage.builds.length, 1);
  const plot = stage.neighborhood[0] ?? stage.builds[0].candidate;
  const routes = plot.routes ?? proof.theaterRoutes ?? proof.templeRoutes;
  assert.equal(plot.plan.canonicalId, proof.canonicalId);
  assert.deepEqual(plot.plan.origin, proof.origin);
  assert.deepEqual(routes.map(route => route.length),
    proof.replay.buildings[0].links.map(({ forward }) => forward.reached));
  occupied.push(plot);
  retainedRoutes.push(...routes);
}

const [canonicalId, version, origin, turns, center] = tavernPath ? [
  'r1:stable:desert:medium:001', '586794cc6570ca112d5a1cd1ca4cd78d9271b694dfa5fae8f025d3316875d81d',
  [2614, 12, 3564], 1, [2629, 12, 3586],
] : [
  'r1:tavern:desert:medium:001', '7759cee2c1d425e665f34aec72e27c5d4c3bc83a7d6bdab732d96e848b81d2d9',
  [2799, 15, 3591], 0, [2817, 15, 3607],
];
const { blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, version);
assert.equal(hash(JSON.stringify(blueprint)), version);
assert.equal(fixture.qualification, 'provisional');
assert.equal(await inherited.loadBlueprint(canonicalId, { settlement: 'town', version }), null);
const bytes = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
assert.equal(hash(bytes), fixture.testedSite.evidenceSha256);
const proof = JSON.parse(bytes).rows.find(row => row.canonicalId === canonicalId);
assert.equal(proof.replay.snapshotSha256, fixture.testedSite.snapshotSha256);
const contract = createPlacementContract(fixture.placement);
const { buildOchreshadeFurnishingRepairOverlay } = tavernPath ?
  await load('unified/regional-service-furnishing-repairs.mjs') : {};
function buildDoorOverlay(original) {
  if (!tavernPath) return buildHearthsDoorSuccessor(original);
  const overlay = buildOchreshadeFurnishingRepairOverlay();
  assert.deepEqual(overlay.original, original);
  return overlay;
}

const cells = new Map(retainedRoutes.flat().map(point => [point[0] + ',' + point[2], point]));
const reservations = occupied.map(hearthPlotReservation);
const reserved = (x, z) => cells.has(x + ',' + z) || reservations.some(contains => contains(x, z));
let captured, approachFill;
const replay = replayVillageExtension({
  sourceFixture: prior.at(-1).stage, expectedSourceSha256: predecessor, seed, site, retainedRoutes,
  planBuildingPlacement, buildHearthsDoorSuccessor: buildDoorOverlay, hearthsDoorCrossing, preparePlot: prepareHearthTownPlacement,
  extension: tavernPath ? 'desert-town-second-hearth' : 'desert-town-hearth-addition',
  measureStage: true, captureStage: value => { captured = value; },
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
    assert.ok(candidate, 'The original plot and connected approach must pass on the signed town terrain.');
    approachFill = candidate.approachFill;
    assert.ok(approachFill.length > 0);
    return [{ blueprint, contract, candidate, reserved, supportApproach: true, links: [link] }];
  },
});
assert.ok(captured, 'The original building must pass the native placement and save gates.');
if (stagePath) await writeFile(stagePath, JSON.stringify(captured) + '\n', { flag: 'wx' });
console.log(JSON.stringify({
  builderHead, seed, generator, site: site.id, profile: blueprint.title, canonicalId, sourceVersion: version,
  origin, predecessor, approachFill, replay, productionAdmitted: false,
}, null, 2));
