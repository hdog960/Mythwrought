import { createHash } from 'node:crypto';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';

const digest = /^[0-9a-f]{64}$/;
const gates = Object.freeze({
  structure: ['structure'],
  collision: ['structure', 'collision'],
  entrance: ['structure', 'collision', 'entrance'],
  footing: ['structure', 'collision', 'footing'],
  route: ['structure', 'collision', 'entrance', 'footing', 'route'],
  service: ['structure', 'collision', 'entrance', 'footing', 'route', 'service'],
  serialization: ['structure', 'collision', 'entrance', 'footing', 'route', 'service', 'serialization'],
  renderer: ['structure', 'renderer'],
  visual: ['structure', 'renderer', 'visual'],
});
const physical = Object.keys(gates).filter(gate => gate !== 'renderer' && gate !== 'visual');
const contextFields = ['runtime', 'platform', 'site'];
const installedGates = ['stockGameplay', 'settingsSave', 'offlineRecovery'];
const inputDigest = input => createHash('sha256').update(JSON.stringify([
  input.canonicalId, input.sourceVersion, input.builderSourceReceipt,
  ...contextFields.map(field => input.context[field]), ...Object.keys(gates).map(field => input.signatures[field]),
])).digest('hex');

function readPinned(bytes, expected) {
  if (!digest.test(expected ?? '') || createHash('sha256').update(bytes).digest('hex') !== expected)
    throw Error('The qualification evidence does not match its exact pin');
  return JSON.parse(bytes);
}

function verifiedInputs(input) {
  return input?.schema === 'mythwrought.alpha-qualification-inputs.v1' &&
    typeof input.canonicalId === 'string' && digest.test(input.sourceVersion ?? '') &&
    digest.test(input.builderSourceReceipt ?? '') && contextFields.every(field => digest.test(input.context?.[field] ?? '')) &&
    Object.keys(gates).every(field => digest.test(input.signatures?.[field] ?? ''));
}

/** Decide which verified evidence can transfer. This produces a check plan, not an admission. */
export function assessAlphaQualificationEvidence({ baselineBytes, baselineSha256, candidateBytes, candidateSha256, deltaBytes }) {
  const baseline = readPinned(baselineBytes, baselineSha256);
  const candidate = readPinned(candidateBytes, candidateSha256);
  if (!verifiedInputs(candidate) || baseline.schema !== 'mythwrought.alpha-qualification-baseline.v1' ||
      !verifiedInputs(baseline.inputs)) throw Error('Incomplete qualification input contract');
  requireNewAlphaBuilding(candidate);
  const original = baseline.inputs;
  const sameSource = original.canonicalId === candidate.canonicalId && original.sourceVersion === candidate.sourceVersion &&
    original.builderSourceReceipt === candidate.builderSourceReceipt;
  const delta = !sameSource && deltaBytes !== undefined ? readPinned(deltaBytes, candidate.deltaSha256) : null;
  const comparedVersions = delta?.schema === 'mythwrought.alpha-qualification-delta.v1' &&
    delta.fromInputsSha256 === inputDigest(original) && delta.toInputsSha256 === inputDigest(candidate);
  const sameContext = contextFields.every(field => original.context[field] === candidate.context[field]);
  const comparable = targets => (sameSource || comparedVersions) && sameContext &&
    targets.every(field => original.signatures[field] === candidate.signatures[field]);
  const decisions = Object.entries(gates).map(([gate, dependencies]) => [gate,
    baseline.passed?.[gate] === true && comparable(dependencies) && (sameSource || physical.includes(gate)) ? 'reuse' : 'fresh']);
  const allExact = sameSource && decisions.every(([, decision]) => decision === 'reuse');
  for (const gate of installedGates) decisions.push([gate, allExact && baseline.passed?.[gate] === true ? 'reuse' : 'fresh']);
  return { candidate: { canonicalId: candidate.canonicalId, sourceVersion: candidate.sourceVersion },
    baselineSha256, candidateSha256, decisions: Object.fromEntries(decisions) };
}
