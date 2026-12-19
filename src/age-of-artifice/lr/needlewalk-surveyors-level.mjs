import { claimPreview } from './loot.mjs';

export const surveyorsSpiritLevel = Object.freeze({
  id: 'veilreach:artifact:surveyors-spirit-level',
  name: 'Surveyor’s Spirit Level',
  stackMax: 1,
});
const sourceRef = 'veilreach:needlewalk-survey-vault:false-sounding';
const table = Object.freeze({
  schemaVersion: 1,
  authority: 'isolated-candidate',
  id: 'artifice:loot:needlewalk-surveyors-spirit-level',
  sourceRef,
  rolls: 1,
  entries: Object.freeze([Object.freeze({ itemId: surveyorsSpiritLevel.id, weight: 1, min: 1, max: 1 })]),
});

export function awardNeedlewalkLevel(seed, vault) {
  if (vault.id + ':' + vault.reward.source !== sourceRef || vault.reward.item !== surveyorsSpiritLevel.id) return null;
  const result = claimPreview({ revision: 0, stock: {}, capacity: { [surveyorsSpiritLevel.id]: surveyorsSpiritLevel.stackMax },
    claimed: [] }, { authority: 'isolated-preview', sourceRef, claimId: sourceRef, expectedRevision: 0,
    seed: 'world:' + seed }, table, [surveyorsSpiritLevel.id], [sourceRef]);
  return result.ok ? { inventory: result.state, awards: result.receipt.awards } : null;
}
