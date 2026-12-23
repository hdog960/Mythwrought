import { createHash } from 'node:crypto';

const roles = new Set(['map-discovery', 'staffed-ledger', 'staffed-court', 'staffed-workday']);
const ref = /^[a-f0-9]{64}$/;
const gitBlob = /^[a-f0-9]{40}$/;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const point = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const same = (left, right) => point(left) && point(right) && left.every((value, axis) => value === right[axis]);
const sameCell = (left, right) => point(left) && same(left.map(Math.floor), right);
const refuse = reason => ({ ok: false, reason });
const matchSource = (contract, source) => source?.canonicalId === contract.canonicalId &&
  source.version === contract.version && source.sourcePath === contract.sourcePath &&
  source.sourceBlob === contract.sourceBlob && same(source.dimensions, contract.dimensions);
function sameSite(a, b) {
  const match = /^civ:surface-v1:(-?\d+):-?\d+:-?\d+$/.exec(a?.site);
  return Boolean(match && Number(match[1]) === a.seed && a.seed === (a.seed | 0) &&
    /^mythwrought-world-ascension-v\d+$/.test(a.generator) && a.site === b?.site &&
    a.seed === b.seed && a.generator === b.generator);
}

function samePlot(left, right) {
  return Boolean(left && right && left.canonicalId === right.canonicalId && left.sourceVersion === right.sourceVersion &&
    left.turns === right.turns && same(left.origin, right.origin));
}

function dependencyFingerprint(expected, readDependency) {
  const entries = Object.entries(expected ?? {}).sort(([a], [b]) => a.localeCompare(b, 'en'));
  if (!entries.length || typeof readDependency !== 'function') return null;
  for (const [file, digest] of entries) {
    if (!ref.test(digest)) return null;
    const bytes = readDependency(file);
    if (!(bytes instanceof Uint8Array) || sha(bytes) !== digest) return null;
  }
  return hash(entries);
}

/** Project one verified Builder source contract through the existing placement transform. */
export function projectAuthoredRole(contract, source, plot, transform) {
  if (!roles.has(contract?.role) || !ref.test(contract.version) || !gitBlob.test(contract.sourceBlob) ||
      !matchSource(contract, source) || plot?.canonicalId !== source.canonicalId ||
      plot.sourceVersion !== source.version || !contract.turns?.includes(plot.turns) ||
      !point(plot.origin) || !plot.origin.every(Number.isSafeInteger) || typeof transform !== 'function')
    return refuse('source-or-pose');
  const dimensions = source.dimensions;
  const anchors = Object.entries(contract.anchors ?? {});
  if (!anchors.length || anchors.some(([, at]) => !point(at) ||
      at.some((cell, axis) => cell < 0 || cell >= dimensions[axis]))) return refuse('authored-anchor');
  const at = transform({ extents: { x: dimensions[0], z: dimensions[2] } }, plot);
  const worldAnchors = Object.fromEntries(anchors.map(([name, local]) => [
    name, at(local, local.every(Number.isInteger) ? 1 : 0),
  ]));
  const fingerprint = hash({
    role: contract.role, id: source.canonicalId, version: source.version, path: source.sourcePath,
    blob: source.sourceBlob, dimensions, anchors: anchors.toSorted(([a], [b]) => a.localeCompare(b, 'en')),
    turns: contract.turns, fixtures: contract.fixtures ?? [], stock: contract.stock ?? null,
  });
  return { ok: true, anchors: worldAnchors, fingerprint };
}

function exactCommerceAction(delta, stock, binding, plot) {
  const row = delta.receipt;
  const request = row?.request;
  if (row?.revision !== delta.revision || row.claim !== request?.attemptId ||
      request?.source !== 'civ:commerce:action' || request.expectedRevision !== row.revision - 1)
    return false;
  try {
    const accepted = JSON.parse(row.outcome);
    const evidence = JSON.parse(request.evidence);
    const { scope } = binding;
    return accepted.kind === 'adventure-trade' && accepted.side === 'buy' && evidence.side === 'buy' &&
      accepted.merchantId === plot.canonicalId && evidence.merchantId === plot.canonicalId &&
      accepted.itemId === delta.itemId && evidence.itemId === delta.itemId &&
      accepted.currencyRef === delta.currency && evidence.expectedCurrencyRef === delta.currency &&
      accepted.quantity === delta.quantity && evidence.quantity === delta.quantity &&
      accepted.totalUnits === delta.totalUnits && evidence.expectedTotalUnits === delta.totalUnits &&
      evidence.expectedStockPolicyRevision === stock.policy && evidence.expectedCatalogRevision === stock.catalog &&
      evidence.expectedValuationRevision === stock.valuation && evidence.expectedAggregateRevision === request.expectedRevision &&
      evidence.attemptId === row.claim && evidence.scope?.actorId === request.actorId &&
      evidence.scope.profileId === scope.generator && evidence.scope.generation === 'combined-civ-placement-v1' &&
      evidence.scope.worldId === 'world:' + scope.seed + ':' + scope.site;
  } catch {
    return false;
  }
}

function validDelta(delta, stock, binding, plot) {
  if (!stock || delta?.itemId !== stock.itemId || delta.currency !== stock.currency || delta.policy !== stock.policy ||
      !Number.isSafeInteger(delta.quantity) || delta.quantity <= 0 ||
      !Number.isSafeInteger(delta.totalUnits) || delta.totalUnits <= 0 ||
      !Number.isSafeInteger(delta.revision) || delta.revision < 1 ||
      ![delta.before, delta.after].every(row => row &&
        ['wallet', 'funds', 'stock', 'inventory'].every(key => Number.isSafeInteger(row[key]) && row[key] >= 0)))
    return false;
  if (!exactCommerceAction(delta, stock, binding, plot)) return false;
  const { before, after, quantity, totalUnits } = delta;
  return before.wallet - after.wallet === totalUnits && after.funds - before.funds === totalUnits &&
    before.stock - after.stock === quantity && after.inventory - before.inventory === quantity;
}

function observedStation(binding, observation, anchors) {
  return observation?.workerId === binding.workerId && observation.grounded === true &&
    observation.registrationRevision === binding.registrationRevision &&
    observation.placementRevision === binding.placementRevision &&
    observation.intent === binding.intent && sameCell(observation.station, anchors.staff);
}

function observedLedgerCommit(binding, proof, anchors, stock, plot) {
  const ledger = proof.live.ledger;
  return ledger?.workerId === binding.workerId && ledger.grounded === true &&
    sameCell(ledger.publicStation, anchors.public) && Number.isSafeInteger(ledger.nativeRouteWaypoints) &&
    ledger.nativeRouteWaypoints > 1 && ledger.placementRevision === binding.placementRevision &&
    validDelta(proof.delta, stock, binding, plot);
}

function validMarker(marker, binding, anchor) {
  return Boolean(marker && marker.id === binding.markerId && sameCell(marker.point, anchor));
}

/**
 * Read only exact source-bound, normalized readbacks from real owners.
 * Contracts and receipt pins must come from the authenticated receiving authority.
 * This verifier never writes, admits a building, or creates a gameplay role.
 */
export function verifyAuthoredRole({ contract, source, plot, transform, binding, readDependency,
  proof, capability = 'role' }) {
  const projected = projectAuthoredRole(contract, source, plot, transform);
  if (!projected.ok) return projected;
  const workerRequired = contract.role !== 'map-discovery';
  const markerRequired = contract.role === 'map-discovery' || contract.role === 'staffed-court';
  if (!binding || !sameSite(binding.scope, proof?.scope) || !samePlot(binding.plot, plot) ||
      !samePlot(proof.plot, plot) || !proof.receipts || !binding.receipts)
    return refuse('signed-scope');
  const receiptNames = Object.keys(binding.receipts).sort();
  if (!receiptNames.includes('placement') || !receiptNames.includes('paving') ||
      receiptNames.length !== Object.keys(proof.receipts).length ||
      receiptNames.some(name => !ref.test(binding.receipts[name]) || proof.receipts[name] !== binding.receipts[name]))
    return refuse('signed-receipts');
  const dependencies = dependencyFingerprint(contract.dependencies, readDependency);
  if (!dependencies) return refuse('changed-dependency');
  if (workerRequired && (!binding.workerId || !binding.intent || !ref.test(binding.routeSha256) ||
      proof.nativeRouteSha256 !== binding.routeSha256 || !Number.isSafeInteger(binding.registrationRevision) ||
      !Number.isSafeInteger(binding.placementRevision))) return refuse('no-authored-site-worker-route');
  if (!proof.live || !proof.saved || !proof.cold || proof.coldOrigin !== 'ECONNREFUSED' ||
      !Number.isFinite(proof.saved.timeOrigin) || !Number.isFinite(proof.cold.timeOrigin) ||
      proof.saved.timeOrigin === proof.cold.timeOrigin || proof.saved.settings !== true ||
      !ref.test(proof.saved.digest) || proof.saved.digest !== proof.cold.digest)
    return refuse('save-recovery');
  if (markerRequired && (!binding.markerId || proof.live.grounded !== true ||
      (contract.role === 'map-discovery' ? proof.before?.marker !== null :
        !validMarker(proof.before?.marker, binding, projected.anchors.public)) ||
      ![proof.live, proof.saved, proof.cold].every(row => validMarker(row.marker, binding, projected.anchors.public))))
    return refuse('grounded-marker');
  if (workerRequired) {
    // The original trade owner revalidates staffing when it commits a purchase.
    const direct = observedStation(binding, proof.live.staff, projected.anchors);
    const committedLedger = contract.role === 'staffed-ledger' &&
      observedLedgerCommit(binding, proof, projected.anchors, contract.stock, plot);
    if ((!direct && !committedLedger) || proof.cold.workerId !== binding.workerId)
      return refuse('staffed-station');
  }
  if (contract.role === 'staffed-workday' && (!binding.returnIntent ||
      !observedStation({ ...binding, intent: binding.returnIntent }, proof.live.returned,
        { staff: projected.anchors.return }))) return refuse('grounded-return');
  if (capability !== 'role') {
    if (!contract.stock || capability !== 'trade') return refuse('missing-production-policy');
    if (!validDelta(proof.delta, contract.stock, binding, plot)) return refuse('stock-delta');
  }
  return { ok: true, role: contract.role, capability, source: source.version, scope: binding.scope,
    anchors: projected.anchors, dependencies, ...(workerRequired && { routeSha256: binding.routeSha256 }),
    sourceFingerprint: projected.fingerprint,
    receiptFingerprint: hash(receiptNames.map(name => [name, proof.receipts[name]])) };
}
