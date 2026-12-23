import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { forestLumberyardSource, receiveForestLumberyardTown } from '../tools/civilization/forest-lumberyard-town.mjs';
import { verifyOriginalModuleNavigation } from '../tools/civilization/original-module-placement.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-22/', import.meta.url), towns = 'forest-lumberyard-forest-towns/';
const read = async name => { const bytes = await readFile(new URL(name, evidence)); return name.endsWith('.gz') ? gunzipSync(bytes) : bytes; };
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pins = { moonroot: '96436e6497a4f59ec6fbad41bfc5489343f1c94f32fb1863fc824b1ba0c5d1bd', elderreach: 'fcc182b1612abda7f588227e63e0629d6f8e1250d0555266a8a9dc436bca3d38' };

test('two independent stock Forest Towns hold the exact yard, a real road and its own worker lane, clear of Briarhall', async () => {
  const held = JSON.parse(await read(towns + 'moonroot-held-lots.json')).held.map(({ bounds }) => bounds);
  const moonroot = receiveForestLumberyardTown(await read(towns + 'moonroot-pair.json.gz'), { pairSha256: pins.moonroot, heldLots: held });
  const elderreach = receiveForestLumberyardTown(await read(towns + 'elderreach-pair.json.gz'), { pairSha256: pins.elderreach });
  assert.deepEqual([moonroot, elderreach].map(({ scope, plot, road, admitted, grantsAuthority }) => [scope.site, plot.origin, road.length, admitted, grantsAuthority]), [
    ['civ:surface-v1:167826651:-3:-4', [-1815, 12, -2835], 5, false, false], ['civ:surface-v1:27051:-4:-2', [-2705, 13, -1079], 5, false, false]]);
  for (const [name, received] of Object.entries({ moonroot, elderreach })) {
    const survey = JSON.parse(await read(towns + name + '-survey.json')), [{ accepted }] = survey.results;
    assert.deepEqual([survey.builderHead, survey.saveUnchanged, survey.productionQualified], ['adcdef7351e4c18a0129c50624cad4f7889e828b', true, false]);
    assert.deepEqual([accepted.origin, accepted.stageSha256, accepted.pavedStageSha256], [received.plot.origin, received.placementSha256, received.pavedStageSha256]);
  }
});

test('changed bytes, a held lot, a different building or a mismatched road are refused', async () => {
  const bytes = await read(towns + 'elderreach-pair.json.gz'), pair = JSON.parse(bytes), other = JSON.parse(await read(towns + 'moonroot-pair.json.gz'));
  const refuses = (candidate, reason, options = {}) => {
    const raw = Buffer.isBuffer(candidate) ? candidate : Buffer.from(JSON.stringify(candidate));
    assert.throws(() => receiveForestLumberyardTown(raw, { pairSha256: sha(raw), ...options }), reason);
  };
  refuses(bytes, /not the pinned pair/, { pairSha256: pins.moonroot });
  refuses({ ...pair, scope: other.scope }, /different site/);
  refuses({ ...pair, paving: other.paving }, /road must follow/);
  refuses({ ...pair, paving: pair.placement }, /road must follow/);
  refuses(bytes, /held lot/, { heldLots: [[-2680, -1055, -2670, -1050]] });
  refuses(bytes, /held lot/, { heldLots: [[-2689, -1050, -2687, -1049]] }); // Only the far end of its road.
  refuses(await read('briarhall-forest-town-252/moonroot-native-pair.json'), /only this exact yard/);
  refuses(await read('elderwillow-forest-town-253/first-native-pair.json'), /only this exact yard/);
});

test('only this yard may turn a corner, and only inside the lanes its Builder cleared', async () => {
  const { scope, placement } = JSON.parse(await read(towns + 'elderreach-pair.json.gz')), { stage } = openVillagePlacementStage(placement, scope);
  const storage = storageForVillageImage(scope.seed, stage.staged), { world } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  const [plan] = stage.plots, original = JSON.parse(await read(towns + 'original.json.gz'));
  assert.equal(sha(JSON.stringify(original)), forestLumberyardSource.sourceVersion);
  const { rooms, courses } = verifyOriginalModuleNavigation(world, original, plan);
  assert.deepEqual([rooms.map(({ id }) => id), courses.map(({ positions }) => positions)],
    [['western-worksite', 'covered-and-open-main-court', 'eastern-freight-worksite'], [15, 10, 16]]);
  const [spine, west, east] = original.clearances;
  for (const [blueprint, plot] of [[{ ...original, id: 'r3:lumberyard:enchanted-forest:small:2' }, plan], [original, { ...plan, sourceVersion: '0'.repeat(64) }],
    [{ ...original, clearances: [spine, west] }, plan], [{ ...original, clearances: [spine, { ...west, x: west.x + 1 }, east] }, plan]])
    assert.throws(() => verifyOriginalModuleNavigation(world, blueprint, plot), /needs an authored turn/);
});
