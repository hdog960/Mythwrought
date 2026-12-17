import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openStockDuplicativeWorld } from '../src/duplicative-rpg/stock-world.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';
import { observeAetherwildsPedestal } from '../src/world-ascension/aetherwilds-relic-claim.mjs';
import { crossedColumns } from '../src/duplicative-rpg/columns.mjs';

const archive = await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-13/v929-business-primary-verdant-stock-gateway-native.json.gz', import.meta.url));
const inputArchiveSha256 = createHash('sha256').update(archive).digest('hex');
assert.equal(inputArchiveSha256, 'dbd2ac244154ccf4573b91cfce777cf07bb8f8ea1ac292c3b85d0f4c7872eaf7');
const { seed, generator, route, routeSha256, spawn } = JSON.parse(gunzipSync(archive));
assert.equal(routeSha256, 'cdaf44a26ca310ec0c36cf1d07f8ea05c15689d4e7d092bf976d0226cde70b29');
assert.equal(createHash('sha256').update(JSON.stringify(route)).digest('hex'), routeSha256);
globalThis.IDBKeyRange = { bound: (lower, upper) => ({ lower, upper }) };
const { indexedDB } = nativeJournalDatabases();
const admissions = [];
const slot = await openStockDuplicativeWorld({ indexedDB, seed, create: true,
  openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator))),
  columns({ dimension, columns }) {
    assert.equal(dimension, 'overworld');
    admissions.push(...columns);
  },
});
try {
  const initial = slot.session.player.pose;
  assert.deepEqual([initial.x, initial.y, initial.z], [spawn.x, spawn.feet, spawn.z]);
  const { hasColumn } = slot.session.view();
  const expected = new Set();
  function verifyColumns(x, z) {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      expected.add([x + dx, z + dz].join(','));
      assert.equal(hasColumn(x + dx, z + dz), true);
    }
  }
  verifyColumns(Math.floor(initial.x), Math.floor(initial.z));
  for (const cell of admissions.splice(0)) assert.ok(expected.has(cell.join(',')));
  const result = { reached: 1, frames: 0, transitions: 0, last: initial };
  const { origin, pedestal, id } = slot.world.base.aetherwildsGatewaySite;
  assert.equal(id, 'aw:gateway:v2:39092:136:-26:121');
  assert.deepEqual(route.at(-1), [origin.x, origin.y + 1, origin.z + 2]);
  const approach = [origin.x, origin.y + 1, origin.z + 1];
  for (const [x, y, z] of [...route.slice(1), approach]) {
    if (result.reached === route.length) assert.equal(hasColumn(pedestal.x, pedestal.z), false);
    let reached = false;
    let last = '';
    for (let sample = 0; sample < 200; sample++) {
      const current = slot.session.player.pose;
      const dx = x + .5 - current.x, dz = z + .5 - current.z, distance = Math.hypot(dx, dz);
      const oldX = Math.floor(current.x), oldZ = Math.floor(current.z);
      assert.equal(slot.step({ forward: distance > .085 ? 1 : 0, strafe: 0, jump: false,
        yaw: distance > .085 ? Math.atan2(dx, dz) : current.yaw, pitch: 0 }), true);
      const p = slot.session.player.pose, state = slot.movementState();
      result.frames++;
      result.last = p;
      const bx = Math.floor(p.x), bz = Math.floor(p.z);
      if (bx !== oldX || bz !== oldZ) {
        for (const [px, pz] of crossedColumns(current, p)) verifyColumns(px, pz);
        for (const cell of admissions.splice(0)) assert.ok(expected.has(cell.join(',')), JSON.stringify({ bx, bz, cell }));
        result.transitions++;
      }
      if (state.onGround && Math.abs(p.y - y) < .025 && Math.hypot(x + .5 - p.x, z + .5 - p.z) <= .12) {
        reached = true;
        result.reached++;
        break;
      }
      if (p.y < y - 1.05) { last = 'DROP'; break; }
    }
    if (!reached) { result.blocked = { x, y, z, reason: last || 'TARGET_NOT_REACHED' }; break; }
  }
  assert.deepEqual(admissions, []);
  assert.equal(slot.session.statistics().discoveredColumns, expected.size);
  const { x, y: feet, z } = slot.session.player.pose;

  const eye = [x, feet + 1.55, z];
  const offset = [pedestal.x + .5 - x, pedestal.y + .5 - eye[1], pedestal.z + .5 - z];
  const length = Math.hypot(...offset);
  const sight = observeAetherwildsPedestal(slot.world, { x, feet, z, onGround: slot.movementState().onGround },
    eye, offset.map(value => value / length), (px, _py, pz) => hasColumn(px, pz), () => 0);
  const report = { seed, generator, routeSha256, inputArchiveSha256,
    admittedColumns: expected.size, site: sight?.site.id ?? null, ...result };
  console.log(JSON.stringify(report));
  assert.equal(result.reached, route.length + 1);
  assert.equal(sight?.site.id, id);
} finally { slot.close(); }
