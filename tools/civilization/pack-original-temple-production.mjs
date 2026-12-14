import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { review } from '../../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, installedFile, ...terrainFiles] = process.argv.slice(2);
assert.ok(builder && production && output && installedFile && terrainFiles.length >= 2 && terrainFiles.length <= 4 &&
  new Set(terrainFiles).size === terrainFiles.length, 'Pass BUILDER PRODUCTION OUTPUT INSTALLED and two to four distinct native City reports.');
const began = performance.now();
const canonicalId = 'r2:temple:desert:medium:04';
const archivedGeometry = 'negative1247-v55-eastern-desert-town';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const receipt = bytes => 'sha256:' + sha(bytes) + '#' + canonicalId;
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const original = sources.get(canonicalId), metadata = inherited.get(canonicalId), sourceVersion = original.version;
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.deepEqual([metadata.category, metadata.biome, metadata.size], ['temple', 'desert', 'medium']);
assert.equal(git('rev-parse', builderHead + ':' + original.sourcePath), original.sourceBlob);
assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !packet.admissions.some(row => row.canonicalId === canonicalId));

const [payloadBytes, visualBytes, installedBytes, ...terrainBytes] = await Promise.all([
  readFile(resolve(production, '..', archivedGeometry, sourceVersion + '.json.gz')),
  readFile(resolve(builder, 'docs/building-pool/unified', original.visualEvidence)), readFile(installedFile), ...terrainFiles.map(path => readFile(path)),
]);
const payload = gunzipSync(payloadBytes), blueprint = JSON.parse(payload);
assert.equal(authenticatePinnedBlueprint(blueprint, original), sourceVersion);
const { captures, sourceRef, sourceBlob, version } = JSON.parse(visualBytes);
assert.deepEqual([sourceRef, sourceBlob, version], [original.sourceRef, original.sourceBlob, sourceVersion]);
assert.ok(captures.length >= 6 && captures.every(row => row.mode === 'physical' && row.gpuError === 0 && row.foreground > 0));

const installed = JSON.parse(installedBytes), { temple } = installed;
assert.ok(installed.pass && temple.exactColdRecovery && temple.duplicateDiscoveryRetainsExactBytes && temple.footsteps.length > 2);
assert.deepEqual(installed.errors, []);
assert.deepEqual([installed.scope, installed.placementSha256, installed.pavedStageSha256],
  [review.scope, review.placementSha256, review.pavedStageSha256]);
assert.deepEqual(temple.plot, review.selection.find(row => row.canonicalId === canonicalId));
const altar = blueprint.routeTargets.find(target => target.name === 'Southeast altar chapel');
const { x, y, z } = altar;
assert.ok(blueprint.nativeMaterialOverrides.some(({ at, asset }) => asset === 'live:wood' && at.join(',') === [x, y - 1, z].join(',')));
const { witness, discovery } = temple;
assert.deepEqual([witness.canonicalId, witness.sourceVersion, witness.placementDigest, witness.point],
  [canonicalId, sourceVersion, review.placementSha256, tradePlacementTransform(blueprint, temple.plot)([x, y, z])]);
assert.deepEqual(JSON.parse(discovery.request.evidence), witness);
assert.equal(discovery.request.source, 'divinity-discovery');
assert.equal(JSON.parse(discovery.outcome).covenant, temple.covenant);
assert.equal(temple.covenant, 'divinity:covenant:veiled-order');

const placements = terrainBytes.map(bytes => {
  const proof = JSON.parse(bytes), result = proof.results.find(row => row.canonicalId === canonicalId);
  assert.deepEqual([proof.builderHead, proof.builderTree, result.sourceVersion], [builderHead, builderTree, sourceVersion]);
  assert.ok(proof.saveUnchanged && proof.site.biome === metadata.biome && settlementClassForSite(proof.site.id) === 'city');
  assert.equal(result.state, 'native-placement');
  const { accepted } = result;
  assert.ok(accepted.turns === 0 && accepted.foundations > 0 && accepted.mountedEntrances.length === 2 &&
    accepted.interiors.reachedPositions >= blueprint.routeTargets.length && accepted.interiors.clearRouteEdges > 0);
  return { seed: proof.seed, site: proof.site.id, ...accepted, evidence: receipt(bytes) };
});
assert.equal(new Set(placements.map(row => row.seed)).size, placements.length);
const { createTradeFixtureContract } = await import(pathToFileURL(resolve(builder, 'tools/building-pool/fixture-placement-contracts.mjs')));
const placement = createTradeFixtureContract(blueprint, { sourceVersion, turns: 0, maxFoundationCells: 3000 });
assert.deepEqual([placement.dimensions, placement.orientations], [metadata.dimensions, [0]]);
catalog.sources.push({ ...original, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: original.sourcePath,
  sourceExport: original.sourceExport, sourceBlob: original.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = archivedGeometry;
const outcome = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  entries: [{ canonicalId, sourceVersion, classes: ['city'], turns: 0, role: 'original temple and Religion service',
    native: placements[0].evidence, versionScopedPlacements: placements, originalVisual: receipt(visualBytes),
    functional: receipt(installedBytes), installedStage: witness.placementDigest, covenant: temple.covenant, archivedGeometry,
    source: { path: original.sourcePath, blob: original.sourceBlob }, placement }],
  payloads: new Map([[sourceVersion, payload]]),
});
console.log(JSON.stringify({ ...outcome, sourceReads: 1, milliseconds: Math.round(performance.now() - began) }));
