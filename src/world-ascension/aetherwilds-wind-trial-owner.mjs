import { puzzleStart22 } from '../aetherwilds/puzzles-twentytwo.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { GALE_COUNCIL, GALE_COUNCIL_RETURN, WIND_ARCHIVE, WIND_BRIDGE, WIND_CISTERN, WIND_ENTRY, WIND_RELIQUARY_SITE,
  WIND_RETURN, WIND_SANCTUM } from './aetherwilds-wind-reliquary.mjs';

const source = 'aetherwilds:wind-reliquary';
const initialBells = puzzleStart22(0, 0);
const exact = (record, fields) => record && Object.keys(record).length === fields.length &&
  fields.every(field => Object.hasOwn(record, field));

export function validSequentialTrial(puzzle, initial, room) {
  const initialFields = Object.keys(initial);
  if (puzzle?.revision === 0) return exact(puzzle, initialFields) &&
    initialFields.every(key => JSON.stringify(puzzle[key]) === JSON.stringify(initial[key]));
  return exact(puzzle, [...initialFields, 'expectedRevision', 'result']) && puzzle.room === room &&
    puzzle.kind === initial.kind && Number.isSafeInteger(puzzle.revision) && puzzle.revision > 0 &&
    puzzle.expectedRevision === puzzle.revision - 1 && Array.isArray(puzzle.values) &&
    puzzle.values.length === 3 && puzzle.values.every(value => value === 0) && puzzle.lastTick === null &&
    Number.isInteger(puzzle.progress) && puzzle.progress >= 0 && puzzle.progress <= Math.min(3, puzzle.revision) &&
    puzzle.complete === (puzzle.progress === 3) &&
    puzzle.result === (puzzle.complete ? 'request-owner-puzzle-verification' : 'candidate-puzzle-progress');
}

export function createAetherwildsWindTrialOwner(actorId, { observe, trial }) {
  function validate(record) {
    const sanctum = record && Object.hasOwn(record, 'sanctum');
    const bridge = record && Object.hasOwn(record, 'bridge');
    const archive = record && Object.hasOwn(record, 'archive');
    const returnGate = record && Object.hasOwn(record, 'returnGate');
    const cistern = record && Object.hasOwn(record, 'cistern');
    const council = record && Object.hasOwn(record, 'council');
    const councilReturn = record && Object.hasOwn(record, 'councilReturn');
    if (!exact(record, ['site', 'gate', 'bells', ...(sanctum ? ['sanctum'] : []),
      ...(bridge ? ['bridge'] : []), ...(archive ? ['archive'] : []), ...(returnGate ? ['returnGate'] : []),
      ...(cistern ? ['cistern'] : []), ...(council ? ['council'] : []), ...(councilReturn ? ['councilReturn'] : [])]) ||
        record.site !== WIND_RELIQUARY_SITE || record.gate !== WIND_ENTRY.gate ||
        sanctum && (record.sanctum !== WIND_SANCTUM.gate || record.bells?.complete !== true) ||
        bridge && (!sanctum || record.bridge !== WIND_BRIDGE.gate) ||
        archive && (!bridge || record.archive !== WIND_ARCHIVE.gate) ||
        returnGate && (!archive || record.returnGate !== WIND_RETURN.gate) ||
        cistern && (record.cistern !== WIND_CISTERN.gate || record.bells?.complete !== true) ||
        council && (!cistern || record.council !== GALE_COUNCIL.gate) ||
        councilReturn && (!council || record.councilReturn !== GALE_COUNCIL_RETURN.gate))
      return false;
    return validSequentialTrial(record.bells, initialBells, WIND_ENTRY.to);
  }
  const standingCrossing = state => state.crossing?.player.dimension === DIMENSION && !state.crossing.pending &&
    state.crossing.lastCrossingId;
  function plan(request, state) {
    const crossing = standingCrossing(state), target = observe();
    if (!target || !crossing || request.source !== source || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const prior = state.windReliquary;
    let record;
    if (target.kind === 'council-return') {
      if (prior?.council !== GALE_COUNCIL.gate || prior.councilReturn || !trial.prepareCouncilReturn(request.expectedRevision)) return null;
      record = { ...prior, councilReturn: GALE_COUNCIL_RETURN.gate };
    } else if (target.kind === 'council') {
      if (prior?.cistern !== WIND_CISTERN.gate || prior.council || !trial.prepareCouncil(request.expectedRevision)) return null;
      record = { ...prior, council: GALE_COUNCIL.gate };
    } else if (target.kind === 'cistern') {
      if (!prior?.bells.complete || prior.cistern || !trial.prepareCistern(prior.bells, request.expectedRevision)) return null;
      record = { ...prior, cistern: WIND_CISTERN.gate };
    } else if (target.kind === 'return') {
      if (prior?.archive !== WIND_ARCHIVE.gate || prior.returnGate || !trial.prepareReturn(request.expectedRevision)) return null;
      record = { ...prior, returnGate: WIND_RETURN.gate };
    } else if (target.kind === 'archive') {
      if (prior?.bridge !== WIND_BRIDGE.gate || prior.archive || !trial.prepareArchive(request.expectedRevision)) return null;
      record = { ...prior, archive: WIND_ARCHIVE.gate };
    } else if (target.kind === 'bridge') {
      if (prior?.sanctum !== WIND_SANCTUM.gate || prior.bridge || !trial.prepareBridge(request.expectedRevision)) return null;
      record = { ...prior, bridge: WIND_BRIDGE.gate };
    } else if (target.kind === 'gallery') {
      if (!prior?.bells.complete || prior.sanctum || !trial.prepareSanctum(request.expectedRevision)) return null;
      record = { ...prior, sanctum: WIND_SANCTUM.gate };
    } else {
      const bells = target.kind === 'entry' ? (!prior && trial.prepareTrial() ? initialBells : null) :
        prior && trial.ring(prior.bells, target);
      if (!bells) return null;
      record = { site: WIND_RELIQUARY_SITE, gate: WIND_ENTRY.gate, bells };
    }
    return { claim: WIND_RELIQUARY_SITE + ':' + request.attemptId,
      state: JSON.stringify({ ...state, windReliquary: record }),
      outcome: JSON.stringify({ action: target.kind, ...record }) };
  }
  async function act(owner) {
    const target = observe();
    if (!target) return { ok: false, reason: 'wind-trial-target-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    const crossing = standingCrossing(JSON.parse(snapshot.state));
    if (!crossing) return { ok: false, reason: 'crossing-unavailable' };
    return owner.commit({ actorId, source, sourceRevision: crossing, expectedRevision: snapshot.revision,
      attemptId: String(snapshot.revision + 1), evidence: JSON.stringify(target) });
  }
  return Object.freeze({ handles: kind => kind === source, validate, plan, act });
}
