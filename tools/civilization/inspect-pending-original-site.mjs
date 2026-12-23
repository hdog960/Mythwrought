import { createHash } from 'node:crypto';
import { allowsNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import {
  inspectSettlementCatalogCapacity, isSettlementSizeEligible, openSettlementCatalogOffer,
  originalSettlementBuildingCount, representedSettlementFunctions,
} from '../../src/civilization/settlement-catalog-offer.mjs';

const sha256 = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const digest = /^[a-f0-9]{64}$/;
const facings = ['north', 'east', 'south', 'west'];
const refuse = (state, details = {}) => ({ ok: false, state, ...details });

/** Developer metadata screen. The reviewing host supplies independent pins for
 * the authenticated stock descriptor and exact pending metadata, plus a live
 * check for that selection. The result carries no terrain or write capability. */
export function inspectPendingOriginalSite({
  site, generator, candidate, pins, catalog, residentCapacity, isCurrent, candidatesPerPlot = 16,
} = {}) {
  if (typeof isCurrent !== 'function' || isCurrent() !== true) return refuse('stale-input');
  if (!site || typeof generator !== 'string' || !digest.test(pins?.siteSha256 ?? '') ||
      sha256({ generator, site }) !== pins.siteSha256) return refuse('unverified-stock-descriptor');
  if (!candidate || !digest.test(pins?.candidateSha256 ?? '') || sha256(candidate) !== pins.candidateSha256)
    return refuse('unverified-pending-original');
  const { canonicalId, sourceVersion, category, biome, size, settlements, placement } = candidate;
  const { classification } = site;
  const count = originalSettlementBuildingCount(site);
  const registered = catalog?.get?.(canonicalId);
  if (!registered || registered.category !== category || registered.biome !== biome || registered.size !== size ||
      !digest.test(sourceVersion ?? '') || placement?.canonicalId !== canonicalId || placement.sourceVersion !== sourceVersion)
    return refuse('unmatched-original-metadata');
  if (registered.sourceVersion || registered.placement) return refuse('existing-production-source');
  if (count === undefined || biome !== site.biome || !settlements?.includes(classification) ||
      !isSettlementSizeEligible(classification, size)) return refuse('incompatible-biome-class-or-size');
  const [width, height, depth] = placement.dimensions ?? [];
  if (!placement.entrances?.some(({ at, facing, road }) => road === true && facings.includes(facing) &&
      at?.length === 3 && at.every((value, index) => Number.isSafeInteger(value) && value >= 0 &&
        value < [width, height, depth][index]))) return refuse('missing-authored-road-entrance');
  if (typeof catalog.query !== 'function' || typeof residentCapacity !== 'function' ||
      !Number.isSafeInteger(candidatesPerPlot) || candidatesPerPlot < 1)
    return refuse('invalid-metadata-screen-options');

  const active = inspectSettlementCatalogCapacity({
    catalog, biome, classification, residentCapacity, allowsNewAlphaBuilding,
  });
  if (active.missingRoles.length)
    return refuse('insufficient-settlement-functions', { missing: active.missingRoles });
  const beds = active.byCount.find(row => row.count === count).possibleBeds;
  if (beds < active.minimumResidents)
    return refuse('insufficient-settlement-housing', { beds, minimumResidents: active.minimumResidents });

  const overlay = {
    get: id => id === canonicalId ? candidate : catalog.get(id),
    query: options => options.biome === biome && options.settlement === classification
      ? [...catalog.query(options).filter(entry => entry.canonicalId !== canonicalId), candidate] : catalog.query(options),
    planPlacement() { throw new Error('Pending-site metadata cannot plan placement'); },
  };
  const offer = openSettlementCatalogOffer({
    catalog: overlay, site, requireFunctionalComposition: true, preserveBuildingCount: true,
    residentCapacity: entry => entry === candidate ? 0 : residentCapacity(entry),
    isGeographicallyEligible: entry => entry === candidate || allowsNewAlphaBuilding(entry),
  });
  if (!offer.ok) return offer;

  const representedByPending = representedSettlementFunctions(classification, [category]);
  const selected = [], slots = [];
  let pendingSlot;
  for (let slot = 0; slot < offer.count; slot++) {
    const choices = offer.candidates(slot, selected, candidatesPerPlot);
    const entry = choices.includes(candidate) ? candidate : choices[0];
    const requiredRole = offer.missingFunctions(selected)[0] ?? null;
    let pendingState = 'not-in-stock-offer';
    if (entry === candidate) pendingState = 'selected';
    else if (selected.includes(canonicalId)) pendingState = 'already-selected';
    else if (requiredRole && !representedByPending.includes(requiredRole)) pendingState = 'required-role-takes-slot';
    else if (offer.candidates(slot, selected).includes(candidate)) pendingState = 'outside-stock-offer-limit';
    slots.push({ slot, requiredRole, pendingState, selected: entry?.canonicalId ?? null });
    if (!entry) return refuse('incomplete-prioritized-roster', { slots });
    if (entry === candidate) pendingSlot = slot;
    selected.push(entry.canonicalId);
  }

  if (isCurrent() !== true) return refuse('stale-input');
  if (pendingSlot === undefined) return refuse('pending-not-offered-in-prioritized-roster', { slots });
  const approvedSelection = selected.filter(id => id !== canonicalId);
  const missing = offer.missingFunctions(approvedSelection);
  const selectedBeds = offer.placedHousing(approvedSelection);
  if (missing.length) return refuse('pending-would-replace-mandatory-approved-function', { missing, slots });
  if (selectedBeds < offer.minimumResidents)
    return refuse('insufficient-selected-approved-housing', { beds: selectedBeds, minimumResidents: offer.minimumResidents, slots });

  return {
    ok: true, state: 'metadata-eligible', site: site.id, canonicalId, sourceVersion, pendingSlot, slots,
    beds: selectedBeds, minimumResidents: offer.minimumResidents, pendingResidentCredit: 0,
  };
}
