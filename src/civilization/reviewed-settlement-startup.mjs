import { openM2World, planM2WorldChoice } from '../manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR,
  WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR, WORLD_ASCENSION_GENERATED_SPORE_GENERATOR,
  WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../environment-ground.mjs';
import { openReviewedBoundedSettlementCatalog } from './bounded-building-source.mjs';
import { reviewedBrassfanCatalog } from './brassfan-sites.mjs';
import { matchesReviewedSettlementDraft, prepareReviewedCombinedSettlementRegion } from './combined-settlement-region.mjs';
import { reviewedSettlementReservationKey, villagePlacementWitnessKey, withVillagePlacementOwner } from './placement-owner.mjs';
import { readVillagePlacementSave } from './placement-save-repair.mjs';
import { matchesVillagePlacementPlans, villagePlacementReceiptReference } from './placement-stage.mjs';
import { mountSettlementConstruction } from './settlement-materializer.mjs';
import { settlementClassAtRegion } from './site-discovery.mjs';
import { buildReviewedHearthOverlay } from './reviewed-hearth-overlay.mjs';
import { reviewedAuthoredReservationValue } from './reviewed-authored-source.mjs';
import { inspectCombinedVillagePlacement, readCombinedVillagePlacementReceipt, recoverCombinedVillagePlacement, recoverReviewedVillagePlacement } from './service-placement.mjs';

// The seed-180 archives are the exact reviewed v45 drafts, from the unchanged
// predecessor save at each site. Requalify these pairs after relevant terrain,
// material, survey or navigation changes.
const reviewedSettlements = new Map([
  [180, [
    { directory: 'seed180-snow', stageArchive: 'v397-snow.stage.json',
      read: () => import('../../assets/civilization/seed180-snow/review.mjs') },
    { directory: 'seed180-mountain', stageArchive: 'v401-mountain-after-snow.stage.json',
      read: () => import('../../assets/civilization/seed180-mountain/review.mjs') },
    { directory: 'seed180-larkhollow', stageArchive: 'v408-larkhollow-after-snow-mountain.stage.json',
      read: () => import('../../assets/civilization/seed180-larkhollow/review.mjs') },
    { directory: 'seed180-brookmere', stageArchive: 'v410-brookmere-after-larkhollow.stage.json',
      read: () => import('../../assets/civilization/seed180-brookmere/review.mjs') },
    { directory: 'seed180-duneflute', stageArchive: 'v412-duneflute-after-brookmere.stage.json',
      read: () => import('../../assets/civilization/seed180-duneflute/review.mjs') },
  ]],
  [42, [{ directory: 'seed42', read: () => import('../../assets/civilization/seed42/review.mjs') }]],
  [-88, [{ directory: 'negative88-temperate', read: () => import('../../assets/civilization/negative88-temperate/review.mjs') }]],
  [-743, [{ directory: 'negative743-woodland', read: () => import('../../assets/civilization/negative743-woodland/review.mjs') }]],
  [19, [{ directory: 'seed19-town', read: () => import('../../assets/civilization/seed19-town/review.mjs') }]],
]);
const generatedDesertVillage = [{ directory: 'seed27051-desert-village',
  read: () => import('../../assets/civilization/seed27051-desert-village/review.mjs') }];
const extendedVillages = [
  { directory: 'seed27070-desert-village', payloadDirectory: 'seed27051-desert-village',
    read: () => import('../../assets/civilization/seed27070-desert-village/review.mjs') },
  { directory: 'seed27070-snow', payloadDirectory: 'seed180-snow',
    read: () => import('../../assets/civilization/seed27070-snow/review.mjs') },
];
const sporeWorldVillage = [{ directory: 'seed27193-desert-village', payloadDirectory: 'seed27051-desert-village',
  read: () => import('../../assets/civilization/seed27193-desert-village/review.mjs') }];
const rootMazeWorldVillages = [
  { directory: 'seed27193-v52-desert-village', payloadDirectory: 'seed27051-desert-village',
    read: () => import('../../assets/civilization/seed27193-v52-desert-village/review.mjs') },
  { directory: 'seed27193-v52-snow', payloadDirectory: 'seed180-snow',
    read: () => import('../../assets/civilization/seed27193-v52-snow/review.mjs') },
];

const gleamstepEcologyVillage = [{ directory: 'seed27206-v55-desert-village', payloadDirectory: 'seed27051-desert-village',
  read: () => import('../../assets/civilization/seed27206-v55-desert-village/review.mjs') }];

const gleamstepEcologyWesternTown = [{ directory: 'negative1247-v55-western-desert-town',
  read: () => import('../../assets/civilization/negative1247-v55-western-desert-town/review.mjs') }];

const gleamstepEcologyEasternTown = [{ directory: 'negative1247-v55-eastern-desert-town',
  read: () => import('../../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs') }];

const gleamstepEcologyCity = [{ directory: 'seed32231-v55-desert-city',
  read: () => import('../../assets/civilization/seed32231-v55-desert-city/review.mjs') }];

const gleamstepEcologyTemperateTown = [{ directory: 'seed27193-v55-temperate-town',
  read: () => import('../../assets/civilization/seed27193-v55-temperate-town/review.mjs') }];

const gleamstepEcologySnow = [{ directory: 'seed27193-v55-snow', payloadDirectory: 'seed180-snow',
  read: () => import('../../assets/civilization/seed27193-v55-snow/review.mjs') }];
const gleamstepProceduralSnow = [{ directory: 'seed27193-v55-snow', payloadDirectory: 'seed180-snow',
  read: () => import('../../assets/civilization/seed27193-v55-snow/procedural-review.mjs') }];
const alternateProceduralSnow = [{ directory: 'seed38612-v55-snow',
  read: () => import('../../assets/civilization/seed38612-v55-snow/review.mjs') }];
const icehookSnowVillage = { directory: 'seed30231-v55-icehook',
  read: () => import('../../assets/civilization/seed30231-v55-icehook/review.mjs') };

const stonebridleHousing = [{ directory: 'seed28473-v55-stonebridle',
  read: () => import('../../assets/civilization/seed28473-v55-stonebridle/review.mjs') }];

const westernStonebridleHousing = [{ directory: 'negative757-v55-stonebridle', payloadDirectory: 'seed28473-v55-stonebridle',
  read: () => import('../../assets/civilization/negative757-v55-stonebridle/review.mjs') }];

const alternateReviews = new Map([
  ['temperate-town', { seed: 27193, catalogs: gleamstepEcologyTemperateTown }],
  ['eastern-desert-town', { seed: -1247, catalogs: gleamstepEcologyEasternTown }],
  ['procedural-snow', { seed: 27193, catalogs: gleamstepProceduralSnow }],
  ['procedural-snow-38612', { seed: 38612, catalogs: alternateProceduralSnow }],
  ['stonebridle-housing', { seed: 28473, catalogs: stonebridleHousing }],
  ['stonebridle-west-housing', { seed: -757, catalogs: westernStonebridleHousing }],
]);

function reviewedSettlementsFor(seed, generator, choice) {
  if (choice !== undefined) {
    const alternate = alternateReviews.get(choice);
    return alternate && seed === alternate.seed && generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR
      ? alternate.catalogs : undefined;
  }
  if (generator === WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR) return reviewedSettlements.get(seed);
  if (generator === WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR && seed === 27051) return generatedDesertVillage;
  if (generator === WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR && seed === 27070) return extendedVillages;
  if (generator === WORLD_ASCENSION_GENERATED_SPORE_GENERATOR && seed === 27193) return sporeWorldVillage;
  if (generator === WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR && seed === 27193) return rootMazeWorldVillages;
  if (generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR && seed === 27206) return gleamstepEcologyVillage;
  if (generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR && seed === 27193) return gleamstepEcologySnow;
  if (generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR && seed === 32231) return gleamstepEcologyCity;
  if (generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR && seed === -1247) return gleamstepEcologyWesternTown;
  if (generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR) {
    const brassfan = reviewedBrassfanCatalog(seed);
    if (brassfan && seed === 30231) return [brassfan, icehookSnowVillage];
    if (brassfan) return [brassfan];
  }
}

function reservationValue(generator, count) {
  return count > 1 ? generator + ':settlements-v' + count : generator;
}

function reservedCatalogCount(catalogs, generator, reservation) {
  return catalogs.findIndex((_, index) => reservation === reservationValue(generator, index + 1)) + 1;
}

export function reviewedSettlementReservationValue(seed, generator, choice) {
  const catalogs = reviewedSettlementsFor(seed, generator, choice);
  if (!catalogs) return null;
  return choice ? generator + ':' + choice : reservationValue(generator, catalogs.length);
}

function reservedSettlements(seed, generator, reservation) {
  if (typeof reservation !== 'string') return [];
  for (const choice of alternateReviews.keys()) {
    if (reservation === reviewedSettlementReservationValue(seed, generator, choice))
      return reviewedSettlementsFor(seed, generator, choice);
  }
  const catalogs = reviewedSettlementsFor(seed, generator);
  // Earlier reservations still own their original prefix of reviewed regions.
  return catalogs?.slice(0, reservedCatalogCount(catalogs, generator, reservation)) ?? [];
}

export function matchesReviewedSettlementReservation(seed, generator, reservation) {
  return reservedSettlements(seed, generator, reservation).length > 0;
}

/** Call only after the original new-world save has been verified. */
export function reserveNewReviewedSettlement(storage, seed, generator, authoredVersion = 2, choice) {
  const reservation = reviewedAuthoredReservationValue(seed, generator, authoredVersion) ??
    reviewedSettlementReservationValue(seed, generator, choice);
  if (!reservation) return;
  const key = reviewedSettlementReservationKey(seed);
  if (storage.getItem(key) !== null) throw Error('New settlement reservation already exists');
  storage.setItem(key, reservation);
  if (storage.getItem(key) !== reservation) throw Error('New settlement reservation could not be saved');
}

async function openReview(catalog, seed, generator) {
  if (!catalog) return null;
  const directory = new URL('../../assets/civilization/' + catalog.directory + '/', import.meta.url);
  const payloadDirectory = catalog.payloadDirectory ?
    new URL('../../assets/civilization/' + catalog.payloadDirectory + '/', import.meta.url) : directory;
  const { review } = await catalog.read();
  const stageArchive = catalog.stageArchive ?
    new URL('../../docs/developer-checkpoints/evidence/2026-12-10/' + catalog.stageArchive, import.meta.url) : null;
  return review?.scope.seed === seed && review.scope.generator === generator ?
    { directory, payloadDirectory, stageArchive, review } : null;
}

async function matchesReviewedSave(storage, seed, review) {
  const bytes = new TextEncoder().encode(JSON.stringify(readVillagePlacementSave(storage, seed, review)));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('') === review.priorSaveSha256;
}

async function fetchCompressedSource(url, options) {
  const response = await fetch(url.href + '.gz', options);
  return response.ok && response.body ? new Response(response.body.pipeThrough(new DecompressionStream('gzip'))) : response;
}

function alternateSettlementsFor(seed, generator) {
  return [...alternateReviews.keys()].flatMap(choice => reviewedSettlementsFor(seed, generator, choice) ?? []);
}

async function openStartupReviews(seed, generator, reservation) {
  const catalogs = reservation === null ? [
    ...(reviewedSettlementsFor(seed, generator) ?? []),
    ...alternateSettlementsFor(seed, generator),
  ] : reservedSettlements(seed, generator, reservation);
  if (!catalogs.length) return null;
  const reviews = await Promise.all(catalogs.map(catalog => openReview(catalog, seed, generator)));
  return reviews.every(Boolean) ? reviews : null;
}

export async function recoverNewReviewedSettlement(host) {
  const reservation = mountainV8Storage(host.storage).getItem(reviewedSettlementReservationKey(host.seed));
  const reviews = await openStartupReviews(host.seed, host.generator, reservation);
  if (!reviews) return;
  return recoverReviewedVillagePlacement({ ...host, async verifyReview({ scope, record, pavingRecord }) {
    for (const { review } of reviews) {
      if (await matchesReviewedSettlementDraft(review, { scope, record, roadRecord: pavingRecord })) return true;
    }
    return false;
  } });
}

const reviewedV120SitePairs = new Map([
  ['civ:surface-v1:180:3:3', [180,
    '83ee56081db7836378471072ea4a33c3fa3612aa2af452403fefa8d4af561289',
    '231476c362d96083088afad6bb5622f718ebffa500ae3bee393365c70431545d']],
  ['civ:surface-v1:27193:-2:-4', [27193,
    'b6b7c16eefa8971e6a97068a6b06b61865775d0922fae48be470ca2053232946',
    '83f096a07342b5b7d737628944ea52b43e7f330b74c5f669f7eaa6318043c338']],
  ['civ:surface-v1:180:4:-2', [180,
    '6fdd9381d181c61f8596097be85fb3a65c3b670efc47f927728df71b3f2d098f',
    '9ce7a6c5f66e8eef67a0df594ab0e92e38ca482ef25e6199287be3fd4c96198b']],
]);

export async function readReviewedSettlementReceipts({ indexedDB, seed, generator, site, verifyCurrent }) {
  if (!verifyCurrent()) return null;
  const pair = generator === 'mythwrought-world-ascension-v120' && reviewedV120SitePairs.get(site);
  if (pair && pair[0] === seed) {
    return readScopedReceipts(indexedDB, {
      scope: { seed, generator, site }, placementSha256: pair[1], pavedStageSha256: pair[2],
    }, verifyCurrent);
  }
  const catalogs = reviewedSettlementsFor(seed, generator) ?? [];
  const alternate = site ? alternateSettlementsFor(seed, generator) : [];
  for (const catalog of site ? [...catalogs, ...alternate] : catalogs.slice(0, 1)) {
    const resolved = await openReview(catalog, seed, generator);
    if (resolved && (!site || resolved.review.scope.site === site)) {
      const receipts = await readScopedReceipts(indexedDB, resolved.review, verifyCurrent);
      if (receipts) return receipts;
    }
    if (!verifyCurrent()) return null;
  }
  return null;
}

async function readScopedReceipts(indexedDB, review, verifyCurrent) {
  if (!verifyCurrent()) return null;
  const { scope, placementSha256, pavedStageSha256 } = review;
  const placement = villagePlacementReceiptReference(scope, placementSha256);
  const paving = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  const read = reference => readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: verifyCurrent });
  const receipts = await Promise.all([read(placement), read(paving)]);
  if (!verifyCurrent() || !receipts.every((result, index) => result?.ok && result.replayed === true && result.receipt.revision === index + 1))
    return null;
  return { scope, placement: receipts[0].receipt, paving: receipts[1].receipt, placementSha256, pavedStageSha256 };
}

/** Finish each reviewed region in order before admitting the first play lease. */
export async function placeNewReviewedSettlement({ storage, indexedDB, seed, generator, reservation, verifyCurrent,
  onProgress = () => {} }) {
  const native = mountainV8Storage(storage);
  const key = reviewedSettlementReservationKey(seed);
  const witness = villagePlacementWitnessKey(seed);
  const current = () => verifyCurrent() === true && native.getItem(key) === reservation;
  if (typeof reservation !== 'string' || !current()) return { ok: false, state: 'startup-changed' };
  const reviews = await openStartupReviews(seed, generator, reservation);
  if (!reviews) return;
  const host = { storage, indexedDB, seed, generator, verifyWriteAuthority: scope =>
    scope.seed === seed && scope.generator === generator && current() };
  for (const [completed, reviewed] of reviews.entries()) {
    if (!current() || native.getItem(witness) !== null) return { ok: false, state: 'startup-changed' };
    onProgress({ completed, total: reviews.length });
    if (await readScopedReceipts(indexedDB, reviewed.review, current)) continue;
    const placed = await placeReviewedRegion({ ...host, native, current, ...reviewed });
    if (!placed?.ok) return placed;
    if (native.getItem(witness) !== null) {
      const recovered = await recoverCombinedVillagePlacement(host);
      if (!recovered.ok) return recovered;
    }
    if (!await readScopedReceipts(indexedDB, reviewed.review, current)) return { ok: false, state: 'reviewed-receipts-unverified' };
  }
  return { ok: true, state: 'complete' };
}

async function placeReviewedRegion(host) {
  const { storage, native, indexedDB, seed, generator, current, directory, payloadDirectory, stageArchive, review } = host;
  const state = await inspectCombinedVillagePlacement({ indexedDB, identity: review.scope, isCurrent: current });
  if (!state.ok || state.state !== 'empty') return state;
  if (!current() || native.getItem(villagePlacementWitnessKey(seed)) !== null || !await matchesReviewedSave(native, seed, review))
    return { ok: false, state: 'unverified-prior-save' };
  if (!current()) return { ok: false, state: 'selection-changed' };

  const { world, source } = openM2World(native, planM2WorldChoice(String(seed)));
  if (source !== 'primary' || world.base.generationProfile?.generator !== generator) return;
  mountSettlementConstruction(world, native, { includePack3: review.includePack3 });
  const { createBuildingCatalog, buildHearthsDoorSuccessor } = await import('../../assets/civilization/seed42/catalog-runtime.mjs');
  const reviewed = await openReviewedBoundedSettlementCatalog(directory, {
    expectedBuilderHead: review.builderHead, expectedScope: review.scope,
    expectedIndexBytes: review.indexBytes, expectedIndexSha256: review.indexSha256,
    expectedApprovalBytes: review.approvalBytes, expectedApprovalSha256: review.approvalSha256,
    approvalName: review.approvalName, createBuildingCatalog, payloadDirectory, fetchGeometry: fetchCompressedSource,
  });
  if (!current()) return;
  if (review.scopeKind === 'mountain-housing-and-stable' || review.scopeKind === 'brassfan-inn')
    return placeReviewedDistrict(host, reviewed);

  const [, , , regionX, regionZ] = review.scope.site.split(':').map(Number);
  if (stageArchive) {
    const original = await readReviewedStageArchive(stageArchive, reviewed, review);
    if (!current()) return { ok: false, state: 'selection-changed' };
    if (original) return commitReviewedPair(host, reviewed, original, settlementClassAtRegion(seed, regionX, regionZ));
    console.warn('Reviewed settlement archive could not be verified. Rebuilding ' + review.scope.site + ' from its original sources.');
  }
  const poses = new Map(review.selection.map(plot => [plot.canonicalId, plot]));
  const { district } = review;
  const supportedApproaches = review.supportedApproaches && new Set(review.supportedApproaches);
  let index = 0;
  const prepared = await prepareReviewedCombinedSettlementRegion({
    storage, indexedDB, getWorld: () => world, regionX, regionZ, reviewed, verifyWriteAuthority: current,
    requireFunctionalComposition: review.procedural === true, verifyPavedNavigation: review.procedural === true,
    isGeographicallyEligible: entry => poses.has(entry.canonicalId), candidatesPerPlot: poses.size,
    isReserved: (x, z) => !!district && (x < district.minX || x >= district.minX + district.size ||
      z < district.minZ || z >= district.minZ + district.size),
    buildHearthsDoorSuccessor: blueprint => buildReviewedHearthOverlay(blueprint,
      poses.get(blueprint.id)?.sourceVersion, review, buildHearthsDoorSuccessor),
    plotOptions(entry) {
      if (entry.canonicalId !== review.selection[index]?.canonicalId) return { centers: [] };
      const { origin: [x, y, z], turns } = poses.get(entry.canonicalId);
      const [width, , depth] = entry.placement.dimensions;
      const hearth = supportedApproaches?.has(entry.canonicalId) ?? entry.canonicalId.startsWith('r1:');
      return { centers: [[x + Math.floor((turns % 2 ? depth : width) / 2), y,
        z + Math.floor((turns % 2 ? width : depth) / 2)]], radius: 2, stride: 2,
      supportApproach: hearth, tradeApproach: !hearth, detourApproach: review.detourApproach === true };
    },
    verifyPlot(entry, { plan }) {
      const expected = poses.get(entry.canonicalId);
      if (expected.turns !== plan.turns || expected.origin.some((value, axis) => value !== plan.origin[axis])) return false;
      index++;
      return true;
    },
  });
  if (prepared.state !== 'ready') return prepared;
  return prepared.place();
}

async function readReviewedStageArchive(url, reviewed, { scope, selection }) {
  try {
    const response = await fetchCompressedSource(url);
    if (!response.ok) return null;
    const { placement: record, paved: pavingRecord } = await response.json();
    if (!await matchesReviewedSettlementDraft(reviewed, { scope, record, roadRecord: pavingRecord }) ||
        !matchesVillagePlacementPlans(record, scope, selection)) return null;
    return { record, pavingRecord };
  } catch {
    return null;
  }
}

async function placeReviewedDistrict(host, reviewed) {
  const { directory, review: { scope, selection } } = host;
  const readStage = async name => {
    const response = await fetchCompressedSource(new URL(name + '.json', directory));
    return response.ok ? response.text() : null;
  };
  const [record, pavingRecord] = await Promise.all([readStage('placement'), readStage('paving')]);
  if (!matchesVillagePlacementPlans(record, scope, selection) ||
      !await matchesReviewedSettlementDraft(reviewed, { scope, record, roadRecord: pavingRecord }))
    return { ok: false, state: 'unverified-reviewed-district' };
  return commitReviewedPair(host, reviewed, { record, pavingRecord }, 'town');
}

async function commitReviewedPair(host, reviewed, { record, pavingRecord }, settlement) {
  const { storage, indexedDB, seed, generator, verifyWriteAuthority, review: { scope, selection } } = host;
  const approved = ({ scope, record, pavingRecord }) =>
    matchesReviewedSettlementDraft(reviewed, { scope, record, roadRecord: pavingRecord });
  for (const { canonicalId, sourceVersion } of selection) {
    if (!await reviewed.catalog.loadBlueprint(canonicalId, { settlement, version: sourceVersion }))
      return { ok: false, state: 'unverified-reviewed-district-source' };
  }
  const authority = identity => identity.site === scope.site && verifyWriteAuthority(identity);
  const prepared = await withVillagePlacementOwner({ storage, isolated: true, scope, verifyWriteAuthority: authority },
    async owner => {
      const status = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: owner.isCurrent });
      if (!status.ok || status.state !== 'empty') return status;
      const witness = await owner.prepare(record, { pavingRecord });
      return { ok: witness.state === 'prior', state: witness.state };
    });
  if (!prepared.ok) return prepared;
  return recoverReviewedVillagePlacement({ storage, indexedDB, seed, generator, verifyWriteAuthority: authority,
    verifyReview: approved });
}
