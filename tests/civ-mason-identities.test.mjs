import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { createBoundedBuildingSource } from '../src/civilization/bounded-building-source.mjs';
import { originalModulePlacement } from '../src/civilization/original-module-placement-contract.mjs';
import { isAlternateMasonId, matchesMasonSource } from '../src/civilization/stonemason-identities.mjs';

const alternates = alphaBuildingScope.originals.filter(([id, , disposition]) =>
  disposition === 'alpha' && /^r3a?:stonemason:[a-z-]+:(small|medium|large):[24]$/.test(id));

test('a mason placement requires its exact producer, canonical slot and Alpha version', () => {
  assert.equal(alternates.length, 15);
  const canonicalId = 'r3:stonemason:temperate:small:2';
  const [, version] = alternates.find(([id]) => id === canonicalId);
  const source = { id: 'r3a:stonemason:temperate:small:2', type: 'stonemason', biome: 'temperate', size: 'small', variant: 2 };
  assert.ok(matchesMasonSource(canonicalId, source, version));
  assert.ok(!matchesMasonSource(source.id, source, version));
  assert.ok(!matchesMasonSource(canonicalId, source, undefined));
  assert.ok(!isAlternateMasonId('r3a:stonemason:temperate:small:1'));
  for (const [otherId, otherVersion] of alternates) {
    if (otherId === canonicalId) continue;
    assert.ok(!matchesMasonSource(otherId, source, version));
    assert.ok(!matchesMasonSource(canonicalId, source, otherVersion));
  }
  for (const change of [{ id: canonicalId }, { variant: 4 }, { size: 'large' }, { type: 'armorer' }, { biome: 'snow' }]) {
    const altered = { ...source, ...change };
    assert.ok(!matchesMasonSource(canonicalId, altered, version));
    assert.throws(() => originalModulePlacement(altered, version, source.biome), /pinned producer/);
  }
});

test('pending transfer preserves all original mason bytes and aliases through the bounded reader',
  { skip: !process.env.BUILDER }, async () => {
    const { bindPendingWriterSources } = await import('../tools/civilization/prestige-qualification-flow.mjs');
    const { openOriginalServiceProduction } = await import('../tools/civilization/write-original-service-production.mjs');
    const { openPinnedBuilderSources, authenticatePinnedBlueprint } = await import('../tools/civilization/pinned-builder-sources.mjs');
    const root = fileURLToPath(new URL('../', import.meta.url)), builder = resolve(process.env.BUILDER);
    const frozen = await openPinnedBuilderSources(builder);
    const ports = await openOriginalServiceProduction(resolve(root, 'assets/civilization/ordinary-desert-production'), frozen);
    let aliases = 0;
    const pending = [];
    for (const [canonicalId, sourceVersion] of alternates) {
      const original = frozen.sources.get(canonicalId);
      const blueprint = await frozen.inherited.inspectBlueprint(canonicalId, sourceVersion);
      assert.equal(authenticatePinnedBlueprint(blueprint, original), sourceVersion);
      assert.ok(matchesMasonSource(canonicalId, blueprint, sourceVersion));
      assert.equal(originalModulePlacement(blueprint, sourceVersion, blueprint.biome).canonicalId, canonicalId);
      if (blueprint.id !== canonicalId) {
        aliases++;
        assert.throws(() => originalModulePlacement({ ...blueprint, id: canonicalId }, sourceVersion, blueprint.biome), /pinned producer/);
      }
      if (!ports.catalog.sources.some(row => row.canonicalId === canonicalId)) pending.push({ canonicalId, sourceVersion });
    }
    assert.equal(aliases, 8);
    for (let i = 0; i < pending.length; i += 6) {
      const entries = pending.slice(i, i + 6);
      const binding = await bindPendingWriterSources({ root, builder, entries });
      const { catalog, payloads } = binding.prepareTransfer(ports);
      const read = createBoundedBuildingSource(catalog.geometry, {
        expectedBuilderHead: frozen.builderHead, readBytes: name => payloads.get(name.slice(0, -5)),
      });
      for (const { canonicalId, sourceVersion } of entries) {
        const source = catalog.sources.find(row => row.canonicalId === canonicalId);
        const original = await frozen.inherited.inspectBlueprint(canonicalId, sourceVersion);
        assert.deepEqual(payloads.get(sourceVersion), Buffer.from(JSON.stringify(original)));
        assert.deepEqual(await read(source), original);
        if (source.producerId !== undefined && source.producerId !== canonicalId)
          await assert.rejects(read({ ...source, producerId: canonicalId }), /identity mismatch/);
      }
    }
  });

test('the shared module reader accepts only the pinned producer for each distinct mason alias', async () => {
  const { matchesModuleProducer } = await import('../src/civilization/original-material-workshops.mjs');
  const { masonAliases } = await import('../src/civilization/stonemason-identities.mjs');
  assert.equal(masonAliases.length, 8);
  for (const entry of masonAliases) {
    const { canonicalId, producerId } = entry;
    assert.ok(matchesModuleProducer(entry, producerId));
    assert.ok(!matchesModuleProducer(entry, canonicalId));
    assert.ok(!matchesModuleProducer({ ...entry, canonicalId: producerId }, producerId));
    for (const other of masonAliases) if (other !== entry) {
      assert.ok(!matchesModuleProducer(entry, other.producerId));
      assert.ok(!matchesModuleProducer({ ...entry, sourceVersion: other.sourceVersion }, producerId));
    }
  }
});
