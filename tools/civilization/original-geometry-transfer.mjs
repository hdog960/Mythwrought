import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { readPinnedBlueprint } from './pinned-builder-sources.mjs';

/** Reuse exactly pinned portable geometry, including compiled-source versions. */
export async function openPinnedOriginalGeometryTransfers(directory, { builderHead, builderTree, manifestSha256 }) {
  const manifestBytes = await readFile(resolve(directory, 'manifest.json'));
  assert.equal(createHash('sha256').update(manifestBytes).digest('hex'), manifestSha256, 'Original geometry transfer manifest differs');
  const manifest = JSON.parse(manifestBytes);
  assert.equal(manifest.builderTree, builderTree, 'Original geometry transfer Builder tree differs');
  const loadSource = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, async readBytes(name, bytes) {
    const packed = await readFile(resolve(directory, name + '.gz')).catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    return packed ? gunzipSync(packed, { maxOutputLength: bytes }) : readFile(resolve(directory, name));
  } });
  return source => loadSource({ ...source, sourceSelection: 'bounded' });
}

export async function readOriginalGeometryTransfer(inherited, source, directory, loadPinnedTransfer) {
  if (loadPinnedTransfer) return { blueprint: await loadPinnedTransfer(source), archiveRead: false };
  if (!directory || source.versionBasis === 'compiled-cells-and-source') return readPinnedBlueprint(inherited, source, directory);
  const packed = await readFile(resolve(directory, source.version + '.json.gz')).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (!packed) return readPinnedBlueprint(inherited, source, directory);
  const bytes = gunzipSync(packed);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), source.version, 'Transferred original geometry differs from the frozen version');
  const blueprint = JSON.parse(bytes);
  assert.equal(blueprint.id, source.producerId ?? source.canonicalId, 'Transferred blueprint differs from the frozen original identity');
  return { blueprint, archiveRead: false };
}
