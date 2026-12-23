import assert from 'node:assert/strict';

const tuple = at => Array.isArray(at) && at.length === 3 && at.every(Number.isSafeInteger);
const sha = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const location = (p,q) => p.turns === q.turns && same(p.origin,q.origin);
const bounds = row => tuple(row.bounds?.min) && tuple(row.bounds?.max) &&
  row.bounds.min.every((low,i) => low < row.bounds.max[i]);
function roster(plots) {
  if (!Array.isArray(plots) || !plots.length) return null;
  const rows = new Map();
  for (const p of plots) {
    if (typeof p?.canonicalId !== 'string' || !p.canonicalId ||
        !tuple(p.origin) || !Number.isSafeInteger(p.turns) || p.turns < 0 || p.turns > 3 ||
        rows.has(p.canonicalId)) return null;
    rows.set(p.canonicalId,p);
  }
  return rows;
}

/** The decoded placement/paving records own exact source and pose. Older
 * road-attempt reports omit sourceVersion and bounds are not in stage plots:
 * corroborate their named geometry against the selected exact native draft.
 * This only selects existing approach rows; the stock walker still tests them. */
export function bindTownJourneyRoster(stagedPlots, draftPlots, roadAttempts) {
  const staged = roster(stagedPlots), draft = roster(draftPlots);
  assert.ok(staged && draft && staged.size === draft.size && [...staged].every(([id,p]) => {
    const q = draft.get(id);
    return q && sha(p.sourceVersion) && p.sourceVersion === q.sourceVersion && location(p,q) &&
      bounds(q) && Array.isArray(q.entrances) && q.entrances.length > 0 &&
      q.entrances.every(e => tuple(e?.at) && ['east','west','north','south'].includes(e.facing));
  }), 'Town native draft does not match the authenticated staged plot roster');

  const matches = [];
  for (const attempt of Array.isArray(roadAttempts) ? roadAttempts : []) {
    if (attempt?.complete !== true) continue;
    const rows = roster(attempt.plots);
    if (!rows || rows.size !== draft.size || ![...rows].every(([id,p]) => {
      const q = draft.get(id);
      return q && location(p,q) && (!Object.hasOwn(p,'sourceVersion') || p.sourceVersion === q.sourceVersion) &&
        bounds(p) && same(p.bounds.min,q.bounds.min) && same(p.bounds.max,q.bounds.max) &&
        Array.isArray(p.approaches) && p.approaches.length === q.entrances.length &&
        p.approaches.every(lane => Array.isArray(lane) && lane.length > 0 && lane.every(tuple));
    })) continue;
    matches.push(rows);
  }
  assert.equal(matches.length, 1, 'Expected exactly one complete Town destination layout matching the staged roster');
  return matches[0];
}
