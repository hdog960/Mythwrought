import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { review as townReview } from '../assets/civilization/seed27193-v55-temperate-town/review.mjs';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { openGameplayTransactions } from '../src/age-of-integration/gameplay-transactions.mjs';
import { createPlayerTreatment } from '../src/age-of-integration/player-health-lifecycle.mjs';
import { createHealerRoutine, createHealerTreatmentObserver, deriveHealerStation } from '../src/civilization/healer-station.mjs';
import { housePositions } from '../src/civilization/hearth-materializer.mjs';
import { readReviewedTemperateClinicPlan } from '../src/civilization/temperate-town-clinic.mjs';
import { createCitizenWorkday, routePosition } from '../src/civilization/workplace-citizen.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const mediumVersion = '95a5f967619ca2426bafbf546e3797b785eb384672bc62efd0841353a2457e9e';
const smallVersion = '6772f4f2c0dfe51362bff7f3b805534cdc89488e838d57b411ebbfb780b471db';
const readGz = async url => gunzipSync(await readFile(url));
const mediumBytes = await readGz(new URL('../assets/civilization/seed27193-v55-temperate-town/' + mediumVersion + '.json.gz', import.meta.url));
// Rebuilt from frozen Builder adcdef73 (roadmap-4b M1 exemplar); bytes must equal the Alpha roster version.
const smallBytes = await readGz(new URL('../docs/developer-checkpoints/evidence/2026-12-20/healer-small-01-' + smallVersion + '.json.gz', import.meta.url));
const medium = JSON.parse(mediumBytes), small = JSON.parse(smallBytes);
const footprint = b => ({ original: { footprint: { width: b.bounds[0], depth: b.bounds[2] } } });
const place = (b, origin, turns) => housePositions(footprint(b),
  { origin, turns, entrances: [{ facing: ['north', 'east', 'south', 'west'][turns] }] });

test('the derived station reproduces the working Garden-Court clinic route and patient spot', () => {
  const { seed, generator } = townReview.scope;
  const plan = readReviewedTemperateClinicPlan(seed, generator);
  assert.equal(sha(mediumBytes), mediumVersion);
  const station = deriveHealerStation(medium);
  const routine = createHealerRoutine(station, housePositions({ original: { footprint: { width: 22, depth: 22 } } },
    { ...plan.plot, entrances: [{ facing: ['north', 'east', 'south', 'west'][plan.plot.turns] }] }),
  { healerId: plan.healerId, placementDigest: plan.digest });
  assert.deepEqual(routine.patientPoint, plan.patientPoint);
  assert.equal(routine.course.length, plan.course.length);
  routine.course.forEach((point, index) => {
    assert.deepEqual(point.map(Math.floor), plan.course[index].map(Math.floor));
    // The production table nudges one doorway waypoint by 0.1; every other waypoint is identical.
    assert.ok(point.every((value, axis) => Math.abs(value - plan.course[index][axis]) <= .1 + 1e-9));
  });
  assert.equal(routine.course.filter((point, index) => point.some((v, axis) => v !== plan.course[index][axis])).length, 1);
});

test('the Alpha Temperate small healer has an authenticated source and a derived station', () => {
  const row = alphaBuildingScope.originals.find(([id]) => id === 'r4:healers-house:temperate:small:01');
  assert.deepEqual(row.slice(0, 3), ['r4:healers-house:temperate:small:01', smallVersion, 'alpha']);
  assert.equal(sha(smallBytes), smallVersion);
  const station = deriveHealerStation(small);
  assert.deepEqual([station.waitingRoom, station.treatmentRoom, station.floor, station.entranceSteps],
    ['front-waiting', 'treatment-bay', BLOCK.WOOD, 3]);
  assert.deepEqual(station.cells, [[8, 3], [8, 4], [8, 5], [8, 6], [7, 6], [6, 6], [5, 6], [4, 6], [3, 6], [2, 6]]);
  assert.deepEqual(station.patient, [3, 2, 6]);
});

test('a healer house without one reachable waiting and treatment room is refused with every reason', () => {
  const extra = structuredClone(small);
  extra.spaces.push({ ...extra.spaces.find(space => space.kind === 'waiting'), id: 'second-waiting' });
  extra.type = 'library';
  assert.throws(() => deriveHealerStation(extra), error =>
    assert.deepEqual(error.reasons, ['not-a-healers-house', 'needs-exactly-one-waiting-room']) ?? true);
  const walled = structuredClone(small);
  walled.navigation = walled.navigation.filter(({ at }) => !['2,5', '2,7', '3,6'].includes(at[0] + ',' + at[2]));
  assert.throws(() => deriveHealerStation(walled), error =>
    assert.deepEqual(error.reasons, ['waiting-room-does-not-reach-treatment-room']) ?? true);
  const close = structuredClone(small);
  close.spaces.find(space => space.kind === 'treatment').access = [8, 2, 4];
  close.spaces.find(space => space.kind === 'treatment').footprint.push([8, 4]);
  assert.throws(() => deriveHealerStation(close), /treatment-too-close-to-waiting/);
});

// Disposable world: only the small healer's own authored cells, placed at an arbitrary origin.
function disposableWorld(blueprint, positions) {
  const blocks = new Map();
  const block = asset => ({ 'live:wood': BLOCK.WOOD, 'live:stone': BLOCK.STONE })[asset] ?? BLOCK.STONE;
  for (const cell of blueprint.cells) blocks.set(positions.at(cell.at).join(), block(cell.asset));
  return { get: (x, y, z) => blocks.get([x, y, z].join()) ?? BLOCK.AIR };
}

function walk(workday, mob, until, limit = 4000) {
  for (let frame = 0; frame < limit && !until(); frame++) {
    const order = workday.command(mob, .05, () => true);
    if (order) mob.position = [mob.position[0] + order.direction[0] * order.pace * .05 * 3,
      mob.position[1], mob.position[2] + order.direction[1] * order.pace * .05 * 3];
  }
  assert.ok(until(), 'the healer did not reach the expected step');
}

for (const turns of [0, 1]) {
  test('one real treatment, then the workday and health resume offline (turns ' + turns + ')', async () => {
    const station = deriveHealerStation(small);
    const positions = place(small, [400, 60, -900], turns);
    const world = disposableWorld(small, positions);
    const healerId = 'citizen:disposable:small-healer';
    const routine = createHealerRoutine(station, positions, { healerId, placementDigest: 'disposable' });
    const mob = { position: [...routine.home] };
    let workday = createCitizenWorkday(routine.shifts, routine.home, routine.intents, null, null);
    const citizen = () => ({ registrationRevision: 1, intent: workday.intent,
      actor: { grounded: true, state: 'active', position: mob.position } });
    const [px, py, pz] = routine.patientPoint;
    const pose = { x: px + .5, feet: py, z: pz + .5, onGround: true };
    const source = { clinic: small.id, sourceVersion: smallVersion, placement: 'disposable' };
    const readTreatment = createHealerTreatmentObserver({ getWorld: () => world, readPlayer: () => pose,
      readCitizen: id => id === healerId ? citizen() : null, isCurrent: () => true, routine, station, healerId,
      registrationRevision: 1, source });

    // Not staffed yet: the healer is still in the waiting room.
    assert.equal(readTreatment(), null);
    // Mid-route save, then a cold reopen continues the same schedule while the area is unloaded.
    walk(workday, mob, () => Math.hypot(mob.position[0] - routine.course[4][0], mob.position[2] - routine.course[4][2]) < .2);
    const snapshot = workday.snapshot([...mob.position]);
    assert.equal(routePosition(snapshot, routine.home, routine.shifts), true);
    const payload = JSON.stringify({ version: 1, id: healerId, placement: 'disposable', movement: snapshot });
    const storage = new Map([['workday', JSON.stringify({ payload, checksum: saveFingerprint(payload) })]]);
    const reread = JSON.parse(storage.get('workday'));
    assert.equal(saveFingerprint(reread.payload), reread.checksum);
    workday = createCitizenWorkday(routine.shifts, routine.home, routine.intents, JSON.parse(reread.payload).movement, null);
    assert.equal(workday.restored, true);
    workday.enterUnloaded(mob.position);
    for (let tick = 0; tick < 40 && workday.intent !== 'staff-treatment'; tick++) mob.position = workday.advanceUnloaded(.5, 1);
    assert.equal(workday.intent, 'staff-treatment');
    assert.ok(Math.hypot(...mob.position.map((v, axis) => v - routine.treatment[axis])) < .12);
    const observed = readTreatment();
    assert.deepEqual(observed?.point, routine.patientPoint);

    const scope = { worldId: 'world:disposable', profileId: 'fixture:healer-station', generation: 'g1' };
    const actorId = 'disposable-player', treatmentSource = 'civ:disposable-small-healer-aid';
    const { indexedDB } = nativeJournalDatabases();
    const initialState = JSON.stringify({ settlement: 'disposable', healthPending: null,
      health: { health: 40, healthMax: 100, healthRevision: 'health:0', lastActiveMs: 0, cooldownUntilMs: 0 } });
    const open = treatment => openGameplayTransactions({ indexedDB, scope,
      readContext: () => ({ ...scope, actorId, mode: 'survival', active: true, writable: true }),
      canInitialize: () => true, initialState, validateState: raw => typeof JSON.parse(raw).health === 'object',
      plan: treatment.plan });
    const treatment = createPlayerTreatment({ scope, actorId, source: treatmentSource, observe: readTreatment,
      isPresent: state => state.settlement === 'disposable' });
    let owner = await open(treatment);
    assert.equal((await owner.initialize()).ok, true);
    const healed = await treatment.treat(owner);
    assert.equal(healed.ok, true);
    assert.equal(JSON.parse((await owner.read()).state).health.health, 100);
    owner.close();

    // Offline reopen: fresh owner on the same saved journal keeps the healed state and refuses a second heal.
    const again = createPlayerTreatment({ scope, actorId, source: treatmentSource, observe: readTreatment,
      isPresent: state => state.settlement === 'disposable' });
    owner = await open(again);
    const reopened = await owner.read();
    assert.equal(reopened.ok, true);
    assert.equal(JSON.parse(reopened.state).health.health, 100);
    assert.deepEqual(await again.treat(owner), { ok: false, reason: 'full-health' });
    owner.close();

    // Negative controls: patient off the spot, or healer off duty, gives no treatment.
    pose.x += 1;
    assert.equal(readTreatment(), null);
    pose.x -= 1;
    mob.position = [...routine.home];
    assert.equal(readTreatment(), null);
  });
}
