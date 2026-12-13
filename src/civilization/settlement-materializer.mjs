import { createManual14SavedBridge } from '../builder-assets/manual14-layer.mjs';
import { createPack3LiveBridge, pack3OverlayKey } from '../builder-assets/pack3-live.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../manual-biomes/m2-runtime-bridge.mjs';
import { createPack5LiveAdapter } from '../pack5-integration/live-adapter.mjs';
import { housePositions, placeHouse, placeHouses } from './hearth-materializer.mjs';
import { originalInstitutionPlacement } from './original-institution.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave } from './placement-save-repair.mjs';
import { encodeVillagePlacementStage } from './placement-stage.mjs';
import { placeVillageTrade, tradePlacementTransform } from './trade-materializer.mjs';

export const hearthUsesPack3 = ({ overlay }) => overlay.staticPlacements.some(cell => cell.asset.startsWith('pack3:'));

// Untyped R3 module cells only have the pinned Builder's default orientation.
// The receiving catalog still controls the source version and settlement admission.
function originalModulePlot(blueprint, plan) {
  const { x, y, z, width, height, depth } = blueprint.envelope;
  if (blueprint.id !== plan.canonicalId || x !== 0 || y !== 0 || z !== 0 || plan.turns !== 0 ||
      ![width, height, depth].every(value => Number.isSafeInteger(value) && value > 0))
    throw Error('Original module placement requires the source pose');
  const at = tradePlacementTransform({ extents: { x: width, z: depth } }, plan);
  for (const entrance of plan.entrances) {
    if (!blueprint.openings.some(({ x, y, z, facing }) =>
      facing === entrance.facing && at([x, y, z]).every((value, axis) => value === entrance.at[axis])))
      throw Error('Original module entrance differs from its plan');
  }
  const staticPlacements = blueprint.modules.flatMap(({ cells }) => cells.map(([x, y, z, asset, ...extra]) => {
    if (extra.length || ![x, y, z].every(Number.isSafeInteger) ||
        x < 0 || x >= width || y < 0 || y >= height || z < 0 || z >= depth ||
        !/^(?:builtin:(?:stone|wood)|biome130:\d{3}|pack[12]:\d{3})$/.test(asset))
      throw Error('Original module cell needs a verified material and orientation: ' + asset);
    return { at: [x, y, z], asset };
  }));
  return { overlay: { staticPlacements, doors: [] }, at };
}

export function mountSettlementConstruction(world, storage, { includePack3 = false, allowCompactPack1 = false } = {}) {
  const pack3 = includePack3 || storage.getItem(pack3OverlayKey(world.seed)) !== null ?
    createPack3LiveBridge(world, storage) : null;
  if (pack3?.blocked) throw Error('Stored Pack 3 construction is damaged');
  const manual14 = createManual14SavedBridge(world, storage, { allowCompactPack1 });
  if (manual14.blocked) throw Error('Stored Manual 1–4 construction is damaged');
  world.manual14Layer = manual14.layer;
  world.manual14Collision = manual14.collision;
  const pack5 = createPack5LiveAdapter(world, { storage });
  world.pack5Layer = pack5.layer;
  world.pack5Collision = pack5.collision;
  return pack3 ? { manual14, pack5, pack3 } : { manual14, pack5 };
}

export async function prepareSettlementMaterializer({ world, survey, catalog, buildHearthsDoorSuccessor, priorSave }) {
  const { site } = survey;
  const requireCurrent = () => {
    if (!survey.isCurrent()) throw Error('Source changed during settlement materialization');
  };
  requireCurrent();
  const positioned = [];
  for (const { candidate } of survey.plots) {
    const planned = structuredClone(candidate);
    const { plan, approaches, approachFill } = planned;
    const blueprint = await catalog.loadBlueprint(plan.canonicalId, { settlement: site.classification, version: plan.sourceVersion });
    requireCurrent();
    if (!blueprint) throw Error('The original catalog did not admit ' + plan.canonicalId);
    const institution = blueprint.schema === 'mythwrought.building-pool.roadmap-4b.v1';
    if (plan.canonicalId.startsWith('r3:') && blueprint.envelope && Array.isArray(blueprint.modules)) {
      const plot = originalModulePlot(blueprint, plan);
      positioned.push({ plan, approach: approaches[0], approachFill, ...plot });
    } else if (institution || Array.isArray(blueprint.placements) && Array.isArray(blueprint.walkable)) {
      const overlay = institution ? originalInstitutionPlacement(blueprint, plan.sourceVersion).overlay :
        buildHearthsDoorSuccessor(blueprint);
      positioned.push({ plan, overlay, approach: approaches[0], approachFill, ...housePositions(overlay, plan) });
    } else {
      const orient = tradePlacementTransform(blueprint, plan);
      positioned.push({ blueprint, plan, approaches, orient, candidate: planned });
    }
  }
  const mixedOwners = positioned.some(place => place.overlay && hearthUsesPack3(place));
  const includePack3 = mixedOwners || Boolean(priorSave && Object.hasOwn(priorSave, 'pack3'));
  const allowCompactPack1 = world.manual14Layer?.allowCompactPack1 === true;
  const { seed, generationProfile: { generator } } = world.base;
  function place(candidateWorld, layers) {
    requireCurrent();
    if (candidateWorld === world || candidateWorld.seed !== seed || candidateWorld.base.generationProfile?.generator !== generator)
      throw Error('Settlement materializer requires a matching draft world');
    if (mixedOwners) placeHouses(candidateWorld, layers, positioned.filter(plot => plot.overlay));
    return positioned.map(plot => {
      if (!plot.overlay) return { ...plot, ...placeVillageTrade(candidateWorld, layers, plot.blueprint, plot.candidate, plot.orient) };
      if (!mixedOwners) placeHouse(candidateWorld, layers, plot.overlay, plot.plan, plot.at, plot.approachFill);
      return plot;
    });
  }

  function openSource(storage) {
    const { world: candidate, source } = openM2World(storage, planM2WorldChoice(String(seed)));
    if (source !== 'primary' || candidate.base.generationProfile?.generator !== generator)
      throw Error('Settlement materializer could not reopen the source primary');
    return candidate;
  }
  function saveNative(storage, candidate, layers, includeReadback = false) {
    place(candidate, layers);
    const saved = saveM2World(storage, candidate, { includeReadback });
    if (!saved.ok) throw Error('Settlement native save failed: ' + saved.reason);
    return saved.reopened;
  }

  // The cohort owner supplies a storage port for the already-verified slot.
  function writeNative(storage) {
    requireCurrent();
    const candidate = openSource(storage);
    saveNative(storage, candidate, mountSettlementConstruction(candidate, storage, { includePack3, allowCompactPack1 }));
  }

  function stage(storage, takeReadback) {
    requireCurrent();
    const owners = { allowCompactPack1, includePack3: includePack3 || Boolean(world.pack3Runtime?.size()) ||
      storage.getItem(pack3OverlayKey(seed)) !== null };
    const before = readVillagePlacementSave(storage, seed, owners);
    const pack2 = world.pack2Snapshot();
    if (before.base[0] !== JSON.stringify(world.save()) ||
        (before.pack2[0] === null ? pack2.cells.length !== 0 : before.pack2[0] !== JSON.stringify(pack2)))
      return { ok: false, state: 'unsaved-source' };
    const draft = draftVillagePlacementStorage(seed, before);
    const candidate = openSource(draft);
    const layers = mountSettlementConstruction(candidate, draft, owners);
    const sameLayer = (snapshot, current) => current ? JSON.stringify(snapshot) === JSON.stringify(current.snapshot()) :
      snapshot.entries.length === 0;
    if (!sameLayer(layers.manual14.snapshot(), world.manual14Layer) ||
        !sameLayer(layers.pack5.snapshot(), world.pack5Layer) ||
        (layers.pack3 && (world.pack3Runtime ? layers.pack3.runtime.serialize() !== world.pack3Runtime.serialize() :
          layers.pack3.runtime.size() !== 0)))
      return { ok: false, state: 'unsaved-source' };
    const reopened = saveNative(draft, candidate, layers, Boolean(takeReadback));
    requireCurrent();
    const scope = Object.freeze({ seed, generator, site: site.id });
    const staged = readVillagePlacementSave(draft, seed, owners);
    const record = encodeVillagePlacementStage({ ...scope, plans: positioned.map(plot => plot.plan), before, staged });
    takeReadback?.({ storage: draft, reopened, allowCompactPack1 });
    return Object.freeze({ ok: true, record, scope });
  }

  return Object.freeze({ includePack3, place, stage, writeNative });
}
