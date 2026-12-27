import { settlementStageDigest } from './combined-settlement-region.mjs';
import { openStandaloneStableShelter } from './icetrail-animal-shelter.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';

// Reusable, inert path for an authored two-pen stable shelter placed outside its legacy single-site binding.
// It grants nothing by itself: a shelter opens only for an authority record whose exact canonical digest is in the
// owner's sealed grant list, and that list ships EMPTY. No role, resident, inventory or commerce authority follows from
// a shelter; production/candidate admission packets (same transport ABI, possibly pending review) are never authority.
export const SEALED_STABLE_SHELTER_SCHEMA = 'mythwrought.sealed-stable-shelter.v1';
export const SEALED_STABLE_SHELTER_GRANTS = Object.freeze([]);

const digest = /^[0-9a-f]{64}$/;
const authorityKeys = ['schema', 'kind', 'canonicalId', 'sourceVersion', 'classification', 'placementContractSha256',
  'scope', 'origin', 'turns', 'placementSha256', 'pavedStageSha256', 'shelter'].sort().join(',');
// Seed 19 Ochreshade keeps its own reviewed owner (reviewed-ochreshade-shelter.mjs); this path never overlaps it.
const legacyBindings = new Set(['civ:surface-v1:19:3:4|r1:stable:desert:medium:001']);

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object')
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  return JSON.stringify(value);
}

/** Canonical sealed digest of one authority record (sorted keys), as the granting owner pins it. */
export function sealedStableShelterDigest(authority) {
  return settlementStageDigest(canonical(authority));
}

function wellFormed(a) {
  if (!a || typeof a !== 'object' || Array.isArray(a) || Object.keys(a).sort().join(',') !== authorityKeys) return false;
  const { scope, origin, turns, shelter } = a;
  const pens = shelter?.columnsByPen;
  return a.schema === SEALED_STABLE_SHELTER_SCHEMA && a.kind === 'authored-two-pen-stable-shelter' &&
    typeof a.canonicalId === 'string' && a.canonicalId.startsWith('r1:stable:') &&
    [a.sourceVersion, a.placementContractSha256, a.placementSha256, a.pavedStageSha256].every(value => digest.test(value ?? '')) &&
    ['village', 'town', 'city'].includes(a.classification) &&
    scope && Object.keys(scope).sort().join(',') === 'generator,seed,site' && Number.isInteger(scope.seed) &&
    typeof scope.site === 'string' && typeof scope.generator === 'string' &&
    Array.isArray(origin) && origin.length === 3 && origin.every(Number.isSafeInteger) && [0, 1, 2, 3].includes(turns) &&
    shelter && Object.keys(shelter).sort().join(',') === 'columnsByPen,floor,label,roofAsset' &&
    typeof shelter.label === 'string' && shelter.label.length > 0 && Number.isSafeInteger(shelter.floor) &&
    typeof shelter.roofAsset === 'string' && Array.isArray(pens) && pens.length === 2 &&
    pens.every(pen => Array.isArray(pen) && pen.length > 0 && pen.every(column => Array.isArray(column) && column.length >= 3));
}

/**
 * Open the shelter predicate for one exactly placed authored two-pen stable.
 * `location` is the ordinary owner's verified {scope, placementSha256, pavedStageSha256}; `plots` are read from that
 * same receipt; `contract` is the catalog owner's placement contract for the exact source. Returns null unless every
 * binding matches a granted record and the shared verifier finds the real floor, roof and both pens intact.
 */
export async function openSealedStableShelter({ world, location, plots, contract, authority, isCurrent,
  grants = SEALED_STABLE_SHELTER_GRANTS }) {
  if (typeof isCurrent !== 'function' || !isCurrent() || !wellFormed(authority) || !Array.isArray(grants)) return null;
  const { scope } = authority;
  if (legacyBindings.has(scope.site + '|' + authority.canonicalId)) return null;
  if (location?.scope?.site !== scope.site || location.scope.seed !== scope.seed || location.scope.generator !== scope.generator ||
      world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator ||
      settlementClassForSite(scope.site) !== authority.classification ||
      location.placementSha256 !== authority.placementSha256 || location.pavedStageSha256 !== authority.pavedStageSha256 ||
      contract?.canonicalId !== authority.canonicalId || contract.sourceVersion !== authority.sourceVersion) return null;
  const matches = (plots ?? []).filter(plot => plot.canonicalId === authority.canonicalId);
  const [plot] = matches;
  if (matches.length !== 1 || plot.sourceVersion !== authority.sourceVersion || plot.turns !== authority.turns ||
      !plot.origin.every((value, axis) => value === authority.origin[axis])) return null;
  const [sealed, contractSha256] = await Promise.all([sealedStableShelterDigest(authority), settlementStageDigest(JSON.stringify(contract))]);
  if (!isCurrent() || contractSha256 !== authority.placementContractSha256 || !grants.includes(sealed)) return null;
  const { label, floor, roofAsset, columnsByPen } = authority.shelter;
  return openStandaloneStableShelter(world, plot, isCurrent, { canonicalId: authority.canonicalId,
    sourceVersion: authority.sourceVersion, turns: authority.turns, label, floor, roofAsset, columnsByPen,
    columns: columnsByPen.flat() });
}
