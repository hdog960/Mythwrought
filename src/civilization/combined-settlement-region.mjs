import { mountainV8Storage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { inspectCombinedVillagePlacement, placeCombinedVillageCohort } from './service-placement.mjs';
import { prepareSettlementMaterializer } from './settlement-materializer.mjs';
import { surveySettlementBatched } from './settlement-survey.mjs';

// Run before admitting a normal gameplay lease for this slot.
export async function prepareCombinedSettlementRegion({
  storage, indexedDB, locks, verifyWriteAuthority, buildHearthsDoorSuccessor, ...surveyOptions
}, scheduling) {
  const { getWorld, regionX, regionZ, catalog } = surveyOptions;
  const world = getWorld();
  if (!world) return { ok: false, state: 'world-unavailable' };
  const { seed, base: { generationProfile } } = world;
  const identity = { seed, generator: generationProfile?.generator,
    site: 'civ:surface-v1:' + [seed, regionX, regionZ].join(':'), isolated: true };
  const isCurrent = () => getWorld() === world && verifyWriteAuthority(identity) === true;
  const status = await inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent });
  if (!status.ok || status.state !== 'empty') return status;

  const getCurrentWorld = () => isCurrent() ? world : null;
  const survey = await surveySettlementBatched({ ...surveyOptions, getWorld: getCurrentWorld }, scheduling);
  if (!survey.ok) return survey;
  const cohort = survey.preparePlacement();
  if (!cohort.ok) return cohort;

  const materializer = await prepareSettlementMaterializer({ world, survey, catalog, buildHearthsDoorSuccessor });
  const draft = materializer.stage(mountainV8Storage(storage));
  if (!draft.ok) return draft;
  const place = () => placeCombinedVillageCohort({ ...draft, cohort, storage, indexedDB, locks,
    writeNative: materializer.writeNative, verifyWriteAuthority: isCurrent });
  return Object.freeze({ ...draft, state: 'ready', survey, place });
}
