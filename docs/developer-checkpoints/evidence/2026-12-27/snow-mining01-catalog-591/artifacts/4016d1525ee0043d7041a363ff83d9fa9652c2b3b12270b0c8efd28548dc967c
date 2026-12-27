export const WALKWAY_COLLAPSE_SOURCE = 'dungeon:walkway:collapse';
export const WALKWAY_COLLAPSE_KIND = 'dungeon-walkway-collapsed';
export const MIMIC_BRIDGE_COLLAPSE_KIND = 'dungeon-mimic-bridge-collapsed';

export function readCommittedWalkwayCollapses({ dungeonId, layoutDigest, walkways, collapsed, receipts, actorId, isMimicBridge }) {
  const specs = new Map(walkways.map(spec => [spec.id, spec]));
  const collapsedIds = new Set(collapsed);
  const verified = new Map();
  try {
    for (const entry of receipts) {
      const request = entry.request;
      if (request.source !== WALKWAY_COLLAPSE_SOURCE) continue;
      const spec = specs.get(request.attemptId);
      if (!spec || !collapsedIds.has(spec.id) || verified.has(spec.id) || request.actorId !== actorId ||
          request.sourceRevision !== layoutDigest || entry.claim !== dungeonId + '/' + layoutDigest + '/' + spec.id ||
          !Number.isSafeInteger(entry.revision) || entry.revision !== request.expectedRevision + 1) return null;
      const { proposalId, tick } = JSON.parse(request.evidence);
      const { kind } = JSON.parse(entry.outcome);
      const mimic = kind === MIMIC_BRIDGE_COLLAPSE_KIND && isMimicBridge?.(spec.id) === true;
      const prefix = `${dungeonId}/${spec.id}:`;
      const serial = Number(proposalId.slice(prefix.length));
      if (!Number.isSafeInteger(serial) || serial < 1 || proposalId !== prefix + serial ||
          !Number.isSafeInteger(tick) || tick < 45 || request.evidence !== JSON.stringify({
            id: spec.id, proposalId, revision: layoutDigest, tick, remove: spec.deck,
          }) || (!mimic && kind !== WALKWAY_COLLAPSE_KIND) || entry.outcome !== JSON.stringify({ kind, walkwayId: spec.id,
            proposalId, cells: spec.deck, layoutDigest })) return null;
      verified.set(spec.id, { id: spec.id, proposalId, status: 'committed', receiptId: 'gi2:' + entry.revision, serial, tick, mimic });
    }
  } catch { return null; }
  return verified.size === collapsedIds.size ? verified : null;
}
