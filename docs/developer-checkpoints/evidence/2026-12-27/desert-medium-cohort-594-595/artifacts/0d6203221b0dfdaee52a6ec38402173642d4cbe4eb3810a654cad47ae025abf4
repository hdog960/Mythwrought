import { frontierAchievements } from './frontier-achievements.mjs';

export const frontierGatheringGeneration = 'frontier-survival-v1';
export const weatheredSeams = frontierAchievements.find(({ id }) => id === 'veilreach:achievement:weathered-seams');

export function gatheringReference(definition, field, rows) {
  if (!Array.isArray(rows)) return null;
  const recovered = definition.requires.map(({ source }) => rows.find(row => row?.resourceId === source));
  for (const [index, row] of recovered.entries()) {
    if (!Number.isSafeInteger(row?.revision) || row.revision < 1 || typeof row.claim !== 'string') return null;
    if (definition.requires[index].kind === 'artifice-crafted') {
      if (!/^craft:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(row.claim) ||
          recovered.slice(index + 1).some(later => !(later?.revision > row.revision))) return null;
      continue;
    }
    const prefix = row.resourceId.replace(/^veilreach:(?:flora|resource):/, '') + ':';
    if (!row.claim.startsWith(prefix) || !/^-?[0-9]+:-?[0-9]+:-?[0-9]+:1$/.test(row.claim.slice(prefix.length))) return null;
  }
  if (new Set(recovered.map(row => row.revision)).size !== recovered.length) return null;
  const selected = recovered.map(({ resourceId, revision, claim }) => ({ resourceId, revision, claim }));
  return { sourceGeneration: frontierGatheringGeneration, [field]: selected,
    requirements: selected.map(row => frontierGatheringGeneration + ':' + row.revision) };
}

export const gatheringSourceRevision = (reference, rows) =>
  reference.sourceGeneration + ':' + rows.map(({ revision }) => revision).join('.');
