import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const scratchCandidateSchema = 'mythwrought.scratch-candidate-placement.v1';
const builderHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const digestPattern = /^[a-f0-9]{64}$/;
const commitPattern = /^[a-f0-9]{40}$/;
const sourceKeys = ['canonicalId', 'version', 'sourceBlob', 'sourcePath', 'sourceExport'];
const freshnessKeys = ['runtimeSha256', 'beforeSha256', 'catalogSha256', 'reservationsSha256'];
const policyKeys = ['tradeApproach', 'supportApproach', 'detourApproach',
  'adaptEntranceTerrain', 'adaptFootingTerrain', 'adaptFootprintTerrain'];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const integerTuple = (tuple, size) =>
  Array.isArray(tuple) && tuple.length === size && tuple.every(Number.isSafeInteger);
const refusal = (state, extra = {}) => ({ ok: false, state, ...extra });

function gitHead(repository) {
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repository, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } }).trim();
}

function hasOriginalPlanner(builderRepository) {
  return execFileSync('git', ['status', '--porcelain', '--untracked-files=no', '--',
    'src/building-pool/unified/placement.mjs', 'src/world-height.mjs', 'src/depth.mjs', 'src/floating-islands/sky-runtime-adapter.mjs'], {
    cwd: builderRepository, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  }) === '';
}

function load(repository, relativePath) {
  return import(pathToFileURL(resolve(repository, relativePath)).href);
}

function validFreshness(value) {
  if (!value) return false;
  const keys = Object.hasOwn(value, 'siteSurveySha256') ? [...freshnessKeys, 'siteSurveySha256'] : freshnessKeys;
  return Object.keys(value).length === keys.length && keys.every(key => digestPattern.test(value[key] ?? ''));
}

function validScope(scope) {
  return scope && Number.isInteger(scope.seed) && scope.seed === (scope.seed | 0) &&
    typeof scope.generator === 'string' && integerTuple(scope.region, 2) &&
    scope.site === 'civ:surface-v1:' + scope.seed + ':' + scope.region.join(':') &&
    Number.isSafeInteger(scope.siteCandidate) && scope.siteCandidate >= 0 && scope.siteCandidate < 3 &&
    ['desert', 'enchanted-forest', 'mountain', 'snow', 'temperate'].includes(scope.biome) &&
    ['village', 'town', 'city'].includes(scope.classification) && typeof scope.role === 'string' && scope.role.length > 0;
}

function freezeTree(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeTree(child);
    Object.freeze(value);
  }
  return value;
}

function exactPose(left, right) {
  return left?.turns === right.turns && isDeepStrictEqual(left.origin, right.origin);
}

/**
 * Preflight a reviewed original at one ordinary site on a scratch world.
 * The caller supplies independently authenticated source, scope and freshness.
 * This gate cannot publish a catalog admission, write world state or certify later gates.
 */
export async function checkScratchCandidate({
  receiptBytes, expectedSha256, expectedBaseSha, expectedScope, repository, builderRepository,
  catalog, expectedSource, blueprintBytes, getWorld, readFreshness, isReserved, acceptsRole, screenPose,
  storage, approvedRoadJunction, receivingPlots, getSiteWorld = getWorld,
}) {
  if (!(receiptBytes instanceof Uint8Array) || !digestPattern.test(expectedSha256 ?? ''))
    return refusal('invalid-receipt-pin');
  // Retain one authenticated snapshot even when the caller supplied a Buffer view.
  const bytes = Buffer.from(receiptBytes);
  if (sha256(bytes) !== expectedSha256) return refusal('receipt-digest-mismatch');
  let receipt;
  try { receipt = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { return refusal('invalid-receipt'); }
  if (receipt?.schema !== scratchCandidateSchema || receipt.baseSha !== expectedBaseSha ||
      !commitPattern.test(expectedBaseSha ?? '') || !validScope(receipt.scope) ||
      !isDeepStrictEqual(receipt.scope, expectedScope) || !validFreshness(receipt.freshness) ||
      !integerTuple(receipt.pose?.origin, 3) || !Number.isInteger(receipt.pose.turns) ||
      receipt.pose.turns < 0 || receipt.pose.turns > 3)
    return refusal('receipt-scope-mismatch');
  const { scope, pose, source, placement, plotPolicy = {}, freshness, road } = receipt;
  if (!plotPolicy || Object.getPrototypeOf(plotPolicy) !== Object.prototype ||
      Object.entries(plotPolicy).some(([key, value]) => !policyKeys.includes(key) || typeof value !== 'boolean'))
    return refusal('invalid-plot-policy');
  if (!source || !expectedSource || sourceKeys.some(key => typeof source[key] !== 'string' || source[key] !== expectedSource[key]) ||
      source.producerId !== (expectedSource.producerId ?? expectedSource.canonicalId))
    return refusal('original-source-mismatch');
  if (typeof catalog?.get !== 'function' || typeof getWorld !== 'function' || typeof getSiteWorld !== 'function' ||
      typeof readFreshness !== 'function' || typeof isReserved !== 'function' || typeof acceptsRole !== 'function' ||
      (screenPose !== undefined && typeof screenPose !== 'function'))
    return refusal('missing-trusted-input');
  if (gitHead(repository) !== expectedBaseSha || gitHead(builderRepository) !== builderHead || !hasOriginalPlanner(builderRepository))
    return refusal('checkout-mismatch');

  const world = getWorld(), siteWorld = getSiteWorld();
  if (!world || !siteWorld || (siteWorld !== world && !freshness.siteSurveySha256) ||
      !isDeepStrictEqual(readFreshness(), freshness)) return refusal('stale-input');
  const [{ createBoundedBuildingSource }, { allowsNewAlphaBuilding }, { isSettlementSizeEligible },
    { discoverProceduralSettlementSite, settlementRegionContains }, { scanHearthPlot, hearthPlotReservation }, { createMobSourceRevision },
    { createPlacementContract, planBuildingPlacement }, { VILLAGE_ROAD_PAVING_ID },
    { prepareCityRoadPlacement, prepareTownRoadPlacement, prepareVillageRoadPlacement }] = await Promise.all([
    load(repository, 'src/civilization/bounded-building-source.mjs'),
    load(repository, 'src/civilization/alpha-building-scope.mjs'),
    load(repository, 'src/civilization/settlement-catalog-offer.mjs'),
    load(repository, 'src/civilization/site-discovery.mjs'),
    load(repository, 'src/civilization/village-plot.mjs'),
    load(repository, 'src/mobs/source-edit-epoch.mjs'),
    load(builderRepository, 'src/building-pool/unified/placement.mjs'),
    load(repository, 'src/civilization/village-road.mjs'),
    load(repository, 'src/civilization/road-placement.mjs'),
  ]);
  if (getWorld() !== world || getSiteWorld() !== siteWorld || !isDeepStrictEqual(readFreshness(), freshness))
    return refusal('stale-input');
  const revision = createMobSourceRevision(world);
  const siteRevision = siteWorld === world ? revision : createMobSourceRevision(siteWorld);
  const initialRevision = revision(), initialSiteRevision = siteRevision();
  const isFresh = () => getWorld() === world && getSiteWorld() === siteWorld &&
    revision() === initialRevision && siteRevision() === initialSiteRevision &&
    isDeepStrictEqual(readFreshness(), freshness);

  const entry = catalog.get(source.canonicalId);
  if (entry?.canonicalId !== source.canonicalId || entry.sourceVersion !== source.version ||
      entry.biome !== scope.biome || !allowsNewAlphaBuilding(entry) ||
      !isSettlementSizeEligible(scope.classification, entry.size))
    return refusal('catalog-ineligible');
  if (!placement || placement.canonicalId !== entry.canonicalId || placement.sourceVersion !== entry.sourceVersion ||
      !isDeepStrictEqual(placement.dimensions, entry.dimensions))
    return refusal('placement-contract-mismatch');
  const base = world.base ?? world;
  const siteBase = siteWorld.base ?? siteWorld;
  if (base.seed !== scope.seed || siteBase.seed !== scope.seed || base.generationProfile?.generator !== scope.generator ||
      !isDeepStrictEqual(base.generationProfile, siteBase.generationProfile))
    return refusal('world-scope-mismatch');
  const site = discoverProceduralSettlementSite(siteWorld, ...scope.region, scope.siteCandidate);
  if (!site || site.id !== scope.site || site.biome !== scope.biome || site.classification !== scope.classification)
    return refusal('site-ineligible');

  let contract;
  try { contract = createPlacementContract(placement); }
  catch { return refusal('invalid-placement-contract'); }
  if (!contract.orientations.includes(pose.turns)) return refusal('orientation-ineligible');

  let blueprint;
  try {
    const read = createBoundedBuildingSource({ schema: 'mythwrought.bounded-builder-source.v1',
      builderHead, records: [source] }, { expectedBuilderHead: builderHead, readBytes: () => blueprintBytes });
    blueprint = await read({ ...expectedSource, sourceSelection: 'bounded' });
  } catch (error) { return refusal('blueprint-refused', { reason: error.message }); }
  if (!isFresh()) return refusal('stale-input');
  if (acceptsRole({ entry, scope, blueprint, contract }) !== true) return refusal('role-ineligible');

  const [x, y, z] = pose.origin;
  const [width, , depth] = contract.dimensions;
  const [rotatedWidth, rotatedDepth] = pose.turns % 2 ? [depth, width] : [width, depth];
  const outsidePose = 'outside-reviewed-pose';
  const reserved = (px, pz) => !settlementRegionContains(...scope.region, px, pz) || isReserved(px, pz);
  const positions = scanHearthPlot(world, site, contract, planBuildingPlacement, scope.classification, {
    ...plotPolicy,
    radius: 1,
    stride: 1,
    centers: [[x + Math.floor(rotatedWidth / 2), y, z + Math.floor(rotatedDepth / 2)]],
    isReserved: reserved,
    screenFoundation: (px, pz, turns) => px === x && pz === z && turns === pose.turns ? undefined : outsidePose,
    screenPose,
    acceptPlacement: candidate => exactPose(candidate.plan, pose) || 'pose-changed',
  });
  let step = positions.next();
  while (!step.done) step = positions.next();
  if (!isFresh()) return refusal('stale-input');
  const { candidate, refusals } = step.value;
  delete refusals[outsidePose];
  if (!candidate) return refusal('placement-refused', { refusals });
  const approach = candidate.approaches[0];
  const junction = road?.[0];
  if (!Array.isArray(road) || road.length < 3 || !integerTuple(approvedRoadJunction, 3) ||
      !road.every(point => integerTuple(point, 3) && settlementRegionContains(...scope.region, point[0], point[2])) ||
      !isDeepStrictEqual(junction, approvedRoadJunction) ||
      !isDeepStrictEqual(road.at(-1), approach?.at(-1)) ||
      world.get(junction[0], junction[1] - 1, junction[2]) !== VILLAGE_ROAD_PAVING_ID ||
      typeof storage?.getItem !== 'function' || !Array.isArray(receivingPlots) || !receivingPlots.length)
    return refusal('road-unavailable', { approach: freezeTree(approach) });

  const prepareRoad = { city: prepareCityRoadPlacement, town: prepareTownRoadPlacement,
    village: prepareVillageRoadPlacement }[scope.classification];
  const reservedPlot = hearthPlotReservation(candidate);
  // The road owner opens and verifies its own scratch paved draft. Its commit capability
  // and draft record never leave this gate.
  const staged = prepareRoad({ getWorld: () => world, storage, site, routes: [road], plots: receivingPlots,
    reserved: (rx, rz) => reserved(rx, rz) || reservedPlot(rx, rz),
    retainNaturalApproaches: true, verifyNavigation: true });
  if (!isFresh()) return refusal('stale-input');
  if (!staged.ok) return refusal('road-refused', { reason: staged.state });
  return freezeTree({ ok: true, state: 'scratch-placement-candidate', scope, canonicalId: entry.canonicalId,
    sourceVersion: entry.sourceVersion, candidate, road: { state: 'native-paved-draft',
      stageSha256: sha256(staged.record), routeLength: road.length, junction } });
}
