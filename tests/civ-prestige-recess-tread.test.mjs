import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { createBuildingCatalog } from '../assets/civilization/seed42/catalog-runtime.mjs';
import { review } from '../assets/civilization/seed180-snow/review.mjs';
import { openReviewedBoundedSettlementCatalog } from '../src/civilization/bounded-building-source.mjs';
import { readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { prepareHillsideReceiver, readHillsideTerrainPlan } from '../src/civilization/settlement-hillside.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { preflightPrestigeParcels } from '../src/civilization/settlement-prestige-preflight.mjs';
import { discoverProceduralSettlementSite, settlementCellProtected } from '../src/civilization/site-discovery.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK, worldKey } from '../src/voxel.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
// Exact pristine six banks and short outlet of Snowbud's v120 initial proposal.
// The historical seed180 bundle supplies only the source and contract.
const before = {"base":["{\"schema\":1,\"seed\":2131249359,\"edits\":[]}","{\"version\":1,\"seed\":2131249359,\"checksum\":\"6e933f46\",\"raw\":\"{\\\"schema\\\":1,\\\"seed\\\":2131249359,\\\"edits\\\":[]}\"}",null],"profile":["{\"version\":1,\"checksum\":\"796fb47d\",\"raw\":\"{\\\"kind\\\":\\\"mythwrought-generation-profile\\\",\\\"version\\\":1,\\\"generator\\\":\\\"mythwrought-world-ascension-v120\\\",\\\"seed\\\":2131249359}\"}","{\"version\":1,\"checksum\":\"796fb47d\",\"raw\":\"{\\\"kind\\\":\\\"mythwrought-generation-profile\\\",\\\"version\\\":1,\\\"generator\\\":\\\"mythwrought-world-ascension-v120\\\",\\\"seed\\\":2131249359}\"}"],"pack2":[null,null,null],"manual14":[null,null],"pack5":[null,null,null],"pack3":[null,null]};
const beforeSha256 = '9df1828309c40753f95c2af334e9e8c353062d787fb90dd0f01b9352a426a244';
const canonicalId = 'r1:greenhouse:snow:small:001';
const sourceVersion = '8d236275eadd1806e2bf26b5ec3f353c0e900ebde3e54871329a5e0f2155c1cd';
const pose = { origin: [1212,13,-1196], turns: 0 };
const approach = [[1223,13,-1197],[1223,12,-1198],[1223,12,-1199]];
const road = {
  route: [[1223,12,-1199],[1223,11,-1200],[1223,11,-1201],[1223,11,-1202],[1223,11,-1203]],
  cells: [-1201,-1202].map(z => ({ at: [1223,10,z], prior: 272, state: { id: 71, rotation: 0 } })),
};
const landing = { x: 1223, z: -1196, fromY: 13, toYExclusive: 14 };
const tread = { x: 1223, z: -1197, fromY: 12, toYExclusive: 13 };

test('Snowbud composes a recessed landing and a protected exterior tread exactly once', async () => {
  const { catalog } = await openReviewedBoundedSettlementCatalog('http://localhost/snow-source/', {
    createBuildingCatalog, expectedScope: review.scope, expectedBuilderHead: review.builderHead,
    expectedIndexBytes: review.indexBytes, expectedIndexSha256: review.indexSha256,
    expectedApprovalBytes: review.approvalBytes, expectedApprovalSha256: review.approvalSha256,
    async fetchGeometry(url) {
      const name = new URL(url).pathname.split('/').at(-1);
      return new Response(gunzipSync(await readFile(new URL('../assets/civilization/seed180-snow/' + name + '.gz', import.meta.url))));
    },
  });
  const blueprint = await catalog.loadBlueprint(canonicalId, { settlement: 'village', version: sourceVersion });
  assert.equal(sha(blueprint), sourceVersion);
  assert.equal(sha(catalog.get(canonicalId).placement), '29166787d39caf383db1d5bf920956a8a86a745c45f3da62a472f11261eb547c');
  const seed = 2131249359, storage = storageForVillageImage(seed, before);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(seed)));
  assert.equal(source, 'primary');
  const site = discoverProceduralSettlementSite(world, 1, -2);
  assert.equal(sha(site), '26d3e9d5107032c46e6ce60ed3dde7e87a1b5d953ba62c575b5d5f3ca5ef7afb');
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  const snapshot = () => sha(readVillagePlacementSave(storage, seed, { includePack3: true }));
  assert.equal(snapshot(), beforeSha256);
  const reservedAt = (x,y,z) => settlementCellProtected(world,x,y,z) || world.edits.has(worldKey(x,y,z)) ||
    world.base.edits.has(worldKey(x,y,z)) || world.getPack2State(x,y,z) !== null;
  const args = { world, site, catalog, blueprint, canonicalId, pose, approach, deferredRoad: road, reservedAt, prestige: true };
  const result = prepareHillsideReceiver(args);
  assert.equal(result.ok, true, result.reason);
  const terrain = readHillsideTerrainPlan(result.candidate);
  const recess = { at: [1223,13,-1196], kind: 'one-block', rows: [landing] };
  assert.deepEqual(terrain.recessLanding, recess);
  assert.deepEqual(terrain.derivedApproachFill, [landing, tread]);
  assert.deepEqual(result.candidate.approaches, [[[1223,14,-1196], ...approach]]);

  // This is a fresh road, so the retained-road preflight only exposes advisories.
  const checked = await preflightPrestigeParcels({ world, storage, site, catalog, original: { canonicalId, sourceVersion },
    beforeSha256, reservedAt, reviewedParcels: [{ id: 'snowbud', pose, approach, road, roadAnchor: road.route.at(-1) }] });
  const row = checked.candidates[0];
  assert.equal(checked.proposal, undefined);
  assert.deepEqual(row.conflicts.map(c => c.reason), ['missing-reviewed-road-socket']);
  assert.deepEqual(row.recessLandingAdvisory, { state: 'pending-native-receiver', ...recess });
  assert.deepEqual(row.firstExteriorSupportAdvisory, { state: 'pending-native-receiver', rows: [tread] });
  assert.equal(row.earthworkCells, 283 + 3 + 2); // Foundation + cuts + both distinct supports.
  assert.equal(row.editCount, row.earthworkCells + 2);

  const held = prepareHillsideReceiver({ ...args, reservedAt: (x,y,z) =>
    (x === tread.x && y === tread.fromY - 1 && z === tread.z) || reservedAt(x,y,z) });
  assert.equal(held.reason, 'blocked-entry');
  assert.equal(held.candidate, undefined);
  // Simulated high water diagonally adjacent to the tread, outside the landing's one-cell strip.
  const wet = [1222,31,-1198], get = world.get.bind(world);
  assert.equal(get(...wet), BLOCK.AIR);
  try {
    world.get = (x,y,z) => x === wet[0] && y === wet[1] && z === wet[2] ? 76 : get(x,y,z);
    const refused = prepareHillsideReceiver(args);
    assert.equal(refused.reason, 'protected-approach-fill');
    assert.deepEqual(refused.at, wet);
    assert.equal(refused.candidate, undefined);
  } finally { delete world.get; }
  assert.equal(snapshot(), beforeSha256);
  for (const { x, z, fromY } of [landing, tread]) assert.equal(world.get(x,fromY,z), BLOCK.AIR);
});
