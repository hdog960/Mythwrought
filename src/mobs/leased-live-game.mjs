import { mountainV8Storage, V8_STORAGE_PREFIX } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createLiveMobSession, mobSaveKey } from './live-game.mjs';

// The lock follows the actual save key, including its namespace and world
// kind. Generator or generation changes cannot open a second lock on it.
// Older callers that do not acquire this lock still require retirement.
export async function openLeasedLiveMobSession({ locks, storage, isolated, loadCanonicalRoster, loadProtectedCitizens, recoverFeedBeforeOpen, recoverSiteFeedBeforeOpen, ...options } = {}) {
  if (typeof locks?.request !== 'function' || typeof isolated !== 'boolean')
    throw Error('Creature writer lock is unavailable');
  const key = mobSaveKey(options.seed, options.worldKind);
  const scope = isolated ? mountainV8Storage(storage) : storage;
  const name = 'mythwrought-mob-writer:' + (isolated ? V8_STORAGE_PREFIX : '') + key;
  let admit, deny, release;
  const ready = new Promise((resolve, reject) => { admit = resolve; deny = reject; });
  const hold = new Promise(resolve => { release = resolve; });
  const { allowWrites = () => true } = options;
  let held = false, session, closing;
  const finished = locks.request(name, { mode: 'exclusive', ifAvailable: true }, async lock => {
    if (lock === null) {
      admit(null);
      return;
    }
    if (lock?.name !== name || lock.mode !== 'exclusive') throw Error('Invalid creature writer lock');
    held = true;
    try {
      const isHeld = () => held;
      const canonicalRoster = loadCanonicalRoster ? await loadCanonicalRoster(scope, isHeld) : options.canonicalRoster;
      // A canonical projection has retired this legacy writer. Never apply a feed to its old primary.
      if (recoverFeedBeforeOpen && await recoverFeedBeforeOpen({ storage: scope, primaryKey: key, isHeld, canonicalRoster }) !== true)
        throw Error('Livestock feed recovery required before creature session');
      const protectedCitizens = loadProtectedCitizens ? await loadProtectedCitizens(scope, isHeld) : options.protectedCitizens;
      if (recoverSiteFeedBeforeOpen && await recoverSiteFeedBeforeOpen({ storage: scope, primaryKey: key, isHeld, canonicalRoster,
        protectedCitizens }) !== true) throw Error('Livestock feed recovery required before creature session');
      session = createLiveMobSession({ ...options, storage: scope, canonicalRoster, protectedCitizens,
        allowWrites: () => held && allowWrites() === true });
      admit(Object.freeze({ session, isCurrent: () => held, close }));
      await hold;
    } finally {
      held = false;
      session?.dispose();
    }
  });
  finished.catch(deny);
  function close({ save = false } = {}) {
    if (closing) return closing;
    // The final save is synchronous and runs while this writer still owns the
    // lock. Even a failed save retires the session before another tab opens.
    closing = (async () => {
      let saved = null;
      try {
        if (save === true && held) {
          saved = session.save();
          session.saveCitizen?.();
        }
      } finally {
        held = false;
        try {
          session.dispose();
        } finally {
          release();
          await finished;
        }
      }
      return { saved };
    })();
    return closing;
  }
  return ready;
}
