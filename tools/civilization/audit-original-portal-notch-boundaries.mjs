import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { readOriginalStableDoorJamb } from '../../src/civilization/legacy-stable-doors.mjs';

const [transfers, output, ...extra] = process.argv.slice(2);
assert.ok(transfers && output && !extra.length, 'Pass the authenticated geometry transfer directory and a fresh report path');
const original = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-ten-house-doorways-mounted-sconce-native.json.gz', import.meta.url);
const baseline = await readFile(original);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { builderHead, builderTree, results } = JSON.parse(gunzipSync(baseline));
const portalRefusals = results.filter(row => row.failedCheck === 'materials-and-entrance' && row.reason.startsWith('No authentic portal approach '));
assert.equal(portalRefusals.length, 5);

const key = at => at.join(',');
const flatWalls = new Set(['pack1:006', 'pack2:013', 'pack5:080']);
function fullWall(cell) {
  if (cell?.occupancy?.kind === 'full-cell') return true;
  if (!cell || !flatWalls.has(cell.asset) || !['wall', 'partition'].includes(cell.role)) return false;
  const variants = cell.asset === 'pack5:080' && !cell.variant ? ['hearth-running-bond', 'kiln-soldier-course'] : [cell.variant];
  return variants.every(variant => resolveManualFivePackAsset(cell.asset, { numericId: cell.numericId,
    orientation: cell.orientation === 'none' ? 'north' : cell.orientation, variant }).collisionBoxes
    .some(box => key(box) === '0,0,0,1,1,1'));
}

const rows = [];
for (const { canonicalId, sourceVersion, reason } of portalRefusals) {
  const bytes = gunzipSync(await readFile(resolve(transfers, sourceVersion + '.json.gz')));
  assert.equal(sha(bytes), sourceVersion);
  const blueprint = JSON.parse(bytes);
  assert.equal(blueprint.id, canonicalId);
  const at = reason.slice(reason.lastIndexOf(' ') + 1).split(',').map(Number);
  const [x, y, z] = at;
  const portal = blueprint.portals.find(row => key(row.at) === key(at));
  assert.ok(portal.passable && portal.opening === 'hinged-leaf' && portal.from !== 'outside');
  const leaf = blueprint.placements.find(row => row.role === 'door' && key(row.mount) === key([x, z]));
  assert.deepEqual(leaf.at, [x - 1, y, z]);
  const room = blueprint.rooms.find(row => row.id === portal.to);
  assert.equal(room.min[2], z + 1);
  const notch = blueprint.architecturalIdentity.exteriorNotches.find(([left, front, right, rear]) =>
    x >= left && x <= right && z + 1 >= front && z + 1 <= rear);
  assert.ok(notch);
  const occupied = new Map(blueprint.placements.map(cell => [key(cell.at), cell]));
  const jamb = readOriginalStableDoorJamb(blueprint, portal, leaf, occupied);
  assert.ok(fullWall(jamb));
  const sourceSide = occupied.get(key([x, y - 1, z - 1]));
  assert.ok(fullWall(sourceSide));
  assert.ok(!occupied.has(key([x, y - 1, z + 1])));
  const blocked = new Set(blueprint.placements.filter(cell => cell.at[1] === y && fullWall(cell))
    .map(({ at: [px, , pz] }) => key([px, pz])));
  blocked.add(key([leaf.at[0], leaf.at[2]]));
  const search = [[x, z + 1]], reached = new Set(search.map(key));
  const { width, depth } = blueprint.footprint;
  // Permit support at every empty column on the receiving side, even in the notch.
  // A full source wall still prevents same-level travel through that column.
  for (const [px, pz] of search) for (const [dx, dz] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) {
    const nx = px + dx, nz = pz + dz, next = key([nx, nz]);
    if (nx < -1 || nx > width || nz <= z || nz > depth || blocked.has(next) || reached.has(next)) continue;
    reached.add(next);
    search.push([nx, nz]);
  }
  const roomStances = blueprint.walkable.filter(([px, py, pz]) => py === y &&
    px >= room.min[0] && px < room.max[0] && pz >= room.min[2] && pz < room.max[2]);
  rows.push({ canonicalId, sourceVersion, portal, receivingNotch: notch, jamb: jamb.asset,
    sourceBearing: sourceSide.asset, positionsReached: search.length, originalRoomStances: roomStances.length,
    reachableRoomStances: roomStances.filter(([px, , pz]) => reached.has(key([px, pz]))).length });
}
const report = { builderHead, builderTree, sourceReportSha256: sha(baseline), geometryReads: rows.length,
  scope: 'Single original door level, with optimistic supplementary floor on all receiving-side columns', rows };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
