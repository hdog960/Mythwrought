import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';

const membership = new Map(alphaBuildingScope.originals.map(([id, version, disposition]) => [id, { version, disposition }]));

// The census and old saves retain their original versions. Only new intake
// uses the creator's exact fireplace omission (alpha-mirage-omit-fireplace).
const mirageId = 'r1:house:desert:small:005';
const priorMirage = 'c241a56b13f9a995423d39df3f484fc41c778fd68a9d87aeb46fb43dcd5807cb';
const revisedMirage = 'ae301f9a2fc7dbcf4aa3f299bb7533e9b22696be7064292c44da28569c94c784';

export function frozenAlphaBuildingDisposition(canonicalId, sourceVersion) {
  const original = membership.get(canonicalId);
  return original && original.version === sourceVersion ? original.disposition : undefined;
}

export function alphaBuildingDisposition(canonicalId, sourceVersion) {
  if (canonicalId !== mirageId) return frozenAlphaBuildingDisposition(canonicalId, sourceVersion);
  return sourceVersion === revisedMirage && frozenAlphaBuildingDisposition(mirageId, priorMirage) === 'alpha'
    ? 'alpha' : undefined;
}

export function allowsNewAlphaBuilding({ canonicalId, sourceVersion }) {
  return alphaBuildingDisposition(canonicalId, sourceVersion) === 'alpha';
}

export function requireNewAlphaBuilding(entry) {
  if (!allowsNewAlphaBuilding(entry)) throw Error('Original is outside the exact web Alpha scope: ' + entry.canonicalId);
}
