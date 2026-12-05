import { discoveryCatalog, buildAdventureJournal, planDiscoveryProgress } from '../age-of-discovery/discovery-journal.mjs';
import { caveSurveyorLocation, caveSurveyorSites, originalSurveyCave } from '../age-of-discovery/cave-surveyor-sites.mjs';
import { observeNaturalCave } from '../age-of-discovery/owner-observations.mjs';
import { confirmQuestCompletion, questCompletionPlan, startQuest, validateQuestRun } from '../age-of-discovery/quest-engine.mjs';
import { collides } from '../voxel.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';

const [definition, surveyDefinition] = discoveryCatalog();
const actorId = 'player:first-descent';
const locationId = 'cave:underworld:v41:180:nearby';
const birth = JSON.stringify({ run: null, observation: null });
const acceptSource = 'adventure:quest:accept';
const caveSource = 'adventure:cave:observe';
const completeSource = 'adventure:quest:complete';
const completionClaim = definition.id + ':complete';
const surveyCompletionClaim = surveyDefinition.id + ':complete';
const passageFloor = -30;
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const signedCell = ([x, y, z]) => Number.isSafeInteger(x) && x >= -118 && x <= -105 &&
  y === passageFloor && z === 154;
const surveySites = new Map(caveSurveyorSites.map(site => [site.id, site]));
const acceptOutcome = quest => JSON.stringify({ kind: 'adventure-quest-accept', questId: quest.id, attempt: 1 });
const completionOutcome = proof => JSON.stringify({ kind: 'adventure-quest-complete',
  questId: definition.id, attempt: 1, observationRevision: proof.observationRevision, unlocks: surveyDefinition.id });
const surveyCompletionOutcome = run => JSON.stringify({ kind: 'adventure-quest-complete',
  questId: surveyDefinition.id, attempt: 1, verifiedCaves: run.seen });

export function firstDescentLocation(position) {
  if (position?.onGround !== true || Math.abs(position.feet - passageFloor) > .025) return null;
  const cell = [Math.floor(position.x), passageFloor, Math.floor(position.z)];
  return signedCell(cell) ? cell : null;
}
export { caveSurveyorLocation };

export async function openFirstDescent({ indexedDB, world, readPlayer, readRevision, resident, isCurrent }) {
  const profileId = world.base.generationProfile.generator;
  const scope = { worldId: 'world:' + world.seed, profileId, generation: 'alpha-first-descent' };
  const actorScope = { ...scope, actorId };
  let projected = null, busy = false;

  function frame(id) {
    const player = readPlayer(), survey = caveSurveyorLocation(player);
    const cell = id === locationId ? firstDescentLocation(player) : survey?.id === id ? survey.cell : null;
    if (!isCurrent() || !cell || !resident(cell)) return null;
    // The swept player solver can rest a few millionths below an integer
    // floor. Read the same support plane after checking actual body clearance.
    const position = { x: player.x, feet: cell[1], z: player.z };
    if (collides(world, position.x, position.feet, position.z) ||
        !collides(world, position.x, position.feet - .025, position.z)) return null;
    return { ...actorScope, sourceRevision: String(readRevision()), locationId: id,
      world, position, cell, grounded: true, mode: 'survival', active: true, resident: true };
  }
  function observe(id) {
    return observeNaturalCave({ read: () => frame(id), verifyLocation: current =>
      current.locationId === id && current.world === world && (id === locationId ?
        world.base.naturalUnderworldCutAt(...current.cell) : originalSurveyCave(world, current.cell)) });
  }
  function observedProgress(request, quest, run, id) {
    if (request.source !== caveSource || run?.status !== 'active' || run.seen.includes(id)) return null;
    const evidence = observe(id);
    if (!evidence.ok || request.sourceRevision !== evidence.observation.sourceRevision ||
        request.evidence !== JSON.stringify(evidence.observation)) return null;
    const observation = { ...evidence.observation, id, locationId: id,
      sourceType: 'legacy-natural-cave', revision: request.expectedRevision + 1 };
    const undiscovered = { known: false, revision: 0 };
    const result = planDiscoveryProgress(quest, run, observation, {
      verifyObservationReceipt: value => value === observation,
      readDiscovery: () => undiscovered,
      verifyDiscoveryState: (candidate, prior) => candidate.locationId === id && prior === undiscovered,
    });
    return result.ok ? { observation, run: result.plan.nextQuest } : null;
  }
  function validate(raw) {
    if (raw === birth) return true;
    const { run, observation, completion, survey, surveyObservations = [], surveyCompletion } = JSON.parse(raw);
    if (!validateQuestRun(definition, run) || !Object.keys(actorScope).every(key => actorScope[key] === run.scope[key]))
      return false;
    if (run.status === 'active') return observation === null && run.lastRevision === 1 && !completion && !survey &&
      !surveyObservations.length && !surveyCompletion;
    const visited = observation?.locationId === locationId && observation.id === locationId &&
      observation.revision === 2 && run.lastRevision === 2 && same(run.seen, [locationId]) &&
      Array.isArray(observation.cell) && observation.cell.length === 3 && signedCell(observation.cell);
    if (!visited) return false;
    if (run.status === 'ready') return !completion && !survey && !surveyObservations.length && !surveyCompletion;
    if (run.status !== 'completed' || run.completionClaim !== completionClaim ||
        !same(completion, { claim: completionClaim, observationRevision: 2, receiptRevision: 3 })) return false;
    if (!survey) return !surveyObservations.length && !surveyCompletion;
    if (!validateQuestRun(surveyDefinition, survey) || survey.attempt !== 1 || !same(survey.scope, actorScope) ||
        !Array.isArray(surveyObservations) || survey.lastRevision !== 4 + surveyObservations.length ||
        !same(survey.seen, surveyObservations.map(item => item.id)) ||
        survey.counts[surveyDefinition.stages[0][0].id] !== surveyObservations.length ||
        !surveyObservations.every((item, index) => item.id === item.locationId && surveySites.has(item.id) &&
          same(item.cell, surveySites.get(item.id).cell) && item.revision === 5 + index)) return false;
    if (survey.status === 'completed') return survey.completionClaim === surveyCompletionClaim &&
      same(surveyCompletion, { claim: surveyCompletionClaim, receiptRevision: survey.lastRevision + 1 });
    return ['active', 'ready'].includes(survey.status) && !surveyCompletion;
  }
  function plan(request, raw) {
    const state = JSON.parse(raw);
    if (request.source === acceptSource) {
      if (request.attemptId === surveyDefinition.id) {
        if (state.run?.status !== 'completed' || state.survey || request.evidence !== surveyDefinition.id ||
            request.sourceRevision !== String(state.completion.receiptRevision) || request.expectedRevision !== 3) return null;
        const history = { completed: [definition.id], acceptedAfterRevision: request.expectedRevision + 1 };
        const survey = startQuest(surveyDefinition, actorScope, 1, history, witness => witness === history);
        return { claim: surveyDefinition.id, state: JSON.stringify({ ...state, survey }), outcome: acceptOutcome(surveyDefinition) };
      }
      if (raw !== birth || request.evidence !== definition.id || request.expectedRevision !== 0) return null;
      const history = { completed: [], acceptedAfterRevision: request.expectedRevision + 1 };
      const run = startQuest(definition, actorScope, 1, history, witness => witness === history);
      return { claim: definition.id, state: JSON.stringify({ run, observation: null }),
        outcome: acceptOutcome(definition) };
    }
    if (request.source === completeSource) {
      if (request.attemptId === surveyCompletionClaim) {
        if (state.survey?.status !== 'ready' || request.expectedRevision !== state.survey.lastRevision ||
            request.sourceRevision !== String(state.survey.lastRevision) ||
            request.evidence !== JSON.stringify(questCompletionPlan(surveyDefinition, state.survey))) return null;
        const surveyCompletion = { claim: surveyCompletionClaim, receiptRevision: request.expectedRevision + 1 };
        const result = confirmQuestCompletion(surveyDefinition, state.survey, surveyCompletion, proof => proof === surveyCompletion);
        return result.ok ? { claim: surveyCompletionClaim, state: JSON.stringify({ ...state, survey: result.run, surveyCompletion }),
          outcome: surveyCompletionOutcome(result.run) } : null;
      }
      if (state.run?.status !== 'ready' || request.attemptId !== completionClaim || request.expectedRevision !== 2 ||
          request.sourceRevision !== String(state.observation.revision) ||
          request.evidence !== JSON.stringify(questCompletionPlan(definition, state.run))) return null;
      const completion = { claim: completionClaim, observationRevision: state.observation.revision,
        receiptRevision: request.expectedRevision + 1 };
      const result = confirmQuestCompletion(definition, state.run, completion, (proof, objective) =>
        proof === completion && same(objective.objectiveCounts, state.run.counts));
      return result.ok ? { claim: completionClaim, state: JSON.stringify({ ...state, run: result.run, completion }),
        outcome: completionOutcome(completion) } : null;
    }
    const id = request.attemptId;
    if (id === locationId) {
      const next = observedProgress(request, definition, state.run, id);
      return next ? { claim: id, state: JSON.stringify({ run: next.run, observation: next.observation }),
        outcome: JSON.stringify(next.observation) } : null;
    }
    if (!surveySites.has(id)) return null;
    const next = observedProgress(request, surveyDefinition, state.survey, id);
    return next ? { claim: id, state: JSON.stringify({ ...state, survey: next.run,
      surveyObservations: [...(state.surveyObservations ?? []), next.observation] }), outcome: JSON.stringify(next.observation) } : null;
  }

  const owner = await openGameplayTransactions({ indexedDB, scope, readContext: () =>
    ({ ...actorScope, active: isCurrent(), mode: 'survival', writable: isCurrent() }),
    canInitialize: isCurrent, initialState: birth, validateState: validate, plan,
  });
  async function refresh() {
    const result = await owner.snapshot();
    if (!result.ok) return false;
    const { state: raw, receipts } = JSON.parse(result.raw), state = JSON.parse(raw);
    const { run, observation, completion, survey, surveyObservations = [], surveyCompletion } = state;
    const claims = [run && definition.id, observation && locationId, completion && completionClaim, survey && surveyDefinition.id,
      ...surveyObservations.map(item => item.id), surveyCompletion && surveyCompletionClaim]
      .filter(Boolean);
    if (!same(receipts.map(row => row.claim), claims)) return false;
    const outcomes = [run && acceptOutcome(definition), observation && JSON.stringify(observation),
      completion && completionOutcome(completion), survey && acceptOutcome(surveyDefinition),
      ...surveyObservations.map(item => JSON.stringify(item)), surveyCompletion && surveyCompletionOutcome(survey)].filter(Boolean);
    if (!same(receipts.map(row => row.outcome), outcomes)) return false;
    projected = { ...state, revision: result.revision };
    return true;
  }
  try {
    const current = await owner.read();
    if (!current.ok && (current.reason !== 'missing-profile' || !(await owner.initialize()).ok) || !await refresh())
      throw Error('Adventure journal is unavailable');
  } catch (error) { owner.close(); throw error; }

  async function commit(source, attemptId, sourceRevision, evidence) {
    if (busy || !isCurrent()) return false;
    busy = true;
    try {
      const request = { actorId, source, attemptId, sourceRevision, evidence, expectedRevision: projected.revision };
      let result;
      try { result = await owner.commit(request); }
      catch { result = await owner.recover(request); }
      return await refresh() && result.ok;
    } finally { busy = false; }
  }
  return {
    status: () => projected.run?.status ?? 'available',
    accept: () => commit(acceptSource, definition.id, '1', definition.id),
    complete: () => projected.run?.status === 'ready' && commit(completeSource, completionClaim,
      String(projected.observation.revision), JSON.stringify(questCompletionPlan(definition, projected.run))),
    readJournal(filter) {
      const entries = projected.run ? [{ definition, run: projected.run }] : [];
      const result = buildAdventureJournal(actorScope, entries, row => row === entries[0], filter);
      if (result.ok) for (const row of result.rows) row.rewardPreview =
        row.status === 'completed' ? 'Unlocked Cave Surveyor' : 'Unlocks Cave Surveyor';
      return result;
    },
    async recordPassage() {
      if (busy) return null;
      const surveying = projected.survey?.status === 'active';
      const id = surveying ? caveSurveyorLocation(readPlayer())?.id : projected.run?.status === 'active' ? locationId : null;
      if (!id || surveying && projected.survey.seen.includes(id)) return null;
      const evidence = observe(id);
      if (!evidence.ok || !await commit(caveSource, id, evidence.observation.sourceRevision, JSON.stringify(evidence.observation)))
        return null;
      return surveying ? 'Cave Surveyor objective recorded · ' + projected.survey.seen.length + '/3' :
        'First Descent objective recorded';
    },
    caveSurveyor: {
      status: () => projected.survey?.status ?? (projected.completion ? 'available' : 'locked'),
      accept: () => projected.completion && commit(acceptSource, surveyDefinition.id,
        String(projected.completion.receiptRevision), surveyDefinition.id),
      complete: () => projected.survey?.status === 'ready' && commit(completeSource, surveyCompletionClaim,
        String(projected.survey.lastRevision), JSON.stringify(questCompletionPlan(surveyDefinition, projected.survey))),
      readJournal(filter) {
        const entries = projected.survey ? [{ definition: surveyDefinition, run: projected.survey }] : [];
        return buildAdventureJournal(actorScope, entries, row => row === entries[0], filter);
      },
    },
    dispose: () => owner.close(),
  };
}
