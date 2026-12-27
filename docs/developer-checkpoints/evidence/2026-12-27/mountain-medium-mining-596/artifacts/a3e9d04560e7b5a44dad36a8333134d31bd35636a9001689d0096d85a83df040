import { createMountainV8IsolatedWorld } from '../manual-biomes/mountain-v8-new-world-admission.mjs';
import { prefixedDatabaseFactory, prefixedStorage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { openM2World, planM2WorldChoice } from '../manual-biomes/m2-runtime-bridge.mjs';
import { DUPLICATIVE_RPG_MODE, persistWorldGameMode, readWorldGameMode } from './game-mode.mjs';
import { openStockDuplicativeWorld } from './stock-world.mjs';

const activeKey = 'mythwrought-duplicative-rpg-active-v1';
const template = (rawStorage, seed) => prefixedStorage(rawStorage, 'mythwrought-duplicative-rpg-source-v1:' + seed + ':');

export function activeDuplicativeSeed(rawStorage) {
  const value = rawStorage.getItem(activeKey);
  if (value === null) return null;
  const seed = Number(value);
  if (seed !== (seed | 0) || String(seed) !== value || readWorldGameMode(rawStorage, seed) !== DUPLICATIVE_RPG_MODE)
    throw Error('Duplicative RPG world selection is damaged');
  return seed;
}

export function selectDuplicativeSeed(rawStorage, seed) {
  if (seed === null) rawStorage.removeItem(activeKey);
  else {
    if (readWorldGameMode(rawStorage, seed) !== DUPLICATIVE_RPG_MODE) throw Error('This seed is not a Duplicative RPG world');
    rawStorage.setItem(activeKey, String(seed));
  }
  if (activeDuplicativeSeed(rawStorage) !== seed) throw Error('Duplicative RPG world selection could not be verified');
}

export function duplicativeLifePorts(rawStorage, indexedDB, seed, lifetime) {
  const prefix = `mythwrought-duplicative-rpg-life-v1:${seed}:${lifetime}:`;
  return { storage: prefixedStorage(rawStorage, prefix), indexedDB: prefixedDatabaseFactory(indexedDB, prefix) };
}

function nativeSource(rawStorage, seed) {
  const storage = template(rawStorage, seed);
  return () => {
    const result = openM2World(storage, planM2WorldChoice(String(seed)));
    if (result.source !== 'primary' || result.recovered) throw Error('Original Duplicative RPG terrain source requires recovery');
    return result.world;
  };
}

export async function createStockDuplicativeSlot({ rawStorage, indexedDB, seed, generator, admission, admissionOptions }) {
  const isolatedStorage = template(rawStorage, seed);
  await createMountainV8IsolatedWorld(String(seed), {
    ...admissionOptions, confirmed: true, generator, admission, storage: rawStorage, factory: indexedDB, isolatedStorage,
  });
  const slot = await openStockDuplicativeWorld({ indexedDB, seed, openNative: nativeSource(rawStorage, seed), create: true });
  slot.close();
  persistWorldGameMode(rawStorage, seed, DUPLICATIVE_RPG_MODE);
}

export async function openSelectedDuplicativeSlot({ rawStorage, indexedDB, locks = globalThis.navigator?.locks, ports }) {
  const seed = activeDuplicativeSeed(rawStorage);
  if (seed === null) return null;
  if (typeof locks?.request !== 'function') throw Error('Duplicative RPG requires a current world save lock');
  const name = 'mythwrought-duplicative-rpg-play-v1:' + seed;
  let retire;
  const held = new Promise(resolve => { retire = resolve; });
  return new Promise((resolve, reject) => {
    void locks.request(name, { mode: 'exclusive', ifAvailable: true }, async lock => {
      if (!lock || activeDuplicativeSeed(rawStorage) !== seed) throw Error('Duplicative RPG world is open elsewhere or was changed');
      const slot = await openStockDuplicativeWorld({ indexedDB, seed, openNative: nativeSource(rawStorage, seed), ...ports });
      try {
        if (activeDuplicativeSeed(rawStorage) !== seed) throw Error('Duplicative RPG world changed during recovery');
        resolve({ slot, release: retire });
        await held;
      } finally { slot.close(); }
    }).catch(reject);
  });
}
