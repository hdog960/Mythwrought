import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { openReviewedAuthoredReadback, reviewedAuthoredReceiptPins } from '../../src/civilization/reviewed-authored-source.mjs';
import { DUNECLASP_GATE_PANEL, openReviewedWallGates } from '../../src/civilization/reviewed-wall-gates.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { pack2IsHinged } from '../../src/pack2-integration.mjs';
import { loadPack2LiveWorld, pack2StorageKey, savePack2LiveWorld } from '../../src/pack2-world.mjs';
import { authoredTerrainSlotKey, authoredTerrainSlotRecord } from '../../src/persistence.mjs';
import { BIOME_PROFILE_SUFFIX } from '../../src/manual-biomes/profile-storage.mjs';
import { worldSlotKey } from '../../src/seeds.mjs';
import { stepPlayer } from '../../src/physics.mjs';

const archived = async path => JSON.parse(gunzipSync(await readFile(new URL('../../' + path, import.meta.url))));
const hash = value => createHash('sha256').update(value).digest('hex');
const wall = await archived('docs/developer-checkpoints/evidence/2026-12-11/v494-duneclasp-wall.stage.json.gz');
const source = await archived('assets/civilization/negative88-authored/duneclasp.stage.json.gz');
const { seed, generator, site } = wall.scope;
const [wallPlan] = wall.plans;
assert.deepEqual(wallPlan, { canonicalId: 'r3:city-wall:desert:large:1',
  sourceVersion: 'd391f702e3b7df5cc98d298348ea6ff6d6ea594316c855cf01a2bef50e208b84', origin: [-6689, 15, 7936], turns: 2 });
assert.equal(hash(wall.placement), '19d42efeff9f0ad3a0576e46de138f7848baf9aa39ebbc7c261f1ca62bc01bef');
const pins = reviewedAuthoredReceiptPins(seed, generator, 2).find(row => row.site === site);
const stages = [source.placement, source.paved, ...source.extensions];
assert.deepEqual(stages.map(hash), [pins.placementSha256, pins.roadSha256, ...pins.extensionPins.map(row => row.sha256)]);
const decoded = stages.map(record => openVillagePlacementStage(record, wall.scope).stage);
assert.deepEqual(decoded[0].before, wall.staged);

const fetch = globalThis.fetch;
globalThis.fetch = async url => new Response(await readFile(url));
let authoredTerrain;
try {
  ({ authoredTerrain } = await openReviewedAuthoredReadback(seed, generator, 2));
} finally { globalThis.fetch = fetch; }
const references = [
  villagePlacementReceiptReference(wall.scope, pins.placementSha256, 'placement'),
  villagePlacementReceiptReference(wall.scope, pins.roadSha256, 'road'),
  ...pins.extensionPins.map(({ sha256, extension }) => villagePlacementReceiptReference(wall.scope, sha256, 'extension', extension)),
];
// The installed audit reads the actual receipt owner. These inputs focus only
// on the wall-gate native port and failure/recovery behavior.
const [placement, paving, ...extensions] = references.map((evidence, index) => ({
  revision: index + 1, request: { evidence },
}));
const pairs = [{ scope: wall.scope, placement, paving, extensions }];
const owner = openReviewedWallGates({ authoredTerrain, pairs });
assert.ok(owner);
assert.equal(openReviewedWallGates({ authoredTerrain, pairs: [{ ...pairs[0], extensions: [] }] }), null);
const gateRows = raw => JSON.parse(raw).cells.filter(row => owner.owns(row.slice(0, 3)));
const original = gateRows(wall.staged.pack2[0]);
assert.equal(original.length, 12);
assert.ok(original.every(row => row[3] === DUNECLASP_GATE_PANEL && row[4].open && row[4].rotation === 2));
assert.ok(decoded.every(stage => JSON.stringify(gateRows(stage.staged.pack2[0])) === JSON.stringify(original)));
const native = new FourRegionWorld(seed, fourRegionProfile(seed, generator), { authoredTerrain });
const pristine = JSON.stringify(native.save()), overlay = pack2StorageKey(seed), profile = worldSlotKey(seed) + BIOME_PROFILE_SUFFIX;
const { pack2: savedPack2, profile: savedProfile } = decoded.at(-1).staged;
const gate0 = original.filter(row => row[0] > -6400).map(row => row.slice(0, 3));
const gate1 = original.filter(row => row[0] < -6400).map(row => row.slice(0, 3));
assert.deepEqual([gate0.length, gate1.length], [6, 6]);

function fixture(failWrite) {
  const values = new Map([
    [authoredTerrainSlotKey(seed), authoredTerrainSlotRecord(authoredTerrain)],
    [profile, savedProfile[0]], [profile + '-journal', savedProfile[1]],
    ...[overlay, overlay + '-journal', overlay + '-backup'].flatMap((key, index) =>
      savedPack2[index] === null ? [] : [[key, savedPack2[index]]]),
  ]);
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem(key, raw) {
      if (failWrite?.(key)) throw Error('Injected Pack 2 write refusal');
      values.set(key, raw);
    },
    removeItem: key => values.delete(key),
  };
  const world = loadPack2LiveWorld(storage, native).world;
  const rebuilds = [];
  const port = { world, storage, isCurrent: () => true, rebuild: cells => rebuilds.push(cells), occupants: [] };
  return { port, values, rebuilds };
}

const opened = fixture();
const unexpected = opened.port.world.pack2Snapshot().cells.find(row => !owner.owns(row.slice(0, 3)) && pack2IsHinged(row[3]));
assert.ok(unexpected);
const unrelatedCell = unexpected.slice(0, 3);
assert.ok(opened.port.world.updatePack2State(...unrelatedCell, { ...unexpected[4], open: !unexpected[4].open }));
for (const group of [gate0, gate1]) {
  assert.deepEqual(owner.toggle(group[2], opened.port), { ok: true, open: false });
  const disk = loadPack2LiveWorld(opened.port.storage, native).world;
  assert.ok(group.every(cell => disk.getPack2State(...cell).open === false));
  assert.deepEqual(disk.getPack2State(...unrelatedCell), unexpected[4]);
  assert.equal(opened.port.world.getPack2State(...unrelatedCell).open, !unexpected[4].open);
  assert.deepEqual(owner.toggle(group[0], opened.port), { ok: true, open: true });
  assert.equal(opened.port.storage.getItem(overlay), savedPack2[0]);
}
assert.equal(opened.rebuilds.length, 4);
assert.ok(opened.rebuilds.every(cells => cells.length === 6));

const routes = [];
for (const group of [gate0, gate1]) {
  const traversed = fixture();
  const allLanes = [...new Set(group.map(cell => cell[0]))];
  const walk = (x, reverse = false) => {
    const player = { x: x + .4, feet: 16.01, z: reverse ? 8308.5 : 8313.5, yaw: reverse ? 0 : Math.PI,
      pitch: 0, onGround: true, vX: 0, vY: 0, vZ: 0, coyote: 0, jumpBuffer: 0 };
    for (let tick = 0; tick < 65; tick++) {
      stepPlayer(traversed.port.world, player, { forward: 1, strafe: 0, jump: false }, 1 / 60);
      if (reverse ? player.z > 8311 : player.z < 8310.12) break;
    }
    return { x: player.x, feet: player.feet, z: player.z, supported: player.onGround };
  };
  assert.equal(owner.toggle(group[0], traversed.port).open, false);
  const closed = allLanes.map(x => walk(x));
  assert.ok(closed.every(row => row.z > 8310.57 && row.z < 8311.3), JSON.stringify(closed));
  assert.equal(owner.toggle(group[0], traversed.port).open, true);
  const inward = allLanes.map(x => walk(x)), outward = allLanes.map(x => walk(x, true));
  assert.ok(inward.every(row => row.z < 8310.12) && outward.every(row => row.z > 8311), JSON.stringify({ inward, outward }));
  routes.push({ closed, inward, outward });
}

const blocked = fixture();
const [x, feet, z] = gate0[0];
const occupant = { x: x + .4, feet, z: z + .5, radius: .28, height: 1.78 };
assert.match(owner.toggle(gate0[0], { ...blocked.port, occupants: [occupant] }).reason, /occupant/);
assert.match(owner.toggle(gate0[0], { ...blocked.port, isCurrent: () => false }).reason, /authority/);
assert.ok(blocked.port.world.updatePack2State(...gate0[0], { ...original[0][4], open: false }));
assert.match(owner.toggle(gate0[1], blocked.port).reason, /no longer agree/);
assert.equal(blocked.port.storage.getItem(overlay), savedPack2[0]);
assert.deepEqual(blocked.rebuilds, []);

const failures = [];
for (const failure of ['mesh', 'backup', 'journal', 'primary']) {
  let fired = false;
  const failing = fixture(key => {
    const refused = !fired && key === { backup: overlay + '-backup', journal: overlay + '-journal', primary: overlay }[failure];
    fired ||= refused;
    return refused;
  });
  const before = new Map(failing.values), live = JSON.stringify(failing.port.world.pack2Snapshot());
  const rebuild = cells => {
    if (failure === 'mesh' && !fired) { fired = true; throw Error('Injected mesh publication refusal'); }
    failing.rebuilds.push(cells);
  };
  const result = owner.toggle(gate0[0], { ...failing.port, rebuild });
  assert.ok(fired && !result.ok && !result.requiresRecovery, JSON.stringify({ failure, result }));
  assert.deepEqual(failing.values, before);
  assert.equal(JSON.stringify(failing.port.world.pack2Snapshot()), live);
  assert.equal(JSON.stringify(loadPack2LiveWorld(failing.port.storage, native).world.pack2Snapshot()), live);
  failures.push({ failure, result, exactRollback: true });
}
let primaryRefused = false;
const interrupted = fixture(key => {
  if (key === overlay) primaryRefused = true;
  return primaryRefused && [overlay, overlay + '-journal'].includes(key);
});
const uncertain = owner.toggle(gate0[0], interrupted.port);
assert.ok(!uncertain.ok && uncertain.requiresRecovery);
const recovered = loadPack2LiveWorld(interrupted.port.storage, native);
assert.ok(recovered.recovered);
const interruptedRows = recovered.world.pack2Snapshot().cells;
const closedKeys = new Set(gate0.map(cell => cell.join(',')));
assert.deepEqual(interruptedRows, JSON.parse(savedPack2[0]).cells.map(row =>
  closedKeys.has(row.slice(0, 3).join(',')) ? [...row.slice(0, 4), { ...row[4], open: false }] : row));
assert.equal(JSON.stringify(interrupted.port.world.pack2Snapshot()), savedPack2[0]);
failures.push({ failure: 'primary and restoring journal', result: uncertain, exactWholeGateRecovered: true });
const competingRefusals = [];
const slots = [overlay, overlay + '-journal', overlay + '-backup'];
for (const phase of ['capture', 'backup', 'redraw']) {
  const live = fixture(), competing = fixture();
  const previous = competing.port.world.getPack2State(...unrelatedCell);
  const newer = { ...previous, open: !previous.open };
  assert.ok(competing.port.world.updatePack2State(...unrelatedCell, newer));
  assert.ok(savePack2LiveWorld(competing.port.storage, competing.port.world).ok);
  const published = slots.map(key => competing.port.storage.getItem(key));
  let fired = false;
  const { getItem: read, setItem: write } = live.port.storage;
  const publish = () => {
    if (fired) return;
    fired = true;
    slots.forEach((key, index) => write(key, published[index]));
  };
  if (phase === 'capture') live.port.storage.getItem = key => {
    const raw = read(key);
    if (key === overlay + '-backup') publish();
    return raw;
  };
  if (phase === 'backup') live.port.storage.setItem = (key, raw) => {
    write(key, raw);
    if (key === overlay + '-backup') publish();
  };
  const result = owner.toggle(gate0[0], { ...live.port,
    rebuild: phase === 'redraw' ? publish : live.port.rebuild });
  assert.ok(fired);
  assert.equal(result.ok, false, 'The gate accepted a stale ' + phase + ' generation');
  assert.equal(result.requiresRecovery, true);
  assert.deepEqual(slots.map(key => live.port.storage.getItem(key)), published);
  assert.ok(gate0.every(at => live.port.world.getPack2State(...at).open));
  assert.deepEqual(live.port.world.getPack2State(...unrelatedCell), previous);
  const cold = loadPack2LiveWorld(live.port.storage, native).world;
  assert.ok([...gate0, ...gate1].every(at => cold.getPack2State(...at).open));
  assert.deepEqual(cold.getPack2State(...unrelatedCell), newer);
  competingRefusals.push({ phase, result, originalIndependentDoor: unrelatedCell, exactPublishedTriple: true });
}
assert.equal(JSON.stringify(native.save()), pristine);
console.log(JSON.stringify({ seed, generator, site, wallPlan, references, original, checkedStages: decoded.length,
  exactRecovery: true, keepsUnrelatedLiveEditUnsaved: true, occupantStaleAndMixedRefused: true, routes, failures, competingRefusals }, null, 2));
