// Loopback-only adapter for the original Mine, Place and save calls.
import { saveFingerprint } from '/src/persistence.mjs';
import { Pack2LiveWorld } from '/src/pack2-world.mjs';
import { VoxelWorld } from '/src/voxel.mjs';
import { loadCompositionFixture } from './composition-browser-source.mjs';
import { encodeCandidateEditPayload, openEditableCandidate, replayCandidateEditPayload } from './candidate-edit-snapshot.mjs';

const openProfiles = new WeakMap();

export function openCandidateGameplay(identity, storage, key) {
  if (location.hostname !== '127.0.0.1') throw Error('World Ascension gameplay proof requires loopback');
  const fixture = loadCompositionFixture(identity.seed).base, head = storage.getItem(key);
  let world;
  if (head === null) world = openEditableCandidate(fixture, VoxelWorld);
  else {
    const { payload, checksum } = JSON.parse(head);
    if (typeof payload !== 'string' || saveFingerprint(payload) !== checksum) throw Error('Damaged World Ascension candidate edits');
    world = replayCandidateEditPayload(payload, identity, fixture, VoxelWorld);
  }
  const live = new Pack2LiveWorld(world);
  openProfiles.set(live, { identity, storage, key, head });
  return live;
}

export function saveCandidateGameplay(world) {
  const profile = openProfiles.get(world);
  if (!profile) return null;
  const { identity, storage, key, head } = profile;
  try {
    if (world.pack2Cells.size || storage.getItem(key) !== head) return false;
    const payload = encodeCandidateEditPayload(identity, world);
    const next = JSON.stringify({ payload, checksum: saveFingerprint(payload) });
    if (next !== head) storage.setItem(key, next);
    if (storage.getItem(key) !== next) return false;
    profile.head = next;
    return true;
  } catch {
    return false;
  }
}
