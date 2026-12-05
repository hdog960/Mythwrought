import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, fixturePath, stageFlag, ...rest] = process.argv.slice(2);
const stagePath = stageFlag?.slice('--stage='.length);
assert.ok(builder && fixturePath && !rest.length && (!stageFlag || stageFlag.startsWith('--stage=') && stagePath),
  'Pass pinned Builder and the v45 temperate village theater stage, optionally with --stage=PATH.');

const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/civ-v45-temperate-village-theater-native.json', import.meta.url);
const parse = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ builderHead, inherited }, bundle, qualification, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), parse(fixturePath), parse(evidence),
  load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs'),
]);
const { seed, generator, stageHashes } = qualification;
const { site, buildings, connection: { route: road } } = bundle.road;
assert.equal(site.id, qualification.site);
assert.equal(hash(bundle.placement), stageHashes.placement);
assert.equal(hash(JSON.stringify(bundle.road)), stageHashes.road);
assert.equal(hash(bundle.service.record), stageHashes.service);
assert.equal(hash(bundle.secondService.record), stageHashes.secondService);

const id = 'r1:house:temperate:small:017';
const version = '924e2f3cf5c0bd59a772473b5cce5fc01d80980e809eb2dd9bd1b47f46fe3708';
const origin = [3403, 11, -1187];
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
const retainedRoutes = [road, ...serviceRoutes];
const cells = new Map(retainedRoutes.flat().map(point => [point[0] + ',' + point[2], point]));
const reservations = [...buildings, bundle.service.candidate, bundle.secondService.candidate].map(hearthPlotReservation);
const reserved = (x, z) => cells.has(x + ',' + z) || reservations.some(contains => contains(x, z));
let captured;
const replay = replayVillageExtension({
  sourceFixture: bundle.secondService, expectedSourceSha256: stageHashes.secondService, seed, site, retainedRoutes,
  planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing,
  preparePlot: prepareHearthVillagePlacement, extension: 'temperate-village-residences', measureStage: true,
  captureStage: value => { captured = value; },
  additions(terrain) {
    let link;
    const { candidate } = surveyHearthVillagePlot(terrain, site, contract, planBuildingPlacement, {
      centers: [[3420, 11, -1172]], radius: 4, isReserved: reserved,
      acceptPlacement(plot) {
        if (plot.plan.turns !== 0 || !origin.every((value, i) => value === plot.plan.origin[i])) return false;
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
    assert.ok(candidate, 'The original Willowspan plot and connection must pass on the signed terrain.');
    return [{ blueprint, contract, candidate, reserved, links: [link] }];
  },
});
assert.ok(captured, 'The village residence must pass the native placement and save gates.');
if (stagePath) await writeFile(stagePath, JSON.stringify(captured) + '\n', { flag: 'wx' });
console.log(JSON.stringify({
  builderHead, seed, generator, site: site.id, profile: 'Willowspan Garden Court House',
  canonicalId: id, sourceVersion: version, origin, predecessor: stageHashes.secondService, replay,
  productionAdmitted: false,
}, null, 2));
