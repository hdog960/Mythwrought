import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';

const membership = new Map(alphaBuildingScope.originals.map(([id, version, disposition]) => [id, { version, disposition }]));

export function alphaBuildingDisposition(canonicalId, sourceVersion) {
  const original = membership.get(canonicalId);
  return original && original.version === sourceVersion ? original.disposition : undefined;
}

export function allowsNewAlphaBuilding({ canonicalId, sourceVersion }) {
  return alphaBuildingDisposition(canonicalId, sourceVersion) === 'alpha';
}

export function requireNewAlphaBuilding(entry) {
  if (!allowsNewAlphaBuilding(entry)) throw Error('Original is outside the exact web Alpha scope: ' + entry.canonicalId);
}
