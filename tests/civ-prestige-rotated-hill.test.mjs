import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { readVillagePlacementSave, villagePlacementSaveKeys } from '../src/civilization/placement-save-repair.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, settlementBiomeAt } from '../src/civilization/site-discovery.mjs';
import { BLOCK, baseBlock } from '../src/voxel.mjs';
import { previewInitialHill } from '../tools/civilization/preview-initial-prestige-grade.mjs';

// A real approved Snow house that allows only turn three, over synthetic flat ground with one hollow.
// Real catalog, brush, protection, bearing, doorway physics and paving. Nothing is saved or staged.
const canonicalId = 'r1:house:snow:medium:012', turns = 3, seed = -1763390187, feet = 19;
const { catalog } = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
  fetcher: async path => new Response(await readFile(new URL('../assets/civilization/' + new URL(path).pathname.slice(1), import.meta.url))) });
const { sourceVersion, placement: contract } = catalog.get(canonicalId), [width, , depth] = contract.dimensions;
const blueprint = await catalog.loadBlueprint(canonicalId, { version: sourceVersion, settlement: 'village' });
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function fixture(origin, wet) {
  const [ox, , oz] = origin, hollow = (x, z) => x >= ox + 9 && x <= ox + 16 && z >= oz + 5 && z <= oz + 9;
  const get = (x, y, z) => wet && x === ox + wet[0] && y === feet - 1 && z === oz + wet[1] ? 76 :
    y < (hollow(x, z) ? feet - 7 : feet) ? BLOCK.STONE : BLOCK.AIR;
  const district = { trees: [], get: (_x, _y, _z, legacy) => legacy };
  const base = { seed, edits: new Map(), generationProfile: { generator: 'mythwrought-world-ascension-v120' },
    naturalUnderworldCutAt: () => false, environmentCaves: { get: () => undefined }, shatteredPeaksTerraceTopY: () => undefined,
    shatteredPeaksDiscoveryReserves: () => false, liveDistrictAt: () => district, naturalAndLandmarkBlock: get,
    surfaceLandmarkReserved: () => false, legacyBlockAt: (x, y, z) => baseBlock(x, y, z, seed) };
  const world = { base, seed, get, edits: base.edits, pack2Cells: new Map(), pack2Snapshot: () => ({ cells: [] }),
    getPack2State: (...at) => get(...at) === 76 ? { id: 76, source: true } : null, save: () => ({ edits: [], control: true }) };
  const key = villagePlacementSaveKeys(seed).base[0], deny = () => assert.fail('write');
  const storage = { getItem: k => k === key ? JSON.stringify(world.save()) : null, setItem: deny, removeItem: deny };
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  return { world, before: readVillagePlacementSave(storage, seed, { includePack3: true }) };
}
const site = discoverProceduralSettlementSite(fixture([0, feet, 0]).world, 3, 1), [cx, , cz] = site.center;
// The turned building is depth by width. Take the first nearby all-Snow rectangle for it and its lane.
const origin = [0, -24, 24, -48, 48].flatMap(a => [0, -24, 24, -48, 48].map(b => [cx + a, feet, cz + b])).find(([x, , z]) => {
  for (let i = -14; i < depth + 14; i += 2) for (let j = -14; j < width + 14; j += 2)
    if (settlementBiomeAt(x + i, z + j, seed) !== site.biome) return false;
  return true;
});
const threshold = [origin[0] + contract.entrances[0].at[2], origin[2] + width - 1 - contract.entrances[0].at[0]];
const lane = Array.from({ length: 9 }, (_, i) => [threshold[0] - 2 - i, feet, threshold[1]]);
function preview({ wet, run = previewInitialHill } = {}) {
  const { world, before } = fixture(origin, wet);
  return run({ world, site, source: { canonicalId, sourceVersion, placementContractSha256: hash(contract) }, contract, catalog, blueprint,
    before, beforeSha256: hash(before), pose: { origin, turns }, lane, reservedAt: () => false, current: () => true });
}

test('the hill record covers the turned footprint and walks the turned doorway both ways', async () => {
  assert.deepEqual([contract.orientations, site.biome, site.classification], [[turns], 'snow', 'village']);
  const { ok, proposal, ...refusal } = preview();
  assert.equal(ok, true, JSON.stringify(refusal));
  assert.deepEqual(proposal.brush.footprint, { min: [origin[0], origin[2]], max: [origin[0] + depth, origin[2] + width] });
  assert(proposal.brush.edits.length > 0);
  // From inside the footprint edge outward, every step stays on the turned doorway row.
  assert.deepEqual(proposal.approach[0], [origin[0], feet + 1, threshold[1]]);
  assert(proposal.approach.every(([, , z]) => z === threshold[1]));
  assert(proposal.walk.forward.ok && proposal.walk.reverse.ok);
  assert.deepEqual([proposal.walk.entrance.facing, proposal.grantsAuthority], ['west', false]);
  // STOCK_HILL names an unpatched preview-initial-prestige-grade.mjs.
  if (process.env.STOCK_HILL) {
    const stock = await import(pathToFileURL(process.env.STOCK_HILL));
    assert.equal(preview({ run: stock.previewInitialHill }).ok, false);
  }
});

test('water beside the turned footprint still refuses', () => {
  // Beyond the authored width, so an unturned rectangle would never read it.
  const wet = [depth - 2, 3];
  assert(wet[0] > width + 2);
  const refusal = preview({ wet });
  assert.equal(refusal.ok, false);
  assert.match(refusal.reason, /water/);
});
