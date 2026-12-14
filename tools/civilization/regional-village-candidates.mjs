import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

/** Build a native comparison catalog in memory. No production approval or storage writes. */
export async function loadRegionalVillageCandidates({ builder, biome, innPath, stablePath, barnPath, bathPath, onGeometryRead }) {
  const { builderHead, builderTree, ledger, sources, createBuildingCatalog } = await openPinnedBuilderSources(builder);
  const admissions = [], candidates = new Map(), overlays = new Map(), loaded = new Map();
  const archives = [];
  if (innPath) archives.push([innPath, row => row.reception?.liveCoverage]);
  if (stablePath) archives.push([stablePath, row => row.shelter?.liveCoverage]);
  if (barnPath) archives.push([barnPath, row => row.workday?.occupation === 'barn-worker']);
  if (bathPath) archives.push([bathPath, row => row.workday?.occupation === 'bath-attendant' && row.workday.liveCoverage]);
  for (const [path, hasEvidence] of archives) {
    const archive = await readFile(path);
    const report = JSON.parse(path.endsWith('.gz') ? gunzipSync(archive) : archive);
    assert.deepEqual([report.builderHead, report.builderTree], [builderHead, builderTree]);
    const digest = createHash('sha256').update(archive).digest('hex');
    const applicable = report.results.filter(row => row.biome === biome && hasEvidence(row));
    assert.ok(applicable.length > 0, 'Missing a source-bound regional role for ' + biome);
    for (const row of applicable) {
      const { canonicalId, sourceVersion } = row, source = sources.get(canonicalId);
      assert.equal(row.state, 'native-compatible');
      assert.deepEqual([source.version, source.sourcePath, source.sourceBlob], [sourceVersion, row.producer.path, row.producer.blob]);
      assert.equal(candidates.has(canonicalId), false);
      const original = { ...source, sourceSelection: 'bounded' };
      const receipt = 'sha256:' + digest + '#' + canonicalId;
      candidates.set(canonicalId, { original, filename: resolve(path + '.geometry', sourceVersion + '.json.gz') });
      admissions.push({ canonicalId, sourceVersion, settlements: ['village'], placement: row.placement,
        receipts: { structural: receipt, visual: receipt, functional: receipt, placement: receipt, approval: 'isolated-planner-rehearsal-only' } });
      if (row.fixtureOverrides.length) overlays.set(canonicalId, { fixtureOverlays: {
        [canonicalId]: { sourceVersion, overrides: row.fixtureOverrides },
      } });
    }
  }
  const catalog = createBuildingCatalog(ledger, {
    sources: [...candidates.values()].map(row => row.original), admissions,
    async loadSource({ canonicalId, version }) {
      if (!loaded.has(canonicalId)) {
        const payload = gunzipSync(await readFile(candidates.get(canonicalId).filename));
        onGeometryRead();
        assert.equal(createHash('sha256').update(payload).digest('hex'), version);
        const blueprint = JSON.parse(payload);
        assert.equal(blueprint.id, canonicalId);
        loaded.set(canonicalId, blueprint);
      }
      return loaded.get(canonicalId);
    },
  });
  return { catalog, overlays, versions: new Set(candidates.keys()) };
}
