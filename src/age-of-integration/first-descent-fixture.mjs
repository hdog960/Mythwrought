import { discoveryCatalog, buildAdventureJournal, planDiscoveryProgress } from '../age-of-discovery/discovery-journal.mjs';
import { caveSurveyorLocation, caveSurveyorSites, originalSurveyCave } from '../age-of-discovery/cave-surveyor-sites.mjs';
import { createGeneratedCaveSurvey } from '../age-of-discovery/generated-cave-surveyor.mjs';
import { observeNaturalCave } from '../age-of-discovery/owner-observations.mjs';
import { confirmQuestCompletion, questCompletionPlan, startQuest, validateQuestRun } from '../age-of-discovery/quest-engine.mjs';
import { WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR } from '../environment-ground.mjs';
import { collides } from '../voxel.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';

const [definition, surveyDefinition] = discoveryCatalog();
const actorId = 'player:first-descent';
const signedLocationId = 'cave:underworld:v41:180:nearby';
const birth = JSON.stringify({ run: null, observation: null });
const acceptSource = 'adventure:quest:accept';
const caveSource = 'adventure:cave:observe';
const completeSource = 'adventure:quest:complete';
const completionClaim = definition.id + ':complete';
const surveyAttemptClaim = attempt => surveyDefinition.id + (attempt === 1 ? '' : ':' + attempt);
const surveyCompletionClaim = attempt => surveyAttemptClaim(attempt) + ':complete';
const passageFloor = -30;
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const signedCell = ([x, y, z]) => Number.isSafeInteger(x) && x >= -118 && x <= -105 &&
  y === passageFloor && z === 154;
const surveySites = new Map(caveSurveyorSites.map(site => [site.id, site]));
const surveyObjective = surveyDefinition.stages[0][0];
const maxSurveys = Math.floor(surveySites.size / surveyObjective.target);
const acceptOutcome = (quest, attempt = 1) => JSON.stringify({ kind: 'adventure-quest-accept', questId: quest.id, attempt });
const completionOutcome = (proof, signed) => JSON.stringify({ kind: 'adventure-quest-complete',
  questId: definition.id, attempt: 1, observationRevision: proof.observationRevision,
  ...(signed ? { unlocks: surveyDefinition.id } : {}) });
const surveyCompletionOutcome = run => JSON.stringify({ kind: 'adventure-quest-complete',
  questId: surveyDefinition.id, attempt: run.attempt, verifiedCaves: run.seen });

function surveysFrom(state) {
  return state.survey ? [{ run: state.survey, observations: state.surveyObservations ?? [],
    completion: state.surveyCompletion ?? null }, ...(state.moreSurveys ?? [])] : [];
}

function replaceSurvey(state, entry) {
  const { run, observations, completion } = entry;
  // Preserve the original single-attempt bytes and extend only on a repeat.
  if (run.attempt === 1) return { ...state, survey: run, ...(observations.length ? { surveyObservations: observations } : {}),
    ...(completion ? { surveyCompletion: completion } : {}) };
  const moreSurveys = [...(state.moreSurveys ?? [])];
  moreSurveys[run.attempt - 2] = entry;
  return { ...state, moreSurveys };
}

function nextSurvey(state, surveys) {
  if (!state.completion || surveys.length >= maxSurveys) return null;
  const previous = surveys.at(-1);
  if (previous && !previous.completion) return null;
  return { attempt: surveys.length + 1, previousRevision: previous?.completion.receiptRevision ?? state.completion.receiptRevision };
}

export function firstDescentLocation(position) {
  if (position?.onGround !== true || Math.abs(position.feet - passageFloor) > .025) return null;
  const cell = [Math.floor(position.x), passageFloor, Math.floor(position.z)];
  return signedCell(cell) ? cell : null;
}
export { caveSurveyorLocation };

export async function openFirstDescent({ indexedDB, world, readPlayer, readRevision, resident, isCurrent }) {
  const profileId = world.base.generationProfile.generator;
  const generatedCells = new Set((world.base.generatedUnderworldDescentCells ?? []).map(cell => cell.join(',')));
  const signed = profileId !== WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR;
  if (signed ? world.seed !== 180 : generatedCells.size === 0)
    throw Error('No native First Descent location is available in this world');
  const locationId = signed ? signedLocationId : 'cave:underworld:v46:' + world.seed + ':descent';
  const allowedCell = signed ? signedCell : cell => generatedCells.has(cell.join(','));
  const generatedSurvey = signed ? null : createGeneratedCaveSurvey(world.seed);
  const findSurveyLocation = generatedSurvey?.location ?? caveSurveyorLocation;
  const matchesSurveyCell = (id, cell) => signed ?
    surveySites.has(id) && same(surveySites.get(id).cell, cell) : typeof id === 'string' && generatedSurvey.locationId(cell) === id;
  const scope = { worldId: 'world:' + world.seed, profileId, generation: 'alpha-first-descent' };
  const actorScope = { ...scope, actorId };
  let projected = null, busy = false;

  function questLocation(position) {
    if (signed) return firstDescentLocation(position);
    if (position?.onGround !== true || ![position.x,position.feet,position.z].every(Number.isFinite)) return null;
    const y = Math.round(position.feet);
    const cell = [Math.floor(position.x), y, Math.floor(position.z)];
    return Math.abs(position.feet - y) <= .025 && allowedCell(cell) ? cell : null;
  }

  function frame(id) {
    const player = readPlayer(), survey = id === locationId ? null : findSurveyLocation(player);
    const cell = id === locationId ? questLocation(player) : survey?.id === id ? survey.cell : null;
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
    const state = JSON.parse(raw);
    const { run, observation, completion, survey, surveyObservations = [], surveyCompletion, moreSurveys = [] } = state;
    if (!Array.isArray(moreSurveys) || !survey && moreSurveys.length) return false;
    if (!validateQuestRun(definition, run) || !Object.keys(actorScope).every(key => actorScope[key] === run.scope[key]))
      return false;
    if (run.status === 'active') return observation === null && run.lastRevision === 1 && !completion && !survey &&
      !surveyObservations.length && !surveyCompletion;
    const visited = observation?.locationId === locationId && observation.id === locationId &&
      observation.revision === 2 && run.lastRevision === 2 && same(run.seen, [locationId]) &&
      Array.isArray(observation.cell) && observation.cell.length === 3 && allowedCell(observation.cell);
    if (!visited) return false;
    if (run.status === 'ready') return !completion && !survey && !surveyObservations.length && !surveyCompletion;
    if (run.status !== 'completed' || run.completionClaim !== completionClaim ||
        !same(completion, { claim: completionClaim, observationRevision: 2, receiptRevision: 3 })) return false;
    if (!survey) return !surveyObservations.length && !surveyCompletion;
    const surveys = surveysFrom(state), visitedCaves = new Set();
    if (surveys.length > maxSurveys) return false;
    let acceptedRevision = 4;
    for (const [index, entry] of surveys.entries()) {
      const { run, observations, completion } = entry;
      if (!validateQuestRun(surveyDefinition, run) || run.attempt !== index + 1 || !same(run.scope, actorScope) ||
          !Array.isArray(observations) || run.lastRevision !== acceptedRevision + observations.length ||
          !same(run.seen, observations.map(item => item.id)) || run.counts[surveyObjective.id] !== observations.length) return false;
      for (const [position, item] of observations.entries()) {
        if (visitedCaves.has(item.id) || item.id !== item.locationId ||
            !matchesSurveyCell(item.id, item.cell) || item.revision !== acceptedRevision + 1 + position) return false;
        visitedCaves.add(item.id);
      }
      if (run.status !== 'completed') return index === surveys.length - 1 && ['active', 'ready'].includes(run.status) && !completion;
      const claim = surveyCompletionClaim(run.attempt);
      if (run.completionClaim !== claim || !same(completion, { claim, receiptRevision: run.lastRevision + 1 })) return false;
      acceptedRevision = completion.receiptRevision + 1;
    }
    return true;
  }
  function plan(request, raw) {
    const state = JSON.parse(raw);
    const surveys = surveysFrom(state), current = surveys.at(-1);
    if (request.source === acceptSource) {
      if (request.evidence === surveyDefinition.id) {
        const next = nextSurvey(state, surveys);
        if (!next || state.run?.status !== 'completed' || request.attemptId !== surveyAttemptClaim(next.attempt) ||
            request.sourceRevision !== String(next.previousRevision) || request.expectedRevision !== next.previousRevision) return null;
        const completed = current ? [definition.id, surveyDefinition.id] : [definition.id];
        const history = { completed, acceptedAfterRevision: request.expectedRevision + 1 };
        const run = startQuest(surveyDefinition, actorScope, next.attempt, history, witness => witness === history);
        return { claim: request.attemptId, state: JSON.stringify(replaceSurvey(state, { run, observations: [], completion: null })),
          outcome: acceptOutcome(surveyDefinition, run.attempt) };
      }
      if (raw !== birth || request.evidence !== definition.id || request.expectedRevision !== 0) return null;
      const history = { completed: [], acceptedAfterRevision: request.expectedRevision + 1 };
      const run = startQuest(definition, actorScope, 1, history, witness => witness === history);
      return { claim: definition.id, state: JSON.stringify({ run, observation: null }),
        outcome: acceptOutcome(definition) };
    }
    if (request.source === completeSource) {
      if (current && request.attemptId === surveyCompletionClaim(current.run.attempt)) {
        if (current.run.status !== 'ready' || request.expectedRevision !== current.run.lastRevision ||
            request.sourceRevision !== String(current.run.lastRevision) ||
            request.evidence !== JSON.stringify(questCompletionPlan(surveyDefinition, current.run))) return null;
        const completion = { claim: request.attemptId, receiptRevision: request.expectedRevision + 1 };
        const result = confirmQuestCompletion(surveyDefinition, current.run, completion, proof => proof === completion);
        return result.ok ? { claim: completion.claim,
          state: JSON.stringify(replaceSurvey(state, { ...current, run: result.run, completion })),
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
        outcome: completionOutcome(completion, signed) } : null;
    }
    const id = request.attemptId;
    if (id === locationId) {
      const next = observedProgress(request, definition, state.run, id);
      return next ? { claim: id, state: JSON.stringify({ run: next.run, observation: next.observation }),
        outcome: JSON.stringify(next.observation) } : null;
    }
    if ((signed && !surveySites.has(id)) || !current || surveys.some(({ run }) => run.seen.includes(id))) return null;
    const next = observedProgress(request, surveyDefinition, current.run, id);
    return next ? { claim: id, state: JSON.stringify(replaceSurvey(state, { ...current, run: next.run,
      observations: [...current.observations, next.observation] })), outcome: JSON.stringify(next.observation) } : null;
  }

  const owner = await openGameplayTransactions({ indexedDB, scope, readContext: () =>
    ({ ...actorScope, active: isCurrent(), mode: 'survival', writable: isCurrent() }),
    canInitialize: isCurrent, initialState: birth, validateState: validate, plan,
  });
  async function refresh() {
    const result = await owner.snapshot();
    if (!result.ok) return false;
    const { state: raw, receipts } = JSON.parse(result.raw), state = JSON.parse(raw);
    const { run, observation, completion } = state;
    const surveys = surveysFrom(state);
    const claims = [run && definition.id, observation && locationId, completion && completionClaim,
      ...surveys.flatMap(entry => [surveyAttemptClaim(entry.run.attempt), ...entry.observations.map(item => item.id),
        entry.completion && surveyCompletionClaim(entry.run.attempt)])]
      .filter(Boolean);
    if (!same(receipts.map(row => row.claim), claims)) return false;
    const outcomes = [run && acceptOutcome(definition), observation && JSON.stringify(observation),
      completion && completionOutcome(completion, signed),
      ...surveys.flatMap(entry => [acceptOutcome(surveyDefinition, entry.run.attempt),
        ...entry.observations.map(item => JSON.stringify(item)), entry.completion && surveyCompletionOutcome(entry.run)])].filter(Boolean);
    if (!same(receipts.map(row => row.outcome), outcomes)) return false;
    projected = { ...state, surveys, revision: result.revision };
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
    location: position => questLocation(position) ?? (projected.surveys.at(-1)?.run.status === 'active' ?
      findSurveyLocation(position) : null),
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
      const surveying = projected.surveys.at(-1)?.run.status === 'active';
      const id = surveying ? findSurveyLocation(readPlayer())?.id : projected.run?.status === 'active' ? locationId : null;
      if (!id || surveying && projected.surveys.some(({ run }) => run.seen.includes(id))) return null;
      const evidence = observe(id);
      if (!evidence.ok || !await commit(caveSource, id, evidence.observation.sourceRevision, JSON.stringify(evidence.observation)))
        return null;
      return surveying ? 'Cave Surveyor objective recorded · ' + projected.surveys.at(-1).run.seen.length + '/3' :
        'First Descent objective recorded';
    },
    caveSurveyor: {
      status: () => nextSurvey(projected, projected.surveys) ? 'available' : projected.surveys.at(-1)?.run.status ?? 'locked',
      accept() {
        const next = nextSurvey(projected, projected.surveys);
        return next && commit(acceptSource, surveyAttemptClaim(next.attempt), String(next.previousRevision), surveyDefinition.id);
      },
      complete() {
        const run = projected.surveys.at(-1)?.run;
        return run?.status === 'ready' && commit(completeSource, surveyCompletionClaim(run.attempt),
          String(run.lastRevision), JSON.stringify(questCompletionPlan(surveyDefinition, run)));
      },
      readJournal(filter) {
        const entries = projected.surveys.map(({ run }) => ({ definition: surveyDefinition, run }));
        const result = buildAdventureJournal(actorScope, entries, row => entries.includes(row), filter);
        if (result.ok) for (const row of result.rows) if (row.attempt > 1) row.title += ' (attempt ' + row.attempt + ')';
        return result;
      },
    },
    dispose: () => owner.close(),
  };
}
