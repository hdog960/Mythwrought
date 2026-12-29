import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { arcaneRimLineage } from '../../src/civilization/arcane-rim-lineage.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function deriveArcaneRim(original, blueprint) {
  const row = arcaneRimLineage(original.canonicalId);
  assert(row && blueprint.id === row.canonicalId);
  assert.notEqual(original.versionBasis, 'compiled-cells-and-source');
  assert.deepEqual([original.version,original.sourcePath,original.sourceBlob],
    [row.predecessor,row.sourcePath,row.sourceBlob]);
  assert.equal(digest(blueprint), row.predecessor);
  const next = structuredClone(blueprint);
  const cells = new Map(blueprint.voxels.map(v => [[v.x,v.y,v.z].join(),v]));
  assert.equal(cells.size, blueprint.voxels.length);
  const roof = (x,y,z) => cells.get([x,y,z].join())?.kind === 'roof';
  let count = 0;
  for (const v of next.voxels) {
    const {x,y,z} = v;
    if (v.kind !== 'roof' || !roof(x,y+1,z)) continue;
    if (roof(x-1,y+1,z) && roof(x+1,y+1,z) &&
        roof(x,y+1,z-1) && roof(x,y+1,z+1)) continue;
    assert.equal(v.material, row.material);
    v.material = 'pack2:013';
    count++;
  }
  assert.equal(count, row.count);
  assert.equal(digest(next), row.sourceVersion);
  return next;
}
