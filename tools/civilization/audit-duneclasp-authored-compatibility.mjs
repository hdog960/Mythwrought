import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { reviewedAuthoredReceiptPins } from '../../src/civilization/reviewed-authored-source.mjs';
import { readReviewedAuthoredStage } from '../../src/civilization/reviewed-authored-terrain.mjs';
import { expandTerrainStorage, packTerrainStorage } from '../../src/terrain-save-runs.mjs';

const [wallPath, ...extra] = process.argv.slice(2);
assert.ok(wallPath && !extra.length, 'Pass the regenerated Duneclasp wall source stage');
const compactWitness = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v319-duneclasp-compact-native.json', import.meta.url);
const readJSON = async path => JSON.parse(await readFile(path, 'utf8'));
const [wall, prior] = await Promise.all([readJSON(wallPath), readJSON(compactWitness)]);
const hash = raw => createHash('sha256').update(raw).digest('hex');
assert.deepEqual(wall.scope, prior.scope);
assert.equal(hash(wall.placement), prior.materialized.placementSha256);
const { stage: wallStage } = openVillagePlacementStage(wall.placement, prior.scope);
assert.deepEqual(wallStage.staged, wall.staged);

const { seed, generator } = prior.scope;
const assets = new URL('../../assets/civilization/negative88-authored/', import.meta.url);
const pins = reviewedAuthoredReceiptPins(seed, generator);
const cities = await Promise.all(['temperate', 'desert'].map(async (name, index) => {
  const { site, sha256 } = pins[index];
  const archive = await readFile(new URL(name + '.stage.json.gz', assets));
  const { paved: record } = JSON.parse(gunzipSync(archive));
  const stage = await readReviewedAuthoredStage({ seed, generator, site, record, sha256 });
  assert.ok(stage?.road?.length, 'The existing city must open through its original pinned road stage');
  return { site, sha256, stage };
}));

function ownerFootprint(stage) {
  const { base, pack2, manual14, pack5 } = stage.staged;
  const owners = {
    terrain: JSON.parse(base[0]).edits,
    pack2: pack2[0] === null ? [] : JSON.parse(pack2[0]).cells,
    manual14: manual14[0] === null ? [] : JSON.parse(manual14[0]).entries.map(({ at }) => at),
    pack5: pack5[0] === null ? [] : JSON.parse(pack5[0]).entries,
  };
  const bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const rows of Object.values(owners)) for (const [x, , z] of rows) {
    bounds.minX = Math.min(bounds.minX, x);
    bounds.maxX = Math.max(bounds.maxX, x);
    bounds.minZ = Math.min(bounds.minZ, z);
    bounds.maxZ = Math.max(bounds.maxZ, z);
  }
  return { bounds, ownerCells: Object.fromEntries(Object.entries(owners).map(([owner, rows]) => [owner, rows.length])) };
}

const wallFootprint = ownerFootprint(wallStage);
const cityFootprints = cities.map(({ site, sha256, stage }) => {
  assert.deepEqual(stage.staged.profile, wallStage.staged.profile);
  const footprint = ownerFootprint(stage);
  const a = wallFootprint.bounds, b = footprint.bounds;
  assert.ok(a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ,
    'The original wall and an existing city share native owner space');
  return { site, sha256, ...footprint };
});
const baseAndJournal = wallStage.staged.base.slice(0, 2).map(raw => {
  const compressed = packTerrainStorage(raw);
  assert.equal(expandTerrainStorage(compressed), raw);
  return { logicalBytes: Buffer.byteLength(raw), storedBytes: Buffer.byteLength(compressed) };
});
assert.deepEqual(baseAndJournal, prior.baseAndJournal);
console.log(JSON.stringify({ scope: prior.scope, placementSha256: hash(wall.placement),
  wallFootprint, cityFootprints, baseAndJournal, nonoverlappingNativeOwnerFootprints: true }, null, 2));
