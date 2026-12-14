import {receipt, textId, tick} from './receipts.mjs';

// GI2 exposes accepted receipt rows. The owner maps actual committed bytes
// to temporal inventory/equipment and world effects; the bridge has no
// dependency on GI2 internals, catalogs, or a live planner.
export function canonicalOutcome(row, map, provenance) {
  if (!tick(row?.revision) || row.revision === 0 || !textId(row.request?.actorId) ||
      !textId(row.request?.source) || !textId(row.request?.sourceRevision) ||
      !textId(row.request?.attemptId) || !textId(row.claim) || typeof row.outcome !== 'string' ||
      row.request.expectedRevision !== row.revision-1 || typeof map !== 'function')
    throw new Error('Invalid canonical gameplay receipt');
  const accepted = JSON.parse(row.outcome);
  const projected = map(accepted, row);
  return receipt({...projected, provenance: {...provenance,
    revision:row.revision, actor:row.request.actorId, source:row.request.source,
    sourceRevision:row.request.sourceRevision, attempt:row.request.attemptId, claim:row.claim}});
}

// Use this with an existing GI2 writer for the *current* life. The provided
// durable intent is responsible for cross-store crash recovery. A disposable
// demo can instead supply an in-memory intent.
export function bindCanonicalOwner({session, owner, ledger, map, intent}) {
  if (!textId(ledger) || typeof map !== 'function' || typeof session?.transactOwner !== 'function' ||
      typeof owner?.commit !== 'function' || typeof owner?.recover !== 'function' ||
      typeof intent?.stage !== 'function')
    throw new Error('Canonical temporal transaction ports are incomplete');

  return Object.freeze({
    async commit(at, input) {
      const request = Object.freeze({...input});
      if (!tick(request.expectedRevision) || !['actorId','source','sourceRevision','attemptId'].every(key => textId(request[key])) ||
          typeof request.evidence !== 'string') throw new Error('Invalid canonical transaction request');
      let result;
      const recorded = await session.transactOwner(at, async () => {
        if (request.expectedRevision > session.canonicalRevision(ledger))
          throw new Error('Recover missing accepted receipts before attempting a new transaction');
        const durable = Object.freeze({ledger, at, lifetime:session.player.id, request});
        await intent.stage(durable);
        try { result = await owner.commit(durable.request); }
        catch (failure) {
          result = await owner.recover(durable.request);
          if (!result?.ok && result?.reason !== 'not-committed') throw failure;
        }
        if (!result || typeof result.ok !== 'boolean') throw new Error('Malformed canonical transaction result');
        if (!result.ok) return null;
        const {receipt: row} = result;
        if (!['actorId','source','sourceRevision','attemptId','expectedRevision','evidence'].every(
          key => row?.request?.[key] === request[key])) throw new Error('Recovered canonical attempt does not match');
        if (row.revision <= session.canonicalRevision(ledger)) {
          if (result.replayed !== true) throw new Error('Unexpected previously committed revision');
          return null;
        }
        return canonicalOutcome(row, (outcome, receipt) => map(outcome, receipt, result.ownerState), {ledger});
      });
      return {result, recorded};
    }
  });
}
