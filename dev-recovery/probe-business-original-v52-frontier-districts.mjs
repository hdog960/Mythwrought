import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const [checkout, output] = process.argv.slice(2);
const root = pathToFileURL(`${checkout}/`);
const paths = [
  ['Desert', 'seed27193-v52-desert-village', 'v491-v52-desert-village-stage.json.gz'],
  ['Snow', 'seed27193-v52-snow', 'v503-v52-snow-village-stage.json.gz'],
];
const digest = value => createHash('sha256').update(value).digest('hex');
const profileModule = new URL('src/manual-biomes/profile-world.mjs', root);
const trialModule = new URL(`${profileModule.href}?temporary-generated-root-frontier-districts`);
const [native, registry, placement, repair, pack2, materializer] = await Promise.all([
  profileModule, 'src/environment-ground.mjs', 'src/civilization/placement-stage.mjs', 'src/civilization/placement-save-repair.mjs',
  'src/pack2-world.mjs', 'src/civilization/settlement-materializer.mjs',
].map(path => import(new URL(path, root))));
const marker = 'if(isSurveyedFrontierGenerator(identity.generator)){';
const trialLoader = registerHooks({ load(url, context, nextLoad) {
  const result = nextLoad(url, context);
  if (url !== trialModule.href) return result;
  const old = Buffer.from(result.source).toString();
  assert.equal(old.split(marker).length, 2);
  return { ...result, source: old.replace(marker,
    'if(isSurveyedFrontierGenerator(identity.generator)||identity.generator===WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR){') };
} });
const trial = await import(trialModule);
trialLoader.deregister();

function open(runtime, seed, generator, image) {
  const storage = repair.draftVillagePlacementStorage(seed, image);
  const base = runtime.restoreFourRegionWorld(JSON.parse(image.base[0]), runtime.fourRegionProfile(seed, generator));
  const { world, recovered } = pack2.loadPack2LiveWorld(storage, base);
  assert.equal(recovered, false);
  const includePack3 = Object.hasOwn(image, 'pack3');
  const layers = materializer.mountSettlementConstruction(world, storage, { includePack3 });
  function exact() {
    assert.equal(JSON.stringify(world.save()), image.base[0]);
    assert.equal(JSON.stringify(world.pack2Snapshot()), image.pack2[0]);
    assert.equal(JSON.stringify(layers.manual14.layer.snapshot()), image.manual14[0]);
    if (image.pack5[0] === null) assert.equal(layers.pack5.layer.snapshot().entries.length, 0);
    else assert.equal(JSON.stringify(layers.pack5.layer.snapshot()), image.pack5[0]);
    assert.equal(layers.pack3?.runtime.serialize() ?? null, image.pack3?.[0] ?? null);
    assert.deepEqual(repair.readVillagePlacementSave(storage, seed, { includePack3 }), image);
  }
  exact();
  return { base, world, exact };
}
const results = [];
let previous;
for (const [district, reviewPath, archiveFile] of paths) {
  const [{ review }, data] = await Promise.all([
    import(new URL(`assets/civilization/${reviewPath}/review.mjs`, root)),
    readFile(new URL(`docs/developer-checkpoints/evidence/2026-12-11/${archiveFile}`, root)),
  ]);
  const archive = JSON.parse(gunzipSync(data));
  const { scope } = review;
  const { seed, generator, site } = scope;
  assert.equal(seed, 27193);
  assert.equal(generator, registry.WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR);
  assert.equal(digest(archive.placement), review.placementSha256);
  assert.equal(digest(archive.paved), review.pavedStageSha256);
  assert.ok(placement.consecutiveVillageRoadStages(archive.placement, archive.paved, scope));
  const { stage: building } = placement.openVillagePlacementStage(archive.placement, scope);
  const { stage: paved } = placement.openVillagePlacementStage(archive.paved, scope);
  if (previous) {
    const { pack3, ...nativeBefore } = building.before;
    assert.deepEqual(nativeBefore, previous);
    if (pack3) assert.deepEqual(pack3, [null, null]);
  }
  previous = paved.staged;
  const original = open(native, seed, generator, paved.staged);
  const joined = open(trial, seed, generator, paved.staged);
  assert.equal(original.base.celestialFrontierGate, undefined);
  assert.ok(joined.base.celestialFrontierGate && joined.base.celestialFrontierRavine);
  assert.deepEqual(joined.base.aetherwildsGatewaySite, original.base.aetherwildsGatewaySite);
  assert.deepEqual(joined.base.generatedDungeonSite, original.base.generatedDungeonSite);
  const cells = new Set();
  const centers = [...JSON.parse(paved.staged.base[0]).edits, ...JSON.parse(paved.staged.pack2[0]).cells,
    ...(paved.staged.pack5[0] === null ? [] : JSON.parse(paved.staged.pack5[0]).entries),
    ...(paved.staged.pack3?.[0] ? JSON.parse(paved.staged.pack3[0]).entries.map(row => row.at) : []),
    ...JSON.parse(paved.staged.manual14[0]).entries.map(row => row.at), ...paved.road.map(row => row.at)];
  for (const [x, y, z] of centers) {
    for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
      for (const dy of [-2, -1, 0, 1, 2]) cells.add(`${x + dx},${y + dy},${z + dz}`);
    }
  }
  const checked = createHash('sha256');
  for (const key of cells) {
    const point = key.split(',').map(Number);
    const from = [original.world.get(...point), original.world.getPack2State(...point) ?? null];
    const to = [joined.world.get(...point), joined.world.getPack2State(...point) ?? null];
    assert.deepEqual(to, from, JSON.stringify({ district, point }));
    checked.update(JSON.stringify([point, ...to]));
  }
  original.exact();
  joined.exact();
  const result = { district, site, plots: paved.plots, roads: paved.road.length, checked: cells.size,
    supportSha256: checked.digest('hex'), sourceDigests: [review.placementSha256, review.pavedStageSha256],
    mountedStorageExact: true, originalGateway: joined.base.aetherwildsGatewaySite.id,
    originalFrontier: joined.base.celestialFrontierGate.id, originalRavine: joined.base.celestialFrontierRavine.id };
  results.push(result);
  console.log(JSON.stringify({ district, plotCount: paved.plots.length, roads: result.roads, checked: result.checked,
    sourceDigests: result.sourceDigests, storageExact: true }));
}
await writeFile(output, JSON.stringify({ scope: 'Read-only original v52 joint terrain projection, retained approved receipt scope', results }, null, 2) + '\n', { flag: 'wx' });
