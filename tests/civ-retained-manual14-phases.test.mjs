import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { manual14ChunkKey } from '../src/builder-assets/manual14-mesh.mjs';
import { resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { worldKey } from '../src/voxel.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { openVillagePlacementStage, consecutiveVillageRoadStages } from '../src/civilization/placement-stage.mjs';
import { settlementCellProtected } from '../src/civilization/site-discovery.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { measureManual14Section, screenRetainedManual14Phases } from '../tools/civilization/screen-retained-manual14-phases.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const repo = new URL('../', import.meta.url);
const v = 'c24c7a2ea6acf8a02daf4b4673da7fc83bdfb9654b6847e1e0a4103b118f3ce0';
const id = 'r1:greenhouse:desert:medium:001';
const scope = { seed: 2131249359, site: 'civ:surface-v1:2131249359:-3:-2', generator: 'mythwrought-world-ascension-v120' };
const url = new URL('http://127.0.0.1/assets/civilization/');
async function localAssets(value) {
  const address = new URL(value);
  if (address.origin !== url.origin || !address.pathname.startsWith(url.pathname))
    return new Response(null, { status: 404 });
  try { return new Response(await readFile(new URL(address.pathname.slice(1), repo))); }
  catch { return new Response(null, { status: 404 }); }
}

test('resident-aware glass phases are geometry-only and protect real archive rows', async t => {
  const b = await readFile(new URL('docs/developer-checkpoints/evidence/2026-12-17/saffroncup-ordinary-town/native-stages.json.gz', repo));
  assert.equal(sha(b), 'df0c9d024ad75852448f30cee8da7f59e45166e8ecbe3b7c63dfab5307982942');
  const { placement, paving } = JSON.parse(gunzipSync(b));
  assert.deepEqual([sha(placement), sha(paving)], [
    'b357ba3391f567679315d865c4d631cca9eed6837845c4d97a8390faa08c0f13',
    '14e88e28dc3ffcbf07cf207c978173558e30165827b99ca3d869beabcab29735',
  ]);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const stage = openVillagePlacementStage(paving, scope).stage;
  const p = new URL('assets/civilization/seed42/' + v + '.json.gz', repo);
  const src = gunzipSync(await readFile(p)); assert.equal(sha(src), v);
  const blueprint = JSON.parse(src);
  const { buildHearthsDoorSuccessor } = await openOrdinaryDesertProduction({ assets: url, fetcher: localAssets });
  assert.deepEqual(buildHearthsDoorSuccessor(blueprint).staticPlacements, blueprint.placements);
  await inspectSavedVillageStage(paving, world => {
    const timer = performance.now();
    const owner = world.manual14Layer;
    const before = () => sha(JSON.stringify([world.save(), world.pack2Snapshot(), owner.snapshot(), world.pack5Layer.snapshot()]));
    const fingerprint = before();
    assert.equal(owner.entries().length, JSON.parse(stage.staged.manual14[0]).entries.length);
    const first = blueprint.placements.find(cell => cell.asset === 'pack4:030');
    const readReservations = (x, y, z) => Boolean(settlementCellProtected(world, x, y, z) ||
      world.edits.has(worldKey(x,y,z)) || world.base.edits.has(worldKey(x,y,z)) || world.getPack2State(x, y, z) || world.pack3Runtime?.get?.([x,y,z]) || world.pack5Layer?.cell?.([x,y,z]));
    const args = { world, canonicalId: id, sourceVersion: v, blueprint,
      // The authenticated intrinsic source's admissible authored north turn.
      contract: { canonicalId: id, sourceVersion: v, orientations: [0], entrances: [{ facing: 'north' }] },
      buildHearthsDoorSuccessor, reservedAt: readReservations, isCurrent: () => true,
      exactPose: { origin: [-1885,13,-1066], turns: 0 },
      phaseOffsets: [[-3,0],[-2,0],[-1,0],[1,0],[2,0],[3,0],[0,-3],[0,3]],
    };
    const result = screenRetainedManual14Phases(args);
    assert.equal(result.grantsPlacementAuthority, false);
    assert.equal(result.terrainChecked, false);
    assert.equal(result.phases.length, 9);
    const original = result.phases[0];
    const failed = original.sections.find(row => row.section === '-117,-66,1');
    assert.deepEqual([failed.authoredCells, failed.retainedCells, failed.rawOrderedOpaque, failed.rawOrderedAlpha, failed.rawOrderedBytes],
      [88, 0, 0, 15840, 570240]);
    assert.equal(failed.dominantFixture.asset, 'pack4:030');
    // Base 7c187b75 refused this pure clear-glass section (budgetFits false; fitting phases [-3,0],[-2,0],[0,-3]).
    // The lossless indexed transparent stream fits it at 10,560 stored vertices; raw accounting above is unchanged.
    assert.equal(original.budgetFits, true);
    assert.deepEqual([failed.stockVertices, failed.nativeRefusal], [10560, null]);
    assert.deepEqual(result.phases.filter(row => row.budgetFits).map(row => row.delta), [[0,0],[-3,0],[-2,0],[-1,0],[0,-3],[0,3]]);
    const authenticRows = blueprint.placements.filter(({ asset }) => asset === 'pack4:030')
      .map(cell => ({ ...cell, at: cell.at.map((value, axis) => value + args.exactPose.origin[axis]) }))
      .filter(row => manual14ChunkKey(row.at) === failed.section)
      .map(row => { const shape=resolveHearthCell(row); return { ...row, sourcePack:shape.sourcePack,
        numericId:shape.numericId, orientation:shape.orientation, variant:shape.variant, shape }; });
    const stockSlice = count => measureManual14Section({ section: failed.section,
      authored: authenticRows.slice(0,count), retained: owner.entriesInSection(-117,-66,1), allowCompactPack1: owner.allowCompactPack1 });
    assert.equal(stockSlice(66).stockVertices, 11880);
    assert.deepEqual([stockSlice(67).stockVertices, stockSlice(67).nativeRefusal], [8040, null]);
    assert.deepEqual([stockSlice(88).stockVertices, stockSlice(88).nativeRefusal], [10560, null]);
    assert.ok(result.phases.slice(1).every(row => row.basis === 'virtual-phase-not-relocation' && row.fixedY === 13));
    t.diagnostic(JSON.stringify(result.phases.map(({ delta, budgetFits, ownershipClear, sections }) =>
      ({ delta, budgetFits, ownershipClear, peakRaw: Math.max(...sections.map(s => s.rawOrderedAlpha+s.rawOrderedOpaque)) }))));
    const [realOpaque, realAlpha] = ['pack4:059', 'pack4:035'].map(asset => owner.entries().find(row => row.asset === asset));
    assert.ok(realOpaque && realAlpha);
    for (const [row, expectedOpaque, expectedAlpha] of [[realOpaque,684,0],[realAlpha,540,108]]) {
      const held = measureManual14Section({ section: manual14ChunkKey(row.at), authored: [], retained: [row],
        allowCompactPack1: owner.allowCompactPack1 });
      assert.deepEqual([held.retainedCells, held.rawOrderedOpaque, held.rawOrderedAlpha, held.nativeRefusal],
        [1, expectedOpaque, expectedAlpha, null]);
    }
    const intersect = screenRetainedManual14Phases({ ...args, phaseOffsets: [],
      exactPose: { origin: realOpaque.at.map((value, i) => value-first.at[i]), turns: 0 } });
    assert.ok(intersect.phases[0].collision.existingManual14 > 0);
    assert.equal(intersect.phases[0].budgetFits, null);
    assert.equal(intersect.phases[0].worthNativePreflight, false);
    const protectedPhase = screenRetainedManual14Phases({ ...args, phaseOffsets: [],
      reservedAt: (x,y,z) => [x,y,z].every((value, i) => value === first.at[i]+args.exactPose.origin[i]) || readReservations(x,y,z) });
    assert.ok(protectedPhase.phases[0].collision.reservedOrUnknown > 0);
    assert.equal(protectedPhase.phases[0].worthNativePreflight, false);
    assert.equal(screenRetainedManual14Phases({ ...args, isCurrent: () => false }).state, 'stale-native-owner');
    assert.equal(screenRetainedManual14Phases({ ...args, sourceVersion: 'f'.repeat(64) }).state, 'unverified-original-or-turn');
    assert.equal(before(), fingerprint);
    t.diagnostic('Mounted world advisory plus controls: ' + Math.round(performance.now()-timer) + ' ms');
  }, { allowCompactPack1: true });
});
