import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { MANUAL14_STORAGE_PREFIX } from '../builder-assets/manual14-layer.mjs';
import { isWorldAscensionGenerator } from '../environment-ground.mjs';
import { mountainV8Storage, prefixedDatabaseFactory, prefixedStorage, V8_ACTIVE_KEY } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { readFourRegionProfile } from '../manual-biomes/profile-storage.mjs';
import { pack5SidecarKey } from '../pack5-integration/sidecar-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey, worldSeedFromText } from '../seeds.mjs';
import { withReconciledVillageWorld } from './placement-owner.mjs';

const namespace = 'mythwrought-civ-host-fixture-v1:';
const actorId = 'civ-builder';

export function civFixtureStorage(raw, indexedDB) {
  const rawStorage = prefixedStorage(raw, namespace);
  return { rawStorage, worldStorage: mountainV8Storage(rawStorage), databaseFactory: prefixedDatabaseFactory(indexedDB, namespace) };
}

export function civFixtureReceiptScope(seed, profileId) {
  return { worldId: 'world:' + seed, profileId, generation: 'civ-host-fixture' };
}

export function civFixtureReceiptRequest(site, evidence) {
  return { actorId, source: 'civ:placement', sourceRevision: '0', attemptId: site, expectedRevision: 0, evidence };
}

async function readCommittedReceipt(indexedDB, seed, generator, reference) {
  const { site } = JSON.parse(reference);
  const scope = civFixtureReceiptScope(seed, generator);
  const finalState = JSON.stringify({ settlement: site });
  const owner = await openGameplayTransactions({ indexedDB, scope,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: true, writable: true }),
    canInitialize: () => false, initialState: '{}', validateState: raw => raw === '{}' || raw === finalState,
    plan: () => null,
  });
  try { return await owner.recover(civFixtureReceiptRequest(site, reference)); }
  finally { owner.close(); }
}

function routeStorage(seed, scoped, saves) {
  const suffix = String(seed).length;
  const prefixes = [worldSlotKey(seed).slice(0, -suffix), MANUAL14_STORAGE_PREFIX, pack5SidecarKey(seed).slice(0, -suffix)];
  const writer = key => {
    if (!saves.isCurrent()) throw Error('Civilization fixture lease expired');
    return key === SELECTED_SEED_KEY || prefixes.some(prefix => key.startsWith(prefix)) ? saves : scoped;
  };
  return Object.freeze({ getItem: scoped.getItem, key: scoped.key, get length() { return scoped.length; },
    setItem: (key, value) => writer(key).setItem(key, value), removeItem: key => writer(key).removeItem(key) });
}

// This route opens an already-provisioned single save in the private test
// namespace. It never initializes, imports or commits a gameplay receipt.
export async function mountCivGameFixture({ storage, indexedDB, locks, hostname }, start) {
  if (!['localhost', '127.0.0.1'].includes(hostname)) return { ok: false, state: 'development-only' };
  const { rawStorage, worldStorage, databaseFactory } = civFixtureStorage(storage, indexedDB);
  const selected = worldStorage.getItem(SELECTED_SEED_KEY);
  if (rawStorage.getItem(V8_ACTIVE_KEY) !== '1' || selected === null) return { ok: false, state: 'fixture-unavailable' };
  const seed = worldSeedFromText(selected);
  const generator = readFourRegionProfile(worldStorage, seed)?.profile.generator;
  if (!isWorldAscensionGenerator(generator)) return { ok: false, state: 'fixture-profile' };
  return withReconciledVillageWorld({ storage: rawStorage, isolated: true, seed, generator, locks,
    verifyWriteAuthority: identity => identity.seed === seed && identity.generator === generator &&
      worldStorage.getItem(SELECTED_SEED_KEY) === selected && rawStorage.getItem(V8_ACTIVE_KEY) === '1',
    readCommittedReceipt: reference => readCommittedReceipt(databaseFactory, seed, generator, reference),
  }, (result, saves) => start({ result, rawStorage, storage: routeStorage(seed, worldStorage, saves), databaseFactory }));
}
