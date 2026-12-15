#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { prepareExploredSettlement } from '../../src/civilization/ordinary-settlement-generation.mjs';
import { describeOrdinarySettlementLocation } from '../../src/civilization/ordinary-settlement-index.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [fixturePath, fixtureSha256, output, stageOutput, ...extra] = process.argv.slice(2);
assert.ok(fixturePath && /^[a-f0-9]{64}$/.test(fixtureSha256) && output && stageOutput && !extra.length,
  'Provide ORIGINAL_SOURCE_STAGE[.gz] SOURCE_SHA256 NEW_REPORT_JSON NEW_STAGE_PAIR_JSON_GZ');

const sha = value => createHash('sha256').update(value).digest('hex');
const fixture = await readFile(fixturePath);
assert.equal(sha(fixture), fixtureSha256);
const sourceRecord = (fixturePath.endsWith('.gz') ? gunzipSync(fixture) : fixture).toString();
const scope = villagePlacementStageScope(sourceRecord);
assert.ok(scope);
const { seed, generator, site } = scope;
const [regionX, regionZ] = site.split(':').slice(-2).map(Number);
const before = openVillagePlacementStage(sourceRecord, scope).stage.before;
for (const owner of ['manual14', 'pack2', 'pack3', 'pack5']) {
  assert.ok((before[owner] ?? []).every(value => value === null), 'The source must precede construction');
}

const saved = new Map();
const rawStorage = {
  get length() { return saved.size; },
  key: index => [...saved.keys()][index] ?? null,
  getItem: key => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, String(value)),
  removeItem: key => saved.delete(key),
};
const storage = storageForVillageImage(seed, before, mountainV8Storage(rawStorage));
const { world, source } = openM2World(storage, planM2WorldChoice(String(seed)));
assert.equal(source, 'primary');
assert.equal(world.base.generationProfile.generator, generator);
mountSettlementConstruction(world, storage, { allowCompactPack1: true });
const original = { raw: [...saved], world: world.save(), pack2: world.pack2Snapshot() };

const databaseReads = [];
const indexedDB = {
  open(name, version) {
    databaseReads.push({ name, version });
    const request = { transaction: { abort() { queueMicrotask(() => request.onerror()); } } };
    queueMicrotask(() => request.onupgradeneeded());
    return request;
  },
};
const assets = new URL('../../assets/civilization/', import.meta.url);
let geometryReads = 0;
const production = await openOrdinaryDesertProduction({
  assets: new URL('http://localhost/assets/civilization/'),
  async fetcher(url) {
    const asset = new URL(url).pathname.replace('/assets/civilization/', '');
    if (/\/[a-f0-9]{64}\.json\.gz$/.test(asset)) geometryReads++;
    return new Response(await readFile(new URL(asset, assets)));
  },
});

const phases = {};
const attemptedSites = [];
const preflightServices = [];
const started = performance.now();
const result = await prepareExploredSettlement({
  ...production,
  getWorld: () => world,
  regionX,
  regionZ,
  storage: rawStorage,
  indexedDB,
  verifyWriteAuthority: identity => identity.seed === seed && identity.generator === generator && identity.site === site,
  acceptsSite(candidate) {
    const accepted = production.acceptsSite(candidate);
    attemptedSites.push({ center: candidate.center, biome: candidate.biome, class: candidate.classification, accepted });
    return accepted;
  },
  async verifyServices(reopened, candidate, plots, surveyed) {
    const services = await production.verifyServices(reopened, candidate, plots, surveyed);
    preflightServices.push({ center: candidate.center, services });
    return services;
  },
}, { async yieldToHost(phase) { phases[phase] = (phases[phase] ?? 0) + 1; } });
assert.deepEqual({ raw: [...saved], world: world.save(), pack2: world.pack2Snapshot() }, original);

const report = {
  scope,
  sourceFixture: fixturePath,
  sourceSha256: fixtureSha256,
  catalog: { index: pins.expectedIndexSha256, approvals: pins.expectedApprovalSha256, qualified: production.qualifiedVersions },
  elapsedMs: Math.round(performance.now() - started),
  unchangedSource: true,
  databaseReads,
  geometryReads,
  phases,
  attemptedSites,
  preflightServices,
  state: result.state,
};

if (result.state === 'ready') {
  assert.deepEqual(result.scope, scope);
  const { stage } = openVillagePlacementStage(result.roadRecord, scope);
  const location = await describeOrdinarySettlementLocation(result, scope);
  assert.ok(location);
  const { survey } = result;
  const coldStorage = storageForVillageImage(seed, stage.staged);
  const cold = openM2World(coldStorage, planM2WorldChoice(String(seed)));
  assert.equal(cold.source, 'primary');
  assert.equal(cold.world.base.generationProfile.generator, generator);
  mountSettlementConstruction(cold.world, coldStorage, { includePack3: Object.hasOwn(stage.staged, 'pack3'),
    allowCompactPack1: true });
  const coldServices = await production.verifyServices(cold.world, survey.site, stage.plots, survey.plots);
  assert.equal(coldServices.ok, true);
  report.ready = {
    name: location.name,
    center: survey.site.center,
    coldServices,
    plots: stage.plots.map(({ canonicalId, sourceVersion, origin, turns }) => ({ canonicalId, sourceVersion, origin, turns })),
    roadLengths: survey.links.map(link => link.length),
    roadCells: location.roads.length,
    placementSha256: location.placementSha256,
    pavingSha256: location.pavedStageSha256,
  };
  report.qualifiedVersions = production.qualifiedVersions;
  report.rows = [{
    seed,
    generator,
    site: survey.site,
    state: 'native-draft',
    verifiedServices: coldServices,
    placementSha256: location.placementSha256,
    pavingSha256: location.pavedStageSha256,
    plots: survey.plots.map(({ candidate }) => candidate.plan),
    travel: {
      approaches: survey.plots.map(({ candidate }) => ({ canonicalId: candidate.plan.canonicalId,
        sourceVersion: candidate.plan.sourceVersion, positions: candidate.approaches[0] })),
      streets: survey.links,
    },
  }];
  const stageBytes = gzipSync(JSON.stringify({ placement: result.record, paving: result.roadRecord }));
  await writeFile(stageOutput, stageBytes, { flag: 'wx' });
  report.ready.stagePairSha256 = sha(stageBytes);
} else {
  const { survey, ...refusal } = result;
  report.refusal = refusal;
}

await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ site, state: report.state, elapsedMs: report.elapsedMs, geometryReads, ready: report.ready, refusal: report.refusal }));
