import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { deriveOriginalGatehouseGate, desertSmall2GatehouseGateSource, desertSmallGatehouseGateSource, forestSmall2GatehouseGateSource, mountainSmall2GatehouseGateSource,
  openPlacedGatehouseGateActuator, originalPlacedGatehouseGateGroups, sharedGatehouseGateSources, snowSmall2GatehouseGateSource,
  temperateSmall2GatehouseGateSource, temperateSmallGatehouseGateSource } from '../src/civilization/original-gatehouse-gate.mjs';
import { deriveGatehouseGuardPosts, inspectPlacedGatehouseGuard } from '../src/civilization/original-gatehouse-guard.mjs';
import { hasAnyApprovedOrdinaryGatehouse, hasApprovedOrdinaryGatehouse, ordinaryGatehouseIds } from '../src/civilization/ordinary-gatehouse.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { NATIVE_WALL_GATE_PANEL } from '../src/civilization/wall-gate-actuator.mjs';
import { loadPack2LiveWorld, Pack2LiveWorld, savePack2LiveWorld } from '../src/pack2-world.mjs';
import { VoxelWorld, BLOCK } from '../src/voxel.mjs';

// Rebuilt from frozen Builder adcdef73 through its unified catalog (inspectBlueprint); bytes equal each version.
const load = (biome, version, variant = 2) => { const bytes = gunzipSync(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-25/gatehouse-' +
  biome + '-small-' + variant + '/' + version + '.json.gz', import.meta.url))); assert.equal(createHash('sha256').update(bytes).digest('hex'), version); return JSON.parse(bytes); };
const rows = [
  { source: temperateSmall2GatehouseGateSource, biome: 'temperate', lanes: 7, guardCells: 8 },
  { source: mountainSmall2GatehouseGateSource, biome: 'mountain', lanes: 6, guardCells: 7 },
  { source: desertSmallGatehouseGateSource, biome: 'desert', variant: 1, lanes: 6, guardCells: 7 },
  { source: snowSmall2GatehouseGateSource, biome: 'snow', lanes: 4, guardCells: 5 },
  { source: forestSmall2GatehouseGateSource, biome: 'enchanted-forest', lanes: 6, guardCells: 7 },
];
const memory = () => { const map = new Map(); return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) }; };

test('each exact small 2 gatehouse derives its own south gate on its own floor and its own guard walk', () => {
  for (const { source, biome, variant, lanes, guardCells } of rows) {
    const g = load(biome, source.sourceVersion, variant);
    assert.deepEqual(alphaBuildingScope.originals.find(row => row[0] === g.id).slice(0, 3), [g.id, source.sourceVersion, 'alpha']);
    const gate = deriveOriginalGatehouseGate(g, source.sourceVersion);
    assert.deepEqual([gate.openingId, gate.facing, gate.asset, gate.cells.length], ['south-gate', 'south', 'pack2:020', lanes * 4]);
    const cells = new Set(g.modules.flatMap(({ cells: c }) => c.map(([x, y, z]) => [x, y, z].join())));
    assert.ok(gate.cells.filter(([, y]) => y === 2).every(([x, , z]) => cells.has([x, 1, z].join())), 'every lane stands on an authored floor cell');
    assert.ok(gate.cells.every(cell => !cells.has(cell.join())));
    assert.equal(deriveOriginalGatehouseGate(g, '0'.repeat(64)), null);
    const posts = deriveGatehouseGuardPosts(g);
    assert.deepEqual([posts.room, posts.gateway, posts.cells.length], ['guard-room', 'through-gateway', guardCells]);
  }
});

test('the stock actuator closes, saves and reopens the placed Temperate small 2 gate at its native pair', async () => {
  const g = load('temperate', temperateSmall2GatehouseGateSource.sourceVersion);
  const plot = { canonicalId: g.id, sourceVersion: temperateSmall2GatehouseGateSource.sourceVersion, origin: [-2751, 150, 2668], turns: 0 };
  const world = new Pack2LiveWorld(new VoxelWorld(5)), storage = memory();
  const [group] = originalPlacedGatehouseGateGroups(g, plot);
  for (const cell of group.cells) assert.equal(world.placePack2(...cell, NATIVE_WALL_GATE_PANEL, { rotation: 2, open: true }), true);
  assert.equal(savePack2LiveWorld(storage, world).ok, true);
  const entry = { category: 'gatehouse', biome: 'temperate', sourceVersion: plot.sourceVersion, settlements: ['village'], placement: { orientations: [0] } };
  const catalog = { get: id => id === g.id ? entry : null, loadBlueprint: async (id, { version }) => id === g.id && version === plot.sourceVersion ? structuredClone(g) : null };
  const gate = await openPlacedGatehouseGateActuator({ world, storage, catalog, plots: [plot], settlement: 'village', isCurrent: () => true });
  const io = { world, storage, isCurrent: () => true, rebuild: () => {}, occupants: [] };
  assert.deepEqual(gate.toggle(group.cells[3], io), { ok: true, open: false });
  assert.ok(group.cells.every(cell => loadPack2LiveWorld(storage, world.base).world.getPack2State(...cell)?.open === false));
  assert.deepEqual(gate.toggle(group.cells[3], io), { ok: true, open: true });
  assert.equal(await openPlacedGatehouseGateActuator({ world, storage, catalog, plots: [plot], settlement: 'town', isCurrent: () => true }), null);
  // The Village table keeps one list per biome: either exact Temperate row approves the biome; the ids keep their order.
  assert.equal(hasApprovedOrdinaryGatehouse(catalog, 'temperate'), true);
  assert.equal(hasApprovedOrdinaryGatehouse(catalog, 'snow'), false);
  assert.deepEqual(ordinaryGatehouseIds.slice(-5), ['r3:gatehouse:temperate:small:2', 'r3:gatehouse:mountain:small:2', 'r3:gatehouse:snow:small:2', 'r3:gatehouse:enchanted-forest:small:2', 'r3:gatehouse:desert:small:2']);
});

test('second source in a biome uses its source biome rather than its registry key', () => {
  for (const {source,biome,variant,guardCells} of rows) {
    const g=load(biome,source.sourceVersion,variant),posts=deriveGatehouseGuardPosts(g);
    const plot={canonicalId:g.id,sourceVersion:source.sourceVersion,origin:[300,150,300],turns:0};
    const world=new VoxelWorld(5);
    for(const [x,z] of posts.cells)world.set(300+x,150+posts.level-1,300+z,BLOCK.STONE);
    assert.equal(inspectPlacedGatehouseGuard(world,g,plot)?.course.length,guardCells);
    assert.equal(inspectPlacedGatehouseGuard(world,{...g,biome:biome==='snow'?'desert':'snow'},plot),null);
    assert.equal(inspectPlacedGatehouseGuard(world,g,{...plot,sourceVersion:'0'.repeat(64)}),null);
  }
});

test('the survey and reviewer list, the Village table and the game loader name the same exact gatehouses', () => {
  const shared = sharedGatehouseGateSources.map(({ canonicalId }) => canonicalId);
  assert.equal(new Set(shared).size, shared.length);
  assert.deepEqual([temperateSmallGatehouseGateSource.canonicalId, ...shared].sort(), [...ordinaryGatehouseIds].sort());
  const loader = readFileSync(new URL('../src/main.mjs', import.meta.url), 'utf8');
  assert.match(loader, /if\(hasAnyApprovedOrdinaryGatehouse\(production\.catalog\)\)\{/);
  assert.doesNotMatch(loader, /=== *'village' *&& *\[((?:'r3:gatehouse:[^']+',?)+)\]\.some/);
  for(const source of [temperateSmallGatehouseGateSource,...sharedGatehouseGateSources]){
    const biome=source.canonicalId.split(':')[2],entry={sourceVersion:source.sourceVersion,category:'gatehouse',biome,settlements:['village'],placement:{orientations:[0]}};
    const candidate=(value,id=source.canonicalId)=>({get:key=>key===id?value:null});
    assert.equal(hasAnyApprovedOrdinaryGatehouse(candidate(entry)),true,source.canonicalId);
    for(const changed of [{...entry,sourceVersion:'0'.repeat(64)},{...entry,category:'bakery'},{...entry,settlements:['town']},{...entry,placement:{orientations:[1]}}])
      assert.equal(hasAnyApprovedOrdinaryGatehouse(candidate(changed)),false,source.canonicalId);
    assert.equal(hasAnyApprovedOrdinaryGatehouse(candidate(entry,source.canonicalId+'-unknown')),false);
  }
  for (const { canonicalId, sourceVersion } of sharedGatehouseGateSources)
    assert.deepEqual(alphaBuildingScope.originals.find(row => row[0] === canonicalId).slice(0, 3), [canonicalId, sourceVersion, 'alpha']);
});

test('only the exact approved Desert gatehouse brick finish materializes, and unknown versions or moved brick do not', () => {
  const {canonicalId,sourceVersion}=desertSmallGatehouseGateSource,g=load('desert',sourceVersion,1);
  assert.equal(canonicalId,g.id);
  const rows=originalModuleStaticPlacements(g,sourceVersion);
  assert.equal(rows.filter(r=>r.asset==='pack5:080').length,1678);
  assert.throws(()=>originalModuleStaticPlacements(g,'0'.repeat(64)), /Original module cell needs a verified material and orientation: pack5:080/);
  const changed=structuredClone(g);
  changed.modules.flatMap(m=>m.cells).find(c=>c[3]==='pack5:080')[1]=100;
  assert.throws(()=>originalModuleStaticPlacements(changed,sourceVersion), /Unreviewed/);
});
