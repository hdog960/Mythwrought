import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { createPack3LiveBridge, matchesPack3OverlayGeneration, pack3OverlayKey } from '../src/builder-assets/pack3-live.mjs';
import { alphaBuildingDisposition, frozenAlphaBuildingDisposition, allowsNewAlphaBuilding, requireNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { inspectSettlementCatalogCapacity, isSettlementSizeEligible, openSettlementCatalogOffer,
  representedSettlementFunctions } from '../src/civilization/settlement-catalog-offer.mjs';
import { VoxelWorld } from '../src/voxel.mjs';
import { alphaQualificationQueue } from '../tools/civilization/builder-handoff-reconciliation.mjs';

const sha = input => createHash('sha256').update(input).digest('hex');
const read = path => readFile(new URL('../' + path, import.meta.url));
const censusBytes = await read('docs/developer-checkpoints/evidence/2026-12-14/original-building-architecture-3030-v1200-native.json.gz');
const { rows: census } = JSON.parse(gunzipSync(censusBytes));
const archive = new Map(census.map(row => [row.canonicalId, row]));
const asEntry = ([canonicalId, sourceVersion]) => ({ canonicalId, sourceVersion });
const groupKey = row => [row.biome, row.category, row.size].join('/');

const successor = JSON.parse(await read('docs/developer-checkpoints/evidence/2026-12-19/mirage-alpha-source-revision/source-adjunct.json')).rows[0];
const active = row => row.canonicalId === successor.previous[0] && row.sourceVersion === successor.previous[1]
  ? { ...row, sourceVersion: successor.next[1] } : row;

test('only the exact fireplace omission succeeds its frozen source for new Alpha intake', async () => {
  const previous = asEntry(successor.previous), next = asEntry(successor.next);
  assert.deepEqual(alphaBuildingScope.originals.find(([id]) => id === previous.canonicalId), successor.previous);
  const payload = gunzipSync(await read('docs/developer-checkpoints/evidence/2026-12-19/mirage-alpha-source-revision/revised-fireplace-omission.json.gz'));
  assert.equal(sha(payload), next.sourceVersion);
  assert.equal(JSON.parse(payload).id, next.canonicalId);
  requireNewAlphaBuilding(next);
  assert.throws(() => requireNewAlphaBuilding(previous), /outside/);
  assert.throws(() => requireNewAlphaBuilding({ ...next, sourceVersion: '0'.repeat(64) }), /outside/);
  assert.throws(() => requireNewAlphaBuilding({ ...next, canonicalId: 'r1:house:desert:small:006' }), /outside/);
  const versions = census.map(active);
  assert.equal(versions.filter(allowsNewAlphaBuilding).length, 1515);
  assert.equal(new Set(versions.map(r => r.sourceVersion)).size, 3030);
  assert.throws(() => alphaQualificationQueue([{ ...previous, action:'production-admitted' }]), /Unknown/);
});

test('Alpha 1515 partitions every exact frozen original and preserves installed approvals', async () => {
  const originals = alphaBuildingScope.originals;
  assert.equal(sha(censusBytes), alphaBuildingScope.censusSha256);
  assert.equal(originals.length, 3030);
  assert.equal(new Set(originals.map(([id]) => id)).size, 3030);
  assert.equal(new Set(originals.map(([, version]) => version)).size, 3030);
  assert.deepEqual(Object.fromEntries([...Map.groupBy(originals, row => row[2])].map(([key, rows]) => [key, rows.length])),
    { alpha: 1515, beta: 1515 });
  assert.equal(sha(JSON.stringify(originals.map(row => row.slice(0, 2)))), alphaBuildingScope.inventoryDigest);
  for (const [id, version, disposition, why] of originals) {
    assert.equal(archive.get(id).sourceVersion, version);
    assert.ok(why.length);
    assert.equal(frozenAlphaBuildingDisposition(id, version), disposition);
    assert.equal(alphaBuildingDisposition(id, active(archive.get(id)).sourceVersion), disposition);
    if (disposition === 'beta') {
      const representative = archive.get(why[1]);
      assert.equal(groupKey(representative), groupKey(archive.get(id)));
      assert.ok(allowsNewAlphaBuilding(active(representative)));
    }
  }
  const packed = await read('assets/civilization/ordinary-desert-production/production-approvals.json.gz');
  const { admissions } = JSON.parse(gunzipSync(packed));
  const approvals = new Map(admissions.map(row => [row.canonicalId, row.sourceVersion]));
  const baseline = originals.filter(row => row[3].includes('published-general-approval'));
  assert.equal(baseline.length, 210);
  assert.equal(sha(JSON.stringify(admissions.slice(0, baseline.length))), alphaBuildingScope.approvalsDigest);
  assert.equal(approvals.size, admissions.length);
  for (const [id, version] of baseline) assert.equal(approvals.get(id), version);
  assert.ok(admissions.every(allowsNewAlphaBuilding));
  assert.equal(alphaBuildingDisposition('unknown'), undefined);
  assert.equal(alphaBuildingDisposition(originals[0][0], '0'.repeat(64)), undefined);
});

test('Alpha coverage retains each biome, class and original category', () => {
  const included = census.map(active).filter(allowsNewAlphaBuilding);
  const groups = Map.groupBy(included, groupKey);
  assert.equal(groups.size, 675);
  assert.ok([...groups.values()].every(group => group.length >= 2));
  let combinations = 0;
  for (const biome of new Set(census.map(row => row.biome))) {
    for (const classification of ['village', 'town', 'city']) {
      const categories = rows => [...new Set(rows.filter(row => row.biome === biome &&
        isSettlementSizeEligible(classification, row.size)).map(row => row.category))].sort();
      const all = categories(census), selected = categories(included);
      assert.deepEqual(selected, all);
      const roles = representedSettlementFunctions(classification, selected);
      assert.equal(roles.length, { village: 4, town: 5, city: 6 }[classification]);
      combinations++;
    }
  }
  assert.equal(combinations, 15);
});

test('the existing reconciliation schedules only retained originals and never counts scope as an admission', () => {
  const admitted = row => row[3].includes('published-general-approval');
  const rows = alphaBuildingScope.originals.map(row => ({ ...asEntry(row),
    action: admitted(row) ? 'production-admitted' : 'shared-correction', dependency: 'unchanged owner' }));
  const retained = rows.find(row => row.action !== 'production-admitted' && allowsNewAlphaBuilding(row));
  retained.runtimeEvidence = [{ currentDependencies: true, report: 'recent.json', digest: sha('recent'), serviceRefusal: 'covered pen blocked' },
    { currentDependencies: false, report: 'stale.json', digest: sha('stale'), serviceRefusal: 'previous scope refused' }];
  const queue = alphaQualificationQueue(rows);
  const pending = queue.pending['shared-correction'];
  const byId = new Map(rows.map(row => [row.canonicalId, row]));
  assert.deepEqual([rows.length, queue.generalApprovals, pending.length, queue.betaDeferred], [3030, 210, 1305, 1515]);
  assert.ok(pending.every(id => allowsNewAlphaBuilding(active(byId.get(id)))));
  assert.deepEqual(queue.sharedDependencies, [['unchanged owner', 1305]]);
  assert.deepEqual(queue.currentServiceRefusals, [{ canonicalId: retained.canonicalId, sourceVersion: retained.sourceVersion,
    report: 'recent.json', digest: sha('recent'), reason: 'covered pen blocked' }]);
  assert.throws(() => alphaQualificationQueue([{ ...rows[0], sourceVersion: '0'.repeat(64) }]), /Unknown or duplicate original/);
  assert.throws(() => alphaQualificationQueue([{ ...asEntry(alphaBuildingScope.originals.find(row => row[2] === 'beta')),
    action: 'production-admitted' }]), /existing general approval/);
});

test('new offers exclude an exact Beta original while its saved catalog identity remains readable', async () => {
  const site = { id: 'civ:surface-v1:-2130162699:2:2', biome: 'temperate', classification: 'village' };
  const { originals } = alphaBuildingScope;
  const deferred = originals.find(row => row[2] === 'beta' && archive.get(row[0]).biome === site.biome &&
    archive.get(row[0]).category === 'house' && archive.get(row[0]).size === 'small');
  const retained = originals.filter(row => row[2] === 'alpha' && archive.get(row[0]).biome === site.biome &&
    archive.get(row[0]).category === 'house' && archive.get(row[0]).size === 'small').slice(0, 8);
  const records = [...retained, deferred].map(row => {
    const entry = asEntry(row);
    return { ...entry, category: 'house', biome: site.biome, size: 'small', settlements: ['village'], placement: entry };
  });
  const saved = records.at(-1);
  const catalog = { get: id => records.find(entry => entry.canonicalId === id), query: () => records, planPlacement: () => ({ ok: true }),
    loadBlueprint: async (id, { version }) => records.find(entry => entry.canonicalId === id && entry.sourceVersion === version) };
  const oldOffer = openSettlementCatalogOffer({ catalog, site, isGeographicallyEligible: () => true });
  const newOffer = openSettlementCatalogOffer({ catalog, site, isGeographicallyEligible: allowsNewAlphaBuilding });
  assert.equal(oldOffer.plan(saved, {}).ok, true);
  assert.equal(newOffer.plan(saved, {}), null);
  assert.ok(!newOffer.candidates(0, []).includes(saved));
  assert.equal((await catalog.loadBlueprint(saved.canonicalId, { version: saved.sourceVersion })), saved);
  const oldCapacity = inspectSettlementCatalogCapacity({ catalog, ...site, residentCapacity: () => 2 });
  const newCapacity = inspectSettlementCatalogCapacity({ catalog, ...site, residentCapacity: () => 2, allowsNewAlphaBuilding });
  assert.equal(oldCapacity.qualifiedVersions, newCapacity.qualifiedVersions + 1);
});

test('the existing Pack 3 owner restores 80 exact archived Beta roof cells without writes', async () => {
  const bytes = await read('docs/developer-checkpoints/evidence/2026-12-14/original-civic-roof-v1132-stock-installed.json');
  assert.equal(sha(bytes), '27d2b82c5f320c1256d3a76b15f4f7c8ef31c4d754fd7029936a9632597e3d53');
  const { original, sourceVersion, placement, cold } = JSON.parse(bytes);
  assert.equal(alphaBuildingDisposition(original, sourceVersion), 'beta');
  assert.equal(cold.offline, true);
  assert.equal(cold.canonical, null);
  assert.equal(sha(cold.overlay), '3be96522ca19104a50f2ecdf440c1497efab0dda3574d9f87f615b93ca1b26d7');
  const world = new VoxelWorld(179);
  const key = pack3OverlayKey(world.seed);
  assert.equal(key, placement.storageKey);
  const storage = {
    getItem: name => name === key ? cold.overlay : null,
    setItem: () => assert.fail('historic restore wrote storage'),
    removeItem: () => assert.fail('historic restore removed storage'),
  };
  createPack3LiveBridge(world, storage);
  assert.equal(world.pack3Runtime.size(), 80);
  assert.ok(matchesPack3OverlayGeneration(world.pack3Runtime, cold.overlay));
  for (const { at, asset, orientation, authoredRoof } of placement.records) {
    const restored = world.pack3Runtime.get(at);
    assert.deepEqual([restored.asset, restored.yaw, restored.authoredRoof], [asset, orientation, authoredRoof]);
  }
});
