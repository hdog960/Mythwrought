import { openM2World, planM2WorldChoice } from '../manual-biomes/m2-runtime-bridge.mjs';
import { authoredTerrainSlotKey, authoredTerrainSlotRecord, readWorldJournalRaw } from '../persistence.mjs';
import { readVillagePlacementSave } from './placement-save-repair.mjs';
import { consecutiveVillageRoadStages, villageCohortPlacementOutcome, villagePlacementReceiptReference } from './placement-stage.mjs';
import { prepareReviewedAuthoredConstruction } from './reviewed-authored-construction.mjs';
import { readReviewedAuthoredStage } from './reviewed-authored-terrain.mjs';
import { mountSettlementConstruction } from './settlement-materializer.mjs';

// An original pair may testify only to the first exact saved construction of
// this combined slot. Subsequent terrain and furnishing changes retire it.
export async function openReviewedAuthoredPlacementProof({ storage, authoredTerrain, sources, isCurrent }) {
  if (typeof isCurrent !== 'function' || isCurrent() !== true || !authoredTerrain || !Array.isArray(sources)) return null;
  const { seed, generator, sites } = authoredTerrain;
  const inputs = sources.map(source => ({ ...source }));
  const construction = await prepareReviewedAuthoredConstruction(authoredTerrain, inputs);
  if (!construction || isCurrent() !== true) return null;
  const pairs = [];
  for (const { site, sha256 } of sites) {
    const input = inputs.find(source => source.site === site);
    const scope = Object.freeze({ site, seed, generator });
    const { record, placement, placementSha256 } = input;
    const stage = await readReviewedAuthoredStage({ ...scope, record: placement, sha256: placementSha256 });
    if (!stage || !consecutiveVillageRoadStages(placement, record, scope)) return null;
    const placementReference = villagePlacementReceiptReference(scope, placementSha256, 'placement');
    const outcome = villageCohortPlacementOutcome(placementReference, placement);
    if (!outcome) return null;
    pairs.push(Object.freeze({ scope,
      placement: Object.freeze({ reference: placementReference, outcome }),
      road: Object.freeze({ reference: villagePlacementReceiptReference(scope, sha256, 'road') }),
    }));
  }
  if (isCurrent() !== true) return null;
  const descriptor = authoredTerrainSlotRecord(authoredTerrain);
  const key = authoredTerrainSlotKey(seed);
  const snapshot = () => readVillagePlacementSave(storage, seed, { includePack3: true });
  const initial = snapshot();
  const expected = {
    base: JSON.stringify(construction.world.save()),
    pack2: JSON.stringify(construction.world.pack2Snapshot()),
    manual14: JSON.stringify(construction.manual14),
    pack5: JSON.stringify(construction.pack5),
  };
  try {
    if (storage.getItem(key) !== descriptor || initial.pack3.some(value => value !== null) ||
        Object.entries(expected).some(([owner, raw]) => initial[owner][0] !== raw) ||
        ['base', 'pack2', 'pack5'].some(owner => readWorldJournalRaw(initial[owner][1], seed) !== expected[owner])) return null;
    const verified = openM2World(storage, planM2WorldChoice(String(seed)), { authoredTerrain });
    if (verified.source !== 'primary' || JSON.stringify(verified.world.save()) !== expected.base ||
        JSON.stringify(verified.world.pack2Snapshot()) !== expected.pack2) return null;
    const layers = mountSettlementConstruction(verified.world, storage);
    if (JSON.stringify(layers.manual14.snapshot()) !== expected.manual14 ||
        JSON.stringify(layers.pack5.snapshot()) !== expected.pack5) return null;
  } catch {
    return null;
  }
  let retired = false;
  function verify() {
    if (retired) return false;
    try {
      if (isCurrent() === true && storage.getItem(key) === descriptor) {
        const current = snapshot();
        if (Object.entries(initial).every(([owner, records]) => records.every((record, i) => record === current[owner][i])))
          return true;
      }
    } catch { /* A failed read retires the proof. */ }
    retired = true;
    return false;
  }
  return verify() ? Object.freeze({ pairs: Object.freeze(pairs), isCurrent: verify }) : null;
}
