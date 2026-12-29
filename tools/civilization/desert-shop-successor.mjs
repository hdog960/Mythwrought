import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { desertShopLineage } from '../../src/civilization/desert-shop-lineage.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const edits = new Map([
  ['r2:jeweler:desert:small:04', [[25, 9, 13], [12, 11, 6], [14, 14, 25], [11, 14, 28], [10, 15, 24], [18, 18, 18]]],
  ['r2:jeweler:desert:medium:01', [[0, 2, 0], [0, 3, 0], [0, 4, 0], [0, 5, 0], [0, 6, 0], [1, 7, 1], [4, 7, 1], [7, 7, 1], [10, 7, 1], [13, 7, 1], [16, 7, 1], [19, 7, 1], [1, 7, 21], [4, 7, 21], [7, 7, 21], [10, 7, 21], [13, 7, 21], [16, 7, 21], [19, 7, 21]]],
  ['r2:bookshop:desert:large:04', [[11, 10, 6], [25, 11, 40], [14, 12, 28], [25, 14, 39], [25, 13, 39], [25, 12, 39], [23, 15, 35], [35, 17, 28], [35, 16, 28], [35, 15, 28], [35, 18, 24], [38, 19, 20], [6, 21, 40]]],
]);

export function deriveDesertShop(original, blueprint) {
  const row = desertShopLineage(original.canonicalId);
  assert(row && blueprint.id === row.canonicalId);
  assert.notEqual(original.versionBasis, 'compiled-cells-and-source');
  assert.deepEqual([original.version,original.sourcePath,original.sourceBlob],
    [row.predecessor,row.sourcePath,row.sourceBlob]);
  assert.equal(digest(blueprint), row.predecessor);
  const next = structuredClone(blueprint);
  for (const [x,y,z] of edits.get(row.canonicalId)) {
    const v = next.voxels.find(c => c.x === x && c.y === y && c.z === z);
    if (row.canonicalId === 'r2:jeweler:desert:medium:01') {
      assert.deepEqual([v.kind,v.material], y === 7 ? ['roof','pack3:023'] : ['wall','pack2:015']);
      v.material = 'pack2:013';
    } else {
      assert.equal(v, undefined);
      next.voxels.push({x,y,z,kind:'support',material:'pack2:013'});
    }
  }
  assert.equal(digest(next), row.sourceVersion);
  return next;
}
