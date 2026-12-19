import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { chunkCoord } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';

export const indexedRoofFixtures = {
  'snow-small': { canonicalId: 'r1:house:snow:small:003', alignment: [5, 14, 6], asset: 'pack3:025', section: 1, count: 56,
    sourceVersion: '36de683cb4b88c7fed96e38ac076088bed54a76eb69e2da0035304b86fee7d8d' },
  'snow-medium': { canonicalId: 'r1:house:snow:medium:004', alignment: [4, 13, 6], asset: 'pack3:025', section: 1, count: 60,
    sourceVersion: '3e4cefa2b7c4e6ca8ad8ac84892a145d94a1efe933ed3de0ba9a1629d5c46270' },
  'snow-large-mixed': { canonicalId: 'r1:house:snow:large:003', alignment: [4, 10, 8], section: 1, count: 54,
    sourceVersion: '17c62a4b1076ad7c1a17993913935e5e6a348779da4c0ab2c91a76fbe4411161' },
  'temperate-small': { canonicalId: 'r1:house:temperate:small:002', alignment: [7, 14, 7], asset: 'pack3:023', section: 0, count: 45,
    sourceVersion: 'ed2c0a885d59b0f09f5a716746527357833fca385b840d7d0c6054c073a10593' },
  'desert-compact-medium': { canonicalId: 'r1:house:desert:medium:002', alignment: [6, 4, 7], asset: 'pack3:024', section: 0, count: 81,
    sourceVersion: '44cf4e2008c32dc16da4366ed5814ca6d09be7d002f424c83ec20b0349a6cc95', compact: true, elevationOffset: 9 },
  'desert-contact-medium': { canonicalId: 'r1:house:desert:medium:005', alignment: [2, 14, 4], asset: 'pack3:024', section: 0, count: 84,
    sourceVersion: '14a3ebea74e6b547f83734000a1bc113b29dcd366aaedf658bc020f4c9ea555f', compact: true, contacts: true },
  'desert-contact-upper': { canonicalId: 'r1:house:desert:medium:005', alignment: [2, 14, 4], asset: 'pack3:024', section: 1, count: 84,
    sourceVersion: '14a3ebea74e6b547f83734000a1bc113b29dcd366aaedf658bc020f4c9ea555f', compact: true, contacts: true },
  'desert-windcatcher': { canonicalId: 'r1:house:desert:medium:003', alignment: [5, 13, 6], asset: 'pack3:024', section: 0, count: 80,
    sourceVersion: '97cb15f6c6689bb2677a1756cf707cae1dc9eb9657f52e0801e6c55d578824b8', compact: true },
  'forest-compact-cottage': { canonicalId: 'r1:house:enchanted-forest:small:002', alignment: [4, 14, 5], asset: 'pack3:023', section: 1, count: 66,
    sourceVersion: 'cc6667ba5280b4e2dffa446aaa90cfb62998b2491902c6da73c065237e5ca844', compact: true, legacySource: true },
};

export const literalRoofMaterialFixtures = {
  'snow-large-literal': { canonicalId: 'r1:house:snow:large:002', alignment: [7, 14, 4], asset: 'pack3:025',
    section: 1, count: 72, compact: true, legacySource: true,
    sourceVersion: '0dfd04ab52434257ce104837c349692102b4d2070eee646ea3c71f8a23b236a0' },
};

export async function readOriginalRoof({ sourceVersion, canonicalId, asset, alignment, section, count, elevationOffset = 0, chunkX = 0, chunkZ = 0, fixturePath }, input) {
  const payload = gunzipSync(await readFile(fixturePath ?? input ?? new URL('../../assets/civilization/ordinary-desert-production/housing/' +
    sourceVersion + '.json.gz', import.meta.url)));
  assert.equal(createHash('sha256').update(payload).digest('hex'), sourceVersion);
  const blueprint = JSON.parse(payload);
  assert.equal(blueprint.id, canonicalId);
  const geometry = blueprint.placements.filter(cell => asset ? cell.asset === asset : cell.asset.startsWith('pack3:'))
    .map(row => ({ at: row.at.map((value, axis) => value + alignment[axis]), asset: row.asset, orientation: row.orientation }))
    .filter(({ at: [x, y, z] }) => chunkCoord(x) === chunkX && chunkCoord(z) === chunkZ && runtimeSectionForY(y) === section);
  assert.equal(geometry.length, count);
  assert.ok(geometry.every(row => ['none', 'north'].includes(row.orientation)));
  return { canonicalId, sourceVersion, geometry: geometry.map(({ at: [x, y, z], asset }) => {
    assert.equal(runtimeSectionForY(y + elevationOffset), section);
    return { at: [x - chunkX * 16, y + elevationOffset, z - chunkZ * 16], asset, orientation: 'north' };
  }) };
}
