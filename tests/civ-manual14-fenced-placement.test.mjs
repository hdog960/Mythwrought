import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { MANUAL14_FORMAT } from '../src/builder-assets/manual14-layer.mjs';
import { encodeManual14ExpandedDocument } from '../src/builder-assets/manual14-expanded-documents.mjs';
import { manual14ExpandedKeys, prepareManual14Expansion } from '../src/builder-assets/manual14-expanded-store.mjs';
import { openManual14ConstructionWorldStorage } from '../src/civilization/manual14-construction-world-storage.mjs';
import { villagePlacementWitnessKey, withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave, villagePlacementSaveKeys, writeReviewedVillageSave }
  from '../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, encodeVillagePlacementStage, inspectVillagePlacementStage, openVillagePlacementStage,
  villagePlacementIncludesConstructionFence, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { SELECTED_SEED_KEY } from '../src/seeds.mjs';
import { BLOCK } from '../src/voxel.mjs';

const hash = raw => createHash('sha256').update(raw).digest('hex');
const scope = { seed: 179, generator: 'mythwrought-world-ascension-v1', site: 'civ:surface-v1:179:0:0' };
const { seed } = scope;
const options = { includeConstructionFence: true };
const keys = villagePlacementSaveKeys(seed, options);
const manual = manual14ExpandedKeys(seed);
const plan = { canonicalId: 'r1:house:temperate:small:001', sourceVersion: '1'.repeat(64), origin: [2, 6, 6], turns: 0 };
const choice = planM2WorldChoice(String(seed));
const witness = villagePlacementWitnessKey(seed);
const archive = new URL('../docs/developer-checkpoints/evidence/2026-12-14/ordinary-ochrehollow-v1253-stock-recovered-stages.json.gz', import.meta.url);
const archiveDigests = ['3412b2954bb3c6edefda5f442d4f923742518af8d62cab109b62d7a586296ea2',
  '0e5c2033036d714ec9f68150ed0a4165c66d08959b179f896fbe696b12160d10'];

test('the original installed Ochrehollow placement and paving receipts still encode byte for byte', () => {
  const bytes = readFileSync(archive);
  assert.equal(hash(bytes), '0f357c2e399827882cc134fa3c71a69622c6a81c1c72cde1735de2942e607b05');
  const { placement, paving } = JSON.parse(gunzipSync(bytes));
  assert.deepEqual([placement, paving].map(hash), archiveDigests);
  const identity = villagePlacementStageScope(placement);
  assert.ok(consecutiveVillageRoadStages(placement, paving, identity));
  for (const record of [placement, paving]) {
    assert.equal(villagePlacementIncludesConstructionFence(record), false);
    const { stage } = openVillagePlacementStage(record, identity);
    assert.equal(encodeVillagePlacementStage({ ...stage, plans: stage.plots }), record);
  }
});

async function fixture() {
  const raw = new Map();
  const storage = { getItem: key => raw.get(key) ?? null, setItem: (key, bytes) => raw.set(key, bytes),
    removeItem: key => raw.delete(key) };
  const profile = fourRegionProfile(seed, scope.generator);
  const profileRaw = JSON.stringify(profile);
  const record = JSON.stringify({ version: 1, checksum: saveFingerprint(profileRaw), raw: profileRaw });
  for (const key of keys.profile) storage.setItem(key, record);
  storage.setItem(SELECTED_SEED_KEY, String(seed));
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, profile));
  assert.ok(saveM2World(storage, world).ok);
  const loose = { asset: 'pack1:002', numericId: 10, at: [11, 31, 7], orientation: 0, variant: 'lower' };
  storage.setItem(manual.primary, JSON.stringify({ format: MANUAL14_FORMAT, seed, entries: [loose] }));
  const before = readVillagePlacementSave(storage, seed, options);
  const conversion = await prepareManual14Expansion(storage, scope);
  assert.equal(before.constructionFence[0], conversion.before.fence);
  assert.deepEqual(before.manual14, [conversion.before.primary, conversion.before.previousGood]);
  assert.ok(world.set(13, 80, 7, BLOCK.STONE));
  assert.ok(world.placePack2(13, 81, 7, 76, { level: 0, flow: 'still', source: true }));
  assert.ok(saveM2World(storage, world).ok);
  const terrain = readVillagePlacementSave(storage, seed, options);
  const initial = conversion.view;
  const pages = initial.pages;
  pages[0].changes.push({ at: [12, 31, 7], row: { ...loose, at: [12, 31, 7] } });
  const next = encodeManual14ExpandedDocument(scope, 1, { sources: [], pages });
  const staged = { ...terrain, manual14: [next, conversion.staged.primary], constructionFence: [conversion.staged.fence] };
  return { before, staged, record: encodeVillagePlacementStage({ ...scope, plans: [plan], before, staged }) };
}

const ownerOptions = storage => ({ storage, isolated: false, scope, verifyWriteAuthority: () => true });
const visible = storage => readVillagePlacementSave(storage, seed, options);

test('a durable fenced witness replays interruptions before or after the fence in the exact leased order', async t => {
  const { before, staged, record } = await fixture();
  assert.equal(JSON.parse(record).version, 12);
  assert.equal(villagePlacementIncludesConstructionFence(record), true);
  const { stage } = openVillagePlacementStage(record, scope);
  assert.deepEqual(stage.before, before);
  assert.deepEqual(stage.staged, staged);
  const phases = [
    { stop: manual.fence, position: 'prior', writes: [] },
    { stop: manual.previousGood, position: 'partial', writes: [manual.fence] },
    { stop: keys.base[0], position: 'journal-recoverable',
      writes: [manual.fence, manual.previousGood, manual.primary, keys.pack2[1], keys.pack2[0], keys.base[2], keys.base[1]] },
  ];
  for (const phase of phases) await t.test(phase.position, async () => {
    const storage = draftVillagePlacementStorage(seed, before);
    const written = [];
    await withVillagePlacementOwner(ownerOptions(storage), async owner => {
      assert.equal((await owner.prepare(record)).state, 'prior');
      await assert.rejects(owner.apply(port => port.setItem(manual.primary, staged.manual14[0])),
        /outside the exact staged prefix/);
      assert.deepEqual(visible(storage), before);
      await assert.rejects(owner.apply(port => writeReviewedVillageSave({
        ...port,
        setItem(key, bytes) {
          if (key === phase.stop) throw Error('Controlled fenced interruption');
          port.setItem(key, bytes);
          written.push(key);
        },
      }, stage)), /Controlled fenced interruption/);
      assert.deepEqual(written, phase.writes);
      assert.equal(owner.read().state, phase.position);
    });
    const prefix = visible(storage);
    const cold = draftVillagePlacementStorage(seed, prefix);
    cold.setItem(witness, storage.getItem(witness));
    if (phase.position === 'prior') assert.equal(openM2World(cold, choice).source, 'primary');
    else assert.throws(() => openM2World(cold, choice), /Authored terrain source does not match/);
    await withVillagePlacementOwner(ownerOptions(cold), async owner => {
      assert.equal(owner.read().state, phase.position);
      if (phase.position === 'prior')
        assert.equal((await owner.apply(port => writeReviewedVillageSave(port, stage))).state, 'staged');
      else assert.deepEqual(owner.repair(), { ok: true, state: 'staged', repaired: true });
    });
    assert.deepEqual(visible(cold), staged);
    assert.throws(() => openM2World(cold, choice), /Authored terrain source does not match/);
    const port = openManual14ConstructionWorldStorage(cold, {
      seed, generator: scope.generator, constructionFence: staged.constructionFence[0], manual14: staged.manual14,
    });
    const loaded = openM2World(port, choice);
    assert.equal(loaded.source, 'primary');
    assert.equal(loaded.world.get(13, 80, 7), BLOCK.STONE);
    assert.equal(loaded.world.getPack2State(13, 81, 7)?.source, true);
    assert.throws(() => port.setItem(keys.base[0], before.base[0]), /does not own this save write/);
  });
});

test('foreign fence and owner bytes cannot be repaired or overwritten even with a durable witness', async () => {
  const { before, staged, record } = await fixture();
  const { stage } = openVillagePlacementStage(record, scope);
  for (const [key, raw] of [[manual.fence, 'foreign descriptor'], [keys.base[2], staged.base[2]],
    [manual.primary, 'foreign construction']]) {
    const storage = draftVillagePlacementStorage(seed, before);
    await withVillagePlacementOwner(ownerOptions(storage), async owner => {
      assert.equal((await owner.prepare(record)).state, 'prior');
      storage.setItem(key, raw);
      const preserved = visible(storage);
      assert.equal(inspectVillagePlacementStage(storage, record, scope).state, 'unknown-bytes');
      assert.equal(writeReviewedVillageSave(storage, stage, { hasWriteAuthority: () => true }), false);
      assert.deepEqual(owner.repair(), { ok: false, state: 'unknown-bytes' });
      assert.deepEqual(visible(storage), preserved);
    });
  }
  const altered = { ...staged, manual14: [staged.manual14[0], staged.manual14[0]] };
  assert.throws(() => encodeVillagePlacementStage({ ...scope, plans: [plan], before, staged: altered }),
    /retain the exact legacy Manual 1\/4 image/);
  const raw = JSON.stringify(stage);
  const smuggled = JSON.stringify({ version: 1, checksum: saveFingerprint(raw), raw });
  assert.deepEqual(openVillagePlacementStage(smuggled, scope), { state: 'invalid-stage' });
});

test('a fenced Manual 1/4 conversion can leave every schema-1 and Pack 2 byte unchanged', async () => {
  const { before } = await fixture();
  const storage = draftVillagePlacementStorage(seed, before);
  const conversion = await prepareManual14Expansion(storage, scope);
  const staged = { ...before, manual14: [conversion.staged.primary, conversion.staged.previousGood],
    constructionFence: [conversion.staged.fence] };
  const record = encodeVillagePlacementStage({ ...scope, plans: [plan], before, staged });
  const { stage } = openVillagePlacementStage(record, scope);
  assert.equal(JSON.parse(record).version, 12);
  await withVillagePlacementOwner(ownerOptions(storage), async owner => {
    assert.equal((await owner.prepare(record)).state, 'prior');
    assert.equal((await owner.apply(port => writeReviewedVillageSave(port, stage))).state, 'staged');
    assert.deepEqual(owner.repair(), { ok: true, state: 'staged', repaired: false });
  });
  const cold = visible(storage);
  assert.deepEqual(cold, staged);
  assert.deepEqual(cold.base, before.base);
  assert.deepEqual(cold.pack2, before.pack2);
});
