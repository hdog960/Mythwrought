import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { wardHealthScope } from '../../src/civilization/garden-court-health.mjs';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { inspectOrdinaryGardenCourtRoute, ordinaryGardenCourtSource, ordinaryGardenCourtWorkday } from '../../src/civilization/ordinary-garden-court-healer.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { proceduralSettlementSites, settlementBiomeAt, settlementClassAtRegion, settlementRegionContains }
  from '../../src/civilization/site-discovery.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { collides } from '../../src/voxel.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const { canonicalId, sourceVersion, turns, biome } = ordinaryGardenCourtSource, { extents, key, occupation, intents } = ordinaryGardenCourtWorkday;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const generator = 'mythwrought-world-ascension-v120', namespace = 'ordinary-temperate-town', aid = 'civ:garden-court-aid';

/** The frozen original as the pinned Builder authenticates it. */
export const gardenCourtSource = Object.freeze({ ...ordinaryGardenCourtSource, category: 'healers-house',
  path: 'src/building-pool/roadmap-4b/m2-healing-library.mjs', blob: 'fe3bd70477c9dc87ba02c5b2b3430cc69112fee1' });
/** One world keeps one ordinary Temperate ward record: [world, profile, generation]. */
export const gardenCourtHealthRecord = scope => { const { worldId, profileId, generation } = wardHealthScope(scope, namespace); return [worldId, profileId, generation]; };

/** Authenticate one detached v120 Temperate Town placement and road for this exact infirmary, from its bytes alone. It admits and signs nothing. */
export function receiveGardenCourtTown(bytes, { pairSha256 } = {}) {
  assert.equal(sha(bytes), pairSha256, 'These are not the pinned pair bytes');
  const pair = JSON.parse(bytes), scope = villagePlacementStageScope(pair.placement);
  assert.deepEqual(pair.scope, scope, 'The pair names a different site than its placement');
  const [, , seed, regionX, regionZ] = scope.site.split(':').map(Number);
  assert.deepEqual([scope.seed, scope.generator, settlementClassAtRegion(seed, regionX, regionZ)], [seed, generator, 'town'], 'This infirmary needs a stock v120 Town region');
  assert.ok(consecutiveVillageRoadStages(pair.placement, pair.paving, scope), 'The road must follow this exact placement');
  const { stage: placed } = openVillagePlacementStage(pair.placement, scope), { stage: paved } = openVillagePlacementStage(pair.paving, scope);
  const [plot, ...others] = placed.plots;
  assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.turns, others], [canonicalId, sourceVersion, turns, []], 'The pair must hold only this exact infirmary');
  const { base, profile, ...construction } = placed.before;
  assert.ok(JSON.parse(base[0]).edits.length === 0 && Object.values(construction).flat().every(value => value === null), 'The infirmary must start from untouched ground');

  const open = image => {
    const storage = storageForVillageImage(seed, image), { world, source } = openM2World(storage, planM2WorldChoice(String(seed)));
    assert.equal(source, 'primary');
    mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
    return world;
  };
  const [site] = proceduralSettlementSites(open(placed.before), regionX, regionZ);
  assert.deepEqual([site?.id, site?.classification, site?.biome], [scope.site, 'town', biome], 'Stock discovery must find this Temperate Town');

  const world = open(paved.staged), at = local => local.map((value, axis) => value + plot.origin[axis]), road = paved.road.map(cell => cell.at);
  const columns = new Set([...world.base.edits.keys()].map(cell => { const [x, , z] = cell.split(','); return x + ',' + z; }));
  for (let x = -1; x <= extents.x; x++) for (let z = -1; z <= extents.z; z++) columns.add([plot.origin[0] + x, plot.origin[2] + z].join(','));
  for (const [x, , z] of road) columns.add(x + ',' + z);
  for (const column of columns) {
    const [x, z] = column.split(',').map(Number);
    assert.ok(settlementRegionContains(regionX, regionZ, x, z) && settlementBiomeAt(x, z, seed) === biome, 'The infirmary leaves its Temperate Town at ' + column);
  }
  const contract = inspectOrdinaryGardenCourtRoute(world, plot);
  assert.ok(contract, 'The authored healer route, open door, fixtures and patient cell must all be intact here');
  const [{ route, publicCell: patient }] = inspectVillageWorkplaces(world, [plot], [contract]);
  assert.ok(road.length > 1 && road.every(cell => world.get(...cell) === VILLAGE_ROAD_PAVING_ID), 'Every road cell must be real paving');

  // Walk a player from beyond the far end of the road, through the front and ward doors, to the patient cell and back.
  const paving = new Map(road.map(([x, y, z]) => [x + ',' + z, y])), end = road.at(-1), next = road.at(-2), [doorX, floor, doorZ] = at([11, 2, 1]);
  const stand = (x, z, from) => paving.has(x + ',' + z) ? pavedRoadPosition(world, x, paving.get(x + ',' + z) + 1, z).feet :
    [0, -1, 1].map(step => from + step).find(feet => !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5));
  const outside = [];
  for (let z = doorZ - 1; z >= road[0][2]; z--) outside.push([doorX, z]);
  outside.push(...road.map(([x, , z]) => [x, z]), [2 * end[0] - next[0], 2 * end[2] - next[2]]);
  // Each open leaf leaves its doorway clear a tenth of a cell to one side.
  const walk = [[6, 2, 6], [7, 2, 6], [8, 2, 6.1], [9, 2, 6.1], [10, 2, 6.1], [11, 2, 6], [11, 2, 5], [11, 2, 4], [11, 2, 3], [11, 2, 2], [11.1, 2, 1]].map(at);
  for (const [x, z] of outside.filter(([x, z], index) => !index || x + ',' + z !== outside[index - 1].join())) {
    const feet = stand(x, z, Math.round(walk.at(-1)[1]));
    assert.ok(feet !== undefined, 'The road has no footing at ' + [x, z]);
    walk.push([x, feet, z]);
  }
  const course = walk.toReversed().map(([x, feet, z]) => ({ x, feet, z }));
  for (const path of [course, course.toReversed()]) {
    const { ok, reached, reason } = traverseRetainedDescent(world, path);
    assert.ok(ok, 'A player cannot walk the road to the ward: ' + JSON.stringify({ reason, at: path[reached] }));
  }
  assert.equal(patient[1], floor);
  return Object.freeze({ scope, site, plot, pairSha256, beforeSha256: sha(JSON.stringify(placed.before)),
    placementSha256: sha(pair.placement), pavedStageSha256: sha(pair.paving), road, patient,
    approach: walk.toReversed().map(([x, feet, z]) => [x + .5, feet, z + .5]), route, station: route.at(-1), waiting: route[0],
    healerId: [scope.site, key, occupation].join(':'), pair, admitted: false, grantsAuthority: false });
}

/** Check one installed treatment report and its raw health record against an authenticated site. */
export function verifyGardenCourtTreatment({ report, journal, received }) {
  const { scope, plot, placementSha256, pavedStageSha256, pairSha256, patient, station, waiting, healerId, approach } = received, { warm, cold } = report;
  assert.deepEqual([report.scope, report.plot, report.pairSha256, report.errors, report.candidateOnly, report.installed, report.admitted],
    [scope, plot, pairSha256, [], true, true, false], 'A detached installed run of this exact site is required');
  assert.match(report.manifestSha256, /^[a-f0-9]{64}$/);
  const receipt = { placementSha256, pavedStageSha256, plots: [plot] };
  assert.deepEqual([warm.receipt, cold.receipt], [receipt, receipt], 'The signed placement and road must not change');
  const healer = ({ id, registrationRevision, placementRevision, intent, actor }, doing, stop) => {
    assert.deepEqual([id, registrationRevision, placementRevision, intent, actor?.grounded], [healerId, 1, 1, doing, true], 'This registered healer must be seen to ' + doing);
    assert.ok(!stop || Math.hypot(actor.position[0] - stop[0], actor.position[2] - stop[2]) <= .18 && Math.abs(actor.position[1] - stop[1]) <= .025,
      'The healer must stand at the authored stop for ' + doing);
  };
  healer(warm.commute, intents.travel[0]); healer(warm.healer, intents.rest[0], station);
  healer(warm.returned, intents.rest[1], waiting); healer(cold.healer, intents.rest[0], station);
  const standsIn = ([x, feet, z], pose) => assert.ok(pose.onGround && pose.creative === false && pose.seed === scope.seed && Math.floor(pose.x) === x &&
    Math.floor(pose.z) === z && Math.abs(pose.feet - feet) <= .025, 'The patient must stand in the ward in Survival');
  standsIn(patient, warm.pose); standsIn(patient, cold.pose);
  assert.deepEqual([warm.walkedIn, warm.walkedOut], [approach.length, approach.length], 'The patient must walk the whole road and both doors, in and out');
  healer(warm.beside.healer, intents.rest[0], station);
  standsIn([patient[0] + 1, patient[1], patient[2]], warm.beside.pose);
  assert.deepEqual([warm.beside.treatment, warm.beside.offered], [null, false], 'One cell away there must be no treatment');

  assert.equal(sha(journal), warm.journalSha256, 'The report must match its raw health record');
  const { scope: owner, receipts, state: encoded } = JSON.parse(journal), state = JSON.parse(encoded);
  assert.deepEqual(JSON.parse(owner), gardenCourtHealthRecord(scope), 'The health record belongs to a different world or ward');
  const hits = (receipts.length - 2) / 3, sources = receipts.map(({ request }) => request.source);
  assert.ok(Number.isInteger(hits) && hits > 0, 'A real wound must come before the treatment');
  assert.deepEqual(sources, [namespace + ':initialize-health', ...Array(hits).fill(['health:reserve', 'health:event', 'health:clear']).flat(), aid],
    'Only real hits and exactly one treatment');
  let health = 100;
  for (const { request, outcome } of receipts.filter(row => row.request.source === 'health:event')) {
    const wound = JSON.parse(request.evidence), result = JSON.parse(outcome);
    assert.deepEqual([wound.kind, wound.amount, wound.source, result.kind, result.healthBefore, result.healthAfter], ['damage', 7, warm.goblin, 'damage', health, health - 7],
      'Every wound must be a seven-point hit from the same stock goblin');
    health -= 7;
  }
  const { request, outcome } = receipts.at(-1), healed = JSON.parse(outcome), { sourceRevision, ...treatment } = JSON.parse(request.evidence);
  assert.deepEqual([healed.kind, healed.healthBefore, healed.healthAfter], ['heal', health, 100], 'The treatment must restore full health');
  assert.ok(Number.isSafeInteger(sourceRevision));
  assert.deepEqual(treatment, { clinic: canonicalId, sourceVersion, healerId, registrationRevision: 1, placement: placementSha256, point: patient },
    'The treatment must come from this healer, at this site, beside this patient');
  assert.deepEqual([state.settlement, state.health.health, state.healthPending], [scope.site, 100, null]);
  const full = 'Your health is already full.';
  assert.deepEqual([warm.aid, warm.again, cold.again, warm.health, cold.health], ['Garden-Court Healer restored ' + (100 - health) + ' health.', full, full, 100, 100],
    'The game must report one treatment, then refuse a healthy patient');

  assert.equal(report.saved, 'World edits verified and saved', 'The normal Settings Save must confirm');
  assert.equal(report.originClosed, 'ECONNREFUSED', 'The second browser must start with the origin stopped');
  assert.deepEqual([cold.journalSha256, cold.workdaySha256, cold.fromServiceWorker, cold.glError, cold.contextLost],
    [warm.journalSha256, warm.workdaySha256, true, 0, false], 'The separate offline browser must recover the same treatment and workday');
  assert.match(warm.workdaySha256, /^[a-f0-9]{64}$/);
  assert.ok(cold.startedMs > warm.closedMs, 'The offline browser must be a separate later process');
  return true;
}
