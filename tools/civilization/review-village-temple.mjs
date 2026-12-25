// One unsigned owner packet for a registered Village temple, from two finished visits. It approves nothing and writes no catalog.
//   node tools/civilization/review-village-temple.mjs BUILDER VISITED_MANIFEST NEW_OUTPUT VISIT_DIR VISIT_DIR
// Run it from a checkout with the stock catalog whose Git index matches its files. VISITED_MANIFEST is the sealed manifest of the candidate build that was played.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { villageTempleForPlot } from '../../src/civilization/settlement-temple.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { prefabChecks, preparePrefabReviewPacket } from './prepare-prefab-review-packet.mjs';
import { bindPendingWriterSources } from './prestige-qualification-flow.mjs';
import { assessOriginalProductionIntake, openProductionQualificationReceipt } from './production-qualification-receipts.mjs';
import { readVillageTempleVisit, verifyReviewedVillageTemple } from './reviewed-village-temple.mjs';

const [builder, manifestFile, output, ...dirs] = process.argv.slice(2), json = value => Buffer.from(JSON.stringify(value));
assert(builder && output && dirs.length === 2, 'Pass BUILDER VISITED_MANIFEST NEW_OUTPUT VISIT_DIR VISIT_DIR');
const sha = bytes => createHash('sha256').update(bytes).digest('hex'), hash = value => sha(json(value)), root = process.cwd();
const keep = new Map(), store = value => { const bytes = Buffer.isBuffer(value) ? value : json(value), pin = sha(bytes); keep.set(pin, bytes); return pin; };
const manifest = await readFile(manifestFile), seal = store(manifest), { assets } = JSON.parse(manifest);
const closurePaths = ['src/age-of-divinity/covenants.mjs', 'src/age-of-integration/private-temple-affiliation.mjs', 'src/age-of-integration/private-temple-discovery.mjs',
  'src/builder-assets/manual-five-pack.mjs', 'src/builder-assets/pack2.mjs', 'src/civilization/grounded-service-visit.mjs', 'src/civilization/ordinary-desert-village.mjs',
  'src/civilization/placement-stage.mjs', 'src/civilization/road-placement.mjs', 'src/civilization/settlement-materializer.mjs', 'src/civilization/settlement-temple.mjs',
  'src/civilization/site-discovery.mjs', 'src/civilization/terrain-preparation-protection.mjs', 'src/civilization/trade-materializer.mjs', 'src/civilization/village-connection.mjs',
  'src/civilization/village-plot.mjs', 'src/civilization/village-road.mjs', 'src/main.mjs', 'src/voxel.mjs', 'src/world-height.mjs', 'tests/civ-village-temple-browser.mjs',
  'tools/civilization/derived-trade-contract.mjs', 'tools/civilization/paired-theater-frontage.mjs', 'tools/civilization/plan-initial-prestige-frontage.mjs',
  'tools/civilization/prepare-initial-prestige-worker.mjs', 'tools/civilization/reviewed-village-temple.mjs', 'tools/civilization/village-temple-fast-route.mjs', 'tools/civilization/native-lighthouse-route-replay.mjs', 'src/physics.mjs', 'tests/helpers/aetherwilds-stock-walk.mjs'].sort();
const closure = await Promise.all(closurePaths.map(async path => {
  const pin = sha(await readFile(path));
  if (path.startsWith('src/')) assert.equal(assets['./' + path], pin, 'The visits were played on another ' + path);
  return [path, pin];
}));
const visits = await Promise.all(dirs.map(dir => readVillageTempleVisit(resolve(dir)))), [{ visit: { canonicalId, sourceVersion, role }, source }] = visits;
const contract = villageTempleForPlot({ canonicalId, sourceVersion }), { placementContractSha256 } = contract, biome = canonicalId.split(':')[2];
const { bound: [original] } = await bindPendingWriterSources({ root, builder: resolve(builder), entries: [{ canonicalId, sourceVersion, biome, placementContractSha256 }] });
const frozen = await openPinnedBuilderSources(resolve(builder)), subject = { canonicalId, sourceVersion, role, placementContractSha256, prefabDependenciesSha256: hash(closure) };
const entry = { ...subject, biome, classes: ['village'], placement: original.placement };
assert.equal(store(source), sourceVersion);
const rows = visits.map(({ request, summary, pair, report, images, visit }) => {
  const { scope, placement, paving } = JSON.parse(pair), files = { site: scope.site, request: store(request), summary: store(summary), pair: store(pair), report: store(report) };
  assert.equal(JSON.parse(report).manifestSha256, seal, 'The visits were played on another build');
  return { files, visuals: Object.fromEntries(Object.entries(images).map(([name, bytes]) => [name, store(bytes)])),
    scope: { ...scope, biome, classification: 'village', origin: visit.origin, turns: visit.turns, placementAuthority: 'ordinary', servicePath: 'ordinary', placementSha256: sha(placement),
      pavingSha256: sha(paving), baselineSha256: hash(openVillagePlacementStage(placement, scope).stage.before), runtimeDependenciesSha256: seal } };
});
const artifactSha256 = store({ subject, source: { commit: frozen.builderHead, tree: frozen.builderTree, path: original.source.path, blob: original.source.blob, payloadSha256: sourceVersion }, closure,
  isoClaims: prefabChecks, materials: { native: JSON.parse(source).voxels.length }, contacts: entry.placement.foundations.length, doors: entry.placement.entrances.length,
  archivedPhysicalSha256: rows[0].files.summary, rendererScope: { seal, reports: rows.map(row => row.files.report) }, exportedVisuals: { sha256: store(rows.map(row => row.visuals)), views: 8 },
  reservedWitness: { selfService: visits[0].visit.source, workers: [], covenant: contract.temple.covenant } });
const out = resolve(output), artifacts = join(out, 'artifacts');
await mkdir(artifacts, { recursive: true });
for (const [pin, bytes] of keep) await writeFile(join(artifacts, pin), bytes, { flag: 'wx' });
const { results: [prefabReview] } = await preparePrefabReviewPacket({ root, builderEvidence: artifacts, pendingBuilder: resolve(builder), manifest: { schema: 'mythwrought.prefab-review-manifest.v1',
  candidates: [{ ...subject, placement: entry.placement, payload: join(artifacts, sourceVersion), artifact: join(artifacts, artifactSha256), artifactSha256, closure: closurePaths }] } });
assert.equal(prefabReview.status, 'ready-for-owner-review', JSON.stringify(prefabReview.missing));
const evidence = new Map(), open = bytes => {
  evidence.set(sha(bytes), JSON.parse(bytes).evidence);
  return openProductionQualificationReceipt({ bytes, expectedSha256: sha(bytes), readArtifact: pin => keep.get(pin),
    verifyAssertion: ({ receipt, check, reference, bytes }) => hash(evidence.get(receipt.sha256)?.[check]) === hash(reference) && sha(bytes) === reference.artifactSha256 });
};
const prefabBytes = Buffer.from(prefabReview.unsignedReceipt), prefab = await open(prefabBytes);
const siteBytes = rows.map(({ scope, files }) => json({ schema: 'mythwrought.production-qualification-receipt.v1', kind: 'site', subject, scope,
  evidence: Object.fromEntries(Object.entries({ bearing: files.pair, road: files.pair, gameplay: files.report, settingsSave: files.report, offlineRecovery: files.report })
    .map(([assertion, artifactSha256]) => [assertion, { assertion, artifactSha256 }])) }));
const sites = await Promise.all(siteBytes.map(open)), assessment = assessOriginalProductionIntake({ entry, prefab, sites, expectedScopes: rows.map(({ scope }) => scope) });
assert.equal(assessment.state, 'ready-for-owner-write', JSON.stringify(assessment));
await verifyReviewedVillageTemple({ entry, prefab, sites, artifacts: rows.map(({ files }) => files), readArtifact: pin => keep.get(pin) });
const review = { schema: 'mythwrought.village-temple-unsigned-owner-packet.v1', state: 'ready-for-independent-owner-review', canonicalId, sourceVersion, role, visitedManifestSha256: seal,
  prefabArtifactSha256: artifactSha256, prefabReceiptSha256: sha(prefabBytes), siteReceiptSha256: siteBytes.map(sha), expectedScopes: rows.map(({ scope }) => scope),
  reviewedVillageTempleArtifacts: rows.map(({ files }) => files), signed: false, authority: false, writerInvoked: false };
for (const [name, bytes] of [['entry.unsigned.json', json(entry)], ['prefab.unsigned.json', prefabBytes], ['site1.unsigned.json', siteBytes[0]], ['site2.unsigned.json', siteBytes[1]], ['review.json', json(review)]])
  await writeFile(join(out, name), bytes, { flag: 'wx' });
console.log(JSON.stringify({ state: review.state, canonicalId, role, sites: rows.map(({ scope }) => scope.site), signed: false }));
