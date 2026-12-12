import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { desertCityWorkdayMovement, openDesertCityPublicanCounter,
  readDesertCityWorkdays } from '../../src/civilization/desert-city-resident.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { observeGroundedService } from '../../src/civilization/grounded-service-visit.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference, villagePlacementReceiptRoute,
  villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { readSaffroncupWorkday } from '../../src/civilization/saffroncup-publican.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { createCitizenWorkday, routePosition } from '../../src/civilization/workplace-citizen.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { supportedPosition } from '../../src/mobs/movement.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { traceOriginalHearthRoutes } from './original-hearth-routes.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, stagePath, homePath, streetPath, ...extra] = process.argv.slice(2);
const runtimeSource = extra.find(flag => flag.startsWith('--runtime-source='))?.slice('--runtime-source='.length);
const checkLiveService = extra.includes('--live-service');
const checkServiceCounter = extra.includes('--service-counter') || checkLiveService;
const surveyedFlag = extra.find(flag => flag.startsWith('--surveyed-tavern='));
const surveyedTavern = surveyedFlag?.slice('--surveyed-tavern='.length);
const checkSurveyedCounter = extra.includes('--surveyed-counter');
assert.ok(builder && stagePath && homePath && streetPath &&
  (!surveyedFlag || /^r1:tavern:desert:(?:medium|large):\d+$/.test(surveyedTavern) && !runtimeSource && !checkServiceCounter) &&
  (!checkSurveyedCounter || surveyedTavern) &&
  extra.length === Number(Boolean(runtimeSource)) + Number(checkServiceCounter) + Number(Boolean(surveyedFlag)) + Number(checkSurveyedCounter),
  'Pass pinned Builder, settlement bundle, home routes and street approaches. Add --runtime-source=PATH, --service-counter or --live-service for Saffroncup. Use --surveyed-tavern=ID for an original tavern with optional --surveyed-counter to verify its public ledger approach.');
async function readRecord(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const sha = value => createHash('sha256').update(value).digest('hex');
const [bundle, homes, streets, { builderHead, inherited }, doors] = await Promise.all([
  readRecord(stagePath), readRecord(homePath), readRecord(streetPath), openPinnedBuilderSources(builder),
  import(pathToFileURL(resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs'))),
]);
const scope = villagePlacementStageScope(bundle.placement);
const placementSha256 = sha(bundle.placement), pavedStageSha256 = sha(bundle.paved);
assert.equal(homes.builderHead, builderHead);
for (const evidence of [homes, streets]) {
  assert.deepEqual(evidence.scope, scope);
  assert.equal(evidence.placementSha256, placementSha256);
  assert.equal(evidence.pavedStageSha256, pavedStageSha256);
}
const { stage } = openVillagePlacementStage(bundle.placement, scope);
const reference = villagePlacementReceiptReference(scope, placementSha256);
const placementReceipt = { claim: scope.site, revision: 1, request: { source: 'civ:placement', evidence: reference },
  outcome: JSON.stringify({ reference, placements: stage.plots }) };
const work = readSaffroncupWorkday(placementReceipt);
assert.ok(surveyedTavern || work, 'Expected the exact original Saffroncup placement');

const tavernId = surveyedTavern ?? 'r1:tavern:desert:medium:001';
const pathToTavern = new Map([[tavernId, []]]);
if (surveyedTavern) {
  const queue = [tavernId];
  for (const current of queue) {
    for (const { from, to, positions } of streets.routes) {
      const next = from === current ? to : to === current ? from : null;
      if (!next || pathToTavern.has(next)) continue;
      const towardTavern = to === current ? positions : positions.toReversed();
      pathToTavern.set(next, [towardTavern, ...pathToTavern.get(current)]);
      queue.push(next);
    }
  }
}
const house = surveyedTavern ?
  [...homes.homes].filter(home => home.beds.length && pathToTavern.has(home.canonicalId))
    .sort((a, b) => pathToTavern.get(a.canonicalId).flat().length - pathToTavern.get(b.canonicalId).flat().length)[0] :
  homes.homes.find(({ canonicalId }) => canonicalId === 'r1:house:desert:large:014');
assert.ok(house, 'Expected an authored residence connected to the tavern');
const houseId = house.canonicalId;
const bed = surveyedTavern ? house.beds[0] : house.beds.find(({ room }) => room === 'west-bedroom');
const housePlot = stage.plots.find(({ canonicalId }) => canonicalId === houseId);
const tavernPlot = stage.plots.find(({ canonicalId }) => canonicalId === tavernId);
assert.equal(house?.sourceVersion, housePlot?.sourceVersion);
assert.ok(bed?.route.forward.ok && bed.route.reverse.ok);
const houseApproach = streets.approaches.find(({ canonicalId }) => canonicalId === houseId);
const tavernApproach = streets.approaches.find(({ canonicalId }) => canonicalId === tavernId);
assert.equal(houseApproach?.sourceVersion, housePlot.sourceVersion);
assert.equal(tavernApproach?.sourceVersion, tavernPlot.sourceVersion);
const directStreet = streets.routes.find(({ from, to }) => from === houseId && to === tavernId);
const streetsToTavern = surveyedTavern ? pathToTavern.get(houseId) : [directStreet?.positions];
assert.ok(streetsToTavern?.length && streetsToTavern.every(Boolean));
const streetPositions = streetsToTavern.flatMap((positions, index) => {
  if (!index) return positions;
  assert.deepEqual(streetsToTavern[index - 1].at(-1), positions[0]);
  return positions.slice(1);
});
const tavern = await inherited.inspectBlueprint(tavernId, tavernPlot.sourceVersion);
assert.equal(sha(JSON.stringify(tavern)), tavernPlot.sourceVersion);
const tavernPositions = housePositions({ original: tavern }, { ...tavernPlot, entrances: [tavernApproach.entrance] });
const ledger = tavern.placements.find(({ room, asset, variant }) =>
  (surveyedTavern || room === 'taproom') && asset === 'pack5:086' && variant === 'ledger-service');
assert.equal(ledger?.orientation, 'north');
const [lx, ly, lz] = ledger.at;
// The ledger geometry exposes the vendor side at -Z and the public fascia at +Z.
const counter = tavernPositions.playerAt([lx + .5, ly, lz - .5]);
const target = counter.map(Math.floor);
const publicCell = tavernPositions.at([lx, ly, lz + 1]);
const counterFixture = tavernPositions.at(ledger.at);
const publicCounter = { point: publicCell, fixture: counterFixture, asset: ledger.asset,
  variant: ledger.variant, rotation: tavernPlot.turns };

const baseActor = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader').species;
const actor = { ...baseActor, movement: { ...baseActor.movement, stepHeight: 1.01 } };
const result = await inspectSavedVillageStage(bundle.paved, world => {
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const checkPublicAccess = checkServiceCounter || checkSurveyedCounter;
  const routes = traceOriginalHearthRoutes(world, tavern, tavernPositions, checkPublicAccess ? [target, publicCell] : [target], doors);
  const indoor = routes.get(target.join(','));
  assert.ok(indoor?.waypoints, 'The counter must connect to its original exterior portal');
  function surface([x, feet, z]) {
    const y = world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID ? pavedRoadPosition(world, x, feet, z).feet : feet;
    return [x + .5, y, z + .5];
  }
  function approach(record, portal) {
    const { entrance: { at, facing }, positions } = record;
    const cross = facing === 'east' || facing === 'west' ? 2 : 0;
    const along = cross === 0 ? 2 : 0;
    const direction = Math.sign(positions[0][along] - at[along]);
    const first = [...portal];
    first[along] += direction;
    const support = supportedPosition(query, first[0], first[2], portal[1] + .02, positions[0][1] - 1, actor.body);
    assert.ok(support, 'Missing original exterior support for ' + record.canonicalId);
    const aligned = positions.map(position => {
      const point = surface(position);
      point[cross] = portal[cross];
      return point;
    });
    return [support, ...aligned];
  }
  const home = bed.route.waypoints.toReversed();
  const outsideHome = approach(houseApproach, home.at(-1));
  const paved = streetPositions.map(surface);
  const outsideTavern = approach(tavernApproach, indoor.waypoints[0]).reverse();
  const route = [...home, ...outsideHome, ...paved, ...outsideTavern, ...indoor.waypoints];
  const outbound = walkResidentRoute(query, route, scope.seed, actor);
  const returning = walkResidentRoute(query, route.toReversed(), scope.seed, actor);
  assert.deepEqual(world.pack5Layer.cell(counterFixture),
    { symbolicId: ledger.asset, anchor: counterFixture, rotation: publicCounter.rotation, variant: ledger.variant });
  let serviceCounter, surveyedCounter;
  if (checkPublicAccess) {
    const publicRoute = routes.get(publicCell.join(','));
    assert.ok(publicRoute?.forward.ok && publicRoute.reverse.ok);
    const [x, feet, z] = publicCell;
    let player = { x: x + .5, feet, z: z + .5, onGround: true };
    let current = true;
    const access = observeGroundedService({ getWorld: () => world, readPlayer: () => player, isCurrent: () => current,
      point: publicCell, floor: BLOCK.STONE, source: { canonicalId: tavernId, sourceVersion: tavernPlot.sourceVersion } });
    assert.ok(access?.read());
    player = { ...player, x: player.x + 1 };
    assert.equal(access.read(), null);
    current = false;
    player = { x: x + .5, feet, z: z + .5, onGround: true };
    assert.equal(access.read(), null);
    if (checkSurveyedCounter) surveyedCounter = { ...publicCounter, stableFloor: BLOCK.STONE, authoredPublicRoute: publicRoute,
      neighborRefused: true, withdrawnLeaseRefused: true };
  }
  if (checkServiceCounter) {
    const publicRoute = routes.get(publicCell.join(','));
    const [x, feet, z] = publicCell;
    const player = { x: x + .5, feet, z: z + .5, onGround: true };
    let current = true;
    const road = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
    const { claim, source } = villagePlacementReceiptRoute(road);
    const roadReceipt = { claim, request: { source, evidence: road }, outcome: road };
    const citizenId = 'citizen:desert-city:-88:-3:-1:large-014-west-bedroom';
    let citizen = { id: citizenId, registrationRevision: 1, placementRevision: placementReceipt.revision,
      intent: 'walk-to-tavern-counter',
      actor: { position: outbound.position, state: 'active', grounded: outbound.grounded } };
    const ports = { placementReceipt, roadReceipt, isCurrent: () => current, getWorld: () => world,
      readPlayer: () => player, readCitizen: id => id === citizenId ? citizen : null };
    const staffed = openDesertCityPublicanCounter(ports);
    assert.equal(openDesertCityPublicanCounter({ ...ports, roadReceipt: { ...roadReceipt, claim: 'foreign' } }), null);
    assert.equal(staffed.read(), null);
    citizen = { ...citizen, intent: 'serve-in-taproom' };
    const staffedVisit = staffed.read();
    assert.deepEqual(staffedVisit?.point, publicCell);
    assert.equal(staffedVisit.citizenId, citizenId);
    assert.deepEqual(staffed.readLandmark(), work.landmark);
    const arrived = citizen;
    for (const unsuitable of [
      { ...arrived, id: 'foreign' },
      { ...arrived, placementRevision: placementReceipt.revision + 1 },
      { ...arrived, actor: { ...arrived.actor, position: route[0] } },
      { ...arrived, actor: { ...arrived.actor, grounded: false } },
      { ...arrived, actor: { ...arrived.actor, state: 'dormant' } },
    ]) {
      citizen = unsuitable;
      assert.equal(staffed.read(), null);
      assert.equal(staffed.readLandmark(), null);
    }
    citizen = arrived;
    current = false;
    assert.equal(staffed.read(), null);
    serviceCounter = { publicPosition: publicCell, workerPosition: counter, originalCounterFixture: counterFixture,
      originalCounterAsset: ledger.asset, originalCounterVariant: ledger.variant,
      stableFloor: BLOCK.STONE, authoredPublicRoute: publicRoute,
      blockedOutsideOriginalPosition: true, revokedLeaseRefused: true, staffedVisit,
      foreignRoadRefused: true, travelingOrUnavailableCitizenRefused: true };
    if (checkLiveService) {
      current = true;
      const residence = readDesertCityWorkdays(placementReceipt, roadReceipt).find(home => home.commute);
      assert.equal(residence.assignment.id, citizenId);
      const { shifts, intents } = desertCityWorkdayMovement(residence);
      const isCurrent = () => current;
      let saved;
      const owner = { id: citizenId, isCurrent, species: { ...actor, id: citizenId },
        registrationRevision: 1, placementRevision: 1, readCompletedCycles: () => saved?.completedCycles ?? 0,
        createWorkday: () => createCitizenWorkday(shifts, residence.assignment.home, intents, saved, saved?.completedCycles ?? 0),
        saveWorkday(movement) {
          if (!routePosition(movement, residence.assignment.home, shifts)) return false;
          saved = structuredClone(movement);
          return true;
        } };
      const residentChunks = new Set();
      for (const [x, , z] of route) {
        for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1])
          residentChunks.add([Math.floor(x / 16) + dx, Math.floor(z / 16) + dz].join(','));
      }
      const options = { world, seed: scope.seed, allowWrites: () => false, biomeAt: () => 'desert',
        storage: { getItem: () => null },
        resident: (cx, cz, section) => section === 0 && residentChunks.has([cx, cz].join(',')),
        skyAt: () => 1, caveAt: () => null, playerAt: () => [player.x, player.feet, player.z],
        protectedCitizens: [owner] };
      let live = createLiveMobSession(options);
      const counterAccess = openDesertCityPublicanCounter({ ...ports, readCitizen: id => live.citizenStatus(id) });
      const advanceUntil = (predicate, limit) => {
        for (let frame = 0; frame < limit; frame++) {
          live.advance(.1);
          const status = live.citizenStatus(citizenId);
          if (predicate(status)) return { ...status, simulationSeconds: (frame + 1) / 10 };
        }
        assert.fail(JSON.stringify(live.citizenStatus(citizenId)));
      };
      try {
        assert.equal(counterAccess.read(), null);
        const serving = advanceUntil(status => status.intent === 'serve-in-taproom' && Boolean(counterAccess.read()), 1800);
        const liveVisit = counterAccess.read();
        assert.equal(liveVisit.sourceVersion, tavernPlot.sourceVersion);
        assert.equal(live.saveCitizen(), true);
        const servingSave = saved;
        assert.ok(servingSave.wait > 0);
        live.dispose();
        live = createLiveMobSession(options);
        const reopened = advanceUntil(status => status.restored && Boolean(counterAccess.read()), 20);
        const departing = advanceUntil(status => status.intent === 'return-to-bedside', 100);
        assert.equal(counterAccess.read(), null);
        const returned = advanceUntil(status => status.intent === 'rest-at-bedside' && status.actor?.grounded, 1800);
        serviceCounter.liveWorkday = { serving, liveVisit, servingSave, reopened, departing, returned,
          reclosedOnDeparture: true, residentTerrainOwners: residentChunks.size };
      } finally { live.dispose(); }
    }
  }
  return { sections: { home: home.length, homeApproach: outsideHome.length, street: paved.length,
    tavernApproach: outsideTavern.length, tavern: indoor.waypoints.length },
    counter, route, outbound, returning,
    ...(surveyedCounter ? { surveyedCounter } : {}),
    ...(serviceCounter ? { serviceCounter } : {}) };
});
if (runtimeSource) {
  assert.ok(result.outbound.ok && result.returning.ok && result.outbound.grounded && result.returning.grounded);
  const details = { houseId, room: bed.room, tavernId, placementSha256, pavedStageSha256,
    counter: result.counter, publicCounter,
    stepHeight: actor.movement.stepHeight };
  const fields = Object.entries(details).map(([key, value]) => '  ' + key + ': ' + JSON.stringify(value) + ',');
  const rows = [];
  for (let offset = 0; offset < result.route.length; offset += 5) {
    rows.push('    ' + result.route.slice(offset, offset + 5).map(point => JSON.stringify(point)).join(', ') + ',');
  }
  const source = ['// Generated from the exact bidirectional native city commute by tools/civilization/audit-city-commute.mjs.',
    'export const saffroncupCommute = {', ...fields, '  route: [', ...rows, '  ],', '};', ''].join('\n');
  await writeFile(runtimeSource, source, { flag: 'wx' });
}
console.log(JSON.stringify({ scope, placementSha256, pavedStageSha256, houseId, room: bed.room, tavernId,
  residentBody: actor.body, stepHeight: actor.movement.stepHeight,
  ...(surveyedTavern ? { connectedStreetLinks: streetsToTavern.length, productionAdmitted: false } : {}), ...result }, null, 2));
