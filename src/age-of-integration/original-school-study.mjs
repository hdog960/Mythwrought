import { buildAdventureJournal } from '../age-of-discovery/discovery-journal.mjs';
import { applyQuestReceipt, confirmQuestCompletion, startQuest, validateQuestRun }
  from '../age-of-discovery/quest-engine.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { privateCivilizationActor as actorId } from './private-inventory-ports.mjs';

const accept = 'adventure:quest:accept';
const complete = 'adventure:quest:complete';
const initialState = JSON.stringify({ run: null });

export async function openOriginalSchoolStudy({ indexedDB, scope, lesson, isCurrent, readVisit }) {
  const { id, name, description, instruction, classroom, studyRoom, placement, studySource: study = 'adventure:school:study' } = lesson;
  const questScope = { ...scope, generation: 'civ-study:' + classroom.id };
  const actorScope = { ...questScope, actorId };
  const goal = { id: id.replace('discovery:quest:', 'discovery:objective:'), kind: study, sourceRef: studyRoom.id,
    target: 1, optional: false, description: instruction };
  const definition = { id, version: 1, name, description, repeatable: false, prerequisites: [], stages: [[goal]] };
  const completionClaim = id + ':complete';
  const context = () => ({ ...actorScope, mode: 'survival', active: isCurrent(), writable: isCurrent() });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const matches = (visit, landmark) => visit?.id === landmark.id && visit.label === landmark.label &&
    same(visit.point, landmark.point) && Number.isSafeInteger(visit.sourceRevision) && visit.sourceRevision >= 0;
  const currentVisit = landmark => {
    const visit = isCurrent() ? readVisit() : null;
    return matches(visit, landmark) ? visit : null;
  };
  let run = null, revision = 0, busy = false;

  function validateState(raw) {
    if (raw === initialState) return true;
    const saved = JSON.parse(raw);
    return saved.placement === placement && matches(saved.classroom, classroom) &&
      validateQuestRun(definition, saved.run) && same(saved.run.scope, actorScope) && saved.run.attempt === 1 &&
      (saved.run.status === 'active' ? saved.run.lastRevision === 1 && !saved.observation :
        saved.run.lastRevision === 2 && same(saved.run.seen, [studyRoom.id]) && matches(saved.observation, studyRoom) &&
        (saved.run.status === 'ready' && !saved.review || saved.run.status === 'completed' &&
          saved.run.completionClaim === completionClaim && matches(saved.review, classroom)));
  }

  function plan(request, raw) {
    const { source, attemptId, expectedRevision, sourceRevision, evidence } = request;
    const landmark = source === study ? studyRoom : classroom;
    const visit = currentVisit(landmark);
    if (!visit || request.actorId !== actorId || sourceRevision !== String(visit.sourceRevision) ||
        evidence !== JSON.stringify(visit)) return null;
    const saved = JSON.parse(raw);
    let next;
    if (source === accept && attemptId === id && expectedRevision === 0 && raw === initialState) {
      const history = { completed: [], acceptedAfterRevision: 1 };
      const started = startQuest(definition, actorScope, 1, history, proof => proof === history);
      next = { run: started, placement, classroom: visit };
    } else if (source === study && attemptId === studyRoom.id && expectedRevision === 1 && saved.run?.status === 'active') {
      const observed = { id: studyRoom.id, revision: 2, scope: actorScope, kind: study, sourceRef: studyRoom.id, quantity: 1 };
      const result = applyQuestReceipt(definition, saved.run, observed, proof => proof === observed);
      if (result.ok) next = { ...saved, run: result.run, observation: visit };
    } else if (source === complete && attemptId === completionClaim && expectedRevision === 2 && saved.run?.status === 'ready') {
      const receipt = { claim: completionClaim, receiptRevision: 3 };
      const result = confirmQuestCompletion(definition, saved.run, receipt, proof => proof === receipt);
      if (result.ok) next = { ...saved, run: result.run, review: visit };
    }
    return next ? { claim: attemptId, state: JSON.stringify(next), outcome: JSON.stringify({ lesson: id, visit, source }) } : null;
  }

  const owner = await openGameplayTransactions({ indexedDB, scope: questScope, readContext: context, initialState,
    canInitialize: isCurrent, validateState, plan });
  async function refresh() {
    const saved = await owner.read();
    if (!saved.ok) return false;
    run = JSON.parse(saved.state).run;
    revision = saved.revision;
    return true;
  }
  try {
    const saved = await owner.read();
    if (!saved.ok && (saved.reason !== 'missing-profile' || !(await owner.initialize()).ok) || !await refresh())
      throw Error('School study records are unavailable');
  } catch (error) { owner.close(); throw error; }

  async function record(source, attemptId, landmark) {
    const visit = currentVisit(landmark);
    if (!visit || busy) return false;
    busy = true;
    try {
      const request = { actorId, source, attemptId, expectedRevision: revision,
        sourceRevision: String(visit.sourceRevision), evidence: JSON.stringify(visit) };
      let result;
      try { result = await owner.commit(request); }
      catch { result = await owner.recover(request); }
      return await refresh() && result.ok;
    } finally { busy = false; }
  }

  return Object.freeze({ questId: id, questName: name, arrivalId: classroom.id, destinationId: studyRoom.id,
    status: () => run?.status ?? 'available', canBegin: () => !busy && !run && Boolean(currentVisit(classroom)),
    begin: () => !run && record(accept, id, classroom),
    recordDestination: () => run?.status === 'active' && record(study, studyRoom.id, studyRoom),
    complete: () => run?.status === 'ready' && record(complete, completionClaim, classroom),
    readJournal(filter) {
      const rows = run ? [{ definition, run }] : [];
      return buildAdventureJournal(actorScope, rows, row => row === rows[0], filter);
    },
    dispose: owner.close,
  });
}
