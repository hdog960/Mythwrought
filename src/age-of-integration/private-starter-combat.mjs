import { createCanonicalDurableStarterCombat } from './canonical-durable-starter-combat.mjs';
import { openExclusiveGameplayWorld } from './exclusive-gameplay-world.mjs';
import { privateCivilizationActor as actorId, readPrivateInventory, replacePrivateInventory } from './private-inventory-ports.mjs';
import { validPrivateCivilizationState } from './private-roster-adoption.mjs';

const deny = () => false;
const unavailable = () => null;
const unmounted = Object.freeze({ authorize: deny, route: unavailable, headroom: deny, owner: Object.freeze({}) });
const starterWrites = new Set(['mob:attack-reserve', 'mob:starter-nonlethal-hit', 'mob:starter-lethal-hit', 'mob:attack-clear']);

export async function openPrivateStarterCombat({ scope, locks, indexedDB, world, verifyLease, starterBirths, canAttack, attackPending }) {
  let input = null;
  const capture = createCanonicalDurableStarterCombat({ actorId, readInput: () => input,
    verifyInput: witness => canAttack() === true && witness.worldRevision === world.revision(),
    authorizeReserve: () => canAttack() === true, authorizeCancel: () => verifyLease() === true,
    makeBookkeeping: fields => ({ ...fields, attemptId: fields.source + ':' + fields.expectedRevision }),
    ports: {
      base: { scope, readContext: () => ({ ...scope, actorId, mode: 'survival', active: verifyLease(), writable: verifyLease() }),
        canInitialize: deny, initialState: '{}', validateState: validPrivateCivilizationState },
      lease: verifyLease, verifyAllWriters: verifyLease, routes: [], health: { authorizeReserve: deny, authorizeClear: deny },
      adventure: { ...unmounted, authorize: (before, after, request) => verifyLease() === true && starterWrites.has(request.source) },
      divinity: unmounted,
    },
    combat: { world, readLegacy: unavailable, verifyLegacy: deny, readInventory: readPrivateInventory, replaceInventory: replacePrivateInventory,
      verifyNatural: mob => starterBirths.some(birth => mob.id === birth.id && mob.species.id === birth.species &&
        mob.homeChunk === birth.homeChunk && mob.origin.every((coordinate, i) => coordinate === birth.origin[i])) },
  });
  const owner = await openExclusiveGameplayWorld({ locks, indexedDB, ports: capture.ports });
  async function close() {
    capture.retire();
    await owner.close();
  }
  try {
    capture.attach(owner);
    if (attackPending && !(await capture.recover({ cancel: true })).ok) throw Error('Pending creature attack could not be recovered');
    return Object.freeze({ close,
      async attack(eye, forward) {
        if (input || !canAttack()) return { ok: false, reason: 'input-unavailable' };
        const id = crypto.randomUUID(), worldRevision = world.revision();
        input = Object.freeze({ attemptId: id, hitId: id, sourceRevision: 'civ-native-' + worldRevision,
          eye: Object.freeze([...eye]), forward: Object.freeze([...forward]), worldRevision, playerAlive: true });
        try { return await capture.attack(); }
        finally { input = null; }
      },
    });
  } catch (error) {
    await close();
    throw error;
  }
}
