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

async function commitPair(indexedDB, pair, isCurrent) {
  const scope = combinedVillagePlacementScope(pair.scope);
  const placement = requestFor(pair.placement.reference, 0);
  const paving = requestFor(pair.road.reference, 1);
  const initialState = '{}';
  const placedState = JSON.stringify({ settlement: pair.scope.site });
  const outcome = request => request.source === 'civ:placement' ? pair.placement.outcome : pair.road.reference;
  const owner = await openGameplayTransactions({ indexedDB, scope, initialState,
    canInitialize: isCurrent,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent(), writable: true }),
    validateState: raw => raw === initialState ||
      validPrivateCivilizationState(raw) && JSON.parse(raw).settlement === pair.scope.site,
    plan(request, raw) {
      if (!isCurrent()) return null;
      const expected = raw === initialState ? placement : paving;
      if (JSON.stringify(request) !== JSON.stringify(expected) || raw !== initialState && raw !== placedState) return null;
      return { claim: expected.attemptId, state: placedState, outcome: outcome(expected) };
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
    const result = await owner.commitSequence([placement, paving]);
    if (!result.ok) return result;
    const [placed, paved] = result.receipts;
    if (placed?.revision !== 1 || placed.outcome !== pair.placement.outcome ||
        paved?.revision !== 2 || paved.outcome !== pair.road.reference)
      return { ok: false, state: 'different-placement' };
    return result;
  } finally { owner.close(); }
}

// Each site pair uses one strict commit. A retry can verify the completed
// site if the initial session stopped before writing the second site's pair.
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
        const result = await commitPair(database, pair, current);
        if (!result.ok) return { ...result, sites };
        sites.push({ site: pair.scope.site, replayed: result.replayed, receipts: result.receipts });
      }
      return { ok: true, sites };
    });
}
