import { readCivilizationOffers } from '../age-of-discovery/adventure-interface.mjs';
import { buildAdventureJournal } from '../age-of-discovery/discovery-journal.mjs';
import { applyQuestReceipt, confirmQuestCompletion, startQuest, validateQuestRun } from '../age-of-discovery/quest-engine.mjs';
import { privateWillowchoirPlacement } from '../civilization/willowchoir-altar.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { privateCivilizationActor as actorId } from './private-inventory-ports.mjs';

export const willowchoirQuestId = 'discovery:quest:willowchoir-visit';
const goal = Object.freeze({ id: 'discovery:objective:willowchoir-inscription', kind: 'shrine-inscription-recorded',
  sourceRef: privateWillowchoirPlacement.canonicalId, target: 1, optional: false,
  description: 'Read the original altar inscription at Willowchoir.' });
const definition = Object.freeze({ id: willowchoirQuestId, version: 1, name: 'A Visit to Willowchoir',
  description: 'The Hillwood Scholar asks you to record the inscription at Willowchoir and report what you found.',
  repeatable: false, prerequisites: Object.freeze([]), stages: Object.freeze([Object.freeze([goal])]) });
const offer = Object.freeze({ offerId: 'willowchoir-visit', kind: 'quest', ref: definition.id });
const birth = JSON.stringify({ run: null });
const templeClaim = 'civ:willowchoir-altar-visit';
const completeClaim = definition.id + ':complete';
const sources = Object.freeze({ accept: 'adventure:quest:accept', visit: 'adventure:willowchoir:inscription',
  complete: 'adventure:quest:complete' });
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
function validTempleVisit(value, placement) {
  return value?.canonicalId === placement.canonicalId && value.sourceVersion === placement.sourceVersion &&
    value.placementDigest === placement.digest && same(value.point, placement.point);
}
function validTempleReceipt(receipt, placement) {
  const q = receipt?.request;
  if (!q || q.source !== 'divinity-discovery' || q.actorId !== actorId || q.attemptId !== templeClaim ||
      receipt.claim !== templeClaim || !Number.isSafeInteger(receipt.revision) || receipt.revision !== q.expectedRevision + 1) return false;
  try {
    const visit = JSON.parse(q.evidence);
    return validTempleVisit(visit, placement) && q.sourceRevision === 'terrain:' + visit.sourceRevision &&
      JSON.parse(receipt.outcome).locationId === placement.canonicalId;
  }
  catch { return false; }
}

export async function openWillowchoirQuest({ indexedDB, scope, placement = privateWillowchoirPlacement,
  scholar, readScholar, readVisit, isCurrent }) {
  const actorScope = { ...scope, actorId };
  let projected, revision, busy = false, observedTemple = null;
  function trustedScholar(value) {
    return isCurrent() && value?.id === scholar.id && value.intent === 'study' && value.actor?.grounded === true &&
      value.registrationRevision === scholar.registrationRevision && value.placementRevision === scholar.placementRevision;
  }
  function provider() {
    const result = readCivilizationOffers({
      readProvider() {
        const current = readScholar();
        return trustedScholar(current) ? { ...current, scope: actorScope, providerId: scholar.id, kind: 'citizen',
          resident: true, inReach: true, active: true, mode: 'survival', offers: [offer] } : null;
      },
      verifyProvider: trustedScholar,
      verifyOffer: row => row === offer,
    }, actorScope, scholar.id);
    return result.ok ? result : null;
  }
  function providerEvidence(value) {
    return JSON.stringify({ providerId: value.providerId, registrationRevision: scholar.registrationRevision,
      placementRevision: scholar.placementRevision, questId: definition.id });
  }
  function visitEvidence(receipt, visit) {
    return JSON.stringify({ templeReceipt: receipt, visit });
  }
  function readCurrentVisit() {
    const value = isCurrent() ? readVisit() : null;
    return validTempleVisit(value, placement) ? value : null;
  }
  function validate(raw) {
    if (raw === birth) return true;
    const { run, acceptedFrom, observed, completion } = JSON.parse(raw);
    if (!validateQuestRun(definition, run) || !same(run.scope, actorScope) || run.attempt !== 1 ||
        acceptedFrom !== scholar.id) return false;
    if (run.status === 'active') return run.lastRevision === 1 && !observed && !completion;
    if (run.lastRevision !== 2 || !same(run.seen, [templeClaim]) ||
        !validTempleReceipt(observed?.templeReceipt, placement) || !validTempleVisit(observed?.visit, placement)) return false;
    return run.status === 'ready' ? !completion : run.status === 'completed' && run.completionClaim === completeClaim &&
      same(completion, { claim: completeClaim, receiptRevision: 3 });
  }
  function plan(request, raw) {
    const before = JSON.parse(raw);
    if (request.source === sources.visit) {
      const visit = readCurrentVisit();
      if (before.run?.status !== 'active' || !visit || !observedTemple ||
          request.attemptId !== templeClaim || request.sourceRevision !== String(visit.sourceRevision) ||
          request.evidence !== visitEvidence(observedTemple, visit)) return null;
      const event = { id: templeClaim, revision: request.expectedRevision + 1, scope: actorScope,
        kind: goal.kind, sourceRef: goal.sourceRef, quantity: 1 };
      const applied = applyQuestReceipt(definition, before.run, event, candidate => candidate === event);
      return applied.ok ? { claim: templeClaim, state: JSON.stringify({ ...before, run: applied.run,
        observed: { templeReceipt: observedTemple, visit } }), outcome: JSON.stringify(event) } : null;
    }
    const access = provider();
    if (!access || request.sourceRevision !== access.sourceRevision || request.evidence !== providerEvidence(access)) return null;
    if (request.source === sources.accept && raw === birth && request.attemptId === definition.id) {
      const history = { completed: [], acceptedAfterRevision: request.expectedRevision + 1 };
      const run = startQuest(definition, actorScope, 1, history, witness => witness === history);
      return { claim: definition.id, state: JSON.stringify({ run, acceptedFrom: scholar.id }),
        outcome: JSON.stringify({ kind: 'adventure-quest-accept', questId: definition.id, providerId: scholar.id }) };
    }
    if (request.source !== sources.complete || before.run?.status !== 'ready' || request.attemptId !== completeClaim) return null;
    const completion = { claim: completeClaim, receiptRevision: request.expectedRevision + 1 };
    const completed = confirmQuestCompletion(definition, before.run, completion, proof => proof === completion);
    return completed.ok ? { claim: completeClaim, state: JSON.stringify({ ...before, run: completed.run, completion }),
      outcome: JSON.stringify({ kind: 'adventure-quest-complete', questId: definition.id, providerId: scholar.id }) } : null;
  }
  const owner = await openGameplayTransactions({ indexedDB, scope, readContext: () => ({ ...actorScope,
    mode: 'survival', active: isCurrent(), writable: isCurrent() }), canInitialize: isCurrent,
    initialState: birth, validateState: validate, plan });
  async function refresh() {
    const saved = await owner.read();
    if (!saved.ok) return false;
    projected = JSON.parse(saved.state);
    revision = saved.revision;
    return true;
  }
  try {
    const current = await owner.read();
    if (!current.ok && (current.reason !== 'missing-profile' || !(await owner.initialize()).ok) || !await refresh())
      throw Error('Willowchoir quest unavailable');
  } catch (error) { owner.close(); throw error; }

  async function commit(source, attemptId, sourceRevision, evidence) {
    const request = { actorId, source, attemptId, sourceRevision, evidence, expectedRevision: revision };
    let result;
    try { result = await owner.commit(request); }
    catch { result = await owner.recover(request); }
    return await refresh() && result.ok;
  }
  return {
    status: () => projected.run?.status ?? 'available',
    canSpeak: () => !busy && ['available', 'ready'].includes(projected.run?.status ?? 'available') && Boolean(provider()),
    async speak() {
      if (busy) return false;
      const ready = projected.run?.status === 'ready', access = provider();
      if (!access || projected.run && !ready) return false;
      busy = true;
      try { return await commit(ready ? sources.complete : sources.accept, ready ? completeClaim : definition.id,
        access.sourceRevision, providerEvidence(access)); }
      finally { busy = false; }
    },
    async recordVisit(receipt, recoverTemple) {
      if (busy || projected.run?.status !== 'active' || !validTempleReceipt(receipt, placement) || !readCurrentVisit()) return false;
      busy = true;
      try {
        const proof = await recoverTemple(receipt.request), visit = readCurrentVisit();
        if (!proof.ok || !proof.replayed || !same(proof.receipt, receipt) || !visit) return false;
        observedTemple = proof.receipt;
        return await commit(sources.visit, templeClaim, String(visit.sourceRevision), visitEvidence(proof.receipt, visit));
      } finally { observedTemple = null; busy = false; }
    },
    readJournal(filter) {
      const entries = projected.run ? [{ definition, run: projected.run }] : [];
      return buildAdventureJournal(actorScope, entries, row => row === entries[0], filter);
    },
    dispose: owner.close,
  };
}
