import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectTerrainPreparationCell } from '../src/civilization/terrain-preparation-protection.mjs';
import { indexReviewedTerrainRuns } from '../src/civilization/reviewed-authored-terrain.mjs';
import { settlementBiomeAt } from '../src/civilization/site-discovery.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { VEILREACH_GENERATOR } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, baseBlock, terrainHeight } from '../src/voxel.mjs';

const seed = 180;
const buildWorld = authoredTerrain => new Pack2LiveWorld(
  new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR), { authoredTerrain }));
// The unit fixtures instantiate fresh in-memory worlds without sidecars or stores.
const empty = { knownEmptyOwners: ['manual14', 'pack3', 'pack5'] };
const surface = [-1600, 7, -1600];
const above = ([x, y, z]) => [x, y + 1, z];
const same = (a, b) => a.join(',') === b.join(',');

test('all five natural biome samples prove a cut and adjoining ordinary air fill without writing', () => {
  const world = buildWorld();
  const before = JSON.stringify(world.save());
  const locations = [
    ['temperate', surface, BLOCK.GRASS],
    ['enchanted-forest', [-1176, 9, -1600], 403],
    ['mountain', [-593, 10, -1600], 402],
    ['snow', [-328, 6, -1304], 401],
    ['desert', [785, 9, -1267], 258],
  ];
  for (const [biome, at, material] of locations) {
    assert.equal(settlementBiomeAt(at[0], at[2], seed), biome);
    assert.deepEqual(inspectTerrainPreparationCell(world, at, 'cut', empty), { ok: true, material });
    assert.deepEqual(inspectTerrainPreparationCell(world, above(at), 'fill', empty), { ok: true, material: BLOCK.AIR });
    assert.equal(inspectTerrainPreparationCell(world, at, 'fill', empty).reason, 'not-natural-air');
    assert.equal(inspectTerrainPreparationCell(world, above(at), 'cut', empty).reason, 'not-ordinary-solid');
  }
  assert.equal(JSON.stringify(world.save()), before);
});

test('an unmounted or unobserved construction layer stays unknown until its owner can certify vacancy', () => {
  const world = buildWorld();
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut').reason, 'unknown-construction-owners');
  world.manual14Layer = { get: () => undefined, supportsLegacyCell: () => false };
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'unknown-manual14');
  world.manual14Layer = { get: () => null, supportsLegacyCell: () => undefined };
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'unknown-manual14-bearing');
  world.manual14Layer = { get: () => null, supportsLegacyCell: () => false, world: buildWorld() };
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'unknown-construction-owners');
  world.manual14Layer = { get: () => null, supportsLegacyCell: () => false };
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', { ...empty, reservedAt: () => null }).reason, 'unknown-reservation');
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', { ...empty, reservedAt: () => true }).reason, 'reserved');
  assert.equal(inspectTerrainPreparationCell(world, surface, 'flatten', empty).reason, 'invalid-proposal');
  const read = world.get.bind(world);
  world.get = (...at) => same(at, above(surface)) ? undefined : read(...at);
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'unknown-natural-occupancy');
  world.get = read;
  const natural = world.base.naturalAndLandmarkBlock.bind(world.base);
  world.base.naturalAndLandmarkBlock = (...at) => same(at, above(surface)) ? 99999 : natural(...at);
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'unknown-natural-occupancy');
});

test('protected occupancy and original furnishing supports veto changes in the actual face adjacency', () => {
  const world = buildWorld();
  const at = above(surface);
  assert.equal(world.placePack2(...at, 59, { rotation: 0 }), true);
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'pack2-cell');
  assert.equal(world.set(...at, BLOCK.AIR), true);
  world.pack3Runtime = { get: point => same(at, point) ? { asset: 'pack3:070' } : null };
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'pack3-cell');
  delete world.pack3Runtime;
  world.manual14Layer = { get: () => null, supportsLegacyCell: point => same(surface, point) };
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'manual14-bearing');
  delete world.manual14Layer;
  world.pack5Layer = { cell: point => same(at, point) ? { symbolicId: 'pack5:087' } : null, supportsLegacyCell: () => false };
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'pack5-cell');
  delete world.pack5Layer;
  world.pack5Layer = { cell: () => null, supportsLegacyCell: point => same(surface, point) };
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'pack5-bearing');
  delete world.pack5Layer;
  assert.equal(world.set(...surface, BLOCK.AIR), true);
  assert.equal(inspectTerrainPreparationCell(world, surface, 'fill', empty).reason, 'saved-edit');
});

test('the actual detached construction mount authorizes a natural cell and protects a persisted neighbor', () => {
  const world = buildWorld();
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
  const owners = mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  assert.deepEqual(inspectTerrainPreparationCell(world, surface, 'cut'), { ok: true, material: BLOCK.GRASS });
  const at = above(surface);
  assert.deepEqual(owners.pack3.placeMany([{ asset: 'pack3:070', orientation: 0, at }]), { ok: true, added: 1 });
  const saved = [...values];
  const refusal = inspectTerrainPreparationCell(world, surface, 'cut');
  assert.equal(refusal.reason, 'pack3-cell');
  assert.deepEqual(refusal.at, at);
  assert.deepEqual([...values], saved);
});

test('the detached mount certifies an absent Pack 3 owner and retains a stored owner', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
  const emptyWorld = buildWorld();
  const emptyMount = mountSettlementConstruction(emptyWorld, storage);
  assert.equal(emptyMount.pack3, null);
  assert.deepEqual(inspectTerrainPreparationCell(emptyWorld, surface, 'cut', { knownEmptyOwners: ['pack3'] }),
    { ok: true, material: BLOCK.GRASS });
  const actual = mountSettlementConstruction(emptyWorld, storage, { includePack3: true });
  assert.equal(actual.pack3.placeMany([{ asset: 'pack3:070', orientation: 0, at: above(surface) }]).ok, true);
  const reopened = buildWorld();
  assert.ok(mountSettlementConstruction(reopened, storage).pack3);
  assert.equal(inspectTerrainPreparationCell(reopened, surface, 'cut').reason, 'pack3-cell');
});

test('reviewed authored terrain protects its explicit AIR and individual registered dungeon cells', () => {
  const [x, y, z] = surface;
  const source = indexReviewedTerrainRuns({ seed, generator: VEILREACH_GENERATOR, packedSites: [
    { site: 'civ:surface-v1:180:0:0', sha256: 'e'.repeat(64), buildings: 1, runs: [[x, y, z, BLOCK.AIR]] },
    { site: 'civ:surface-v1:180:0:1', sha256: 'f'.repeat(64), buildings: 1, runs: [[x, y, z + 10, BLOCK.STONE]] },
  ] });
  const authored = buildWorld(source);
  assert.equal(authored.get(...surface), BLOCK.AIR);
  assert.equal(inspectTerrainPreparationCell(authored, surface, 'fill', empty).reason, 'authored-terrain');
  const world = buildWorld();
  const protectedCell = above(surface);
  world.ownsForgottenDepthsConstructionCell = (x, y, z) => same([x, y, z], protectedCell);
  const refusal = inspectTerrainPreparationCell(world, surface, 'cut', empty);
  assert.equal(refusal.reason, 'dungeon-construction');
  assert.deepEqual(refusal.at, protectedCell);
  world.ownsForgottenDepthsConstructionCell = () => undefined;
  world.forgottenDepthsSource = { id: 'native-dungeon-control' };
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'unknown-dungeon-source');
});

test('a named feature stays protected even when it has exactly the same scalar type as the natural terrain', () => {
  const world = buildWorld();
  const original = world.base.liveDistrictAt(surface[0], surface[2]);
  const identicalLandmark = { ...original, rotunda: { cells: [[...surface, BLOCK.GRASS]] } };
  world.base.liveDistrictAt = () => identicalLandmark;
  assert.equal(inspectTerrainPreparationCell(world, surface, 'cut', empty).reason, 'district-feature');
});

test('a generated air cave remains protected even for an excavatable stone neighbor', () => {
  const world = buildWorld();
  let selected;
  for (let x = -18; x <= 18 && !selected; x++) for (let z = -18; z <= 18 && !selected; z++) {
    const height = terrainHeight(x, z, seed);
    for (let y = 2; y < height - 2; y++) {
      const point = [x, y, z], neighbor = [x + 1, y, z];
      if (baseBlock(...point, seed) === BLOCK.STONE && baseBlock(...neighbor, seed) === BLOCK.AIR &&
          y < terrainHeight(neighbor[0], neighbor[2], seed) - 2 && world.get(...point) === BLOCK.STONE)
        selected = { point, neighbor };
    }
  }
  assert.ok(selected, 'Expected a real legacy cave-wall control');
  const { point, neighbor } = selected;
  assert.equal(inspectTerrainPreparationCell(world, neighbor, 'fill', empty).reason, 'generated-cave');
  const shell = inspectTerrainPreparationCell(world, point, 'cut', empty);
  assert.equal(shell.ok, false);
  assert.equal(shell.reason, 'generated-cave');
});

test('Prestige may fill genuine air beside a cave-generated stone above the legacy surface, never the stone itself', async()=>{
 const {inspectPrestigeOrdinaryCaveFill,inspectPrestigeOrdinaryCaveAdjacentCut}=await import('../src/civilization/terrain-preparation-protection.mjs');
 const seed=1417612859,world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120'))),bank=new Map();
 mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),removeItem:k=>bank.delete(k)},{includePack3:true,allowCompactPack1:true});
 const air=[-10976,6,8718],stone=[-10975,6,8718],base=world.base,district=base.liveDistrictAt(stone[0],stone[2]);
 assert.equal(world.get(...air),BLOCK.AIR);assert.equal(world.get(...stone),BLOCK.STONE);
 assert.equal(baseBlock(...stone,seed),BLOCK.AIR);assert.equal(district.caveMaterialAt(...stone,BLOCK.AIR),BLOCK.STONE);
 assert.ok(stone[1]>terrainHeight(stone[0],stone[2],seed));
 assert.equal(inspectTerrainPreparationCell(world,air,'fill').ok,false);
 assert.deepEqual(inspectPrestigeOrdinaryCaveFill(world,air),{ok:true,material:BLOCK.AIR});
 assert.equal(inspectPrestigeOrdinaryCaveFill(world,air,{reservedAt:(...p)=>same(p,stone)}).ok,false);
 assert.equal(inspectPrestigeOrdinaryCaveFill(world,stone).ok,false);
 assert.equal(inspectPrestigeOrdinaryCaveAdjacentCut(world,stone).ok,false);
 assert.equal(world.get(...air),BLOCK.AIR);assert.equal(world.get(...stone),BLOCK.STONE);
});