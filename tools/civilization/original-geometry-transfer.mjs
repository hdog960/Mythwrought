import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { readPinnedBlueprint } from './pinned-builder-sources.mjs';

export async function readOriginalGeometryTransfer(inherited, source, directory) {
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
