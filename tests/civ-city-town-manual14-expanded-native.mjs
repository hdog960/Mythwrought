import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { prepareManual14LegacyPages } from '../src/builder-assets/manual14-expanded-documents.mjs';
import { fingerprintManual14Rows, manual14ExpandedKeys, openManual14ExpandedStore, prepareManual14Expansion } from '../src/builder-assets/manual14-expanded-store.mjs';
import { manual14ChunkKey, meshManual14Chunk } from '../src/builder-assets/manual14-mesh.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { openManual14ConstructionWorldStorage } from '../src/civilization/manual14-construction-world-storage.mjs';
import { villagePlacementSaveKeys } from '../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { prepareReviewedAuthoredConstruction } from '../src/civilization/reviewed-authored-construction.mjs';
import { openReviewedAuthoredTerrain } from '../src/civilization/reviewed-authored-terrain.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { authoredTerrainSlotRecord, saveFingerprint } from '../src/persistence.mjs';
import { openManual14CityTownReceipts } from '../tools/civilization/inspect-manual14-city-town-receipts.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Pass one fresh detached native report path');
const began = performance.now();
const sha = value => createHash('sha256').update(value).digest('hex');
const hashJson = value => sha(JSON.stringify(value));
const order = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const rss = () => process.memoryUsage().rss;
const initialRss = rss();
const report = { scope: 'Detached candidate mounting of two unchanged native receipt chains', nativeOnly: true,
  productionQualified: false, historicalReceiptsMutated: false, initialRss };
let phase = 'read both original receipt chains';
let sources;
let baseline;
try {
  const receipt = await openManual14CityTownReceipts();
  sources = receipt.sources;
  baseline = sources.map(source => [sha(source.placement), sha(source.paved)]);
  const { seed, generator } = receipt.report;
  const scope = { seed, generator };
  report.receipts = sources.map(({ site, placementSha256, roadSha256 }) => ({ site, placementSha256, roadSha256 }));
  report.ownerRows = receipt.report.totalFinalOwnerRows;
  const staged = sources.map(({ site, record }) => openVillagePlacementStage(record, { ...scope, site }).stage.staged);
  const [city, town] = staged;
  phase = 'verify original reviewed terrain authority without changing the legacy publishing refusal';
  const terrain = await openReviewedAuthoredTerrain({ ...scope, sources });
  assert.ok(terrain);
  assert.equal(await prepareReviewedAuthoredConstruction(terrain, sources), null);
  report.legacyReviewedPublisher = 'Refused before world creation because the source records Pack 3';
  report.authoredTerrain = terrain.sites;

  phase = 'prepare one bounded private V2 namespace from the distinct native owners';
  const raw = new Map();
  const charge = entries => [...entries].reduce((sum, [key, value]) => sum + 2 * (key.length + value.length), 0);
  const cap = receipt.report.terrainSlotProjection.chromiumPerStorageAreaLimitBytes;
  const access = {
    get length() { return raw.size; },
    key: index => [...raw.keys()][index] ?? null,
    getItem: key => raw.get(key) ?? null,
    setItem(key, value) {
      const removed = raw.has(key) ? 2 * (key.length + raw.get(key).length) : 0;
      if (charge(raw) - removed + 2 * (key.length + value.length) > cap) throw Error('Projected storage quota exceeded');
      raw.set(key, value);
    },
    removeItem: key => raw.delete(key),
  };
  const storage = mountainV8Storage(access);
  const keys = villagePlacementSaveKeys(seed, { includePack3: true, includeConstructionFence: true });
  const putPair = (owner, primary) => {
    const value = JSON.stringify(primary);
    storage.setItem(keys[owner][0], value);
    storage.setItem(keys[owner][1], JSON.stringify({ version: 1, seed, checksum: saveFingerprint(value), raw: value }));
    return value;
  };
  const nativeBase = { schema: 1, seed, edits: [] };
  const base = putPair('base', nativeBase);
  assert.equal(base, receipt.before[0].base[0]);
  for (const [i, key] of keys.profile.entries()) storage.setItem(key, receipt.before[0].profile[i]);
  const combined = (owner, rows) => {
    const [first, second] = staged.map(image => JSON.parse(image[owner][0]));
    return { ...first, [rows]: [...first[rows], ...second[rows]].sort(order) };
  };
  const pack2 = combined('pack2', 'cells');
  const pack5 = combined('pack5', 'entries');
  const pack2Raw = putPair('pack2', pack2);
  const pack5Raw = putPair('pack5', pack5);
  storage.setItem(keys.pack3[0], city.pack3[0]);
  const descriptor = authoredTerrainSlotRecord(terrain);
  storage.setItem(keys.constructionFence[0], descriptor);
  const expandedKeys = manual14ExpandedKeys(seed);
  const expanded = await prepareManual14Expansion(storage, { ...scope, legacyAuthoredTerrain: descriptor });
  for (const name of ['fence', 'previousGood', 'primary']) storage.setItem(expandedKeys[name], expanded.staged[name]);
  const options = { ...scope, hasWriteAuthority: () => true };
  const pages = [...prepareManual14LegacyPages(city.manual14[0], scope), ...prepareManual14LegacyPages(town.manual14[0], scope)];
  assert.equal(new Set(pages.map(page => page.key)).size, pages.length);
  let store = await openManual14ExpandedStore(storage, options);
  const prepared = await store.prepare({ sources: [], pages });
  assert.deepEqual(store.publish(prepared), { ok: true, revision: 1, count: 2135 });
  const manualRows = staged.flatMap(image => JSON.parse(image.manual14[0]).entries);
  const manualDigest = await fingerprintManual14Rows(manualRows);
  report.storage = { keyCount: raw.size, analyticalChargeBytes: charge(raw), cap, manual14Pages: pages.length,
    manual14PrimaryUnits: storage.getItem(expandedKeys.primary).length, manual14PreviousGoodUnits: storage.getItem(expandedKeys.previousGood).length,
    browserMeasured: false, namespaceOnly: true };
  const physicalBytes = hashJson([...raw]);
  report.physicalStorageSha256 = physicalBytes;

  function mount(current) {
    const worldPort = openManual14ConstructionWorldStorage(storage, {
      ...scope, constructionFence: storage.getItem(expandedKeys.fence),
      manual14: [storage.getItem(expandedKeys.primary), storage.getItem(expandedKeys.previousGood)],
    });
    const opened = openM2World(worldPort, planM2WorldChoice(String(seed)), { authoredTerrain: terrain });
    assert.equal(opened.source, 'primary');
    const layers = mountSettlementConstruction(opened.world, worldPort, {
      includePack3: true, allowCompactPack1: true, expandedManual14Store: current,
    });
    return { world: opened.world, layers };
  }
  async function checkPhysical({ world, layers }) {
    assert.equal(JSON.stringify(world.save()), base);
    assert.equal(JSON.stringify(world.pack2Snapshot()), pack2Raw);
    assert.deepEqual(layers.pack5.layer.snapshot().entries.toSorted(order), pack5.entries);
    assert.deepEqual(JSON.parse(layers.pack3.runtime.serialize()), JSON.parse(city.pack3[0]));
    assert.equal(layers.manual14.layer.size(), manualRows.length);
    const normalized = manualRows.map(row => {
      const live = layers.manual14.layer.get(row.at);
      const expected = resolveManualFivePackAsset(row.asset, row);
      assert.ok(live);
      assert.deepEqual([live.asset, live.numericId, live.orientation, live.variant],
        [row.asset, row.numericId, row.orientation, row.variant ?? null]);
      assert.deepEqual(layers.manual14.layer.readShape(...row.at, 'collision')?.boxes ?? [], expected.collisionBoxes);
      assert.deepEqual(layers.manual14.layer.readShape(...row.at, 'selection')?.boxes ?? [], expected.selectionBoxes);
      return { ...row, at: live.at, asset: live.asset, numericId: live.numericId, orientation: live.orientation };
    });
    assert.equal(await fingerprintManual14Rows(normalized), manualDigest);
    let cells = 0;
    for (const input of staged) for (const [x, y, z, id] of JSON.parse(input.base[0]).edits) {
      assert.equal(world.base.get(x, y, z), id);
      cells++;
    }
    assert.equal(cells, receipt.report.totalFinalOwnerRows.base);
    assert.equal(hashJson([...raw]), physicalBytes);
    return { manual14RowsSha256: manualDigest, terrainReadback: cells,
      pack2Sha256: sha(pack2Raw), pack3Sha256: sha(city.pack3[0]), pack5Sha256: sha(pack5Raw) };
  }
  function measureSections({ layers }) {
    const sections = new Set(manualRows.map(row => manual14ChunkKey(row.at)));
    let manualPeak = 0;
    for (const section of sections) {
      phase = 'Manual 1/4 section ' + section;
      const mesh = meshManual14Chunk(layers.manual14.layer, ...section.split(',').map(Number));
      manualPeak = Math.max(manualPeak, mesh.vertices);
    }
    phase = 'combined native upper sections';
    const upper = layers.validateUpperFurnishings().sort((a, b) => a.key.localeCompare(b.key));
    return { manualSections: sections.size, manualPeak, upper, measuredGpu: false };
  }

  phase = 'native warm mounting and checks';
  let warm = mount(store);
  report.nativeWarm = await checkPhysical(warm);
  report.nativeWarmSections = measureSections(warm);
  report.warmRss = rss();
  warm = null;
  store = null;
  globalThis.gc?.();
  phase = 'native cold reopen from unchanged V2 slots';
  const cold = await openManual14ExpandedStore(storage, { ...scope, hasWriteAuthority: () => false });
  assert.equal(cold.view.revision, 1);
  const recovered = mount(cold);
  assert.deepEqual(await checkPhysical(recovered), report.nativeWarm);
  assert.deepEqual(measureSections(recovered), report.nativeWarmSections);
  report.coldReopened = true;
  report.coldRss = rss();
} catch (error) {
  report.refusal = { phase, name: error.name, message: error.message, section: error.sectionKey ?? error.section ?? null };
  process.exitCode = 1;
} finally {
  if (sources) assert.deepEqual(sources.map(source => [sha(source.placement), sha(source.paved)]), baseline);
  report.maxRssKiB = process.resourceUsage().maxRSS;
  report.elapsedMilliseconds = Math.round(performance.now() - began);
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
}
