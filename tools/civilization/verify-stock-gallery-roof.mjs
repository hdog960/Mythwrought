import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { PACK3_ROOF_STRIP_SELECTORS } from '../../src/builder-assets/pack3-roof-instancing.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { measureNorthRoofSections } from './north-roof-budget.mjs';

export const stockGalleryRoofSchema = 'mythwrought.stock-gallery-roof.v1';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = /^[a-f0-9]{64}$/;
const decode = (bytes, name) => (name.endsWith('.gz') ? gunzipSync(bytes) : bytes).toString();

async function authenticatedFile(path, record) {
  const { file, sha256 } = record;
  assert.ok(file === basename(file) && file !== '.' && file !== '..' && digest.test(sha256));
  const bytes = await readFile(resolve(dirname(path), file));
  assert.equal(sha(bytes), sha256, 'Changed stock gallery evidence: ' + file);
  return bytes;
}

const normalPhase = n => ((n % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;

function verifyPose(bytes, ref, { canonicalId, sourceVersion }, claimedScope) {
  const record = decode(bytes, ref.file);
  const scope = villagePlacementStageScope(record);
  if (claimedScope) assert.deepEqual(scope, claimedScope);
  const { stage } = openVillagePlacementStage(record, scope);
  assert.ok(stage, 'Invalid signed stock gallery stage');
  const originals = stage.plots.filter(plot => plot.canonicalId === canonicalId);
  assert.equal(originals.length, 1, 'Signed stock gallery stage must identify one exact original');
  const [{ origin, sourceVersion: version, turns }] = originals;
  assert.deepEqual([version, turns], [sourceVersion, 0]);
  return { scope, stage, stageSha256: sha(record), origin, phase: [normalPhase(origin[0]), origin[1], normalPhase(origin[2])] };
}

function verifyDraws(blueprint, origin, stock, road, native, optical) {
  const roof = blueprint.placements.filter(cell => cell.asset.startsWith('pack3:'));
  assert.ok(roof.length && roof.every(cell => ['none', 'north'].includes(cell.orientation)));
  const owners = measureNorthRoofSections(roof, origin, { compact: true, contacts: true });
  const required = new Set([...owners].filter(([, section]) => section.raw > PACK3_RUNTIME_INDEX_INPUT_LIMIT ||
    section.vertices > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT || section.bytes > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * 36)
    .map(([key]) => { const [x, y, z] = key.split(','); return [x, z, y].join(','); }));
  assert.ok(required.size, 'The exact mounted original does not need the reported roof strips');
  assert.deepEqual(new Set(native.fingerprints.map(row => row.owner.join(','))), required,
    'Installed roof fingerprints do not match the exact mounted source phase');
  assert.equal(native.fingerprints.length, required.size);
  assert.deepEqual(new Set(Object.keys(stock.coldDraws)), required);
  assert.deepEqual(road.liveDraws, stock.reusedLiveDraws);
  assert.deepEqual(stock.reusedLiveDraws, stock.coldDraws);
  for (const row of native.fingerprints) {
    const key = row.owner.join(','), draw = stock.coldDraws[key];
    assert.ok([row.positions.sha256, row.indices.sha256, row.roof.sha256].every(value => digest.test(value)));
    assert.ok(Number.isSafeInteger(row.instances) && row.instances > 0 &&
      row.instances * PACK3_ROOF_STRIP_SELECTORS.length <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
    if (row.styled) assert.ok([row.styled.styles.sha256, row.styled.texels.sha256].every(value => digest.test(value)));
    assert.deepEqual(draw, { key, position: row.positions.sha256, indices: row.indices.sha256, roof: row.roof.sha256,
      styles: row.styled?.styles.sha256 ?? null, texels: row.styled?.texels.sha256 ?? null,
      count: PACK3_ROOF_STRIP_SELECTORS.length, instances: row.instances, indexed: row.indexedRoofSelectors,
      primaryGlError: 0, roofGlError: 0 });
  }
  const rendered = native.fingerprints.find(row => row.owner.join(',') === optical.owner.join(','));
  assert.ok(rendered?.styled && optical.indexDigest === rendered.indices.sha256 && optical.visiblePixels > 0);
  assert.ok(optical.views.length && optical.views.every(view =>
    view.visible > 0 && view.differingPixels === 0 && view.silhouetteDifferences === 0 && view.maxChannelDelta === 0));
  assert.deepEqual(optical.pageErrors, []);
  return [...required].sort();
}

function verifyFixtureOwners(stage, stock, blueprint, origin, lamp, backing) {
  const roofRows = JSON.parse(stage.staged.pack3[0]).entries;
  const mounted = new Map(roofRows.map(row => [row.at.join(','), row]));
  const originals = blueprint.placements.filter(cell => cell.asset.startsWith('pack3:'));
  assert.equal(originals.length, stock.cold.roofCells);
  for (const { at, asset } of originals) {
    const placed = mounted.get(at.map((value, axis) => value + origin[axis]).join(','));
    assert.deepEqual([placed?.asset, placed?.orientation], [asset, 0], 'Inexact original signed roof tile');
  }
  const lampRow = JSON.parse(stage.staged.manual14[0]).entries.find(row => row.at.join(',') === lamp.join(','));
  assert.equal(lampRow?.asset, 'pack4:064');
  const shape = resolveManualFivePackAsset(lampRow.asset, { numericId: lampRow.numericId, orientation: lampRow.orientation });
  const supports = shape.supportOffsets.map(offset => lamp.map((value, axis) => value + offset[axis]));
  assert.deepEqual(supports, [backing]);
  const furnishings = JSON.parse(stage.staged.pack5[0]).entries;
  const originalWall = furnishings.find(row => row.slice(0, 3).join(',') === backing.join(','));
  const { anchor, rotation, symbolicId, variant } = stock.cold.bed;
  const originalBed = furnishings.find(row => row.slice(0, 3).join(',') === anchor.join(','));
  assert.deepEqual(originalBed, [...anchor, symbolicId, rotation, variant]);
  assert.equal(symbolicId, 'pack5:082');
  return { light: { asset: lampRow.asset, orientation: shape.orientation, supports },
    wall: { asset: originalWall?.[3], variant: originalWall?.[5] } };
}

export async function verifyStockGalleryRoof({ path, data, blueprint, result, localLamp, localBacking }) {
  const { canonicalId, sourceVersion } = result;
  assert.deepEqual([data.schema, data.canonicalId, data.sourceVersion], [stockGalleryRoofSchema, canonicalId, sourceVersion]);
  assert.ok(result.roofAlignment?.instancedSections?.length, 'Missing original instanced-roof receiving qualification');
  const witness = data.witness;
  const [stockBytes, roadBytes, nativeBytes, stageBytes, secondBytes, opticalBytes, manifestBytes] = await Promise.all(
    ['stock', 'road', 'native', 'stage', 'independentStage', 'optical', 'manifest'].map(key => authenticatedFile(path, witness[key])));
  const [stock, road, native, optical] = [stockBytes, roadBytes, nativeBytes, opticalBytes].map(bytes => JSON.parse(bytes));
  const manifest = JSON.parse(decode(manifestBytes, witness.manifest.file));
  await authenticatedFile(path, witness.reproduction);
  assert.equal(stock.stage, 'signed stock road and interior, exact GPU draws, normal Save and separate disconnected recovery verified');
  assert.equal(stock.manifestSha, sha(decode(manifestBytes, witness.manifest.file)));
  assert.deepEqual([road.manifestSha, optical.manifestSha256, optical.stockMainSha256],
    [stock.manifestSha, stock.manifestSha, manifest.assets['./src/main.mjs']]);
  assert.equal(road.productRelease, stock.productRelease);
  const first = verifyPose(stageBytes, witness.stage, result, stock.scope);
  const second = verifyPose(secondBytes, witness.independentStage, result);
  assert.notEqual(first.scope.seed, second.scope.seed);
  assert.deepEqual(first.phase, second.phase);
  assert.deepEqual([road.scope, native.scope, optical.scope], [first.scope, first.scope, first.scope]);
  assert.deepEqual([stock.extensionSha, road.extensionSha, native.stageSha256, optical.stageSha], Array(4).fill(first.stageSha256));
  assert.deepEqual(road.groundStops, stock.reusedGroundStops);
  const groundStops = [...stock.reusedGroundStops, ...stock.groundStops];
  assert.ok(stock.reusedGroundStops.length > 3 && stock.groundStops.length > 3 &&
    groundStops.every(({ reached }) => reached.onGround && reached.creative === false && reached.seed === first.scope.seed));
  assert.deepEqual([stock.errors, road.errors], [[], []]);
  assert.ok(stock.saved.confirm.startsWith('Verified biome-generation profile') && stock.cold.fromServiceWorker &&
    stock.cold.networkOffline && stock.cold.independentProcess && stock.cold.exactOwnerBytes && stock.originRefused === 'ECONNREFUSED');
  assert.equal(stock.saved.allOwnerSha, sha(JSON.stringify(first.stage.staged)));
  const sections = verifyDraws(blueprint, first.origin, stock, road, native, optical);
  const worldAt = point => point.map((value, axis) => value + first.origin[axis]);
  const lamp = worldAt(localLamp), backing = worldAt(localBacking);
  const recovered = { lamp, backing, ...verifyFixtureOwners(first.stage, stock, blueprint, first.origin, lamp, backing) };
  return { scope: first.scope, stageSha256: first.stageSha256, terrain: [first, second].map(({ scope, stageSha256, origin }) =>
    ({ scope, stageSha256, origin })), groundStops, recovered, phase: first.phase, sections,
    receipts: ['stock', 'road', 'native', 'optical', 'reproduction'].map(key => 'sha256:' + witness[key].sha256) };
}
