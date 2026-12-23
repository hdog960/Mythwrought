import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, surveyCityServicePlot, surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { prepareOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { probeNaturalHearthEntrance, replaySurveyedSettlement } from './village-plot-replay.mjs';

const [builder, flag, ...extra] = process.argv.slice(2);
const output = flag?.startsWith('--stage=') ? flag.slice('--stage='.length) : null;
assert.ok(builder && !extra.length && (!flag || output), 'Pass pinned Builder and optionally --stage=PATH.');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v327-seed19777-snow-city-survey.json', import.meta.url);
const load = path => import(pathToFileURL(resolve(builder, path)));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement }, { createHearthFixtureContract },
  { hearthsDoorCrossing }, shortlist] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'), load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  readFile(evidence, 'utf8').then(JSON.parse),
]);
const seed = 19777;
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, 7, 5), before = world.save();
assert.deepEqual(site, shortlist.site);
const sources = new Map(), reservations = [], plots = [];
const reserved = (x, z) => reservations.some(rule => rule(x, z));
const marks = shortlist.selected.filter(({ category }) => category === 'bathhouse' || category === 'healers-house');
assert.equal(marks.length, 2);
for (const { id, sourceVersion, origin, turns, category } of marks) {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, sourceVersion);
  assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
  const institution = category === 'healers-house';
  const { contract, overlay } = institution ? prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract) : {
    contract: fixture ? createPlacementContract(fixture.placement) : createHearthFixtureContract(blueprint, {
      sourceVersion, turns, maxFoundationCells: blueprint.placements.filter(row => row.role === 'foundation').length * 4,
    }),
    overlay: { original: blueprint, staticPlacements: blueprint.placements, doors: [] },
  };
  if (!institution) assert.ok(blueprint.portals.every(portal => portal.passable) && blueprint.placements.every(cell => cell.role !== 'door'));
  const [width, , depth] = contract.dimensions, [x, y, z] = origin;
  const survey = institution ? surveyCityServicePlot : surveyHearthCityPlot;
  const { candidate } = survey(world, site, contract, planBuildingPlacement, {
    centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]], radius: 2, stride: 2,
    supportApproach: !institution, tradeApproach: institution, isReserved: reserved,
    acceptPlacement(row) {
      return row.plan.turns === turns && row.plan.origin.every((coordinate, axis) => coordinate === origin[axis]) &&
        probeNaturalHearthEntrance(world, overlay, row, hearthsDoorCrossing);
    },
  });
  assert.ok(candidate, id + ' exact signed plot');
  sources.set(id, { blueprint, overlay, sourceVersion });
  plots.push({ candidate });
  reservations.push(hearthPlotReservation(candidate));
}

const [from, to] = plots.map(({ candidate }) => candidate.approaches[0].at(-1));
const link = findVillageConnection(world, site, from, to, reserved);
assert.ok(link?.forward.ok && link.reverse.ok);
const catalog = { loadBlueprint: (id, { version }) => sources.get(id)?.sourceVersion === version ? sources.get(id).blueprint : null };
const readRevision = createMobSourceRevision(world), revision = readRevision();
let placement, paved;
const native = await replaySurveyedSettlement({ world, survey: { ok: true, site, plots, links: [link.route],
  isCurrent: () => readRevision() === revision }, catalog, buildHearthsDoorSuccessor: blueprint => sources.get(blueprint.id).overlay,
  hearthsDoorCrossing, measureUpper: true, retainNaturalApproaches: true,
  capture: record => { placement = record; }, captureRoad: record => { paved = record; } });
assert.deepEqual(world.save(), before);
assert.equal(hash(placement), '5d028939a1f62cdf1b93741b7c310870fce7ec83a0321484d1d63ef9505a2981');
assert.equal(native.paved?.stageSha256, 'ca55924975ce9b603a124b3f5af6fd5964c8cdb9f931773dfdcb0d5b9208772c');
const scope = { site: site.id, seed, generator };
const { stage } = openVillagePlacementStage(paved, scope);
const stockEntrances = plots.map(({ candidate }, index) => ({ canonicalId: candidate.plan.canonicalId,
  anchor: candidate.plan.entrances[0], from: native.buildings[index].exteriorWalk.from,
  openPortal: native.buildings[index].doorPairsChecked === 0 }));
if (output) await writeFile(output, JSON.stringify({ placement, paved, layout: 'original-snow-institutions' }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, site, selection: stage.plots, placementSha256: hash(placement),
  pavedSaveSha256: hash(JSON.stringify(stage.staged)), stockEntrances, link: link.route, native, productionAdmitted: false }, null, 2));
