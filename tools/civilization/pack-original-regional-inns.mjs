import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { packAlderlamps } from './alderlamps-receiving-evidence.mjs';
import { packFrostgate } from './frostgate-receiving-evidence.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, nativePath, installedPath, ...extra] = process.argv.slice(2);
const sharedDeskFamily = extra[0] === '--shared-desk-family';
const scopedInn = extra[0] === '--frostgate' ? packFrostgate : extra[0] === '--alderlamps' ? packAlderlamps : null;
assert.ok(builder && production && output && nativePath && installedPath &&
  (scopedInn ? [1, 3].includes(extra.length) : extra.length === Number(sharedDeskFamily)),
  'Pass the pinned Builder, prior packet, output, native rooms and installed lodging. Use --frostgate or --alderlamps with optional VISUAL_REPORT and PNG_DIR.');
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pinned = await openPinnedBuilderSources(builder);
const { builderHead, builderTree, sources, inherited } = pinned;
const [prior, nativeBytes, installedBytes] = await Promise.all([
  openOriginalServiceProduction(production, { builderHead, builderTree }), readFile(nativePath), readFile(installedPath),
]);
const native = JSON.parse(nativePath.endsWith('.gz') ? gunzipSync(nativeBytes) : nativeBytes);
const installed = JSON.parse(installedPath.endsWith('.gz') ? gunzipSync(installedBytes) : installedBytes);
if (scopedInn) {
  const [, visualPath, images] = extra;
  const result = await scopedInn({ pinned, prior, native, installed, nativeSha: sha(nativeBytes),
    installedSha: sha(installedBytes), production, output, visualPath, images });
  console.log(JSON.stringify({ ...result, milliseconds: Math.round(performance.now() - started) }));
} else {
  await packRegionalInns();
}

async function packRegionalInns() {
  const { catalog, packet, geometry } = prior;
  assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
  assert.deepEqual(installed.errors, []);
  const representative = originalRegionalInns.find(inn => inn.key === (sharedDeskFamily ? 'quarrystone' : 'spinnerbrook'));
  const lodging = installed.lodging;
  assert.deepEqual([lodging.canonicalId, lodging.sourceVersion, lodging.guestRooms ?? lodging.offeredRooms, lodging.spent, lodging.wallet],
    [representative.canonicalId, representative.sourceVersion, representative.rooms.length, 120, 760]);
  if (sharedDeskFamily) {
    assert.equal(installed.stage, 'ordinary placement, resident registration and offline evidence verified');
    assert.ok(installed.offline && installed.cold.exactLedger && installed.cold.exactReceipts && lodging.innkeeper.actor.grounded &&
      lodging.repeatRefused && lodging.checkIn.request.source === 'civ:lodging:check-in' && lodging.rest.request.source === 'civ:lodging:rest');
  } else {
    assert.equal(installed.stage, 'original Brookrail worker supplied grain, traded and recovered offline');
    assert.ok(lodging.exactCold && lodging.wrongRoomRefused && lodging.repeatRefused);
  }

  const payloads = new Map(), entries = [];
  let sourceReads = 0, transferReads = 0;
  const priorSpinnerbrook = 'negative88-temperate';
  const archived = new URL('../../assets/civilization/' + priorSpinnerbrook + '/', import.meta.url);
  const materialKey = ({ asset, variant, physicalVariant }) => [asset, variant ?? physicalVariant ?? null].join('/');
  let representativeMaterials;
  if (sharedDeskFamily) {
    const payload = gunzipSync(await readFile(resolve(production, 'services', representative.sourceVersion + '.json.gz')));
    assert.equal(sha(payload), representative.sourceVersion);
    representativeMaterials = new Set(JSON.parse(payload).placements.map(materialKey));
  }
  const previouslyAdmitted = new Set(packet.admissions.map(row => row.canonicalId));
  const covered = sharedDeskFamily ? originalRegionalInns.filter(inn =>
    !previouslyAdmitted.has(inn.canonicalId) && inn.fixture.asset === representative.fixture.asset &&
    inn.fixture.variant === representative.fixture.variant && native.results.some(row => row.canonicalId === inn.canonicalId)) :
    ['hawthorn', 'quarrystone', 'cloudhollow', 'spinnerbrook'].map(key => originalRegionalInns.find(inn => inn.key === key));
  assert.ok(covered.length > 0);
  for (const inn of covered) {
    const { canonicalId, sourceVersion, turns } = inn;
    const row = native.results.find(entry => entry.canonicalId === canonicalId);
    const source = sources.get(canonicalId);
    assert.deepEqual([row.state, row.sourceVersion, row.turns, row.producer.path, row.producer.blob],
      ['native-compatible', sourceVersion, turns, source.sourcePath, source.sourceBlob]);
    assert.equal(source.version, sourceVersion);
    assert.ok(row.originalWitness && row.nativeSnapshot && row.nativeAccess.walkableCellsChecked > 0);
    assert.equal(row.reception.liveCoverage, true);
    assert.deepEqual([row.reception.fixture, row.reception.publicCell, row.reception.route], [inn.fixture, inn.publicCell, inn.route]);
    assert.ok(row.reception.verifiedMovementTicks.every(ticks => ticks > 0));
    assert.equal(row.rooms.length, inn.rooms.length);
    assert.ok(row.rooms.every(room => room.route.length > 1 && inn.rooms.some(entry => entry.id === room.room && entry.variant === room.bedVariant)));
    assert.deepEqual(row.placement.orientations, [turns]);
    assert.equal(row.fixtureOverrides.length, 0);
    assert.equal(row.compactPack1Sections.length, 0);
    assert.equal(row.roofAlignment?.indexedBytes, undefined);
    const reused = !sharedDeskFamily && canonicalId === representative.canonicalId;
    let payload;
    if (sharedDeskFamily) {
      const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, nativePath + '.geometry');
      sourceReads += Number(archiveRead);
      transferReads += Number(!archiveRead);
      payload = Buffer.from(JSON.stringify(blueprint));
    } else {
      payload = gunzipSync(await readFile(reused ? new URL(sourceVersion + '.json.gz', archived) :
        resolve(nativePath + '.geometry', sourceVersion + '.json.gz')));
    }
    const blueprint = JSON.parse(payload);
    const compiled = source.versionBasis === 'compiled-cells-and-source';
    assert.deepEqual([sha(payload), blueprint.id, blueprint.category], [compiled ? row.payloadSha256 : sourceVersion, canonicalId, 'inn']);
    const materials = sharedDeskFamily ? [...new Set(blueprint.placements.map(materialKey))].sort() : [];
    if (sharedDeskFamily) {
      assert.ok(materials.every(material => representativeMaterials.has(material)), 'A different original material requires its own installed evidence');
      assert.ok(['small', 'medium'].includes(inherited.get(canonicalId).size));
    }
    assert.ok(!catalog.sources.some(entry => entry.canonicalId === canonicalId));
    assert.ok(!packet.admissions.some(entry => entry.canonicalId === canonicalId));
    catalog.sources.push({ ...source, sourceSelection: 'bounded' });
    catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
      sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length, ...(compiled && { payloadSha256: row.payloadSha256 }) });
    payloads.set(sourceVersion, payload);
    geometry[sourceVersion] = reused ? priorSpinnerbrook : 'ordinary-desert-production/services';
    entries.push({ canonicalId, sourceVersion, turns, classes: sharedDeskFamily ? ['village', 'town'] : ['village'], role: 'staffed paid lodging',
      originalWitness: row.originalWitness, guestRooms: row.rooms.length, nativeSnapshot: row.nativeSnapshot,
      ...(sharedDeskFamily && { materials, representative: representative.canonicalId }),
      native: 'sha256:' + sha(nativeBytes) + '#' + canonicalId, functional: 'sha256:' + sha(installedBytes) + '#' + representative.canonicalId,
      source: row.producer, placement: row.placement });
  }
  const outcome = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
  console.log(JSON.stringify({ ...outcome, ...(sharedDeskFamily && { sourceReads, transferReads, representativeReads: 1 }),
    milliseconds: Math.round(performance.now() - started) }));
}
