import {columnCoordinate} from './columns.mjs';

export const textId = value => typeof value === 'string' && value.length > 0 &&
  value.length <= 256 && !/[\u0000-\u001f]/u.test(value);
export const tick = value => Number.isSafeInteger(value) && value >= 0;

export function assertPoseCoordinates(x, y, z, yaw, pitch) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) ||
      !Number.isFinite(yaw) || !Number.isFinite(pitch)) throw new Error('Invalid recorded pose');
  const columnX = Math.floor(x), columnZ = Math.floor(z);
  if (!columnCoordinate(columnX - 1) || !columnCoordinate(columnX + 1) ||
      !columnCoordinate(columnZ - 1) || !columnCoordinate(columnZ + 1)) throw new Error('Invalid recorded pose');
}

export function pose(value) {
  const {x, y, z, yaw, pitch} = value ?? {};
  assertPoseCoordinates(x, y, z, yaw, pitch);
  return Object.freeze({x, y, z, yaw, pitch});
}

export function immutableJSON(value, depth = 0) {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
  if (Number.isFinite(value)) return Object.is(value, -0) ? 0 : value;
  if (!value || typeof value !== 'object' || depth >= 32) throw new Error('Invalid outcome payload');
  if (Array.isArray(value)) {
    const copy = [];
    for (const entry of value) copy.push(immutableJSON(entry, depth + 1));
    return Object.freeze(copy);
  }
  if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)
    throw new Error('Outcome payload requires ordinary JSON data');
  return Object.freeze(Object.fromEntries(Object.keys(value).sort().map(key =>
    [key, immutableJSON(value[key], depth + 1)])));
}

const DOMAINS = new Set(['gather', 'construct', 'destroy', 'farm', 'craft', 'storage',
  'combat', 'boss', 'magic', 'civilization', 'explore', 'quest', 'equip', 'survival']);
const QUEST_STATES = new Set(['active', 'ready', 'completed']);
export const frontierAchievementSource = 'adventure:achievement:claim';
export const frontierAchievementLedger = 'gi2:adventure:frontier-achievements';
export const frontierAchievementOperation = 'frontier-quest-achievement';

function slotChanges(value) {
  if (!Array.isArray(value)) throw new Error('Invalid recorded slots');
  const seen = new Set();
  return Object.freeze(value.map(pair => {
    if (!Array.isArray(pair) || pair.length !== 2 || !textId(pair[0]) || seen.has(pair[0]))
      throw new Error('Invalid recorded slot');
    seen.add(pair[0]);
    return Object.freeze([pair[0], immutableJSON(pair[1])]);
  }));
}

export function receipt(value) {
  if (!value || !DOMAINS.has(value.domain) || !textId(value.operation) ||
      (value.boss !== undefined && (value.domain !== 'boss' || !textId(value.boss))) ||
      (value.success !== undefined && (value.boss === undefined || typeof value.success !== 'boolean')))
    throw new Error('Invalid canonical action receipt');
  if (value.domain === 'quest' && value.operation === 'quest-progress' &&
      (!textId(value.outcome?.questId) || !QUEST_STATES.has(value.outcome.progress?.status) ||
       !tick(value.outcome.progress.stage) || !value.provenance))
    throw new Error('Invalid canonical quest progress');
  if (value.operation === frontierAchievementOperation &&
      (value.domain !== 'quest' || !textId(value.outcome?.achievementId) ||
       value.provenance?.ledger !== frontierAchievementLedger))
    throw new Error('Invalid canonical Frontier achievement');
  if (value.provenance !== undefined && (!textId(value.provenance?.ledger) ||
      !tick(value.provenance.revision) || value.provenance.revision === 0 ||
      !['actor','source','sourceRevision','attempt','claim'].every(key => textId(value.provenance[key]))))
    throw new Error('Invalid canonical receipt provenance');
  return Object.freeze({
    domain: value.domain,
    operation: value.operation,
    inventory: slotChanges(value.inventory ?? []),
    equipment: slotChanges(value.equipment ?? []),
    outcome: immutableJSON(value.outcome ?? null),
    ...(value.provenance === undefined ? {} : {provenance: immutableJSON(value.provenance)}),
    ...(value.boss === undefined ? {} : {boss: value.boss, success: value.success ?? false})
  });
}

export function event(value) {
  if (!tick(value?.at)) throw new Error('Invalid timestamp');
  const {at, kind} = value;
  switch (kind) {
    case 'move': return Object.freeze({at, kind, pose: pose(value.pose)});
    case 'arrive':
      if (!textId(value.dimension)) throw new Error('Invalid dimension');
      return Object.freeze({at, kind, dimension: value.dimension, pose: pose(value.pose)});
    case 'action': return Object.freeze({at, kind, receipt: receipt(value.receipt)});
    case 'death':
      if (!textId(value.cause)) throw new Error('Invalid death cause');
      return Object.freeze({at, kind, cause: value.cause});
    default: throw new Error('Unknown recorded event');
  }
}
