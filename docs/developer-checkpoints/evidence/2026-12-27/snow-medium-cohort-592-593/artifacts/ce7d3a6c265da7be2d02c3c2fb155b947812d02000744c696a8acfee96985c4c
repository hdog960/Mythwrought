import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { privateCivilizationActor as actorId } from '../age-of-integration/private-inventory-ports.mjs';
import { validPrivateCivilizationState } from '../age-of-integration/private-roster-adoption.mjs';
import { mountainV8DatabaseFactory, mountainV8Storage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { withVillagePlacementOwner } from './placement-owner.mjs';
import { villagePlacementReceiptRoute } from './placement-stage.mjs';
import { openReviewedAuthoredPlacementProof } from './reviewed-authored-placement-proof.mjs';
import { combinedVillagePlacementScope } from './service-placement.mjs';

function requestFor(reference, expectedRevision) {
  const { source, claim } = villagePlacementReceiptRoute(reference);
  return { actorId, source, sourceRevision: '0', attemptId: claim, expectedRevision, evidence: reference };
}

async function commitSiteReceipts(indexedDB, pair, isCurrent) {
  const scope = combinedVillagePlacementScope(pair.scope);
  const steps = [pair.placement, pair.road, ...pair.extensions];
  const requests = steps.map(({ reference }, index) => requestFor(reference, index));
  const outcomes = steps.map(({ reference, outcome = reference }) => outcome);
  const initialState = '{}';
  const placedState = JSON.stringify({ settlement: pair.scope.site });
  const owner = await openGameplayTransactions({ indexedDB, scope, initialState,
    canInitialize: isCurrent,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent(), writable: true }),
    validateState: raw => raw === initialState ||
      validPrivateCivilizationState(raw) && JSON.parse(raw).settlement === pair.scope.site,
    plan(request, raw) {
      if (!isCurrent()) return null;
      const index = request.expectedRevision;
      const expected = requests[index];
      if (!expected || JSON.stringify(request) !== JSON.stringify(expected) || raw !== (index === 0 ? initialState : placedState)) return null;
      return { claim: expected.attemptId, state: placedState, outcome: outcomes[index] };
    },
  });
  if (!owner) return { ok: false, state: 'receipt-owner-unavailable' };
  try {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) {
      if (snapshot.reason !== 'missing-profile') return snapshot;
      const initialized = await owner.initialize();
      if (!initialized.ok) return initialized;
    }
    const result = await owner.commitSequence(requests);
    if (!result.ok) return result;
    if (result.receipts.length !== requests.length || result.receipts.some((receipt, index) =>
      receipt.revision !== index + 1 || receipt.outcome !== outcomes[index]))
      return { ok: false, state: 'different-placement' };
    return result;
  } finally { owner.close(); }
}

// Each site uses one strict commit. A retry verifies previously completed sites.
export async function commitReviewedAuthoredReceipts({ storage: raw, indexedDB, authoredTerrain, sources, verifyWriteAuthority, locks, prepared }) {
  const { seed, generator } = authoredTerrain;
  return withVillagePlacementOwner({ storage: raw, scope: { seed, generator }, isolated: true, verifyWriteAuthority, locks },
    async owner => {
      const isCurrent = () => owner.isCurrent() && owner.read().state === 'empty';
      const storage = mountainV8Storage(raw);
      const proof = await openReviewedAuthoredPlacementProof({ storage, authoredTerrain, sources, isCurrent, prepared });
      if (!proof) return { ok: false, state: 'unverified-authored-save' };
      const database = mountainV8DatabaseFactory(indexedDB);
      if (!database) return { ok: false, state: 'receipt-owner-unavailable' };
      const sites = [];
      for (const pair of proof.pairs) {
        const current = () => proof.isCurrent() && verifyWriteAuthority({ ...pair.scope, isolated: true }) === true;
        if (!current()) return { ok: false, state: 'site-authority', sites };
        const result = await commitSiteReceipts(database, pair, current);
        if (!result.ok) return { ...result, sites };
        sites.push({ site: pair.scope.site, replayed: result.replayed, receipts: result.receipts });
      }
      return { ok: true, sites };
    });
}
