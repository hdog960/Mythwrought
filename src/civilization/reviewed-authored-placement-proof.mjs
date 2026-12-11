import { openM2World, planM2WorldChoice } from '../manual-biomes/m2-runtime-bridge.mjs';
import { authoredTerrainSlotKey, authoredTerrainSlotRecord, readWorldJournalRaw } from '../persistence.mjs';
import { readVillagePlacementSave } from './placement-save-repair.mjs';
import { consecutiveVillageRoadStages, villageCohortPlacementOutcome, villageExtensionPlacementOutcome,
  villagePlacementReceiptReference } from './placement-stage.mjs';
import { prepareReviewedAuthoredConstruction } from './reviewed-authored-construction.mjs';
import { readReviewedAuthoredStage } from './reviewed-authored-terrain.mjs';
import { mountSettlementConstruction } from './settlement-materializer.mjs';

const verifiedDrafts = new WeakMap();

async function readExtensions(scope, input, road) {
  const { extensionPins, extensions } = input;
  if (!extensionPins) return [];
  if (!Array.isArray(extensions) || extensions.length !== extensionPins.length || extensions.at(-1) !== input.record) return null;
  const result = [];
  let previous = road;
  for (const [index, { sha256, extension }] of extensionPins.entries()) {
    const record = extensions[index];
    const stage = await readReviewedAuthoredStage({ ...scope, record, sha256 });
    if (stage?.extension !== extension || JSON.stringify(stage.before) !== JSON.stringify(previous.staged)) return null;
    const reference = villagePlacementReceiptReference(scope, sha256, 'extension', extension);
    const outcome = villageExtensionPlacementOutcome(reference, record);
    if (!outcome) return null;
    result.push(Object.freeze({ reference, outcome }));
    previous = stage;
  }
  return result;
}

export async function prepareReviewedAuthoredPlacementDraft({ authoredTerrain, sources, isCurrent }) {
  if (typeof isCurrent !== 'function' || isCurrent() !== true || !authoredTerrain || !Array.isArray(sources)) return null;
  const { seed, generator, sites } = authoredTerrain;
  const inputs = sources.map(source => ({ ...source }));
  const construction = await prepareReviewedAuthoredConstruction(authoredTerrain, inputs);
  if (!construction || isCurrent() !== true) return null;
  const pairs = [];
  let before;
  for (const { site, sha256 } of sites) {
    const input = inputs.find(source => source.site === site);
    const scope = Object.freeze({ site, seed, generator });
    const { record, placement, placementSha256, paved = record, roadSha256 = sha256 } = input;
    const stage = await readReviewedAuthoredStage({ ...scope, record: placement, sha256: placementSha256 });
    if (!stage || !consecutiveVillageRoadStages(placement, paved, scope)) return null;
    let extensions = [];
    if (input.extensionPins) {
      const road = await readReviewedAuthoredStage({ ...scope, record: paved, sha256: roadSha256 });
      if (!road || !(extensions = await readExtensions(scope, input, road))) return null;
    }
    before ??= Object.freeze(Object.fromEntries(Object.entries(stage.before)
      .map(([owner, records]) => [owner, Object.freeze([...records])])));
    const placementReference = villagePlacementReceiptReference(scope, placementSha256, 'placement');
    const outcome = villageCohortPlacementOutcome(placementReference, placement);
    if (!outcome) return null;
    pairs.push(Object.freeze({ scope,
      placement: Object.freeze({ reference: placementReference, outcome }),
      road: Object.freeze({ reference: villagePlacementReceiptReference(scope, roadSha256, 'road') }),
      extensions: Object.freeze(extensions),
    }));
  }
  if (isCurrent() !== true) return null;
  const expected = {
    base: JSON.stringify(construction.world.save()),
    pack2: JSON.stringify(construction.world.pack2Snapshot()),
    manual14: JSON.stringify(construction.manual14),
    pack5: JSON.stringify(construction.pack5),
  };
  const draft = Object.freeze({ construction, before });
  verifiedDrafts.set(draft, { authoredTerrain, inputs, expected, pairs: Object.freeze(pairs) });
  return draft;
}

// Original receipts may testify only to the first exact saved construction of
// this combined slot. Subsequent terrain and furnishing changes retire it.
export async function openReviewedAuthoredPlacementProof({ storage, authoredTerrain, sources, isCurrent, prepared }) {
  const draft = prepared ?? await prepareReviewedAuthoredPlacementDraft({ authoredTerrain, sources, isCurrent });
  const data = verifiedDrafts.get(draft);
  if (!data || data.authoredTerrain !== authoredTerrain || typeof isCurrent !== 'function' || isCurrent() !== true ||
      !Array.isArray(sources) || sources.length !== data.inputs.length || data.inputs.some((pin, index) => {
        const source = sources[index];
        return source?.site !== pin.site || source.sha256 !== pin.sha256 || source.record !== pin.record ||
          source.placementSha256 !== pin.placementSha256 || source.placement !== pin.placement ||
          source.roadSha256 !== pin.roadSha256 || source.paved !== pin.paved ||
          source.extensionPins !== pin.extensionPins || source.extensions !== pin.extensions;
      })) return null;
  const { seed } = authoredTerrain;
  const { expected, pairs } = data;
  const descriptor = authoredTerrainSlotRecord(authoredTerrain);
  const key = authoredTerrainSlotKey(seed);
  const snapshot = () => readVillagePlacementSave(storage, seed, { includePack3: true });
  const initial = snapshot();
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
  return verify() ? Object.freeze({ pairs, isCurrent: verify }) : null;
}
