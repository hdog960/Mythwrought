import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { BLOCK } from '../src/voxel.mjs';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { originalCliffstepBath as row } from '../src/civilization/original-cliffstep-bath.mjs';
import { originalFrostspireBath, originalRimevaultBath } from '../src/civilization/original-frostspire-bath.mjs';
import { originalMossbasinBath } from '../src/civilization/original-forest-bathhouses.mjs';
import { originalScreeledgeBath } from '../src/civilization/original-screeledge-bath.mjs';
import { originalStoneveinBath } from '../src/civilization/original-stonevein-bath.mjs';
import { originalCragsteamBath } from '../src/civilization/original-cragsteam-bath.mjs';
import { originalTemperateTownBaths } from '../src/civilization/temperate-town-baths.mjs';
import { admittedRegionalTownBaths, mayHoldRegionalTownBath, openRegionalTownBaths, originalRegionalTownBaths, withRegionalTownBaths }
  from '../src/civilization/ordinary-town-baths.mjs';
import { deriveCliffstepBathRoles } from '../tools/civilization/original-service-workday.mjs';

const version = 'e0be9e32d34b5f053453e661b64729bbb7de9f899462f1125c89501d93f6f5b8';
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-25/cliffstep-bath-mountain-large-001/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = gunzipSync(readFileSync(new URL(version + '.json.gz', evidence)));
const blueprint = JSON.parse(bytes);
const [stock] = JSON.parse(readFileSync(new URL('stock-native-workday.json', evidence), 'utf8')).results;
const pairBytes = readFileSync(new URL('town-native-1518278573-0-m4.json', evidence));
const pair = JSON.parse(pairBytes), [{ accepted }] = pair.results, origin = accepted.origin;
const admissions = JSON.parse(gunzipSync(readFileSync(new URL('../assets/civilization/ordinary-desert-production/production-approvals.json.gz', import.meta.url)))).admissions;
const cells = new Map(blueprint.placements.map(c => [c.at.join(','), c]));
const inside = (at, id) => { const r = blueprint.rooms.find(c => c.id === id); return r && at.every((v, i) => v >= r.min[i] && v < r.max[i]); };
const plot = Object.freeze({ canonicalId: row.canonicalId, sourceVersion: version, origin, turns: 0 });
const house = Object.freeze({ canonicalId: 'r1:house:mountain:small:001', sourceVersion: '1'.repeat(64), origin: [0, 8, 0], turns: 0 });
const entry = { canonicalId: row.canonicalId, sourceVersion: version, category: 'bathhouse', biome: 'mountain', settlements: ['town'],
  placement: { canonicalId: row.canonicalId, sourceVersion: version, orientations: [0] } };
const asCatalog = value => ({ get: id => id === row.canonicalId ? value : null });
function mounted({ missing = null } = {}) {
  const local = (x, y, z) => [x - origin[0], y - origin[1], z - origin[2]].join(',');
  return { seed: pair.seed, base: { generationProfile: { generator: pair.generator } },
    get(x, y, z) { const key = local(x, y, z), cell = key === missing ? null : cells.get(key);
      return cell?.asset === 'live:stone' ? BLOCK.STONE : cell?.asset === 'live:wood' ? BLOCK.WOOD : 0; },
    getPack2State: () => null, manual14Layer: { size: () => 0, get: () => null } };
}

test('the exact Alpha Cliffstep bath derives its attendant from its own arrival locker hall and wet washing room', () => {
  assert.equal(sha(bytes), version);
  assert.deepEqual(alphaBuildingScope.originals.find(r => r[0] === blueprint.id).slice(0, 3), [blueprint.id, version, 'alpha']);
  assert.equal(admissions.find(r => r.canonicalId === blueprint.id)?.sourceVersion, version, 'exact original cataloged');
  assert.deepEqual(deriveCliffstepBathRoles(blueprint), { visitor: 'right-wet-washing-room', staff: 'arrival-locker-hall', occupation: 'bath-attendant' });
  assert.equal(deriveCliffstepBathRoles({ ...blueprint, id: 'r1:bathhouse:mountain:large:002' }), undefined);
  assert.equal(deriveCliffstepBathRoles({ ...blueprint, placements: blueprint.placements.filter(c => c.purpose !== 'traveler-towel-room') }), undefined);
  assert.equal(deriveCliffstepBathRoles({ ...blueprint, portals: blueprint.portals.map(p => p.from === 'arrival-locker-hall' && p.to === 'right-wet-washing-room' ? { ...p, passable: false } : p) }), undefined);
  const { biome, publicService, fixtures, ...binding } = row;
  assert.deepEqual([binding, biome, publicService, stock.workday.verifiedMovementTicks], [stock.workday.nativeBinding, 'mountain', 'bathhouse', [518, 518]]);
  for (const fixture of fixtures) {
    const cell = cells.get(fixture.at.join(','));
    assert.ok(['dressing-cubbies', 'traveler-towel-room'].includes(cell.purpose) && cell.asset === 'live:wood' && fixture.block === BLOCK.WOOD && inside(fixture.at, 'arrival-locker-hall'));
  }
  assert.ok(inside(row.routeOffset[0].map(Math.floor), 'arrival-locker-hall') && inside(row.publicCell, 'right-wet-washing-room'));
});

test('an ordinary Mountain Town holds the exact bath natively and the shared owner opens it there', () => {
  assert.equal(sha(pairBytes), '7236732fdac08e6a1570e3638daedb0720be4aa047398a297dfe8ab91019a66c');
  assert.deepEqual([pair.site.id, pair.site.classification, pair.site.biome, pair.saveUnchanged, pair.productionQualified, accepted.turns],
    ['civ:surface-v1:1518278573:0:-4', 'town', 'mountain', true, false, 0]);
  assert.deepEqual(accepted.interiors.route, row.routeOffset.map(p => p.map((v, i) => v + origin[i])));
  const [opened, extra] = inspectVillageWorkplaces(mounted(), [plot], originalRegionalTownBaths.mountain);
  assert.deepEqual([opened.contract, opened.route, opened.publicCell, extra], [row, accepted.interiors.route, accepted.interiors.publicCell, undefined]);
  const refused = [];
  assert.deepEqual(inspectVillageWorkplaces(mounted({ missing: '24,1,5' }), [plot], [row], { onRefusal: r => refused.push(r.reason) }), []);
  assert.deepEqual(refused, ['block-fixture']);
  assert.equal(inspectVillageWorkplaces(mounted(), [plot], [originalScreeledgeBath, originalStoneveinBath, originalCragsteamBath]).length, 0);
});

test('the Snow and Mountain Town receiver admits only exact rows with a same-biome Town catalog row and keeps Temperate apart', async () => {
  assert.deepEqual(originalRegionalTownBaths, { snow: [originalFrostspireBath, originalRimevaultBath], mountain: [row], 'enchanted-forest': [originalMossbasinBath] });
  assert.ok(!originalTemperateTownBaths.some(r => r === row || r === originalFrostspireBath));
  assert.deepEqual(admittedRegionalTownBaths([house, plot], asCatalog(entry), 'mountain'), [row]);
  for (const [plots, value, biome] of [[[plot], entry, 'snow'], [[plot], entry, 'temperate'], [[plot], { ...entry, settlements: ['village'] }, 'mountain'],
    [[plot], { ...entry, biome: 'snow' }, 'mountain'], [[plot], { ...entry, sourceVersion: 'f'.repeat(64) }, 'mountain'],
    [[plot], { ...entry, placement: { ...entry.placement, orientations: [1] } }, 'mountain'], [[{ ...plot, turns: 1 }], entry, 'mountain'],
    [[plot, { ...plot, origin: [0, 0, 0] }], entry, 'mountain'], [[plot, { ...house, canonicalId: 'r1:house:snow:small:001' }], entry, 'mountain'],
    [[plot], entry, 'constructor'], [[plot], null, 'mountain']])
    assert.deepEqual(admittedRegionalTownBaths(plots, asCatalog(value), biome), [], JSON.stringify([plots.length, value?.settlements, biome]));
  assert.deepEqual([mayHoldRegionalTownBath([house, plot], 'mountain'), mayHoldRegionalTownBath([house], 'mountain'), mayHoldRegionalTownBath([plot], 'toString')], [true, false, false]);
  const calls = [], workplaces = async (_p, _r, { biome, contracts }) => {
    calls.push([biome, contracts.map(c => c.key)]);
    return [{ occupation: 'bath-attendant', canonicalId: row.canonicalId, citizen: 'attendant', observe: () => ({ service: 'bathhouse' }) },
      { occupation: 'bath-attendant', canonicalId: originalStoneveinBath.canonicalId, citizen: 'stray' }];
  };
  const baths = await openRegionalTownBaths({}, {}, [house, plot], asCatalog(entry), 'mountain', { workplaces });
  assert.deepEqual([calls, baths.map(b => b.citizen)], [[['mountain', [row.key]]], ['attendant']]);
  assert.deepEqual(await openRegionalTownBaths({}, {}, [house, plot], asCatalog(null), 'mountain', { workplaces }), []);
  let open = true;
  const market = Object.freeze({ site: 's', citizens: ['trader'], isCurrent: () => true, isTradeAvailable: () => true, observe: () => 'counter' });
  const town = withRegionalTownBaths(market, baths, { site: 's', isCurrent: () => true, canTrade: () => open });
  assert.deepEqual([town.citizens, town.observe(), town.isTradeAvailable(), town.readWarmRoom().service], [['trader', 'attendant'], 'counter', true, 'bathhouse']);
  open = false;
  assert.equal(town.readWarmRoom(), null);
  assert.equal(withRegionalTownBaths(market, [], { site: 's' }), market, 'No attendant leaves the Town exactly as it was');
  const alone = withRegionalTownBaths(null, baths, { site: 's', isCurrent: () => true, canTrade: () => true });
  assert.deepEqual([alone.citizens, alone.isTradeAvailable()], [['attendant'], false]);
});
