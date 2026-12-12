import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { createCitizenWorkday, routePosition } from '../../src/civilization/workplace-citizen.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const [stagePath, commutePath, ...extra] = process.argv.slice(2);
assert.ok(stagePath && commutePath && !extra.length, 'Pass the native Desert town or city stage and its verified tavern commute.');
async function readJson(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const [bundle, commute] = await Promise.all([readJson(stagePath), readJson(commutePath)]);
const { placement, paved } = bundle;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const scope = villagePlacementStageScope(paved);
assert.ok(['natural-desert-town', 'natural-desert-city'].includes(bundle.layout));
assert.deepEqual(scope, commute.scope);
assert.equal(sha(placement), commute.placementSha256);
assert.equal(sha(paved), commute.pavedStageSha256);
assert.ok(commute.outbound.ok && commute.returning.ok && commute.outbound.grounded && commute.returning.grounded);
const { stage } = openVillagePlacementStage(paved, scope);
const { houseId, tavernId, room, counter, route } = commute;
assert.ok(stage.plots.some(({ canonicalId }) => canonicalId === houseId));
assert.ok(stage.plots.some(({ canonicalId }) => canonicalId === tavernId));
assert.deepEqual(route.at(-1), counter);

const home = route[0];
const shifts = [route.slice(1), route.slice(0, -1).reverse()];
const intents = {
  travel: ['walk-to-tavern-ledger', 'return-to-bedside'],
  rest: ['staff-tavern-ledger', 'rest-at-bedside'],
};
const citizenId = 'citizen:' + scope.site.slice('civ:surface-v1:'.length) + ':tavern-ledger';
const original = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
const species = { ...original.species, id: citizenId,
  movement: { ...original.species.movement, stepHeight: commute.stepHeight } };
assert.deepEqual(species.body, commute.residentBody);
const owners = new Set();
for (const [x, , z] of route) {
  for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1])
    owners.add([Math.floor(x / 16) + dx, Math.floor(z / 16) + dz].join(','));
}

const workday = await inspectSavedVillageStage(paved, world => {
  const storage = storageForVillageImage(scope.seed, stage.staged);
  let saved = null;
  const owner = {
    id: citizenId, species, mesh: original.mesh, isCurrent: () => true,
    registrationRevision: 1, placementRevision: 1, readCompletedCycles: () => saved?.completedCycles ?? 0,
    createWorkday: () => createCitizenWorkday(shifts, home, intents, saved?.movement ?? null, saved?.completedCycles ?? 0),
    saveWorkday(movement) {
      if (!routePosition(movement, home, shifts)) return false;
      saved = { movement: structuredClone(movement), completedCycles: movement.completedCycles ?? 0 };
      return true;
    },
  };
  const ports = {
    world, storage, seed: scope.seed, allowWrites: () => false, biomeAt: () => 'desert',
    resident: (x, z, section) => section === 0 && owners.has(x + ',' + z),
    skyAt: () => 1, caveAt: () => null, playerAt: () => counter, protectedCitizens: [owner],
  };
  let live = createLiveMobSession(ports);
  function advanceUntil(predicate, limit) {
    for (let frame = 0; frame < limit; frame++) {
      live.advance(.1);
      const status = live.citizenStatus(citizenId);
      if (predicate(status)) return { status, seconds: (frame + 1) / 10 };
    }
    assert.fail(JSON.stringify(live.citizenStatus(citizenId)));
  }
  try {
    const serving = advanceUntil(row => row.intent === intents.rest[0] && row.actor?.grounded, 4000);
    assert.equal(live.saveCitizen(), true);
    const savedAtLedger = structuredClone(saved);
    assert.ok(savedAtLedger.movement.wait > 0);
    live.dispose();
    live = createLiveMobSession(ports);
    const reopened = advanceUntil(row => row.restored && row.intent === intents.rest[0] && row.actor?.grounded, 20);
    assert.deepEqual(reopened.status.actor.position, savedAtLedger.movement.position);
    const departed = advanceUntil(row => row.intent === intents.travel[1], 100);
    const returned = advanceUntil(row => row.intent === intents.rest[1] && row.actor?.grounded, 4000);
    assert.ok(Math.hypot(returned.status.actor.position[0] - home[0], returned.status.actor.position[2] - home[2]) < .12);
    assert.equal(live.saveCitizen(), true);
    const savedAtHome = structuredClone(saved);
    assert.ok(savedAtHome.movement.wait > 0);
    advanceUntil(row => row.intent === intents.travel[0] && row.actor?.grounded, 100);
    assert.equal(live.saveCitizen(), true);
    assert.equal(saved.completedCycles, 1);
    return { serving, savedAtLedger, reopened, departed, returned, savedAtHome, completedWorkday: saved };
  } finally { live.dispose(); }
});
console.log(JSON.stringify({ scope, placementSha256: commute.placementSha256, pavedStageSha256: commute.pavedStageSha256,
  houseId, room, tavernId, waypoints: route.length, residentTerrainOwners: owners.size,
  workday, productionAdmitted: false }, null, 2));
