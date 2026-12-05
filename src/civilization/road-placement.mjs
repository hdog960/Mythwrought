import { pack3OverlayKey } from '../builder-assets/pack3-live.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../manual-biomes/m2-runtime-bridge.mjs';
import { SELECTED_SEED_KEY } from '../seeds.mjs';
import { withVillagePlacementOwner } from './placement-owner.mjs';
import { readVillagePlacementSave, villagePlacementSaveKeys } from './placement-save-repair.mjs';
import { encodeVillagePlacementStage } from './placement-stage.mjs';
import { prepareVillageBridge } from './village-bridge.mjs';
import { paveVillageRoad, prepareCityRoad, prepareTownRoad, prepareVillageRoad } from './village-road.mjs';
import { BLOCK } from '../voxel.mjs';

function copySlot(seed, snapshot) {
  const bytes = new Map([[SELECTED_SEED_KEY, String(seed)]]);
  for (const [owner, keys] of Object.entries(villagePlacementSaveKeys(seed, { includePack3: Object.hasOwn(snapshot, 'pack3') }))) {
    keys.forEach((key, index) => {
      const value = snapshot[owner][index];
      if (value !== null) bytes.set(key, value);
    });
  }
  return { getItem: key => bytes.get(key) ?? null, setItem: (key, value) => bytes.set(key, value),
    removeItem: key => bytes.delete(key) };
}

const writeRoad = (storage, scope, cells) => {
  const { world, base, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  if (source !== 'primary' || base.generationProfile?.generator !== scope.generator || !paveVillageRoad(world, cells))
    return { ok: false };
  return saveM2World(storage, world);
};

export const prepareVillageRoadPlacement = options => prepareRoadPlacement(prepareVillageRoad, options);
export const prepareTownRoadPlacement = options => prepareRoadPlacement(prepareTownRoad, options);
export const prepareCityRoadPlacement = options => prepareRoadPlacement(prepareCityRoad, options);
export const prepareCityRoadExtension = options => prepareRoadPlacement(prepareCityRoad, options, true);

export function prepareVillageBridgePlacement({ getWorld, storage, site, start, end, reserved, plots }) {
  const world = getWorld();
  const plan = prepareVillageBridge(world, { site, start, end, reserved });
  if (!plan) return { ok: false, state: 'bridge-preflight' };
  const { seed } = world;
  const scope = Object.freeze({ site: site.id, seed, generator: world.base.generationProfile.generator });
  const before = readVillagePlacementSave(storage, seed);
  if (before.base[0] !== JSON.stringify(world.save()) || before.pack2[0] !== JSON.stringify(world.pack2Snapshot()))
    return { ok: false, state: 'unsaved-source' };

  function writeBridge(writes) {
    const { world: candidate, base, source } = openM2World(writes, planM2WorldChoice(String(seed)));
    if (source !== 'primary' || base.generationProfile?.generator !== scope.generator ||
        plan.deck.some(at => candidate.get(...at) !== BLOCK.AIR)) return { ok: false };
    if (!plan.deck.every(at => candidate.set(...at, plan.material))) return { ok: false };
    return saveM2World(writes, candidate);
  }

  const staging = copySlot(seed, before);
  if (!writeBridge(staging).ok) return { ok: false, state: 'bridge-staging' };
  const staged = readVillagePlacementSave(staging, seed);
  const anchor = plan.deck.toSorted(([x, , z], [a, , b]) => x - a || z - b)[0];
  const extension = 'bridge-' + anchor.join('-');
  const record = encodeVillagePlacementStage({ ...scope, plans: plots, before, staged, extension });
  const isCurrent = () => getWorld() === world && plan.isCurrent();

  async function place({ record: supplied, verifyWriteAuthority, ...options }) {
    if (supplied !== record) return { ok: false, state: 'unmatched-stage' };
    if (!isCurrent()) return { ok: false, state: 'stale-bridge' };
    return withVillagePlacementOwner({ ...options, scope,
      verifyWriteAuthority: identity => verifyWriteAuthority(identity) === true && isCurrent() }, async owner => {
      const result = await owner.prepare(record);
      return result.state === 'prior' ? owner.apply(writeBridge) : result;
    });
  }
  return Object.freeze({ ok: true, record, extension, place });
}

function prepareRoadPlacement(prepareRoad, { getWorld, storage, site, route, routes, reserved, plots, retainNaturalApproaches },
  extendExistingStreet = false) {
  const world = getWorld(), { seed } = world;
  const scope = Object.freeze({ site: site.id, seed, generator: world.base.generationProfile?.generator });
  const plan = prepareRoad(world, { site, route, routes, reserved, retainNaturalApproaches });
  if (!plan) return { ok: false, state: 'road-preflight' };
  const includePack3 = Boolean(world.pack3Runtime?.size()) || storage.getItem(pack3OverlayKey(seed)) !== null;
  const saveOwners = { includePack3 };
  const before = readVillagePlacementSave(storage, seed, saveOwners);
  if (before.base[0] !== JSON.stringify(world.save()) || before.pack2[0] !== JSON.stringify(world.pack2Snapshot()))
    return { ok: false, state: 'unsaved-source' };
  if (includePack3 && (!world.pack3Runtime || before.pack3[0] !== world.pack3Runtime.serialize()))
    return { ok: false, state: 'unsaved-source' };
  const staging = copySlot(seed, before);
  if (!writeRoad(staging, scope, plan.cells).ok) return { ok: false, state: 'road-staging' };
  const staged = readVillagePlacementSave(staging, seed, saveOwners);
  const extension = extendExistingStreet ? 'street-' + route.at(-1).join('-') : undefined;
  const detail = extension ? { extension } : { road: plan.cells };
  const record = encodeVillagePlacementStage({ ...scope, plans: plots, before, staged, ...detail });
  const sameSource = () => getWorld() === world && plan.sameRevision();
  const isCurrent = () => sameSource() && plan.isCurrent();

  async function place({ record: supplied, verifyWriteAuthority, ...options }) {
    if (supplied !== record) return { ok: false, state: 'unmatched-stage' };
    if (!isCurrent()) return { ok: false, state: 'stale-road' };
    return withVillagePlacementOwner({ ...options, scope,
      verifyWriteAuthority: identity => verifyWriteAuthority(identity) === true && sameSource() }, async owner => {
      if (!isCurrent()) return { ok: false, state: 'stale-road' };
      const result = await owner.prepare(record);
      return result.state === 'prior' ? owner.apply(writes => writeRoad(writes, scope, plan.cells)) : result;
    });
  }
  return Object.freeze({ ok: true, record, ...(extension ? { extension } : {}), place });
}
