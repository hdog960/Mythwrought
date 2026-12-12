import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { review } from '../../assets/civilization/seed27193-v55-snow/review.mjs';
import { openReviewedBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { prepareCombinedSettlementRoad } from '../../src/civilization/combined-settlement-region.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { openSettlementCatalogOffer } from '../../src/civilization/settlement-catalog-offer.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { surveySettlementBatched } from '../../src/civilization/settlement-survey.mjs';
import { hearthPlotReservation } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { rankFoundationCenters } from './foundation-survey-centers.mjs';
import { probeNaturalHearthEntrance, replaySurveyedSettlement, storageForVillageImage } from './village-plot-replay.mjs';

const [builder, stagePath, ...options] = process.argv.slice(2);
const wide = options.includes('--wide-foundations');
const greenhouseFirst = options.includes('--greenhouse-first');
const fallback = options.includes('--fallback-districts');
const validateEntrances = options.includes('--validate-entrances');
const ranked = options.includes('--rank-foundations') || wide;
const [draftPath, ...extra] = options.filter(option => !['--rank-foundations', '--wide-foundations', '--greenhouse-first', '--fallback-districts', '--validate-entrances'].includes(option));
assert.ok(builder && stagePath && new Set(options).size === options.length && !extra.length && (!fallback || wide),
  'Pass the pinned Builder, reviewed Snow stage, and optionally a draft output path and --rank-foundations, --wide-foundations or --greenhouse-first. Add --fallback-districts for a second ranked window or --validate-entrances for native entry and roof checks.');
const digest = value => createHash('sha256').update(value).digest('hex');
const raw = await readFile(stagePath);
const reviewedStage = JSON.parse(stagePath.endsWith('.gz') ? gunzipSync(raw) : raw);
assert.equal(digest(reviewedStage.placement), review.placementSha256);
const { stage: initial } = openVillagePlacementStage(reviewedStage.placement, review.scope);
assert.ok(initial);
const { builderHead, createBuildingCatalog } = await openPinnedBuilderSources(builder);
const { buildHearthsDoorSuccessor, hearthsDoorCrossing } = await import(pathToFileURL(resolve(builder,
  'src/building-pool/builder-b-hearths/session08-door-successors.mjs')));
const assets = new URL('../../assets/civilization/', import.meta.url);
const local = new URL('http://civilization-audit.invalid/');
const { catalog } = await openReviewedBoundedSettlementCatalog(new URL('seed27193-v55-snow/', local), {
  expectedBuilderHead: builderHead, expectedScope: review.scope,
  expectedIndexBytes: review.indexBytes, expectedIndexSha256: review.indexSha256,
  expectedApprovalBytes: review.approvalBytes, expectedApprovalSha256: review.approvalSha256,
  createBuildingCatalog, payloadDirectory: new URL('seed180-snow/', local),
  async fetchGeometry(url) {
    const name = url.pathname.slice(1);
    assert.match(name, /^(?:seed27193-v55-snow|seed180-snow)\/(?:approvals|catalog|[a-f0-9]{64})\.json$/);
    assert.equal(url.origin, local.origin);
    return new Response(gunzipSync(await readFile(new URL(name + '.gz', assets))));
  },
});
const { seed, site, generator } = review.scope;
const [, , , regionX, regionZ] = site.split(':').map(Number);
const storage = storageForVillageImage(seed, initial.before);
const bytesBefore = Array.from({ length: storage.length }, (_, index) => storage.key(index))
  .map(key => [key, storage.getItem(key)]);
const { world, source } = openM2World(storage, planM2WorldChoice(String(seed)));
assert.equal(source, 'primary');
assert.equal(world.base.generationProfile.generator, generator);
mountSettlementConstruction(world, storage, { includePack3: review.includePack3 });

const samples = new Map();
const surveyedPlots = [], reservations = [], checks = {};
const overlayFor = blueprint => buildReviewedHearthOverlay(blueprint, catalog.get(blueprint.id)?.sourceVersion, review, buildHearthsDoorSuccessor);
const chosenOverlays = new Map();
if (validateEntrances) for (const entry of catalog.query({ biome: 'snow', settlement: 'village' })) {
  const blueprint = await catalog.loadBlueprint(entry.canonicalId, { settlement: 'village', version: entry.sourceVersion });
  chosenOverlays.set(entry.canonicalId, overlayFor(blueprint));
}
const isGeographicallyEligible = entry => entry.biome === 'snow' && entry.settlements.includes('village');
const wideOptions = { reach: 160, separation: 32, isReserved: (x, z) => reservations.some(check => check(x, z)), limit: fallback ? 16 : 8 };
const plotOptions = ({ placement }, site, later = false) => ({
  centers: rankFoundationCenters(world, site, placement, samples, wide ? wideOptions : undefined).slice(later ? 8 : 0, later ? 16 : 8),
  radius: 16, stride: later ? 1 : 2, supportApproach: true, detourApproach: true,
});
const survey = await surveySettlementBatched({
  getWorld: () => world, regionX, regionZ, catalog, requireFunctionalComposition: true,
  isGeographicallyEligible,
  ...(greenhouseFirst ? { plotPriority: ({ category }) => Number(category === 'greenhouse') } : {}),
  verifyPlot({ canonicalId }, candidate) {
    if (validateEntrances) {
      const count = checks[canonicalId] ??= { refusedEntrances: 0, refusedRoofBudget: 0 };
      try {
        if (!probeNaturalHearthEntrance(world, chosenOverlays.get(canonicalId), candidate, hearthsDoorCrossing)) {
          count.refusedEntrances++;
          return false;
        }
      } catch (error) {
        if (error.message === 'Pack 3 physical chunk GPU budget exceeded') {
          count.refusedRoofBudget++;
          return false;
        }
        if (['House approach is occupied', 'House foundation is occupied', 'House voxel is occupied'].includes(error.message)) {
          count.refusedEntrances++;
          return false;
        }
        throw error;
      }
    }
    const { origin, turns } = candidate.plan;
    surveyedPlots.push({ canonicalId, origin, turns });
    if (wide) reservations.push(hearthPlotReservation(candidate));
    return true;
  },
  ...(ranked ? { plotOptions } : {}),
  ...(fallback ? { fallbackPlotOptions: (entry, site) => plotOptions(entry, site, true) } : {}),
});
const offered = catalog.query({ biome: 'snow', settlement: 'village' }).map(({ canonicalId, size, category }) =>
  ({ canonicalId, size, category }));
let result;
if (!survey.ok) {
  const { state, plotsFound, minimum, reason, missing } = survey;
  const stalledOffer = openSettlementCatalogOffer({ catalog, site: survey.site, requireFunctionalComposition: true, isGeographicallyEligible });
  const remaining = stalledOffer.ok ? stalledOffer.candidates(surveyedPlots.length, surveyedPlots.map(plot => plot.canonicalId), 16)
    .map(({ canonicalId }) => canonicalId) : [];
  result = { state, plotsFound, minimum, reason, missing, surveyedPlots, remaining };
} else {
  assert.ok(survey.preparePlacement().ok);
  const materializer = await prepareSettlementMaterializer({ world, survey, catalog, buildHearthsDoorSuccessor: overlayFor });
  let draft;
  try { draft = materializer.stage(storage); }
  catch (error) {
    if (error.message !== 'Pack 3 physical chunk GPU budget exceeded') throw error;
    draft = { ok: false, state: 'roof-budget-refused' };
  }
  const road = draft.ok ? prepareCombinedSettlementRoad({ ...draft, survey, verifyNavigation: true }) : draft;
  const placements = survey.plots.map(({ entry, candidate: { plan: { origin, turns } } }) =>
    ({ id: entry.canonicalId, origin, turns }));
  result = { state: road.ok ? 'draft-ready' : road.state, placements, links: survey.links.map(route => route.length),
    ...(road.ok ? { placementSha256: digest(draft.record), pavingSha256: digest(road.record) } : {}) };
  if (road.ok && draftPath) {
    const materialized = await replaySurveyedSettlement({ world, survey, catalog, buildHearthsDoorSuccessor: overlayFor,
      hearthsDoorCrossing, retainNaturalApproaches: true,
      capture: record => assert.equal(record, draft.record),
      captureRoad: record => assert.equal(record, road.record) });
    assert.equal(materialized.paved.stageSha256, result.pavingSha256);
    materialized.placementSha256 = result.placementSha256;
    materialized.entrances = materialized.buildings.map(({ id, exteriorWalk }, index) =>
      ({ id, anchor: survey.plots[index].candidate.plan.entrances[0], from: exteriorWalk.from }));
    Object.assign(result, { materialized, linkLengths: materialized.linkLengths, plotted: survey.plots.map(({ candidate: { plan } }) =>
      ({ id: plan.canonicalId, version: plan.sourceVersion, origin: plan.origin, turns: plan.turns })) });
    await writeFile(draftPath, JSON.stringify({ placement: draft.record, paved: road.record, layout: 'natural-snow-village' }) + '\n', { flag: 'wx' });
  }
}
assert.deepEqual(Array.from({ length: storage.length }, (_, index) => storage.key(index)).map(key => [key, storage.getItem(key)]), bytesBefore);
console.log(JSON.stringify({ scope: review.scope, builderHead, offered, result,
  search: wide ? 'wider-foundation-ranking' : ranked ? 'foundation-ranked' : 'standard',
  ...(greenhouseFirst ? { greenhouseFirst: true } : {}), ...(fallback ? { fallbackDistricts: true } : {}),
  ...(validateEntrances ? { checks } : {}),
  ...(result.materialized ? { materialized: result.materialized, linkLengths: result.linkLengths, plotted: result.plotted } : {}),
  originalSavePreserved: true }, null, 2));
