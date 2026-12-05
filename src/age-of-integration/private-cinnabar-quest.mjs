import { buildAdventureJournal } from '../age-of-discovery/discovery-journal.mjs';
import { applyQuestReceipt, confirmQuestCompletion, questCompletionPlan, startQuest, validateQuestRun }
  from '../age-of-discovery/quest-engine.mjs';
import { readCinnabarMarket, readCinnabarTown, readCinnabarWorkday } from '../civilization/cinnabar-citizen.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { privateCivilizationActor as actorId } from './private-inventory-ports.mjs';

export const cinnabarQuestId = 'discovery:quest:cinnabar-town';
export const cinnabarQuestName = 'Explore Cinnabar Town';
const marketObjective = 'discovery:objective:find-cinnabar-market';
const birth = JSON.stringify({ run: null });
const completionClaim = cinnabarQuestId + ':complete';
const sources = { accept: 'adventure:quest:accept', visit: 'adventure:cinnabar:market', complete: 'adventure:quest:complete' };
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export async function openCinnabarQuest({ indexedDB, scope, placementReceipt, isCurrent, readVisit }) {
  const workday = readCinnabarWorkday(placementReceipt);
  const town = workday && readCinnabarTown(workday);
  if (!town) throw Error('The confirmed town placement is required');
  const market = readCinnabarMarket(workday);
  const { reference, placement: { digest, scope: { seed, generator } } } = workday;
  if (scope.worldId !== 'world:' + seed || scope.profileId !== generator) throw Error('Foreign town placement');
  const questScope = { worldId: scope.worldId, profileId: scope.profileId, generation: 'civ-adventure:' + town.id };
  const actorScope = { ...questScope, actorId };
  const goal = { id: marketObjective, kind: sources.visit, sourceRef: market.id, target: 1, optional: false,
    description: 'Follow the arrival arcade to the low red court of Cinnabar Split Yard Exchange.' };
  const definition = { id: cinnabarQuestId, version: 1, name: cinnabarQuestName,
    description: 'Explore the town from the arrival arcade to Cinnabar Split Yard Exchange.',
    repeatable: false, prerequisites: [], stages: [[goal]] };
  const claimFor = landmark => landmark === town ? definition.id : market.id;
  const exactPoint = (record, landmark) => record?.id === landmark.id && record.label === landmark.label &&
    same(record.point, landmark.point) && Number.isSafeInteger(record.sourceRevision) && record.sourceRevision >= 0;
  const acceptance = { kind: sources.accept, questId: definition.id, townId: town.id };
  const completion = { claim: completionClaim, receiptRevision: 3 };
  const completed = { kind: sources.complete, questId: definition.id, marketId: market.id };
  let projected, revision, busy = false;

  function currentVisit(landmark) {
    const observation = isCurrent() ? readVisit() : null;
    return exactPoint(observation, landmark) ? { ...observation, digest } : null;
  }

  function validate(raw) {
    if (raw === birth) return true;
    const { run, originalPlacement, arrival, discovered } = JSON.parse(raw);
    if (originalPlacement !== reference || !validateQuestRun(definition, run) || !same(run.scope, actorScope) ||
        run.attempt !== 1 || !exactPoint(arrival, town) || arrival.digest !== digest) return false;
    if (run.status === 'active') return run.lastRevision === 1 && !discovered && run.seen.length === 0;
    if (run.lastRevision !== 2 || !same(run.seen, [market.id]) || !exactPoint(discovered, market) ||
        discovered.digest !== digest) return false;
    return run.status === 'ready' || run.status === 'completed' && run.completionClaim === completionClaim;
  }

  function plan(request, raw) {
    const state = JSON.parse(raw);
    const { run } = state;
    if (request.source === sources.complete) {
      if (run?.status !== 'ready' || request.attemptId !== completionClaim || request.expectedRevision !== 2 ||
          request.sourceRevision !== String(run.lastRevision) ||
          request.evidence !== JSON.stringify(questCompletionPlan(definition, run))) return null;
      const result = confirmQuestCompletion(definition, run, completion, receipt => receipt === completion);
      return result.ok ? { claim: completionClaim, state: JSON.stringify({ ...state, run: result.run }),
        outcome: JSON.stringify(completed) } : null;
    }
    const landmark = request.source === sources.accept ? town : market;
    const visit = currentVisit(landmark);
    if (!visit || request.attemptId !== claimFor(landmark) || request.sourceRevision !== String(visit.sourceRevision) ||
        request.evidence !== JSON.stringify(visit)) return null;
    if (landmark === town && raw === birth && request.expectedRevision === 0) {
      const history = { completed: [], acceptedAfterRevision: 1 };
      const started = startQuest(definition, actorScope, 1, history, proof => proof === history);
      return { claim: definition.id, state: JSON.stringify({ run: started, originalPlacement: reference, arrival: visit }),
        outcome: JSON.stringify(acceptance) };
    }
    if (request.source !== sources.visit || run?.status !== 'active' || request.expectedRevision !== 1) return null;
    const event = { id: market.id, revision: 2, scope: actorScope, kind: goal.kind, sourceRef: goal.sourceRef, quantity: 1 };
    const result = applyQuestReceipt(definition, run, event, proof => proof === event);
    return result.ok ? { claim: market.id, state: JSON.stringify({ ...state, run: result.run, discovered: visit }),
      outcome: JSON.stringify(visit) } : null;
  }

  const owner = await openGameplayTransactions({ indexedDB, scope: questScope, readContext: () =>
    ({ ...actorScope, mode: 'survival', active: isCurrent(), writable: isCurrent() }),
  canInitialize: isCurrent, initialState: birth, validateState: validate, plan });

  async function refresh() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return false;
    const { state, receipts } = JSON.parse(snapshot.raw);
    const { run, arrival, discovered } = JSON.parse(state);
    const expected = [];
    if (run) expected.push([sources.accept, definition.id, arrival, acceptance]);
    if (discovered) expected.push([sources.visit, market.id, discovered, discovered]);
    if (run?.status === 'completed') {
      const proof = questCompletionPlan(definition, { ...run, status: 'ready' });
      expected.push([sources.complete, completionClaim, { sourceRevision: run.lastRevision, proof }, completed]);
    }
    if (receipts.length !== expected.length || !expected.every(([source, claim, visit, outcome], index) => {
      const receipt = receipts[index];
      return receipt.claim === claim && receipt.request.actorId === actorId && receipt.request.source === source &&
        receipt.request.attemptId === claim && receipt.outcome === JSON.stringify(outcome) &&
        receipt.request.evidence === JSON.stringify(visit.proof ?? visit) &&
        receipt.request.sourceRevision === String(visit.sourceRevision);
    })) return false;
    projected = run;
    revision = receipts.length;
    return true;
  }

  try {
    const current = await owner.read();
    if (!current.ok && (current.reason !== 'missing-profile' || !(await owner.initialize()).ok) || !await refresh())
      throw Error('Cinnabar adventure records are unavailable');
  } catch (error) { owner.close(); throw error; }

  async function commit(source, attemptId, sourceRevision, evidence) {
    if (busy) return false;
    busy = true;
    try {
      const request = { actorId, source, attemptId, sourceRevision, evidence, expectedRevision: revision };
      let result;
      try { result = await owner.commit(request); }
      catch { result = await owner.recover(request); }
      return await refresh() && result.ok;
    } finally { busy = false; }
  }

  function record(landmark, source) {
    const visit = currentVisit(landmark);
    return visit ? commit(source, claimFor(landmark), String(visit.sourceRevision), JSON.stringify(visit)) : false;
  }

  return Object.freeze({
    townId: town.id, marketId: market.id,
    status: () => projected?.status ?? 'available',
    canBegin: () => !busy && !projected && Boolean(currentVisit(town)),
    begin: () => !projected && record(town, sources.accept),
    recordMarket: () => projected?.status === 'active' && record(market, sources.visit),
    complete: () => projected?.status === 'ready' && commit(sources.complete, completionClaim,
      String(projected.lastRevision), JSON.stringify(questCompletionPlan(definition, projected))),
    readJournal(filter) {
      const rows = projected ? [{ definition, run: projected }] : [];
      return buildAdventureJournal(actorScope, rows, row => row === rows[0], filter);
    },
    dispose: owner.close,
  });
}
