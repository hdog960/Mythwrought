import { createHash, randomUUID } from 'node:crypto';
import { closeSync, fsyncSync, linkSync, openSync, unlinkSync, writeFileSync } from 'node:fs';

const maxBytes = 1_048_576;
const sha = value => createHash('sha256').update(value).digest('hex');

// NTFS and other hard-link-capable filesystems: close and flush a private
// same-directory file, then link to the destination, atomically and no-clobber.
export function publishExclusive(path, text) {
  const temporary = path + '.' + randomUUID() + '.tmp';
  const fd = openSync(temporary, 'wx');
  try {
    try {
      writeFileSync(fd, text);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    linkSync(temporary, path);
  } finally {
    unlinkSync(temporary);
  }
}
function observed({ scope, beforeSha256, catalog, proposal }) {
  if (!Array.isArray(proposal.plots) || !proposal.plots.length || !Array.isArray(proposal.links) ||
      proposal.site.classification !== 'town') throw Error('Expected an observed connected Town proposal');
  return { kind: 'connected-planned-draft', version: 1, scope, beforeSha256, catalog,
    plots: proposal.plots.map(({ entry, candidate }) => ({
      canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion,
      plan: candidate.plan, approaches: candidate.approaches,
      ...(candidate.entranceCuts !== undefined && { entranceCuts: candidate.entranceCuts }),
      ...(candidate.footprintCuts !== undefined && { footprintCuts: candidate.footprintCuts }),
      ...(candidate.footingFills !== undefined && { footingFills: candidate.footingFills }),
      ...(candidate.approachFill !== undefined && { approachFill: candidate.approachFill }),
      ...(candidate.footprintBounds !== undefined && { footprintBounds: candidate.footprintBounds }),
      ...(candidate.footprintVegetation !== undefined && { footprintVegetation: candidate.footprintVegetation }),
      ...(candidate.totalFoundationCells !== undefined && { totalFoundationCells: candidate.totalFoundationCells }),
      ...(candidate.footingBudget !== undefined && { footingBudget: candidate.footingBudget }),
    })), links: proposal.links };
}

export function createConnectedTownDraftCapture(path, { write = publishExclusive, now = () => performance.now(),
  onError = error => console.error('Connected Town draft diagnostic:', error.message) } = {}) {
  if (path === undefined) return;
  let attempted = false, waiting;
  const writeBounded = (destination, bytes) => {
    if (Buffer.byteLength(bytes) > maxBytes) throw Error('Connected Town diagnostic exceeds 1 MiB');
    write(destination, bytes);
  };
  const report = error => { try { onError(error); } catch { /* diagnostic only */ } };
  return Object.freeze({
    begin(read) {
      if (attempted) return;
      attempted = true;
      try {
        const bytes = JSON.stringify(observed(read()));
        writeBounded(path, bytes);
        waiting = Object.freeze({ hash: sha(bytes), start: now() });
        return waiting;
      } catch (error) { report(error); }
    },
    refuse(token, result) {
      if (!waiting || token !== waiting) return;
      waiting = undefined;
      try {
        const verifyLayoutElapsedMs = Math.round(now() - token.start);
        writeBounded(path + '.refusal.json', JSON.stringify({ kind: 'connected-planned-draft-refusal', version: 1,
          proposalSha256: token.hash, verifyLayoutElapsedMs, state: result.state,
          reason: result.reason, sectionKey: result.sectionKey, missing: result.missing, beds: result.beds }));
      } catch (error) { report(error); }
    },
  });
}
