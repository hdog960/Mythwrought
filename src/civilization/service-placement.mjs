import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { privateCivilizationActor as actorId } from '../age-of-integration/private-inventory-ports.mjs';
import { validPrivateCivilizationState } from '../age-of-integration/private-roster-adoption.mjs';
import { withVillagePlacementOwner } from './placement-owner.mjs';
import { openVillagePlacementStage, villageExtensionPlacementOutcome, villagePlacementReceiptReference, villagePlacementReceiptRoute,
  villageServicePlacementOutcome } from './placement-stage.mjs';

export const commitStagedVillageService = options => commitStagedVillageBuilding('service', options);
export const commitStagedVillageExtension = options => commitStagedVillageBuilding('extension', options);

// The live save and strict gameplay receipt are separate storage owners. Keep
// the placement witness until normal startup reconciles both under the lock.
async function commitStagedVillageBuilding(kind, { indexedDB, transactionScope, record, predecessors, ...options }) {
  const { scope } = options;
  const { stage } = openVillagePlacementStage(record, scope);
  if (!stage?.[kind] || transactionScope?.worldId !== 'world:' + scope.seed ||
      transactionScope.profileId !== scope.generator) return { ok: false, state: 'unmatched-stage' };
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(record));
  const digest = [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  const evidence = villagePlacementReceiptReference(scope, digest, kind, stage[kind]);
  const outcome = kind === 'service' ? villageServicePlacementOutcome(evidence, record) :
    villageExtensionPlacementOutcome(evidence, record);
  if (!outcome) return { ok: false, state: 'unmatched-stage' };
  const { source, claim } = villagePlacementReceiptRoute(evidence);

  return withVillagePlacementOwner(options, async owner => {
    function matchesStage() {
      const current = owner.read();
      return current.state === 'staged' && current.record === record;
    }
    if (!matchesStage()) return { ok: false, state: 'unmatched-stage' };
    const tx = await openGameplayTransactions({ indexedDB, scope: transactionScope,
      readContext: () => ({ ...transactionScope, actorId, mode: 'survival', active: true, writable: true }),
      canInitialize: () => false, initialState: '{}',
      validateState: raw => validPrivateCivilizationState(raw) && JSON.parse(raw).settlement === scope.site,
      plan: (request, state) => request.source === source && request.attemptId === claim &&
        request.evidence === evidence && JSON.parse(state).attackPending == null && matchesStage() ? { claim, state, outcome } : null,
    });
    try {
      const snapshot = await tx.snapshot();
      if (!snapshot.ok) return snapshot;
      const { receipts } = JSON.parse(snapshot.raw);
      if (!Array.isArray(predecessors)) return { ok: false, state: 'missing-predecessor' };
      const verified = predecessors.map(request => receipts.find(receipt => sameRequest(request, receipt.request)));
      if (verified.some(receipt => !receipt) ||
          !verified.some(receipt => previousPlacement(receipt, scope.site, 'civ:placement')) ||
          kind === 'service' && !verified.some(receipt => previousPlacement(receipt, scope.site + ':road', 'civ:road')))
        return { ok: false, state: 'missing-predecessor' };
      const prior = receipts.find(receipt => receipt.claim === claim);
      if (prior) return prior.request.source === source && prior.request.actorId === actorId &&
        prior.request.evidence === evidence && (prior.outcome === outcome || prior.outcome === evidence) && matchesStage()
        ? await tx.recover(prior.request) : { ok: false, state: 'different-placement' };
      if (verified.at(-1).revision !== snapshot.revision) return { ok: false, state: 'stale-predecessor' };
      return await tx.commit({ actorId, source, sourceRevision: '0', attemptId: claim,
        expectedRevision: snapshot.revision, evidence });
    } finally { tx.close(); }
  });
}

function previousPlacement(receipt, claim, source) {
  return receipt.claim === claim && receipt.request.source === source && receipt.request.actorId === actorId &&
    receipt.request.attemptId === claim && receipt.outcome === receipt.request.evidence;
}

function sameRequest(a, b) {
  return a?.actorId === b.actorId && a.source === b.source && a.sourceRevision === b.sourceRevision &&
    a.attemptId === b.attemptId && a.expectedRevision === b.expectedRevision && a.evidence === b.evidence;
}
