import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readCinnabarWorkday } from '../../src/civilization/cinnabar-citizen.mjs';
import { createCitizenWorkday } from '../../src/civilization/workplace-citizen.mjs';
import { villageCohortPlacementOutcome, villagePlacementReceiptReference, villagePlacementStageScope }
  from '../../src/civilization/placement-stage.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [stagePath] = process.argv.slice(2);
assert.ok(stagePath && process.argv.length === 3, 'Pass the exact signed Cinnabar city stage.');
const { placement, paved } = JSON.parse(await readFile(stagePath, 'utf8'));
const sha = value => createHash('sha256').update(value).digest('hex');
const scope = villagePlacementStageScope(placement);
const placementSha256 = sha(placement);
const reference = villagePlacementReceiptReference(scope, placementSha256);
const workday = readCinnabarWorkday({ request: { source: 'civ:placement', evidence: reference },
  outcome: villageCohortPlacementOutcome(reference, placement) });
assert.ok(workday);
const { citizenId, course, workplace } = workday;
const [home, court] = [course[0], course.at(-1)];
const { species: original, mesh } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
const intents = { travel: ['walk-to-market-court', 'return-to-arrival-arcade'],
  rest: ['staff-market-court', 'rest-in-arrival-arcade'] };
const species = { ...original, id: citizenId, displayName: 'Cinnabar Market Worker',
  habitat: { biomes: ['desert'], depth: [0, 20], light: original.habitat.light },
  movement: { ...original.movement, stepHeight: 0 }, breeding: { eligible: false },
  render: { model: citizenId, animation: 'biped' } };
const shifts = [course.slice(1), course.slice(0, -1).toReversed()];
const observed = await inspectSavedVillageStage(paved, world => {
  const memory = new Map();
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  let savedMove = null;
  const session = createLiveMobSession({ world, seed: scope.seed, storage, resident: () => true,
    biomeAt: () => 'desert', caveAt: () => ({ underground: false }), skyAt: () => ({ light: .8, dayPhase: 'day' }),
    playerAt: () => court, protectedCitizens: [{ id: citizenId, species, mesh, isCurrent: () => true,
      registrationRevision: 1, placementRevision: 1,
      createWorkday: () => createCitizenWorkday(shifts, home, intents, null, null),
      saveWorkday: movement => { savedMove = structuredClone(movement); return true; } }],
  });
  let staffed = null, returned = null;
  try {
    for (let frame = 1; frame <= 5400; frame++) {
      session.advance(1 / 30);
      const status = session.citizenStatus(citizenId);
      if (!status.actor?.grounded) continue;
      const [x, , z] = status.actor.position;
      const distance = Math.hypot(x - court[0], z - court[2]);
      if (!savedMove && status.intent === intents.travel[0] && distance < 1.4 && distance > .8)
        assert.equal(session.saveCitizen(), true);
      if (status.intent === intents.rest[0]) staffed ??= { frame, position: status.actor.position };
      if (staffed && status.intent === intents.rest[1]) {
        returned = { frame, position: status.actor.position };
        break;
      }
    }
    assert.ok(staffed && returned && savedMove, JSON.stringify(session.citizenStatus(citizenId)));
    return { staffed, returned, beforeCourt: savedMove };
  } finally { session.dispose(); }
});
console.log(JSON.stringify({ scope, placementSha256, pavedStageSha256: sha(paved), citizenId, workplace,
  authoredCourse: course, body: species.body, nativeFramesPerSecond: 30, ...observed }, null, 2));
