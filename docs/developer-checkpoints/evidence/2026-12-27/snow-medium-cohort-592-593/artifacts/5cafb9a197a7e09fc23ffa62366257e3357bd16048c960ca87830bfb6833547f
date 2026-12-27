import { createManual14Layer } from '../builder-assets/manual14-layer.mjs';
import { exportM2World, inspectM2WorldExport, openM2World, planM2WorldChoice, saveM2World } from '../manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMountainV8IsolatedWorld } from '../manual-biomes/mountain-v8-new-world-admission.mjs';
import { isUnclaimedWorldSeed } from '../manual-biomes/profile-storage.mjs';
import { MAX_IMPORT_BYTES } from '../persistence.mjs';
import { createPack5ConstructionLayer } from '../pack5-integration/construction-layer.mjs';
import { withVillagePlacementOwner, reviewedSettlementReservationKey } from './placement-owner.mjs';
import { prepareReviewedAuthoredConstruction } from './reviewed-authored-construction.mjs';
import { openReviewedAuthoredSource, reviewedAuthoredDescriptorVersion, reviewedAuthoredReservationValue } from './reviewed-authored-source.mjs';
import { finishReviewedAuthoredStartup } from './reviewed-authored-startup.mjs';
import { reserveNewReviewedSettlement } from './reviewed-settlement-startup.mjs';

export async function importReviewedAuthoredWorld(rawBackup, { confirmed, storage: raw, indexedDB, locks, verifyCurrent }) {
  if (confirmed !== true || typeof verifyCurrent !== 'function' || verifyCurrent() !== true)
    throw Error('Verified import requires confirmation and an active world session');
  if (typeof rawBackup !== 'string' || rawBackup.length > MAX_IMPORT_BYTES)
    throw Error('Invalid reviewed world backup');
  const { profile, authoredTerrain } = JSON.parse(rawBackup);
  const { seed, generator } = profile ?? {};
  const version = reviewedAuthoredDescriptorVersion(seed, generator, authoredTerrain);
  if (!version) throw Error('No reviewed authored terrain is available for this backup');
  const reservation = reviewedAuthoredReservationValue(seed, generator, version);
  const scoped = mountainV8Storage(raw);
  if (!isUnclaimedWorldSeed(raw, seed) || !isUnclaimedWorldSeed(scoped, seed))
    throw Error('Existing local world or sidecar claims this seed');
  const source = await openReviewedAuthoredSource(seed, generator, version);
  const { world } = inspectM2WorldExport(rawBackup, { authoredTerrain: source.authoredTerrain });
  const original = await prepareReviewedAuthoredConstruction(source.authoredTerrain, source.sources);
  if (!original) throw Error('The original reviewed construction could not be opened');

  // Reject a backup that would leave original attached shapes unsupported
  // before claiming the destination seed. These are the original shape owners.
  const manual = createManual14Layer(world);
  manual.restore(original.manual14);
  world.manual14Layer = manual;
  world.manual14Collision = manual.collision;
  createPack5ConstructionLayer(world).restore(original.pack5);

  if (!verifyCurrent()) throw Error('The source world changed during import');
  const created = await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator, storage: raw, factory: indexedDB, locks });
  if (!verifyCurrent()) throw Error('The source world changed during import; the new seed was preserved');
  if (!saveM2World(scoped, created.world, { select: false }).ok) throw Error('The new seed could not be verified');
  const marker = reviewedSettlementReservationKey(seed);
  reserveNewReviewedSettlement(scoped, seed, generator, version);
  const started = await finishReviewedAuthoredStartup({ storage: raw, indexedDB, locks, seed, generator, reservation, verifyCurrent });
  if (!started.ok) throw Error('The new seed is still preparing (' + started.state + ')');

  const expected = exportM2World(world);
  const originalBytes = exportM2World(original.world);
  const result = await withVillagePlacementOwner({ storage: raw, isolated: true, scope: { seed, generator }, locks,
    verifyWriteAuthority: verifyCurrent }, owner => {
    if (!owner.isCurrent() || owner.read().state !== 'empty' || scoped.getItem(marker) !== null)
      return { ok: false, state: 'import-authority' };
    const current = openM2World(scoped, planM2WorldChoice(String(seed)), { authoredTerrain: source.authoredTerrain });
    if (current.source !== 'primary' || exportM2World(current.world) !== originalBytes || !owner.isCurrent())
      return { ok: false, state: 'destination-changed' };
    const stored = saveM2World(scoped, world, { select: false, includeReadback: true });
    return { ok: stored.ok && exportM2World(stored.reopened.world) === expected, state: stored.reason };
  });
  if (!result.ok) throw Error('The reviewed world import could not complete (' + (result.state ?? 'save verification') + ')');
  return world;
}
