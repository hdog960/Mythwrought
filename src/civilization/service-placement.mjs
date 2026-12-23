import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { isWorldAscensionGenerator } from '../environment-ground.mjs';
import { privateCivilizationActor as actorId } from '../age-of-integration/private-inventory-ports.mjs';
import { validPrivateCivilizationState } from '../age-of-integration/private-roster-adoption.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { writeReviewedVillageSave } from './placement-save-repair.mjs';
import { writeStagedVillagePaving } from './road-placement.mjs';
import { withReconciledVillageWorld, withVillagePlacementOwner } from './placement-owner.mjs';
import { openVillagePlacementStage, validVillagePlacementReceiptOutcome, villageCohortPlacementOutcome,
  villageExtensionPlacementOutcome, villagePlacementReceiptReference, villagePlacementReceiptRoute, villagePlacementSiteWorldId,
  villageServicePlacementOutcome } from './placement-stage.mjs';

export const commitStagedVillageCohort = options => commitStagedVillageBuilding('placement', options);
export const resumeGeneratedVillageCohort = options => commitStagedVillageBuilding('placement', {
  ...options, includePlacementIdentities: true, recoverPhysical: true,
});
export const commitStagedVillageRoad = options => commitStagedVillageBuilding('road', options);
export const commitStagedVillageService = options => commitStagedVillageBuilding('service', options);
export const commitStagedVillageExtension = options => commitStagedVillageBuilding('extension', options);

export const combinedVillagePlacementScope = ({ seed, generator, site }) =>
  ({ worldId: villagePlacementSiteWorldId({ seed, site }), profileId: generator, generation: 'combined-civ-placement-v1' });

// Keep the native draft and its canonical receipt under one exclusive slot lease.
export function placeCombinedVillageCohort({ cohort, indexedDB, record, scope, writeNative, ...host }) {
  if (cohort?.ok !== true || typeof cohort.place !== 'function') throw TypeError('Expected a prepared settlement cohort');
  const options = { ...host, isolated: true, record, scope };
  return commitStagedVillageBuilding('placement', { ...options,
    indexedDB: mountainV8DatabaseFactory(indexedDB), transactionScope: combinedVillagePlacementScope(scope),
    includePlacementIdentities: true }, commit => cohort.place({ ...options, writeNative,
    async checkBeforeWrite(owner) {
      const status = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: owner.isCurrent });
      return status.ok && status.state === 'empty' ? null : status;
    },
    async settleStaged(owner) {
      const committed = await commit(owner);
      if (!committed.ok) return committed;
      return finalizeCombinedVillageStage(owner, indexedDB, committed.receipt);
    },
  }));
}

async function finalizeCombinedVillageStage(owner, indexedDB, receipt) {
  const finalized = await owner.finalize(reference =>
    readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: owner.isCurrent }));
  return finalized.ok ? { ...finalized, receipt } : finalized;
}

/** Use the original physical road writer and receipt within one slot lease. */
export function placeCombinedVillagePaving({ indexedDB, record, scope, placementReceipt, ...host }) {
  const options = { ...host, scope, isolated: true };
  return commitStagedVillageBuilding('road', { ...options, record, predecessors: [placementReceipt?.request],
    indexedDB: mountainV8DatabaseFactory(indexedDB), transactionScope: combinedVillagePlacementScope(scope) },
  commit => withVillagePlacementOwner(options, async owner => {
    const status = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: owner.isCurrent });
    if (!status.ok || status.state !== 'placed' || !placementReceipt?.request ||
        !sameRequest(status.receipt.request, placementReceipt.request))
      return { ok: false, state: 'missing-predecessor' };

    const pending = owner.read();
    if (status.revision !== status.receipt.revision) {
      // A completed retry replays its own exact receipt without rewriting terrain.
      return pending.state === 'empty' ? commit(owner) : { ok: false, state: 'pending-recovery' };
    }
    if (pending.state !== 'empty' && pending.record !== record) return { ok: false, state: 'unmatched-stage' };
    let staged = pending.state === 'empty' ? await owner.prepare(record) : pending;
    if (staged.state === 'prior') staged = await owner.apply(storage => writeStagedVillagePaving(storage, scope, record));
    if (['partial', 'journal-recoverable'].includes(staged.state)) {
      const paired = await owner.pairedPaving();
      if (!paired?.ok || paired.precedingPlacementReference !== status.receipt.request.evidence)
        return { ok: false, state: 'receipt-unverified' };
      staged = owner.repair();
      if (!staged.ok) return staged;
    }
    if (staged.state !== 'staged') return { ok: false, state: staged.state };
    const committed = await commit(owner);
    if (!committed.ok) return committed;
    return finalizeCombinedVillageStage(owner, indexedDB, committed.receipt);
  }));
}

export function placeCombinedReviewedExtension({ indexedDB, record, scope, placementReference, pavingReference,
  extensionReference, recoverOnly = false, ...host }) {
  const { stage } = openVillagePlacementStage(record, scope);
  if (!stage?.extension) return { ok: false, state: 'unmatched-stage' };
  const options = { ...host, scope, isolated: true };
  return withVillagePlacementOwner(options, async owner => {
    const pending = owner.read();
    if (pending.state !== 'empty' && pending.record !== record) return { ok: false, state: 'unmatched-stage' };
    if (recoverOnly && pending.state === 'empty') return { ok: false, state: 'no-reviewed-extension' };
    const status = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: owner.isCurrent });
    const paving = await readCombinedVillagePlacementReceipt({ indexedDB, reference: pavingReference, isCurrent: owner.isCurrent });
    if (!status.ok || status.state !== 'placed' || status.receipt.request.evidence !== placementReference ||
        !paving?.ok || !paving.replayed || paving.receipt.revision !== 2)
      return { ok: false, state: 'missing-predecessor' };
    const commit = () => commitStagedVillageBuilding('extension', { ...options, record,
      indexedDB: mountainV8DatabaseFactory(indexedDB), transactionScope: combinedVillagePlacementScope(scope),
      predecessors: [status.receipt.request, paving.receipt.request] }, run => run(owner));
    if (status.revision !== 2) {
      const prior = await readCombinedVillagePlacementReceipt({ indexedDB, reference: extensionReference, isCurrent: owner.isCurrent });
      if (!prior?.ok || !prior.replayed || prior.receipt.revision !== 3)
        return { ok: false, state: 'stale-predecessor' };
      if (pending.state === 'empty') return prior;
    }
    let prepared = pending.state === 'empty' ? await owner.prepare(record) : pending;
    if (['prior', 'partial', 'journal-recoverable'].includes(prepared.state)) {
      prepared = await owner.apply(storage => {
        if (!writeReviewedVillageSave(storage, stage)) throw Error('Reviewed extension source changed');
      }, { resumeReviewed: true });
    }
    if (prepared.state !== 'staged') return { ok: false, state: prepared.state };
    const committed = await commit();
    if (!committed.ok) return committed;
    return finalizeCombinedVillageStage(owner, indexedDB, committed.receipt);
  });
}

function openCombinedPlacementReader({ indexedDB, identity, isCurrent, allowEmpty = false }) {
  const scope = combinedVillagePlacementScope(identity);
  return openGameplayTransactions({ indexedDB: mountainV8DatabaseFactory(indexedDB), scope, existingOnly: true,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: isCurrent(identity) === true, writable: true }),
    canInitialize: () => false, initialState: '{}',
    validateState: raw => raw === '{}' ? allowEmpty : validPrivateCivilizationState(raw) && JSON.parse(raw).settlement === identity.site,
    plan: () => null,
  });
}

export async function inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent, includePaving = false }) {
  const unavailable = { ok: false, state: 'placement-status-unavailable' };
  const empty = { ok: true, state: 'empty' };
  const { seed, site, generator } = identity ?? {};
  const coordinates = /^civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/.exec(site ?? '')?.slice(1).map(Number);
  if (!Number.isInteger(seed) || seed !== (seed | 0) || !coordinates || coordinates[0] !== seed ||
      site !== 'civ:surface-v1:' + coordinates.join(':') || !coordinates.slice(1).every(value => Math.abs(value) <= 1000000) ||
      !isWorldAscensionGenerator(generator) || typeof isCurrent !== 'function') return unavailable;
  try {
    if (isCurrent(identity) !== true) return unavailable;
    const tx = await openCombinedPlacementReader({ indexedDB, identity, isCurrent, allowEmpty: true });
    if (!tx) return isCurrent(identity) === true ? empty : unavailable;
    try {
      const snapshot = await tx.snapshot();
      if (isCurrent(identity) !== true) return unavailable;
      if (!snapshot.ok) return snapshot.reason === 'missing-profile' ? empty : unavailable;
      const { receipts, state } = JSON.parse(snapshot.raw);
      if (state === '{}') return receipts.length === 0 ? empty : unavailable;
      const receipt = receipts.find(entry => entry.claim === site);
      if (!receipt || receipt.revision !== 1 || !previousPlacement(receipt, site, 'civ:placement')) return unavailable;
      const { evidence, sourceRevision, expectedRevision } = receipt.request;
      const { digest } = JSON.parse(evidence);
      if (sourceRevision !== '0' || expectedRevision !== 0 || !/^[a-f0-9]{64}$/.test(digest) ||
          evidence !== villagePlacementReceiptReference(identity, digest, 'placement')) return unavailable;
      const result = { ok: true, state: 'placed', receipt, revision: snapshot.revision };
      if (!includePaving) return result;
      const road = receipts.find(entry => entry.claim === site + ':road');
      if (!road) return result;
      const { evidence: roadReference, sourceRevision: roadSourceRevision, expectedRevision: roadPredecessor } = road.request;
      const { digest: pavedDigest } = JSON.parse(roadReference);
      if (road.revision !== 2 || roadPredecessor !== receipt.revision || roadSourceRevision !== '0' ||
          !previousPlacement(road, site + ':road', 'civ:road') ||
          !/^[a-f0-9]{64}$/.test(pavedDigest) || roadReference !== villagePlacementReceiptReference(identity, pavedDigest, 'road') ||
          road.outcome !== roadReference) return unavailable;
      return { ...result, paving: road, placementSha256: digest, pavedStageSha256: pavedDigest };
    } finally { tx.close(); }
  } catch {
    return unavailable;
  }
}

export async function readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent }) {
  const identity = JSON.parse(reference);
  const tx = await openCombinedPlacementReader({ indexedDB, identity, isCurrent });
  if (!tx) return null;
  try {
    const snapshot = await tx.snapshot();
    if (!snapshot.ok) return null;
    const { source, claim } = villagePlacementReceiptRoute(reference);
    const receipt = JSON.parse(snapshot.raw).receipts.find(entry => entry.claim === claim &&
      entry.request.source === source && entry.request.actorId === actorId && entry.request.sourceRevision === '0' &&
      entry.request.attemptId === claim && entry.request.evidence === reference &&
      validVillagePlacementReceiptOutcome(reference, entry.outcome));
    return receipt ? await tx.recover(receipt.request) : null;
  } finally { tx.close(); }
}

export async function recoverCombinedVillagePlacement({ storage, indexedDB, seed, generator, verifyWriteAuthority }) {
  const readCommittedReceipt = reference => readCombinedVillagePlacementReceipt({ indexedDB, reference,
    isCurrent: identity => identity.seed === seed && identity.generator === generator &&
      verifyWriteAuthority({ ...identity, isolated: true }) === true });
  const recovered = await withReconciledVillageWorld({ storage, seed, generator, isolated: true, verifyWriteAuthority,
    readCommittedReceipt, repairWithReceipt: true, resumePairedPaving: true }, result => result);
  if (!recovered.ok || recovered.state !== 'paving-pending') return recovered;
  const placement = await readCommittedReceipt(recovered.precedingPlacementReference);
  if (!placement?.ok || placement.replayed !== true) return { ok: false, state: 'receipt-unverified' };
  return placeCombinedVillagePaving({ storage, indexedDB, record: recovered.record, scope: recovered.scope,
    placementReceipt: placement.receipt, verifyWriteAuthority });
}

/** Resume a first placement before receipt commit only with the original two reviewed stages. */
export async function recoverReviewedVillagePlacement({ storage, indexedDB, seed, generator, verifyWriteAuthority, verifyReview }) {
  const host = { storage, seed, generator, indexedDB, verifyWriteAuthority };
  const resumed = await withVillagePlacementOwner({ storage, isolated: true, scope: { seed, generator }, verifyWriteAuthority },
    async owner => {
      const pending = await owner.pairedPlacement();
      if (!pending || !await verifyReview(pending)) return { ok: false, state: 'unreviewed-placement' };
      const { scope, record } = pending;
      const status = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: owner.isCurrent });
      if (!status.ok || status.state !== 'empty') return { ok: false, state: 'placement-already-claimed' };
      const { stage } = openVillagePlacementStage(record, scope);
      const written = await owner.apply(port => writeReviewedVillageSave(port, stage), { resumeReviewed: true });
      if (written.state !== 'staged') return { ok: false, state: written.state };
      const committed = await commitStagedVillageBuilding('placement', { scope, record, includePlacementIdentities: true,
        transactionScope: combinedVillagePlacementScope(scope), indexedDB: mountainV8DatabaseFactory(indexedDB) }, run => run(owner));
      if (!committed.ok) return committed;
      return finalizeCombinedVillageStage(owner, indexedDB, committed.receipt);
    });
  return resumed.ok && resumed.state === 'paving-pending' ? recoverCombinedVillagePlacement(host) : resumed;
}

// The live save and strict gameplay receipt are separate storage owners. Keep
// the placement witness until normal startup reconciles both under the lock.
async function commitStagedVillageBuilding(kind, { indexedDB, transactionScope, resolveTransactionScope, record, predecessors,
  includePlacementIdentities = false, recoverPhysical = false, ...options },
  withOwner = run => withVillagePlacementOwner(options, run)) {
  const { scope } = options;
  const { stage } = openVillagePlacementStage(record, scope);
  const stageKind = ['extension', 'service', 'road'].find(type => stage?.[type] !== undefined) ?? 'placement';
  if (!stage || stageKind !== kind) return { ok: false, state: 'unmatched-stage' };
  const initialPlacement = kind === 'placement';
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(record));
  const digest = [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  const evidence = villagePlacementReceiptReference(scope, digest, kind, stage[kind]);
  let outcome = evidence;
  if (initialPlacement && includePlacementIdentities === true) outcome = villageCohortPlacementOutcome(evidence, record);
  if (kind === 'service') outcome = villageServicePlacementOutcome(evidence, record);
  if (kind === 'extension') outcome = villageExtensionPlacementOutcome(evidence, record);
  if (!outcome) return { ok: false, state: 'unmatched-stage' };
  const { source, claim } = villagePlacementReceiptRoute(evidence);

  return withOwner(async owner => {
    function matchesStage() {
      const current = owner.read();
      return current.state === 'staged' && current.record === record;
    }
    const pending = owner.read();
    const finalizedRetry = pending.state === 'empty';
    if (!finalizedRetry && pending.record !== record) return { ok: false, state: 'unmatched-stage' };
    if (!finalizedRetry && initialPlacement && recoverPhysical && pending.state !== 'staged') {
      const repaired = owner.repair();
      if (!repaired.ok) return repaired;
    }
    if (!finalizedRetry && !matchesStage()) return { ok: false, state: 'unmatched-stage' };
    const receiptScope = resolveTransactionScope ? await resolveTransactionScope(scope) : transactionScope;
    if (receiptScope?.profileId !== scope.generator ||
        !['world:' + scope.seed, villagePlacementSiteWorldId(scope)].includes(receiptScope.worldId))
      return { ok: false, state: 'unmatched-stage' };
    const tx = await openGameplayTransactions({ indexedDB, scope: receiptScope, existingOnly: finalizedRetry,
      readContext: () => ({ ...receiptScope, actorId, mode: 'survival', active: owner.isCurrent(), writable: true }),
      canInitialize: () => initialPlacement && matchesStage(), initialState: '{}',
      validateState: raw => raw === '{}' ? initialPlacement :
        validPrivateCivilizationState(raw) && JSON.parse(raw).settlement === scope.site,
      plan(request, state) {
        if (request.source !== source || request.attemptId !== claim || request.evidence !== evidence || !matchesStage()) return null;
        if (initialPlacement) return state === '{}' ? { claim, state: JSON.stringify({ settlement: scope.site }), outcome } : null;
        const { attackPending, healthPending } = JSON.parse(state);
        return attackPending == null && healthPending == null ? { claim, state, outcome } : null;
      },
    });
    if (!tx) return { ok: false, state: 'unmatched-stage' };
    const request = expectedRevision => ({ actorId, source, sourceRevision: '0', attemptId: claim, expectedRevision, evidence });
    const matchesOutcome = prior => typeof prior === 'string' && (prior === outcome || prior === evidence ||
      (initialPlacement && prior === villageCohortPlacementOutcome(evidence, record)));
    async function recoverExisting(prior) {
      if (!sameRequest(prior.request, request(prior.revision - 1)) || !matchesOutcome(prior.outcome))
        return { ok: false, state: 'different-placement' };
      return tx.recover(prior.request);
    }
    try {
      if (finalizedRetry) {
        // A finalized receipt is historical even after the player edits the
        // world. The old witness is never reinstalled to service a retry.
        const snapshot = await tx.snapshot();
        const prior = snapshot.ok && JSON.parse(snapshot.raw).receipts.find(receipt => receipt.claim === claim);
        if (!prior) return { ok: false, state: 'unmatched-stage' };
        const recovered = await recoverExisting(prior);
        return owner.read().state === 'empty' ? recovered : { ok: false, state: 'unmatched-stage' };
      }
      if (initialPlacement) {
        const existing = await tx.read();
        if (!existing.ok) {
          if (existing.reason !== 'missing-profile') return existing;
          const initialized = await tx.initialize();
          if (!initialized.ok) return initialized;
        }
        const committed = await tx.commit(request(0));
        if (!committed.ok) return committed;
        if (!matchesStage()) return { ok: false, state: 'unmatched-stage' };
        return matchesOutcome(committed.receipt.outcome) ? committed : { ok: false, state: 'different-placement' };
      }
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
      if (prior) return matchesStage() ? await recoverExisting(prior) : { ok: false, state: 'different-placement' };
      if (verified.at(-1).revision !== snapshot.revision) return { ok: false, state: 'stale-predecessor' };
      return await tx.commit(request(snapshot.revision));
    } finally { tx.close(); }
  });
}

function previousPlacement(receipt, claim, source) {
  if (receipt.claim !== claim || receipt.request.source !== source || receipt.request.actorId !== actorId ||
      receipt.request.attemptId !== claim) return false;
  try {
    const { evidence } = receipt.request;
    const route = villagePlacementReceiptRoute(evidence);
    return route.claim === claim && route.source === source && validVillagePlacementReceiptOutcome(evidence, receipt.outcome);
  } catch { return false; }
}

function sameRequest(a, b) {
  return a?.actorId === b.actorId && a.source === b.source && a.sourceRevision === b.sourceRevision &&
    a.attemptId === b.attemptId && a.expectedRevision === b.expectedRevision && a.evidence === b.evidence;
}
