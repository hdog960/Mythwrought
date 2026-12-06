import { createManual14SavedBridge } from '../builder-assets/manual14-layer.mjs';
import { createPack3LiveBridge, pack3OverlayKey } from '../builder-assets/pack3-live.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../manual-biomes/m2-runtime-bridge.mjs';
import { createPack5LiveAdapter } from '../pack5-integration/live-adapter.mjs';
import { housePositions, placeHouse, placeHouses } from './hearth-materializer.mjs';
import { placeVillageTrade, tradePlacementTransform } from './trade-materializer.mjs';

export const hearthUsesPack3 = ({ overlay }) => overlay.staticPlacements.some(cell => cell.asset.startsWith('pack3:'));

export function mountSettlementConstruction(world, storage, { includePack3 = false } = {}) {
  const pack3 = includePack3 || storage.getItem(pack3OverlayKey(world.seed)) !== null ?
    createPack3LiveBridge(world, storage) : null;
  if (pack3?.blocked) throw Error('Stored Pack 3 construction is damaged');
  const manual14 = createManual14SavedBridge(world, storage);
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
    if (Array.isArray(blueprint.placements) && Array.isArray(blueprint.walkable) ||
        blueprint.schema === 'mythwrought.building-pool.roadmap-4b.v1') {
      const overlay = buildHearthsDoorSuccessor(blueprint);
      positioned.push({ plan, overlay, approach: approaches[0], approachFill, ...housePositions(overlay, plan) });
    } else {
      const orient = tradePlacementTransform(blueprint, plan);
      positioned.push({ blueprint, plan, approaches, orient, candidate: planned });
    }
  }
  const mixedOwners = positioned.some(place => place.overlay && hearthUsesPack3(place));
  const includePack3 = mixedOwners || Boolean(priorSave && Object.hasOwn(priorSave, 'pack3'));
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

  // The cohort owner supplies a storage port for the already-verified slot.
  function writeNative(storage) {
    requireCurrent();
    const { world: candidate, source } = openM2World(storage, planM2WorldChoice(String(seed)));
    if (source !== 'primary' || candidate.base.generationProfile?.generator !== generator)
      throw Error('Settlement materializer could not reopen the source primary');
    place(candidate, mountSettlementConstruction(candidate, storage, { includePack3 }));
    const saved = saveM2World(storage, candidate);
    if (!saved.ok) throw Error('Settlement native save failed: ' + saved.reason);
  }

  return Object.freeze({ includePack3, place, writeNative });
}
