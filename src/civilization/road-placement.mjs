import { matchesPack3OverlayGeneration } from '../builder-assets/pack3-live.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../manual-biomes/m2-runtime-bridge.mjs';
import { withVillagePlacementOwner } from './placement-owner.mjs';
import { bindVillagePack3Save, draftVillagePlacementStorage, readVillagePlacementSave, writeReviewedVillageSave }
  from './placement-save-repair.mjs';
import { openManual14ConstructionWorldStorage } from './manual14-construction-world-storage.mjs';
import { encodeVillagePlacementStage, openVillagePlacementStage } from './placement-stage.mjs';
import { mountSettlementConstruction } from './settlement-materializer.mjs';
import { SettlementLayoutRefusal } from './settlement-fit.mjs';
import { prepareVillageBridge } from './village-bridge.mjs';
import { verifyPavedVillageConnections } from './village-connection.mjs';
import { paveVillageRoad, prepareCityRoad, prepareTownRoad, prepareVillageRoad } from './village-road.mjs';
import { BLOCK } from '../voxel.mjs';

const writeRoad = (storage, scope, cells, roof, verifyRoutes, constructionOwners, snapshot) => {
  if (!roof.matches(storage)) return { ok: false };
  const expanded = constructionOwners?.expandedManual14Store;
  const port = expanded ? openManual14ConstructionWorldStorage(storage, { ...scope,
    constructionFence: snapshot.constructionFence[0], manual14: snapshot.manual14, hasWriteAuthority: () => true }) : storage;
  const { world, base, source } = openM2World(port, planM2WorldChoice(String(scope.seed)),
    { authoredTerrain: constructionOwners?.authoredTerrain });
  const mounted = expanded && mountSettlementConstruction(world, port, constructionOwners);
  if (source !== 'primary' || base.generationProfile?.generator !== scope.generator || !paveVillageRoad(world, cells))
    return { ok: false };
  if (verifyRoutes) {
    const construction = mounted || mountSettlementConstruction(world, port, constructionOwners);
    const navigation = verifyPavedVillageConnections(world, verifyRoutes);
    if (!navigation.ok) return { ok: false, navigation };
    try { construction.validateUpperFurnishings(); }
    catch (error) {
      if (!(error instanceof SettlementLayoutRefusal)) throw error;
      return { ok: false, sectionKey: error.sectionKey, reason: error.message };
    }
  }
  const requireRoof = () => {
    if (!roof.matches(storage)) throw Error('Paving construction source changed');
  };
  const saves = {
    getItem: key => port.getItem(key),
    setItem(key, bytes) { requireRoof(); port.setItem(key, bytes); },
    removeItem(key) { requireRoof(); port.removeItem(key); },
  };
  const result = saveM2World(saves, world);
  return roof.matches(storage) ? result : { ok: false };
};

export function writeStagedVillagePaving(storage, scope, record) {
  const { stage } = openVillagePlacementStage(record, scope);
  if (!stage?.road) throw Error('The exact village paving could not be applied');
  if (Object.hasOwn(stage.before, 'constructionFence')) {
    if (!writeReviewedVillageSave(storage, stage)) throw Error('The fenced village paving could not be applied');
    return;
  }
  const roof = bindVillagePack3Save(storage, scope.seed, stage.before.pack3 ?? [null, null]);
  if (!writeRoad(storage, scope, stage.road, roof).ok) throw Error('The exact village paving could not be applied');
}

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
  // Bind a mounted Pack 3 generation, including the transition from an empty slot.
  const roof = bindVillagePack3Save(storage, seed);
  const includePack3 = Boolean(world.pack3Runtime?.size()) || roof.bytes.some(bytes => bytes !== null);
  const owners = { includePack3, allowCompactPack1: world.manual14Layer?.allowCompactPack1 === true };
  const before = readVillagePlacementSave(storage, seed, owners);
  if (before.base[0] !== JSON.stringify(world.save()) || before.pack2[0] !== JSON.stringify(world.pack2Snapshot()) ||
      !roof.matches(storage) || includePack3 && !matchesPack3OverlayGeneration(world.pack3Runtime, roof.bytes[0]))
    return { ok: false, state: 'unsaved-source' };

  function writeBridge(writes) {
    if (!roof.matches(writes)) return { ok: false };
    const { world: candidate, base, source } = openM2World(writes, planM2WorldChoice(String(seed)));
    if (source !== 'primary' || base.generationProfile?.generator !== scope.generator ||
        plan.deck.some(at => candidate.get(...at) !== BLOCK.AIR)) return { ok: false };
    mountSettlementConstruction(candidate, writes, owners);
    if (!plan.deck.every(at => candidate.set(...at, plan.material)) || !roof.matches(writes)) return { ok: false };
    return saveM2World(writes, candidate);
  }

  const staging = draftVillagePlacementStorage(seed, before);
  if (!writeBridge(staging).ok) return { ok: false, state: 'bridge-staging' };
  const staged = readVillagePlacementSave(staging, seed, owners);
  const anchor = plan.deck.toSorted(([x, , z], [a, , b]) => x - a || z - b)[0];
  const extension = 'bridge-' + anchor.join('-');
  const record = encodeVillagePlacementStage({ ...scope, plans: plots, before, staged, extension });
  const isCurrent = () => getWorld() === world && roof.matches(storage) && plan.isCurrent();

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

function prepareRoadPlacement(prepareRoad, { getWorld, storage, site, route, routes, reserved, plots,
  retainNaturalApproaches, verifyNavigation = false, expandedManual14Store, retainPack3Owner = false, composedHillJointRoad, roadBiomeAllowed, snowCityHillRoad },
  extendExistingStreet = false) {
  const world = getWorld(), { seed } = world;
  const scope = Object.freeze({ site: site.id, seed, generator: world.base.generationProfile?.generator });
  const plan = prepareRoad(world, { site, route, routes, reserved, retainNaturalApproaches, composedHillJointRoad, roadBiomeAllowed, snowCityHillRoad });
  if (!plan) return { ok: false, state: 'road-preflight' };
  const roof = bindVillagePack3Save(storage, seed);
  const mountedPack3 = Boolean(world.pack3Runtime?.size()) || roof.bytes.some(bytes => bytes !== null);
  // A hillside deferred road continues the placement stage that already read the (possibly empty) Pack 3 owner.
  const includePack3 = mountedPack3 || retainPack3Owner === true;
  const saveOwners = { includePack3, includeConstructionFence: Boolean(expandedManual14Store), expandedManual14Store,
    authoredTerrain: world.base.authoredTerrain, allowCompactPack1: world.manual14Layer?.allowCompactPack1 === true };
  const before = readVillagePlacementSave(storage, seed, saveOwners);
  const pack2 = world.pack2Snapshot();
  if (before.base[0] !== JSON.stringify(world.save()) ||
      (before.pack2[0] === null ? pack2.cells.length !== 0 : before.pack2[0] !== JSON.stringify(pack2)))
    return { ok: false, state: 'unsaved-source' };
  if (!roof.matches(storage) || mountedPack3 && !matchesPack3OverlayGeneration(world.pack3Runtime, roof.bytes[0]))
    return { ok: false, state: 'unsaved-source' };
  const staging = draftVillagePlacementStorage(seed, before, saveOwners.authoredTerrain);
  const result = writeRoad(staging, scope, plan.cells, roof, verifyNavigation ? routes ?? [route] : undefined, saveOwners, before);
  if (result.navigation) return { ok: false, state: 'road-navigation', ...result.navigation };
  if (!result.ok) return { ok: false, state: 'road-staging',
    ...(result.sectionKey && { sectionKey: result.sectionKey, reason: result.reason }) };
  const staged = readVillagePlacementSave(staging, seed, saveOwners);
  const extension = extendExistingStreet ? 'street-' + route.at(-1).join('-') : undefined;
  const detail = extension ? { extension } : { road: plan.cells };
  const record = encodeVillagePlacementStage({ ...scope, plans: plots, before, staged, ...detail });
  const sameSource = () => getWorld() === world && roof.matches(storage) && plan.sameRevision();
  const isCurrent = () => sameSource() && plan.isCurrent();

  async function place({ record: supplied, verifyWriteAuthority, ...options }) {
    if (saveOwners.authoredTerrain?.kind === 'settlement-earthworks-preview')
      return { ok: false, state: 'earthworks-preview-only' };
    if (supplied !== record) return { ok: false, state: 'unmatched-stage' };
    if (!isCurrent()) return { ok: false, state: 'stale-road' };
    return withVillagePlacementOwner({ ...options, scope,
      verifyWriteAuthority: identity => verifyWriteAuthority(identity) === true && sameSource() }, async owner => {
      if (!isCurrent()) return { ok: false, state: 'stale-road' };
      const result = await owner.prepare(record);
      return result.state === 'prior' ? owner.apply(writes => expandedManual14Store ?
        writeReviewedVillageSave(writes, { ...scope, before, staged, road: plan.cells }) :
        writeRoad(writes, scope, plan.cells, roof)) : result;
    });
  }
  return Object.freeze({ ok: true, record, ...(extension ? { extension } : {}), place });
}
