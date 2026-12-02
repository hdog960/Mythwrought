import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createBuildingCatalog } from '../src/building-pool/unified/catalog.mjs';
import { loadInheritedBuilding } from '../src/building-pool/unified/source-loader.mjs';
import { validateBlueprint } from '../src/building-pool/roadmap-4a/schema.mjs';

const root = new URL('../', import.meta.url);
const directory = new URL('docs/building-pool/unified/', root);
const readJson = async name => JSON.parse(await readFile(new URL(name, directory)));
const ledger = await readJson('ownership-ledger.json');
const recovery = await readJson('recovered-state-knowledge.json');

test('the complete catalog filters by canonical metadata and withholds unqualified designs', async () => {
  const catalog = createBuildingCatalog(ledger, {
    sources: recovery.rows,
    loadSource: () => assert.fail('metadata and settlement refusal must stay lazy'),
  });
  assert.equal(catalog.query().length, 3030);
  assert.deepEqual([
    ...new Set(catalog.query({ category: 'embassy', biome: 'snow' }).map(row => row.biome)),
  ], ['snow']);
  assert.equal(catalog.query({ category: 'embassy', biome: 'snow', size: 'medium' }).length, 3);
  for (const settlement of ['village', 'town', 'city']) {
    assert.deepEqual(catalog.query({ settlement }), []);
    assert.equal(await catalog.loadBlueprint(recovery.rows[0].canonicalId, { settlement }), null);
  }
});

test('the recovered 4A blueprints replay from the pinned original producers and schema', async () => {
  const catalog = createBuildingCatalog(ledger, { sources: recovery.rows, loadSource: loadInheritedBuilding });
  assert.equal(recovery.rows.length, 17);
  const validatedPaths = new Set();
  for (const source of recovery.rows) {
    if (!validatedPaths.has(source.sourcePath)) {
      const bytes = await readFile(new URL(source.sourcePath, root));
      const blob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
      assert.equal(blob, source.sourceBlob);
      validatedPaths.add(source.sourcePath);
    }
    const blueprint = await catalog.inspectBlueprint(source.canonicalId, source.sourceBlob);
    const report = validateBlueprint(blueprint);
    assert.equal(report.occupiedCells, source.placements);
    assert.equal(report.walkableCells, source.navigation);
    assert.equal(report.rooms, source.rooms);
    assert.deepEqual(blueprint.bounds, source.dimensions);
  }
});

test('concurrent loads for the same version share work and refused loads do not leak capacity', async () => {
  let release;
  let loads = 0;
  const catalog = createBuildingCatalog(ledger, {
    sources: recovery.rows,
    maxConcurrentLoads: 1,
    loadSource: source => {
      loads++;
      return new Promise(resolve => { release = () => resolve({ id: source.canonicalId }); });
    },
  });
  const [first, second] = recovery.rows;
  assert.equal(await catalog.inspectBlueprint(first.canonicalId, 'old-version'), null);
  const pending = catalog.inspectBlueprint(first.canonicalId);
  const duplicate = catalog.inspectBlueprint(first.canonicalId);
  await assert.rejects(catalog.inspectBlueprint(second.canonicalId), /load limit/);
  release();
  assert.strictEqual(await pending, await duplicate);
  assert.equal(loads, 1);
  const next = catalog.inspectBlueprint(second.canonicalId);
  await Promise.resolve();
  release();
  assert.equal((await next).id, second.canonicalId);
});

test('settlement access requires a complete admission for the exact geometry version', async () => {
  const source = recovery.rows[0];
  const admission = {
    canonicalId: source.canonicalId,
    sourceVersion: source.sourceBlob,
    settlements: ['city', 'town'],
    receipts: {
      structural: 'fixture/structure', functional: 'fixture/function', visual: 'fixture/visual',
      placement: 'fixture/placement', approval: 'fixture/approval',
    },
    placement: {
      canonicalId: source.canonicalId, sourceVersion: source.sourceBlob, dimensions: source.dimensions,
      foundations: [[1, 1]], entrances: [{ at: [1, 1, 0], facing: 'north', road: true }],
      orientations: [0], setbacks: 0, surfaceKinds: ['ground'],
      maxFoundationDepth: 0, maxFoundationCells: 0, maxSurfaceRise: 0,
    },
  };
  const options = { sources: [source], loadSource: loadInheritedBuilding };
  assert.throws(() => createBuildingCatalog(ledger, {
    ...options, admissions: [{ ...admission, sourceVersion: 'old-version' }],
  }), /incomplete or stale/);
  assert.throws(() => createBuildingCatalog(ledger, {
    ...options, admissions: [{ ...admission, receipts: {} }],
  }), /incomplete or stale/);

  const catalog = createBuildingCatalog(ledger, { ...options, admissions: [admission] });
  const available = catalog.query({ settlement: 'city', biome: 'snow' });
  assert.deepEqual(available.map(row => row.canonicalId), [source.canonicalId]);
  assert.equal(await catalog.loadBlueprint(source.canonicalId, { settlement: 'village' }), null);
  assert.equal(await catalog.loadBlueprint(source.canonicalId, {
    settlement: 'town', version: 'old-version',
  }), null);
  const building = await catalog.loadBlueprint(source.canonicalId, { settlement: 'town' });
  assert.equal(building.id, source.canonicalId);

  const request = { settlement: 'city', origin: [0, 10, 0], turns: 0 };
  const world = {
    surfaceAt: () => ({ topY: 9, kind: 'ground', bearing: true }),
    isClear: () => true, canUseEntrance: () => true, canConnectRoad: () => true,
  };
  assert.equal(catalog.planPlacement(source.canonicalId, request, world).ok, true);
  assert.equal(catalog.planPlacement(source.canonicalId, { ...request, settlement: 'village' }, world), null);
});
