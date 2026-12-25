import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { BLOCK } from '../src/voxel.mjs';
import { inspectVillageWorkplaces, openVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { originalThimblebrookBath, originalWrenstepBath, originalWistermereBath, originalWillowcrownBath as row }
  from '../src/civilization/original-temperate-bathhouse.mjs';
import { admittedTemperateTownBaths, mayHoldTemperateTownBath, openTemperateTownBaths, originalTemperateTownBaths }
  from '../src/civilization/temperate-town-baths.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';

const version = '893a80460b38404c5dd02bd7a0538a0ad4d9cfddd333aacc46dcac8ccde18da5';
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-25/willowcrown-bath-temperate-large-001/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const blueprint = JSON.parse(gunzipSync(readFileSync(new URL(version + '.json.gz', evidence))));
const pairBytes = readFileSync(new URL('town-native-2131249359-m3-1.json', evidence));
const pair = JSON.parse(pairBytes), [{ accepted }] = pair.results;
const villageBaths = [originalThimblebrookBath, originalWrenstepBath, originalWistermereBath];
const site = 'civ:surface-v1:2131249359:-3:1', origin = [-1993, 8, 968];
const plot = Object.freeze({ canonicalId: row.canonicalId, sourceVersion: version, origin, turns: 0 });
const house = Object.freeze({ canonicalId: 'r1:house:temperate:small:001', sourceVersion: '1'.repeat(64), origin: [-1950, 8, 968], turns: 0 });
const entry = Object.freeze({ canonicalId: row.canonicalId, sourceVersion: version, category: 'bathhouse', biome: 'temperate', settlements: ['town'],
  placement: { canonicalId: row.canonicalId, sourceVersion: version, orientations: [0] } });
const asCatalog = value => ({ get: id => id === row.canonicalId ? value : null });
const cells = new Map(blueprint.placements.map(cell => [cell.at.join(','), cell]));

// The mounted house as the runtime reads it at the proven Town origin: the source's own stone and wood, nothing else.
function mounted({ missing = null } = {}) {
  const local = (x, y, z) => [x - origin[0], y - origin[1], z - origin[2]].join(',');
  return { seed: pair.seed, base: { generationProfile: { generator: pair.generator } },
    get(x, y, z) { const key = local(x, y, z), cell = key === missing ? null : cells.get(key);
      return cell?.asset === 'live:stone' ? BLOCK.STONE : cell?.asset === 'live:wood' ? BLOCK.WOOD : 0; },
    getPack2State: () => null, manual14Layer: { size: () => 0, get: () => null } };
}

test('the proven Temperate Town pair is the exact Willowcrown at turn 0 with the stock attendant route', () => {
  assert.equal(sha(pairBytes), 'c1177f0b623fd4b01db0fc5e0fc3795eefc22a0e6d5f2308363616902943896b');
  assert.deepEqual([pair.builderHead, pair.site.id, pair.site.classification, pair.site.biome, pair.saveUnchanged, pair.productionQualified],
    ['adcdef7351e4c18a0129c50624cad4f7889e828b', site, 'town', 'temperate', true, false]);
  assert.equal(settlementClassForSite(site), 'town');
  assert.deepEqual([accepted.origin, accepted.turns, accepted.stageSha256, accepted.pavedStageSha256],
    [origin, 0, '18e4dfb8ee89861ce9b2b0aa3a191a46f3fc5c6e57c3b4b8a32f4979cf37b534', 'd2debfd1bd1a3ee2c28b89f07217065602f945ae440bdf9b802b3bfd23a3ff37']);
  assert.deepEqual(accepted.interiors.route, row.routeOffset.map(p => p.map((v, i) => v + origin[i])));
  assert.deepEqual(accepted.interiors.publicCell, row.publicCell.map((v, i) => v + origin[i]));
});

test('the shared owner opens the exact attendant on the mounted Town house and refuses drift, a turn or a missing counter', () => {
  const [opened, extra] = inspectVillageWorkplaces(mounted(), [plot], originalTemperateTownBaths);
  assert.equal(extra, undefined);
  assert.deepEqual([opened.contract, opened.route, opened.publicCell], [row, accepted.interiors.route, accepted.interiors.publicCell]);
  const refused = [], refuse = (plots, world = mounted()) => inspectVillageWorkplaces(world, plots, [row], { onRefusal: r => refused.push(r.reason) });
  assert.deepEqual(refuse([{ ...plot, sourceVersion: version.slice(0, -1) + '0' }]), []);
  assert.deepEqual(refuse([{ ...plot, turns: 1 }]), []);
  assert.deepEqual(refuse([plot], mounted({ missing: '26,1,4' })), []);
  assert.deepEqual(refused, ['source-or-worker', 'source-or-worker', 'block-fixture']);
  assert.equal(inspectVillageWorkplaces(mounted(), [plot], villageBaths).length, 0, 'No Village bath claims this house');
});

test('the Town receiver admits one exact plot only with a same-version Town catalog row', () => {
  assert.deepEqual(originalTemperateTownBaths.map(r => r.key), [row.key, 'r1-bathhouse-temperate-large-002']);
  assert.ok(!villageBaths.some(bath => originalTemperateTownBaths.includes(bath)), 'Village baths are unchanged and separate');
  assert.deepEqual(admittedTemperateTownBaths([house, plot], asCatalog(entry)), [row]);
  for (const value of [null, { ...entry, settlements: ['village'] }, { ...entry, settlements: ['city'] }, { ...entry, sourceVersion: 'f'.repeat(64) },
    { ...entry, category: 'inn' }, { ...entry, biome: 'snow' }, { ...entry, placement: { ...entry.placement, orientations: [1] } },
    { ...entry, placement: { ...entry.placement, sourceVersion: 'f'.repeat(64) } }])
    assert.deepEqual(admittedTemperateTownBaths([plot], asCatalog(value)), [], JSON.stringify(value));
  for (const plots of [[], [{ ...plot, turns: 1 }], [{ ...plot, sourceVersion: 'f'.repeat(64) }], [plot, { ...plot, origin: [0, 8, 0] }],
    [plot, { ...house, canonicalId: 'r1:house:desert:small:001' }], null])
    assert.deepEqual(admittedTemperateTownBaths(plots, asCatalog(entry)), [], JSON.stringify(plots));
  assert.equal(mayHoldTemperateTownBath([house]), false);
  assert.equal(mayHoldTemperateTownBath([house, plot]), true);
});

test('the Town receiver hands only admitted rows to the shared owner and keeps only their bath attendants', async () => {
  const calls = [];
  const workplaces = async (_ports, _receipts, { biome, contracts }) => {
    calls.push([biome, contracts.map(c => c.key)]);
    return [{ occupation: 'bath-attendant', canonicalId: row.canonicalId, citizen: 'attendant', observe: () => ({ service: 'bathhouse' }) },
      { occupation: 'bath-attendant', canonicalId: originalThimblebrookBath.canonicalId, citizen: 'stray' }];
  };
  const receipts = { scope: { site } };
  const [bath, stray] = await openTemperateTownBaths({}, receipts, [house, plot], asCatalog(entry), { workplaces });
  assert.deepEqual([calls, bath.citizen, bath.observe().service, stray], [[['temperate', [row.key]]], 'attendant', 'bathhouse', undefined]);
  assert.deepEqual(await openTemperateTownBaths({}, receipts, [house, plot], asCatalog(null), { workplaces }), []);
  assert.deepEqual(await openTemperateTownBaths({}, receipts, [house, plot], asCatalog(entry), { workplaces: async () => { throw Error('owner down'); } }), []);
  assert.equal(calls.length, 1, 'An unadmitted plot never reaches the owner');
});

test('the real owner uses the existing Temperate attendant registry and refuses a foreign receipt before any world read', async () => {
  assert.equal(row.registryGeneration, originalThimblebrookBath.registryGeneration, 'same registry, save and offline recovery as Village baths');
  assert.deepEqual([row.occupation, row.publicService, row.publicShift, row.intents.rest[row.publicShift]],
    ['bath-attendant', 'bathhouse', 0, 'attend-bathing-court']);
  const refuse = () => { throw Error('world read past the owner gate'); };
  const world = { generationProfile: { generator: pair.generator }, get: refuse, getPack2State: refuse };
  const placement = { request: { evidence: JSON.stringify({ site, seed: 1, generator: 'other', digest: 'a'.repeat(64) }) }, outcome: {} };
  assert.deepEqual(await openVillageWorkplaces({ getWorld: () => world, isCurrent: () => true },
    { scope: { site, seed: pair.seed, generator: pair.generator }, placement, placementSha256: 'a'.repeat(64) },
    { biome: 'temperate', contracts: originalTemperateTownBaths }), []);
});
