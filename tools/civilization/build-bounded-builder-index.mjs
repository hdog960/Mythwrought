import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, directory, ...extra] = process.argv.slice(2);
assert.ok(builder && directory && !extra.length, 'Pass pinned Builder and an existing bounded geometry directory.');
const [{ builderHead, builderTree, ledger, sources, createBuildingCatalog }, manifest] = await Promise.all([
  openPinnedBuilderSources(builder),
  readFile(join(directory, 'manifest.json'), 'utf8').then(JSON.parse),
]);
assert.equal(manifest.builderHead, builderHead);
assert.equal(manifest.builderTree, builderTree);
assert.ok(Array.isArray(manifest.records) && manifest.records.length > 0);
const projected = manifest.records.map(({ canonicalId, version, sourceBlob, sourcePath, sourceExport, producerId }) => {
  const original = sources.get(canonicalId);
  assert.ok(original && original.version === version && original.sourceBlob === sourceBlob &&
    original.sourcePath === sourcePath && original.sourceExport === sourceExport &&
    (original.producerId ?? canonicalId) === producerId, 'Bounded geometry identity changed for ' + canonicalId);
  return { ...original, sourceSelection: 'bounded' };
});
const loadSource = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead,
  readBytes() { assert.fail('Opening the source index read geometry'); },
});
const catalog = createBuildingCatalog(ledger, { sources: projected, loadSource });
assert.equal(catalog.query().length, 3030);
assert.equal(catalog.query().filter(entry => entry.sourceVersion).length, projected.length);
assert.equal(catalog.query().filter(entry => entry.settlements.length).length, 0);

const index = Buffer.from(JSON.stringify({ schema: 'mythwrought.bounded-builder-catalog.v1',
  geometry: manifest, ledger, sources: projected }) + '\n');
await writeFile(join(directory, 'catalog.json'), index, { flag: 'wx' });
console.log(JSON.stringify({ builderHead, builderTree, catalogIdentities: catalog.query().length,
  availableGeometry: projected.length, indexBytes: index.length, indexSha256: createHash('sha256').update(index).digest('hex'),
  geometryReadsDuringOpen: 0, productionAdmissions: 0 }, null, 2));
