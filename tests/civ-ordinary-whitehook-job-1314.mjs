const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {connect} from 'node:net';
import {fileURLToPath} from 'node:url';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { gunzipSync, gzipSync } from 'node:zlib';
import { originalDesertHearthWorkplaces } from '../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { review } from '../assets/civilization/seed38612-v55-snow/review.mjs';
import { pack3OverlayKey } from '../src/builder-assets/pack3-live.mjs';
import { originalFiberBarns } from '../src/civilization/original-fiber-barns.mjs';
import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { originalSnowHearthWorkplaces } from '../src/civilization/original-snow-hearth-workplaces.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement, settlementLandmarkId } from '../src/civilization/settlement-identity.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { speciesRegistry } from '../src/mobs/species.mjs';
import { NAVIGATION_LANDMARK_STORAGE_PREFIX } from '../src/navigation00/navigation-observation-catalog.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const { VEILREACH_ORIGIN: origin, CIV_SNOW_WORKPLACE_REPORT: output, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_SNOW_WORKPLACE_PROFILE: directory, CIV_SNOW_SCOPED_STAGES: workplacePath, CIV_SNOW_ORIGINAL_WORKPLACE: originalId,
  CIV_FROSTGATE_SCOPED_STAGES: frostgatePath, CIV_ALDERLAMPS_SCOPED_STAGES: alderlampsPath, CIV_SNOW_REUSE_SCOPED_FIXTURE: reuseScopedFixture,
  CIV_FROSTGATE_VISUAL_DIR: frostgateVisual, CIV_FROSTGATE_PAID_PROOF: frostgatePaid,
  CIV_ALDERLAMPS_VISUAL_DIR: alderlampsVisual, CIV_ALDERLAMPS_PAID_PROOF: alderlampsPaid,
  CIV_ALDERLAMPS_VISUAL_PLAN: alderlampsVisualPlan, CIV_ALDERLAMPS_ADMITTED_RELEASE: alderlampsAdmittedRelease,
  CIV_DESERT_HEARTH_SCOPED_STAGES: desertPath,
  CIV_DESERT_HEARTH_PAID_INTERRUPTION: desertResumePath, CIV_DESERT_HEARTH_UPDATED_RELEASE: desertUpdatedRelease,
  CIV_DESERT_HEARTH_COMPLETED_COURT: desertCourtPath,
  CIV_DESERT_HEARTH_VISUAL_DIR: desertPictures, CIV_DESERT_HEARTH_VISUAL_PLAN: desertPlanPath,
  CIV_DESERT_HEARTH_VISUAL_PAID_PROOF: desertVisualProof, CIV_DESERT_HEARTH_INITIAL_VISUAL_PROOF: desertInitialProof,
  CIV_DESERT_HEARTH_PRIOR_SUPPLEMENT: desertPreviousSupplementPath, CIV_DESERT_HEARTH_DAYLIGHT: desertDaylight,
  CIV_DESERT_HEARTH_SAFFRONACRE: saffronacreMode, CIV_DESERT_HEARTH_SUNGATE: sungateMode,
  CIV_DESERT_HEARTH_SUNGATE_BATH_PAID_PROOF: sungateBathPaidProof,
  CIV_DESERT_HEARTH_SUNGATE_BATH_COLD_PROOF: sungateBathColdProof,
  CIV_WHITEHOOK_RELEASE: whitehookRelease, CIV_WHITEHOOK_MANIFEST_SHA256: whitehookManifest,
  CIV_WHITEHOOK_PAID_PROOF: whitehookPaidProof, CIV_WHITEHOOK_VISUAL_PLAN: whitehookPlanPath,
  CIV_WHITEHOOK_VISUAL_DIR: whitehookVisualDir, CIV_WHITEHOOK_RETRY_PROOF: whitehookRetryPath,
  CIV_WHITEHOOK_PAID_SAVE: whitehookPaidSave } = process.env;
const [option, ...extra] = process.argv.slice(2);
const preflight = option === '--native-preflight';
const capturePreflight = option === '--qasr-capture-preflight';
const whitehookId = 'r1:farm-barn:snow:small:003';
const ordinaryWhitehook=originalId===whitehookId&&process.env.CIV_ORDINARY_WHITEHOOK==='1';
const whitehook = originalId === whitehookId&&!ordinaryWhitehook;
assert.ok((!option || preflight && (alderlampsPath || desertPath || whitehook) ||
  capturePreflight && desertPlanPath && sungateBathPaidProof) && !extra.length);
assert.ok(!(whitehookRelease || whitehookManifest || whitehookPaidProof || whitehookPlanPath || whitehookVisualDir || whitehookRetryPath) || whitehook);
assert.ok(!(whitehookRetryPath && whitehookPaidProof));
assert.ok(!whitehookPaidSave || whitehook && whitehookPaidProof && whitehookPaidSave !== output);
assert.ok(!whitehook || workplacePath && (preflight || directory && whitehookRelease && /^[a-f0-9]{64}$/.test(whitehookManifest)) &&
  Boolean(reuseScopedFixture) === Boolean(whitehookPaidProof || whitehookRetryPath));
assert.ok(Boolean(whitehookPlanPath) === Boolean(whitehookVisualDir) &&
  (!whitehookPlanPath || whitehookPaidProof));
assert.ok(preflight || capturePreflight || output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
assert.ok([workplacePath, frostgatePath, alderlampsPath, desertPath].filter(Boolean).length <= 1);
assert.ok(!(frostgateVisual || frostgatePaid) || frostgatePath);
assert.ok(!alderlampsAdmittedRelease || alderlampsPath && /^\d{8}-[a-z0-9-]+$/.test(alderlampsAdmittedRelease));
assert.ok(!(alderlampsVisual || alderlampsPaid || alderlampsVisualPlan) ||
  alderlampsPath && alderlampsVisual && alderlampsPaid && alderlampsVisualPlan && reuseScopedFixture && !preflight);
assert.ok(!(desertPictures || desertPlanPath || desertVisualProof || desertInitialProof || desertPreviousSupplementPath) ||
  desertPath && desertPictures && desertPlanPath && desertVisualProof && reuseScopedFixture && !desertResumePath && !preflight);
const innVisualDirectory = frostgateVisual ?? alderlampsVisual;
const visualDirectory = innVisualDirectory ?? desertPictures ?? whitehookVisualDir;
const paidProof = frostgatePaid ?? alderlampsPaid;
assert.equal(Boolean(paidProof), Boolean(innVisualDirectory && reuseScopedFixture),
  'A visual-only reopen requires the accepted paid-service report and its disposable profile');
const lodgingPath = frostgatePath ?? alderlampsPath;
const pairPath = lodgingPath ?? desertPath;
const scopedPath = workplacePath ?? pairPath;
const bytes = scopedPath && await readFile(scopedPath);
const scoped = bytes ? JSON.parse(scopedPath.endsWith('.gz') ? gunzipSync(bytes) : bytes) : null;
const original = originalSnowHearthWorkplaces.find(({ canonicalId }) => canonicalId === originalId);
assert.ok(!originalId || original && workplacePath && !pairPath);
assert.ok(!reuseScopedFixture || (original || pairPath) && directory && reuseScopedFixture === '1');
assert.ok(!desertResumePath || desertPath && reuseScopedFixture && !preflight && desertResumePath !== output);
assert.ok(Boolean(desertResumePath || sungateBathPaidProof) === Boolean(desertUpdatedRelease));
assert.ok(!desertCourtPath || desertResumePath && desertCourtPath !== output);
assert.ok(!(alderlampsPath || desertPath) || preflight || directory, 'Use a disposable persistent profile for the exact service pair');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const whitehookPaidBytes = whitehookPaidProof && await readFile(whitehookPaidProof);
const whitehookPaidRaw = whitehookPaidBytes && (whitehookPaidProof.endsWith('.gz') ? gunzipSync(whitehookPaidBytes) : whitehookPaidBytes);
const whitehookPaid = whitehookPaidRaw && JSON.parse(whitehookPaidRaw);
const whitehookInterruptedAfterPurchase = whitehookPaidRaw &&
  sha(whitehookPaidRaw) === '2817bc903230dc9a7d655b029c0c48cbf622d6f004c60e04f1ad2d415a8aa148';
const whitehookLedgerSources = ['civ:placement', 'civ:road', 'civ:merchant-offer', 'civ:commerce:restock',
  'civ:commerce:reserve', 'civ:commerce:action', 'civ:commerce:clear'];
const whitehookRetryBytes = whitehookRetryPath && await readFile(whitehookRetryPath);
const whitehookRetry = whitehookRetryBytes &&
  JSON.parse(whitehookRetryPath.endsWith('.gz') ? gunzipSync(whitehookRetryBytes) : whitehookRetryBytes);
const whitehookPlanBytes = whitehookPlanPath && await readFile(whitehookPlanPath);
const whitehookPlan = whitehookPlanBytes && JSON.parse(whitehookPlanPath.endsWith('.gz') ? gunzipSync(whitehookPlanBytes) : whitehookPlanBytes);
const { scope, placementSha256, pavedStageSha256, selection } = scoped ? {
  scope: villagePlacementStageScope(scoped.placement), placementSha256: sha(scoped.placement),
  pavedStageSha256: sha(scoped.paving), selection: openVillagePlacementStage(scoped.placement,
    villagePlacementStageScope(scoped.placement)).stage.plots,
} : review;
const whitehookPaidStage = 'original Whitehook staffed grain purchase and same-context offline recovery verified';
let whitehookImmutable, whitehookOutdoorStance;
if (whitehook) {
  assert.equal(sha(bytes), '5dd2ca040767c6bbfbe23cd5c5ea9dd37c3640d86feddc6529d90ac76b4c8dfb');
  assert.deepEqual(scope, { site: 'civ:surface-v1:1518278573:-1:3', seed: 1518278573, generator: 'mythwrought-world-ascension-v120' });
  assert.deepEqual(selection, [{ canonicalId: whitehookId, sourceVersion: original.sourceVersion, origin: [-530, 10, 2795], turns: 0 }]);
  const { stage: road } = openVillagePlacementStage(scoped.paving, scope);
  assert.ok(consecutiveVillageRoadStages(scoped.placement, scoped.paving, scope));

  assert.deepEqual([road.plots, road.road.length], [selection, 5]);
  if (whitehookRetry) {
    const rawFailure = whitehookRetryPath.endsWith('.gz') ? gunzipSync(whitehookRetryBytes) : whitehookRetryBytes;
    assert.equal(sha(rawFailure), 'a081df3119fd456cc5dca231a8e1607aff0268d03f1d5fd64112d5db9d74b803');
    assert.deepEqual([whitehookRetry.scope, whitehookRetry.receipts, whitehookRetry.failedLedger.revision, whitehookRetry.failedLedger.sources],
      [scope, { placementSha256, pavedStageSha256 }, 2, ['civ:placement', 'civ:road']]);
    assert.ok(!whitehookRetry.grain && whitehookRetry.errors.length === 0 && whitehookRetry.barnInterruption.worker.completedCycles === 0);
    const outdoorPlan = await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-whitehook-v1268-frostfold-daylight-native.json.gz', import.meta.url));
    assert.equal(sha(outdoorPlan), '3db05f094ba3b96f8fae166c62fadd05c178dd3f0e1cc8866b7559a2c86a75e1');
    const { fixtureSha256, views } = JSON.parse(gunzipSync(outdoorPlan));
    const approach = views.find(({ id }) => id === 'paved-entrance');
    assert.deepEqual([fixtureSha256, approach.visiblePaving.length], [sha(bytes), 5]);
    whitehookOutdoorStance = approach.stance;
  }
  if (whitehookPaid) {
    assert.notEqual(whitehookPaidProof, output);
    assert.deepEqual([whitehookPaid.scope, whitehookPaid.receipts, whitehookPaid.immutable.release, whitehookPaid.immutable.manifest,
      whitehookPaid.errors, whitehookPaid.productionQualified],
    [scope, { placementSha256, pavedStageSha256 }, whitehookRelease, whitehookManifest, [], false]);
    assert.ok(whitehookPaid.grain.purchase && whitehookPaid.barnWorkday.completedCycles > 0);
    if (whitehookInterruptedAfterPurchase) {
      assert.ok(whitehookPaid.failure && !whitehookPaid.cold);
      assert.deepEqual([whitehookPaid.grain.purchase.revision, whitehookPaid.failedLedger.revision, whitehookPaid.failedLedger.sources],
        [6, 7, whitehookLedgerSources]);
    } else {
      assert.equal(whitehookPaid.stage, whitehookPaidStage);
      assert.ok(whitehookPaid.cold.exactLedger && whitehookPaid.cold.exactReceipts && whitehookPaid.cold.stockTransactions === 1);
    }
  }
  if (whitehookPlan) {
    assert.deepEqual([whitehookPlan.fixtureSha256, whitehookPlan.scope, whitehookPlan.plot],
      [sha(bytes), scope, selection[0]]);
    assert.deepEqual([whitehookPlan.placementSha256, whitehookPlan.pavingSha256, whitehookPlan.refusedViews, whitehookPlan.visibleSources.length],
      [placementSha256, pavedStageSha256, [], 1291]);
    if (whitehookPlan.originalCaptureSha256) {
      assert.equal(whitehookPlan.originalCaptureSha256, '5532b932935f335102c6470878e3bcc39833cc212835a6520fb9caf33f643231');
      assert.equal(whitehookPlan.reusedExteriorNativeSha256, 'eb7a4f53ae3ab2e6e705512eee4a595363497619b5cb840cb3d43f83d721fd0b');
      assert.equal(whitehookPlan.authoredRearBodyGap.originalCellsInGap, 0);
      assert.deepEqual(whitehookPlan.views.map(({ id }) => id),
        ['front', 'rear', 'paved-entrance', 'close-original-sill', 'ice-pallet-bridge', 'hay-warmth-record']);
      for (const { id, previousStance, stance, clearSamples } of whitehookPlan.views.slice(-2)) {
        assert.equal(clearSamples, 18, id);
        assert.notDeepEqual(stance, previousStance);
      }
    } else assert.deepEqual(whitehookPlan.views.map(({ id }) => id), ['front', 'rear', 'paved-entrance', 'winter-cargo-counter',
      'hay-loft-sample', 'dry-mill-winch', 'ice-pallet-bridge', 'manual-feed-register', 'hay-warmth-record', 'wagon-license-board',
      'snow-hay-structural-reference']);
  }
  if (preflight) {
    assert.equal(original.routeOffset.length, 33);
    console.log(JSON.stringify({ scope, selection, placementSha256, pavedStageSha256,
      signedRoadCells: road.road.length, workdayStances: original.routeOffset.length, productionQualified: false,
      ...(whitehookRetry && { retryOf: sha(whitehookRetryBytes), outdoorStance: whitehookOutdoorStance }),
      ...(whitehookPaid && { paidProof: sha(whitehookPaidBytes), interruptedAfterPurchase: whitehookInterruptedAfterPurchase }),
      ...(whitehookPlan && { visualPlanSha256: sha(whitehookPlanBytes), individualViews: whitehookPlan.views.length }) }));
    process.exit(0);
  }
  if (whitehookRetry) {
    assert.notEqual(whitehookRetryPath, output);
    assert.deepEqual([whitehookRelease, whitehookManifest], [whitehookRetry.immutable.release, whitehookRetry.immutable.manifest]);
  } else if (!whitehookPaid) {
    const existing = await readdir(directory).catch(error => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });
    assert.deepEqual(existing, [], 'Use a fresh isolated Whitehook profile for the first paid action');
  }
  const get = async path => {
    const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 200, path);
    return Buffer.from(await response.arrayBuffer());
  };
  const [html, manifest] = await Promise.all([get('index.html'), get('nonblock-stage-assets.json')]);
  assert.ok(html.toString().includes('content="' + whitehookRelease + '"'));
  assert.equal(sha(manifest), whitehookManifest);
  const assets = JSON.parse(manifest).assets;
  assert.ok(Object.keys(assets).some(path => path.endsWith('src/civilization/original-snow-hearth-workplaces.mjs')));
  whitehookImmutable = { release: whitehookRelease, manifest: whitehookManifest, totalAssets: Object.keys(assets).length };
  await writeFile(output, JSON.stringify({ stage: 'exact held Whitehook source and immutable preview verified', scope, whitehookImmutable }) + '\n',
    { flag: 'wx' });
}
const sungatePair = { barn: 'r1:farm-barn:desert:large:001', bath: 'r1:bathhouse:desert:large:001',
  grainName: 'Oasiscourt', bathName: 'Qasr', pavingCells: 91, ticks: [[390, 392], [1202, 1202]] };
const sungateInfrastructure = { canonicalId: sungatePair.bath,
  sourceVersion: '07cf6befd8e57c83d4e0562e0e89e02e0dd474918c6fd4a7f7f1aa0e5e742e1e', turns: 0 };
const desertPairs = [
  { barn: 'r1:farm-barn:desert:medium:002', bath: 'r1:bathhouse:desert:small:002', grainName: 'Sunbreak', bathName: 'Sunharp',
    pavingCells: 151, ticks: [[682, 680], [838, 838]], firstVisualCounts: [[913, 8], [570, 7]] },
  { barn: 'r1:farm-barn:desert:small:002', bath: 'r1:bathhouse:desert:small:003', grainName: 'Duneshift', bathName: 'Dunewave',
    pavingCells: 166, ticks: [[680, 680], [1076, 1076]], firstVisualCounts: [[656, 9], [936, 8]] },
  sungatePair,
];
const desertPair = desertPath && desertPairs.find(({ barn, bath }) =>
  selection.length === 2 && selection.some(plot => plot.canonicalId === barn) && selection.some(plot => plot.canonicalId === bath));
assert.ok(!desertPath || desertPair, 'The exact Desert workplace pair is required');
const saffronacre = saffronacreMode === '1';
const sungate = sungateMode === '1';
const sungateBath = Boolean(sungateBathPaidProof);
const grainOnly = saffronacre || sungate && !sungateBath;
assert.ok((!sungateMode || sungate) && sungate === (desertPair === sungatePair),
  'Sungate requires its own exact original City fixture and separate paid scope');
if (sungate) {
  assert.ok(!desertResumePath && !desertCourtPath && !desertPreviousSupplementPath &&
    (sungateBath || Boolean(desertPictures) === Boolean(reuseScopedFixture)));
  assert.equal(sha(bytes), '9959b831689085eeba6901d4a1c50812d7ed2b38cbbeb5a3bce104edd0a975a2');
}
assert.ok(!sungateBath || sungate && !desertResumePath &&
  sungateBathPaidProof !== output && (preflight || reuseScopedFixture),
  'Qasr requires the existing paid Sungate profile and a separate bath-only report');
assert.ok(!sungateBathColdProof || sungateBath && reuseScopedFixture && !preflight && !desertPictures && sungateBathColdProof !== output,
  'A separate cold process requires the exact completed bath proof');
assert.ok(!saffronacreMode || saffronacre && desertPair === desertPairs[1] &&
  !desertResumePath && !desertCourtPath && !desertInitialProof && !desertPreviousSupplementPath,
  'Saffronacre requires the exact standalone original Duneshift action and its own paid profile');
assert.ok(!desertResumePath || desertPair === desertPairs[0], 'Earlier interrupted payment evidence belongs to Sunbreak and Sunharp');
assert.ok(!desertDaylight || desertDaylight === '1' && desertPlanPath &&
  (sungate || desertPair === desertPairs[1] && (saffronacre || desertPreviousSupplementPath)),
  'Daylight capture requires the authentic Desert entrance plan and its own paid evidence');
assert.ok(!desertPreviousSupplementPath || desertPair === desertPairs[0] || desertDaylight,
  'Prior supplemental evidence must remain bound to its original visual pair');
const desertServiceStage = desertPair && (sungateBath ? 'original Qasr staffed bathing court and prior grain trade recovered offline in scoped Sungate City fixture' :
  sungate ? 'original Oasiscourt grain trade recovered offline in scoped Sungate City fixture' : saffronacre ?
  'original Duneshift grain trade recovered offline in scoped Saffronacre fixture' :
  'original ' + desertPair.grainName + ' grain trade and ' + desertPair.bathName + ' bath recovered offline in scoped Desert service fixture');
const sungateBathColdBytes = sungateBathColdProof && await readFile(sungateBathColdProof);
const sungateBathCold = sungateBathColdBytes && JSON.parse(sungateBathColdProof.endsWith('.gz') ?
  gunzipSync(sungateBathColdBytes) : sungateBathColdBytes);
if (sungateBathCold) {
  assert.deepEqual([sungateBathCold.scope, sungateBathCold.receipts, sungateBathCold.release, sungateBathCold.stage, sungateBathCold.errors],
    [scope, { placementSha256, pavedStageSha256 }, desertUpdatedRelease, desertServiceStage, []]);
  assert.ok(sungateBathCold.firstBathTap && sungateBathCold.bathService.exactColdLandmark && sungateBathCold.cold.offline &&
    sungateBathCold.cold.exactLedger && sungateBathCold.cold.exactReceipts && sungateBathCold.cold.stockTransactions === 1);
}
const isolated = Boolean(original || pairPath);
const biome = desertPath ? 'desert' : alderlampsPath ? 'enchanted-forest' : 'snow';
const regionLabel = desertPath ? 'Desert' : alderlampsPath ? 'Forest' : 'Snow';
const pairLabel = desertPair ? desertPair.grainName + (sungate && !sungateBath ? '' : ' and ' + desertPair.bathName) :
  alderlampsPath ? 'Alderlamps' : 'Frostgate';
const pairBarns = desertPair ? originalDesertHearthWorkplaces.filter(row => row.canonicalId === desertPair.barn) :
  alderlampsPath ? originalFiberBarns.filter(({ key }) => key === 'fernhook') : originalSnowHearthWorkplaces;
const classification = sungate ? 'city' : 'village';
const originalSettlement = isolated && describeProceduralSettlement({ id: scope.site, biome, classification });
if (isolated) assert.ok(originalSettlement);
const exactPlot = contract => selection.some(plot => plot.canonicalId === contract.canonicalId &&
  plot.sourceVersion === contract.sourceVersion && plot.turns === contract.turns);
const pairBarn = pairPath && pairBarns.find(contract => contract.occupation === 'barn-worker' && exactPlot(contract));
const pairInn = lodgingPath && originalRegionalInns.find(({ key }) => key === pairLabel.toLowerCase());
const pairBath = desertPair && originalDesertHearthWorkplaces.find(row => row.canonicalId === desertPair.bath);
const companion = sungate && !sungateBath ? sungateInfrastructure : pairInn || pairBath;
const sungatePaidBytes = sungateBath && await readFile(sungateBathPaidProof);
const sungatePaidRaw = sungatePaidBytes && (sungateBathPaidProof.endsWith('.gz') ? gunzipSync(sungatePaidBytes) : sungatePaidBytes);
const sungatePaid = sungatePaidRaw && JSON.parse(sungatePaidRaw);
if (sungatePaid) {
  assert.equal(sha(sungatePaidRaw), 'da1ef7cd9a976bb4aead241aeb3686bda440c7483a9b869e066f22c49b825494');
  assert.deepEqual([sungatePaid.scope, sungatePaid.receipts, sungatePaid.release, sungatePaid.errors],
    [scope, { placementSha256, pavedStageSha256 }, '20261214-oasiscourt-sungate-private-rc1', []]);
  assert.equal(sungatePaid.stage, 'original Oasiscourt grain trade recovered offline in scoped Sungate City fixture');
  assert.ok(sungatePaid.grain.purchase && sungatePaid.cold.offline && sungatePaid.cold.exactReceipts &&
    sungatePaid.cold.exactLedger && sungatePaid.cold.stockTransactions === 1 && !sungatePaid.bathService);
  assert.match(desertUpdatedRelease, /^\d{8}-[a-z0-9-]+$/);
  assert.notEqual(desertUpdatedRelease, sungatePaid.release);
  assert.equal(companion?.publicService, 'bathhouse');
  if (sungateBathCold) assert.equal(sungateBathCold.cold.ledgerSha256, sungatePaid.cold.ledgerSha256);
}
if (pairPath) {
  const { qualification } = scoped;
  assert.ok(pairBarn && companion && exactPlot(companion));
  assert.ok(qualification?.originalSaveUnchanged && qualification.wholeSettlementQualified === false &&
    qualification.productionQualified === false && qualification.pavingCells > 0);
  assert.deepEqual([qualification.identity ?? qualification.scope, qualification.placementSha256, qualification.pavingSha256, qualification.plots],
    [scope, placementSha256, pavedStageSha256, selection]);
}
if (desertPath) {
  const { qualification } = scoped, { stage: paving } = openVillagePlacementStage(scoped.paving, scope);
  assert.deepEqual(scope, sungate ? { site: 'civ:surface-v1:1467945716:3:-1', seed: 1467945716, generator: 'mythwrought-world-ascension-v120' } :
    saffronacre ? { site: 'civ:surface-v1:1518278573:-2:1', seed: 1518278573, generator: 'mythwrought-world-ascension-v120' } :
      { site: 'civ:surface-v1:1417612859:1:5', seed: 1417612859, generator: 'mythwrought-world-ascension-v120' });
  if (sungate) assert.deepEqual([qualification.classification, originalSettlement.name, qualification.routePositions], ['city', 'Sungate', 93]);
  assert.deepEqual([selection.length, paving.road.length, qualification.installedWorkdaysVerified, qualification.status],
    [2, saffronacre ? 199 : desertPair.pavingCells, false, 'joint-native-workdays-verified']);
  assert.deepEqual(paving.plots, selection);
  assert.deepEqual(qualification.workdays.map(({ canonicalId, forward, reverse }) => [canonicalId, forward.ticks, reverse.ticks]),
    [[pairBarn.canonicalId, ...desertPair.ticks[0]], [companion.canonicalId, ...desertPair.ticks[1]]]);
}
if (alderlampsPath) {
  if (alderlampsAdmittedRelease) {
    assert.equal(sha(bytes), '78315b948efbdac97d512411ccc4225766381a5a82173ba2dea9c1fe7dd34e48');
  }
  assert.deepEqual(scope, { seed: -1928978366, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:-1928978366:-2:-4' });
  const { stage: paving } = openVillagePlacementStage(scoped.paving, scope);
  assert.equal(selection.length, 2);
  assert.equal(paving.road.length, scoped.qualification.pavingCells);
  assert.deepEqual(paving.plots, selection);
  assert.equal(scoped.qualification.installedPaidServiceVerified, false);
  assert.deepEqual(scoped.qualification.workdays.map(({ canonicalId, forward, reverse }) => [canonicalId, forward.ok, reverse.ok]),
    [[pairBarn.canonicalId, true, true], [pairInn.canonicalId, true, true]]);
  assert.deepEqual(scoped.qualification.guests.map(({ id, forward, reverse }) => [id, forward.ok, reverse.ok]),
    pairInn.rooms.map(({ id }) => [id, true, true]));
}
if (preflight) {
  const [{ openOrdinaryDesertProduction }, { combinedVillagePlacementScope }, index] = await Promise.all([
    import('../src/civilization/ordinary-desert-production.mjs'),
    import('../src/civilization/service-placement.mjs'),
    import('../src/civilization/ordinary-settlement-index.mjs'),
  ]);
  const assets = new URL('../assets/civilization/', import.meta.url);
  const catalog = (await openOrdinaryDesertProduction({
    assets: new URL('http://localhost/assets/civilization/'),
    async fetcher(url) {
      const path = new URL(url).pathname.slice('/assets/civilization/'.length);
      return new Response(await readFile(new URL(path, assets)));
    },
  })).catalog;
  const companionEligible = catalog.get(companion.canonicalId).settlements.includes(classification);
  if (!saffronacre) assert.equal(companionEligible, Boolean(alderlampsAdmittedRelease));
  if (alderlampsAdmittedRelease) {
    const inn = await catalog.inspectPlacementSource(companion.canonicalId, companion.sourceVersion);
    assert.equal(inn?.blueprint.id, companion.canonicalId);
    assert.deepEqual(inn.entry.placement.orientations, [companion.turns]);
  }
  if (desertPath && !sungateBath) assert.equal(catalog.get(pairBarn.canonicalId).settlements.includes(classification), false);
  else if (!desertPath) {
    const barn = await catalog.inspectPlacementSource(pairBarn.canonicalId, pairBarn.sourceVersion);
    assert.equal(barn?.blueprint.id, pairBarn.canonicalId);
    assert.ok(barn.entry.settlements.includes('village') && barn.entry.placement.orientations.includes(pairBarn.turns));
  }
  const { stage: paving } = openVillagePlacementStage(scoped.paving, scope);
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const location = { scope: { ...scope, isolated: true }, name: originalSettlement.name, placementSha256, pavedStageSha256,
    roads: paving.road.map(row => row.at.join(',')) };
  index.enableOrdinarySettlementSlot(storage, scope.seed, scope.generator);
  assert.equal(index.storeOrdinarySettlementLocation(storage, location), true);
  assert.deepEqual(index.readOrdinarySettlementIndex(storage, scope.seed, scope.generator).sites, [location]);
  console.log(JSON.stringify({ stage: sungateBath ? 'native Qasr preflight passed; installed bath still pending' :
    'native preflight passed; installed payment still pending', scope,
    ledger: combinedVillagePlacementScope(scope), originalSettlement, placementSha256, pavedStageSha256,
    ...(desertPath ? { barn: pairBarn.canonicalId, companion: companion.canonicalId } : { admittedBarn: pairBarn.canonicalId, admittedInn: companionEligible }),
    pavingCells: paving.road.length, ...(sungateBath && { bathAction: 'Use the bathing court',
      inheritedPaidProofSha256: sha(sungatePaidBytes), inheritedLedgerSha256: sungatePaid.cold.ledgerSha256 }) }));
  process.exit(0);
}
const paidBytes = paidProof && await readFile(paidProof);
const acceptedStay = paidBytes ? JSON.parse(paidProof.endsWith('.gz') ? gunzipSync(paidBytes) : paidBytes) : null;
const desertResumeBytes = desertResumePath && await readFile(desertResumePath);
const priorDesertReport = desertResumeBytes && (desertResumePath.endsWith('.gz') ? gunzipSync(desertResumeBytes) : desertResumeBytes);
const desertResume = priorDesertReport && JSON.parse(priorDesertReport);
const desertCourtBytes = desertCourtPath && await readFile(desertCourtPath);
const desertCourt = desertCourtBytes && JSON.parse(desertCourtPath.endsWith('.gz') ? gunzipSync(desertCourtBytes) : desertCourtBytes);
const desertPlanBytes = desertPlanPath && await readFile(desertPlanPath);
const desertVisualBytes = desertVisualProof && await readFile(desertVisualProof);
const desertInitialBytes = desertInitialProof && await readFile(desertInitialProof);
const desertPriorSupplementBytes = desertPreviousSupplementPath && await readFile(desertPreviousSupplementPath);
const desertPlan = desertPlanBytes && JSON.parse(desertPlanPath.endsWith('.gz') ? gunzipSync(desertPlanBytes) : desertPlanBytes);
const desertPaid = desertVisualBytes && JSON.parse(desertVisualProof.endsWith('.gz') ? gunzipSync(desertVisualBytes) : desertVisualBytes);
const desertInitial = desertInitialBytes && JSON.parse(desertInitialProof.endsWith('.gz') ? gunzipSync(desertInitialBytes) : desertInitialBytes);
const desertPriorSupplement = desertPriorSupplementBytes && JSON.parse(desertPreviousSupplementPath.endsWith('.gz') ?
  gunzipSync(desertPriorSupplementBytes) : desertPriorSupplementBytes);
if (desertPlan) {
  assert.deepEqual([desertPlan.scope, desertPlan.fixtureSha256, desertPlan.placementSha256, desertPlan.pavingSha256],
    [scope, sha(bytes), placementSha256, pavedStageSha256]);
  const finalView = desertPlan.rearOnly ? 'rear' : desertPlan.entranceOnly ? 'entrance' : null;
  const nextPairEntrances = desertPlan.nextPairEntrances === true;
  const sungateSupplement = desertPlan.sungateOasiscourtSupplement === true;
  const qasrThreshold = desertPlan.qasrThreshold === true;
  assert.equal(qasrThreshold, Boolean(sungateBath && desertInitial));
  assert.ok(!nextPairEntrances || desertPair === desertPairs[1] && !finalView && !desertPlan.supplemental);
  assert.ok(!desertInitial || desertPair === desertPairs[0] || nextPairEntrances || sungateSupplement || qasrThreshold,
    'Desert supplements must use their own authenticated original plan');
  assert.equal(Boolean(desertPlan.saffronacreDuneshift), saffronacre);
  assert.equal(Boolean(desertPlan.sungateOasiscourt), sungate && !sungateBath);
  assert.equal(Boolean(desertPlan.sungateQasr), sungateBath);
  assert.equal(sungateSupplement, Boolean(sungate && !sungateBath && desertInitial));
  const chosenPlots = grainOnly || finalView === 'rear' ? [selection[0]] :
    finalView === 'entrance' || sungateBath ? [selection[1]] : selection;
  assert.deepEqual(desertPlan.selections.map(({ plot }) => plot), chosenPlots);
  assert.equal(Boolean(desertPlan.supplemental || finalView || nextPairEntrances), Boolean(desertInitial));
  assert.equal(Boolean(finalView || !grainOnly && !sungateBath && desertDaylight), Boolean(desertPriorSupplement));
  assert.ok(!desertDaylight || nextPairEntrances || grainOnly || sungateBath, 'Daylight controls require a scoped original approach');
  assert.deepEqual(desertPlan.selections.map(({ visibleSources, views }) => [visibleSources.length, views.length]),
    sungateBath ? [[781, qasrThreshold ? 3 : 12]] : sungate ? [[682, sungateSupplement ? 3 : 11]] : saffronacre ? [[656, 10]] :
      finalView === 'rear' ? [[913, 1]] : finalView === 'entrance' ? [[570, 1]] :
      nextPairEntrances ? [[656, 1], [936, 1]] : desertInitial ? [[913, 4], [570, 3]] : desertPair.firstVisualCounts);
  if (saffronacre) assert.deepEqual(desertPlan.selections[0].views.map(({ id }) => id),
    ['front', 'rear', 'entrance', 'dry-sand-feed-ledger', 'empty-desert-grain-counter', 'unpowered-trailer-scale',
      'cactus-hay-label', 'silent-transport-sign', 'storage-route-map', 'old-silo-ticket']);
  if (sungateBath) {
    assert.equal(desertDaylight, '1');
    assert.deepEqual(desertPlan.selections[0].views.map(({ id }) => id),
      qasrThreshold ? ['entrance-sill', 'paved-grade', 'front-base'] :
        ['front', 'rear', 'entrance', 'dry-towel-shelf', 'sunshade-register', 'sun-open-stone-concourse',
          'stone-linen-cupboard', 'dry-laundry-tray', 'waterless-west-basin', 'waterless-west-basin-reverse',
          'waterless-east-basin', 'waterless-east-basin-reverse']);
    assert.deepEqual([desertPaid.scopedOriginal, desertPaid.release, desertPaid.cold.ledgerSha256],
      [{ canonicalId: pairBath.canonicalId, sourceVersion: pairBath.sourceVersion, turns: pairBath.turns },
        desertUpdatedRelease, sungatePaid.cold.ledgerSha256]);
    assert.ok(desertPaid.firstBathTap && desertPaid.bathService.exactColdLandmark && desertPaid.resumedFrom.purchaseReplayed === false);
  }
  if (sungate && !sungateBath) assert.deepEqual(desertPlan.selections[0].views.map(({ id }) => id), sungateSupplement ?
    ['rear', 'entrance', 'threshing-plinth-no-crops'] :
    ['front', 'rear', 'entrance', 'barley-stack-west', 'barley-stack-east', 'date-grain-crate', 'empty-palm-seed-bin-west',
      'empty-palm-seed-bin-east', 'wagon-tools', 'shade-cloth-rack', 'threshing-plinth-no-crops']);
  assert.equal(desertPlan.status, 'native capture locations verified');
  assert.equal(desertPlan.pendingCanonicalReview, true);
  assert.equal(desertPlan.productionQualified, false);
  assert.deepEqual([desertPaid.scope, desertPaid.receipts, desertPaid.errors, desertPaid.stage],
    [scope, { placementSha256, pavedStageSha256 }, [], desertServiceStage]);
  assert.ok(desertPaid.cold.exactLedger && desertPaid.cold.exactReceipts && desertPaid.cold.offline &&
    desertPaid.cold.glError === 0 && !desertPaid.cold.contextLost);
  if (grainOnly) {
    assert.deepEqual([desertPaid.scopedOriginal, desertPaid.bathService, desertPaid.cold.stockTransactions],
      [{ canonicalId: pairBarn.canonicalId, sourceVersion: pairBarn.sourceVersion, turns: pairBarn.turns }, undefined, 1]);
  } else assert.equal(desertPaid.bathService.exactColdLandmark, true);
  if (desertInitial) {
    assert.deepEqual([desertInitial.scope, desertInitial.receipts, desertInitial.release, desertInitial.errors, desertInitial.stage],
      [scope, desertPaid.receipts, desertPaid.release, [], 'original Desert workplace visual evidence captured for review']);
    assert.deepEqual([desertInitial.visual.paidEvidenceSha256, desertInitial.visual.paidLedgerSha256],
      [sha(desertVisualBytes), desertPaid.cold.ledgerSha256]);
    assert.deepEqual(desertInitial.visual.selections.map(({ plot }) => plot), sungateSupplement ? [selection[0]] :
      qasrThreshold ? [selection[1]] : selection);
    if (qasrThreshold) assert.equal(sha(desertInitialBytes), 'cb3d482674ed6ca5b6ef82b35dadd3fdeb90cecd6f170ec1cdc0a1e8702b31a4');
    assert.deepEqual(desertPlan.selections.map(({ views }) => views.map(({ id }) => id)), finalView ? [[finalView]] :
      qasrThreshold ? [['entrance-sill', 'paved-grade', 'front-base']] :
        sungateSupplement ? [['rear', 'entrance', 'threshing-plinth-no-crops']] :
        nextPairEntrances ? [['entrance'], ['entrance']] :
          [['front', 'rear', 'inert-dune-scale', 'shipping-arch-sign'], ['entrance', 'quartz-cloak-seal', 'sunset-bath-route']]);
  }
  if (desertPriorSupplement) {
    assert.deepEqual([desertPriorSupplement.scope, desertPriorSupplement.receipts, desertPriorSupplement.release, desertPriorSupplement.errors],
      [scope, desertPaid.receipts, desertPaid.release, []]);
    assert.equal(desertPriorSupplement.stage, 'original Desert workplace supplemental visual evidence captured for review');
    assert.deepEqual([desertPriorSupplement.visual.initialVisualProofSha256, desertPriorSupplement.visual.paidEvidenceSha256,
      desertPriorSupplement.visual.paidLedgerSha256], [sha(desertInitialBytes), sha(desertVisualBytes), desertPaid.cold.ledgerSha256]);
    if (desertDaylight) {
      assert.equal(desertPriorSupplement.visual.planSha256, '0db6bb0c92ebae65d85748c845d134b212d2ffe25e8fdc86094b92b1dd7b0a38');
      assert.deepEqual(desertPriorSupplement.visual.selections.map(({ plot, captures }) =>
        [plot, captures.map(({ id }) => id)]), selection.map(plot => [plot, ['entrance']]));
      assert.equal(desertPriorSupplement.visual.exactPaidLedgerAndBathLandmarkRetained, true);
    }
  }
  if (capturePreflight) {
    console.log(JSON.stringify({ stage: 'exact native Qasr visual capture preflight passed', build: desertUpdatedRelease,
      original: desertPaid.scopedOriginal, planSha256: sha(desertPlanBytes), paidSha256: sha(desertVisualBytes),
      geometry: desertPlan.selections[0].visibleSources.length,
      views: desertPlan.selections[0].views.map(({ id }) => id) }));
    process.exit(0);
  }
}
if (desertResume) {
  assert.deepEqual([desertResume.scope, desertResume.receipts, desertResume.release],
    [scope, { placementSha256, pavedStageSha256 }, '20261214-construction-recovery-desert-workplaces-rc1']);
  assert.deepEqual([desertResume.stage, desertResume.errors, desertResume.productionQualified, desertResume.wholeSettlementQualified],
    ['staffed Desert bathhouse', [], false, false]);
  assert.match(desertResume.failure, /page\.waitForFunction: Timeout/);
  assert.equal(desertResume.observed.status, 'The warm room visit could not be saved.');
  assert.match(desertUpdatedRelease, /^\d{8}-[a-z0-9-]+$/);
  assert.notEqual(desertUpdatedRelease, desertResume.release);
  assert.ok(desertResume.worldLease.offline && desertResume.failedLedger && desertResume.grain.purchase && !desertResume.bathService);
}
if (desertCourt) {
  assert.deepEqual([desertCourt.scope, desertCourt.receipts, desertCourt.release, desertCourt.stage, desertCourt.errors],
    [scope, { placementSha256, pavedStageSha256 }, desertUpdatedRelease, 'staffed Desert bathhouse', []]);
  assert.deepEqual([desertCourt.resumedFrom.sha256, desertCourt.resumedFrom.rawSha256, desertCourt.resumedFrom.purchaseReplayed],
    [sha(desertResumeBytes), sha(priorDesertReport), false]);
  assert.equal(desertCourt.observed.status, 'You use the staffed bathing court at ' + pairBath.building + '.');
  assert.equal(desertCourt.bathWorkday.intent, pairBath.intents.rest[pairBath.publicShift]);
  assert.ok(desertCourt.bathWorkday.actor.grounded && desertCourt.workerUpgrade.offline);
}
if (acceptedStay) {
  assert.deepEqual([acceptedStay.scope, acceptedStay.receipts], [scope, { placementSha256, pavedStageSha256 }]);
  assert.ok(acceptedStay.lodging.exactColdEntitlement && acceptedStay.lodging.exactCold && acceptedStay.cold.offline &&
    acceptedStay.cold.exactLedger && acceptedStay.cold.glError === 0 && !acceptedStay.cold.contextLost);
  assert.deepEqual(acceptedStay.errors, []);
  assert.equal(sha(acceptedStay.lodging.ledgerAfterRest), acceptedStay.cold.ledgerSha256);
}
const visualBytes = alderlampsVisualPlan && await readFile(alderlampsVisualPlan);
const forestVisual = visualBytes && JSON.parse(alderlampsVisualPlan.endsWith('.gz') ? gunzipSync(visualBytes) : visualBytes);
if (forestVisual) {
  assert.equal(acceptedStay.release, '20261214-civ-overlay-rc1');
  assert.equal(acceptedStay.stage, 'original Alderlamps paid check-in and rest recovered offline in scoped Forest service fixture');
  assert.deepEqual([forestVisual.canonicalId, forestVisual.sourceVersion, forestVisual.turns, forestVisual.scope],
    [pairInn.canonicalId, pairInn.sourceVersion, pairInn.turns, scope]);
  assert.deepEqual([forestVisual.fixtureSha256, forestVisual.placementSha256, forestVisual.pavedStageSha256],
    [sha(bytes), placementSha256, pavedStageSha256]);
  assert.equal(forestVisual.status, 'native capture locations verified');
  assert.deepEqual([forestVisual.roof.asset, forestVisual.roof.cells.length, forestVisual.manual.length], ['live:wood', 753, 23]);
  assert.deepEqual(forestVisual.views.map(({ id }) => id),
    ['exterior-roof', 'exterior-wings', 'reception', 'lantern-gallery', ...pairInn.rooms.map(({ id }) => id)]);
}
const { chromium } = __prestigeInstalledDependency;
assert((original?.occupation==='bath-attendant'||ordinaryWhitehook&&original?.occupation==='barn-worker')&&directory&&scoped&&consecutiveVillageRoadStages(scoped.placement,scoped.paving,scope));
if(ordinaryWhitehook){assert.equal(sha(bytes),process.env.CIV_ORDINARY_WHITEHOOK_PAIR_SHA256);assert.equal(scope.generator,'mythwrought-world-ascension-v120');assert.notEqual(scope.site,'civ:surface-v1:1518278573:-1:3');assert.deepEqual(selection.map(p=>[p.canonicalId,p.sourceVersion,p.turns]),[[whitehookId,original.sourceVersion,0]]);}
const originState=()=>new Promise(done=>{const u=new URL(origin),s=connect(Number(u.port),u.hostname);s.once('connect',()=>{s.destroy();done('listening')});s.once('error',e=>done(e.code));});
assert.equal(await originState(),'ECONNREFUSED');
assert.deepEqual(await readdir(directory).catch(()=>[]),[]);
const server=spawn(process.execPath,[fileURLToPath(new URL('../tools/devkit/preview.mjs',import.meta.url)),new URL(origin).port],{cwd:fileURLToPath(new URL('../',import.meta.url)),stdio:['ignore','pipe','inherit'],windowsHide:true});
process.once('exit',()=>server.kill());
await new Promise((ready,fail)=>{server.stdout.once('data',ready);server.once('exit',()=>fail(Error('preview failed')))});
const stopServing=async()=>{if(server.exitCode!==null||server.signalCode!==null)return;const done=new Promise(r=>server.once('exit',r));server.kill();await done;};
const browser = directory ? null : await chromium.launch({ executablePath });
const viewport = { viewport: visualDirectory ? { width: 932, height: 430 } : { width: 668, height: 375 },
  isMobile: true, hasTouch: true };
let context = directory ? await chromium.launchPersistentContext(directory, { executablePath, ...viewport }) : await browser.newContext(viewport);
const old = context.pages();
let page = await context.newPage();
await Promise.all(old.map(tab => tab.close()));
const report = { stage: 'install and commission original ' + regionLabel + ' services', scope, errors: [],
  ...((alderlampsPath || desertPath || whitehook) && { productionQualified: false, wholeSettlementQualified: false }),
  ...(whitehook && { pendingCanonicalReview: true, immutable: whitehookImmutable, fixtureSha256: sha(bytes),
    timingStartsAt: new Date().toISOString() }),
  ...(whitehookRetry && { retryOf: sha(whitehookRetryBytes), changedCondition: 'Stock daytime workday wait at the verified original outdoor approach' }),
  ...(reuseScopedFixture && { reusedScopedFixture: true }),
  ...(grainOnly && { scopedOriginal: { canonicalId: pairBarn.canonicalId, sourceVersion: pairBarn.sourceVersion, turns: pairBarn.turns } }),
  ...(sungate && { classification, supportingPlot: sungateBath ? pairBarn.canonicalId : sungateInfrastructure.canonicalId }),
  ...(sungateBath && { scopedOriginal: { canonicalId: pairBath.canonicalId, sourceVersion: pairBath.sourceVersion, turns: pairBath.turns } }) };
if (original) {
  const plot = selection.find(({ canonicalId }) => canonicalId === original.canonicalId);
  assert.deepEqual([plot?.sourceVersion, plot?.turns], [original.sourceVersion, original.turns]);
  report.original = { canonicalId: original.canonicalId, sourceVersion: original.sourceVersion, occupation: original.occupation };
}
const wait = (callback, argument, timeout = 180000) => page.waitForFunction(callback, argument, { timeout, polling: 90 });
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const workplace = occupation => page.evaluate(({ occupation, site }) => site ?
  window.__mythwroughtTest?.ordinaryVillageWorkday(occupation, site) :
  window.__mythwroughtTest?.stockSnowWorkplace?.(occupation), { occupation, site: scoped && scope.site });
const receipts = identity => page.evaluate(async identity => {
  const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
  return inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
}, identity);
const ledger = identity => page.evaluate(async identity => {
  const [{ combinedVillagePlacementScope }, { GAMEPLAY_DB, GAMEPLAY_STORE }, { V8_STORAGE_PREFIX }] = await Promise.all([
    import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const { worldId, profileId, generation } = combinedVillagePlacementScope(identity);
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const database = opening.result, txn = database.transaction(GAMEPLAY_STORE);
      const row = txn.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
      txn.oncomplete = () => { database.close(); resolve(row.result); };
      txn.onabort = () => { database.close(); reject(txn.error); };
    };
  });
}, identity);

function expectUnpaidPair(raw) {
  const store = JSON.parse(raw);
  assert.deepEqual(store.receipts.map(receipt => receipt.request.source), ['civ:placement', 'civ:road'],
    'The disposable ' + pairLabel + ' fixture must precede its first purchase and room rental');
  return sha(raw);
}

function expectRecoveredDesertGrain(raw) {
  const { revision, state: encodedState, receipts } = JSON.parse(raw), state = JSON.parse(encodedState);
  const { grain, failedLedger } = desertResume;
  assert.deepEqual([revision, state, receipts.map(receipt => receipt.request.source)],
    [failedLedger.revision, failedLedger.state, failedLedger.sources]);
  assert.deepEqual(receipts.filter(receipt => receipt.request.source === 'civ:commerce:action'), [grain.purchase]);
  assert.deepEqual(receipts.filter(receipt => receipt.request.source === 'civ:commerce:restock').map(receipt => JSON.parse(receipt.outcome)),
    [grain.restock]);
  const { merchantId, itemId, side, quantity, totalUnits } = JSON.parse(grain.purchase.outcome);
  assert.deepEqual([merchantId, itemId, side, quantity, totalUnits, state.merchantAccount.wallet, state.inventory.stock[itemId]],
    [pairBarn.canonicalId, 'artifice:material:threshed-grain', 'buy', 1, 120, 880, 1]);
  assert.deepEqual([state.merchantAccount, state.inventory], [grain.account, grain.inventory]);
  return raw;
}

async function reuseExactScopedFixture() {
  const placed = await receipts(scope);
  assert.deepEqual([placed.placementSha256, placed.pavedStageSha256], [placementSha256, pavedStageSha256]);
  if (pairPath) {
    const saved = await ledger(scope);
    if (acceptedStay) assert.ok(saved === acceptedStay.lodging.ledgerAfterRest, pairLabel + ' paid ledger differs on reopen');
    else if (desertResume) expectRecoveredDesertGrain(saved);
    else if (sungatePaid) assert.equal(sha(saved), sungatePaid.cold.ledgerSha256);
    else if (desertPaid) assert.equal(sha(saved), desertPaid.cold.ledgerSha256);
    else expectUnpaidPair(saved);
  }
  return page.evaluate(async ({ scope, oldName, name, placementSha256, pavedStageSha256 }) => {
    const [{ mountainV8Storage }, { worldSlotKey }, { readOrdinarySettlementIndex }] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/seeds.mjs'),
      import('/src/civilization/ordinary-settlement-index.mjs'),
    ]);
    const storage = mountainV8Storage(localStorage);
    const key = worldSlotKey(scope.seed) + '-civ-ordinary-sites-v1';
    const raw = storage.getItem(key), index = JSON.parse(raw);
    const location = index?.sites?.[0];
    if (index?.generator !== scope.generator || index.sites.length !== 1 || ![name, oldName].includes(location?.name) ||
        location.scope?.site !== scope.site || location.placementSha256 !== placementSha256 ||
        location.pavedStageSha256 !== pavedStageSha256) throw Error('The exact disposable scoped fixture was not found');
    const repaired = location.name !== name;
    if (repaired) {
      location.name = name;
      storage.setItem(key, JSON.stringify(index));
    }
    if (readOrdinarySettlementIndex(storage, scope.seed, scope.generator)?.sites[0]?.name !== name) {
      if (repaired) storage.setItem(key, raw);
      throw Error('The scoped fixture name did not recover');
    }
    return true;
  }, { scope, oldName: original?.building ?? originalSettlement.name, name: originalSettlement.name, placementSha256, pavedStageSha256 });
}

function readBathLandmark(id) {
  return page.evaluate(async ({ key, id }) => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const raw = mountainV8Storage(localStorage).getItem(key);
    return raw && JSON.parse(raw).marks.find(row => row.id === id);
  }, { key: NAVIGATION_LANDMARK_STORAGE_PREFIX + scope.seed, id });
}

async function readDesertCourtService() {
  const { canonicalId, sourceVersion, building: label } = pairBath;
  const id = settlementLandmarkId(scope.site, pairBath.key);
  const plot = selection.find(row => row.canonicalId === canonicalId);
  const [x, y, z] = tradePlacementTransform(pairBath, plot)(pairBath.publicCell);
  const landmark = await readBathLandmark(id);
  assert.deepEqual(landmark, { id, kind: 'institution', x: x + .5, y, z: z + .5, label });
  return { canonicalId, sourceVersion, label, landmark };
}

async function upgradeDesertServiceProfile(launch, priorRelease) {
  // This run keeps the exact paid IndexedDB on the same origin. Update through
  // the regular service worker before proving the corrected build offline.
  await page.goto(launch, { waitUntil: 'domcontentloaded' });
  const previous = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.ok([priorRelease, desertUpdatedRelease].includes(previous));
  if (previous !== desertUpdatedRelease) {
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration('/');
      if (!navigator.onLine || !navigator.serviceWorker.controller || !registration?.active)
        throw Error('The prior paid profile must have its active worker before upgrading');
      await registration.update();
    });
  }
  const active = await page.evaluate(async expected => {
    const deadline = performance.now() + 240000;
    let last;
    while (performance.now() < deadline) {
      const worker = navigator.serviceWorker.controller;
      if (worker) {
        last = await new Promise(resolve => {
          const { port1, port2 } = new MessageChannel();
          const timer = setTimeout(() => { port1.close(); resolve(null); }, 1000);
          port1.onmessage = ({ data }) => {
            clearTimeout(timer);
            port1.close();
            resolve(data);
          };
          worker.postMessage('mythwrought-worker-release', [port2]);
        });
        if (last === expected && navigator.serviceWorker.controller === worker) return last;
      }
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    throw Error('The corrected worker never controlled the paid profile. Last answer: ' + last);
  }, desertUpdatedRelease);
  report.workerUpgrade = { previous, active };
  report.stage = 'open the corrected Desert service shell offline';
  await save();
  await page.goto('about:blank');
  await context.setOffline(true);
  const target = new URL(launch);
  target.searchParams.set('civ-offline-reopen', desertUpdatedRelease);
  const response = await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  assert.ok(response?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), desertUpdatedRelease);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  report.workerUpgrade.offline = true;
}

async function stand(point, groundedPoint = point) {
  await page.evaluate(point => {
    const game = window.__mythwroughtTest;
    const [x, y, z] = point;
    game.teleportCave(Math.floor(x), y, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
    game.setOrientation(0, -1.15);
  }, point);
  return wait(point => {
    const pose = window.__mythwroughtTest?.m5ObservedPose();
    return pose?.onGround && !pose.creative && Math.hypot(pose.x - point[0], pose.feet - point[1], pose.z - point[2]) < .03 && pose;
  }, groundedPoint).then(value => value.jsonValue());
}

function visit(category, anchor) {
  const plot = selection.find(row => row.canonicalId.split(':')[1] === category);
  assert.ok(plot && plot.turns === 0);
  return stand(plot.origin.map((value, axis) => value + anchor[axis] + (axis === 1 ? 0 : .5)));
}

async function verifyPairedLodging(wallet) {
  const inn = pairInn;
  const plot = selection.find(entry => entry.canonicalId === inn.canonicalId);
  assert.deepEqual([plot.sourceVersion, plot.turns], [inn.sourceVersion, inn.turns]);
  const at = tradePlacementTransform(inn, plot);
  await stand(at(inn.publicCell.map((coordinate, axis) => coordinate + (axis === 1 ? 0 : .5)), 0));
  await page.getByRole('button', { name: 'Rent a room' }).tap({ timeout: 240000 });
  const innkeeper = await workplace('innkeeper');
  assert.equal(innkeeper.intent, 'staff-guest-reception');
  assert.ok(innkeeper.actor.grounded);
  const lodging = page.getByRole('dialog', { name: inn.label });
  const guest = lodging.getByLabel('Guest room');
  assert.equal(await guest.locator('option').count(), inn.rooms.length);
  const [first, second] = inn.rooms;
  await guest.selectOption(first.id);
  await lodging.getByRole('button', { name: 'Rent room for 120 coins' }).tap();
  await wait(() => document.querySelector('#status').textContent === 'Room rented. Rest at your guest bed.');
  const paidBytes = await ledger(scope), paid = JSON.parse(paidBytes);
  const checkIn = paid.receipts.at(-1);
  assert.equal(JSON.parse(paid.state).merchantAccount.wallet, wallet - 120);
  assert.equal(JSON.parse(paid.state).lodging.stay.binding.room, first.id);
  assert.equal(checkIn.request.source, 'civ:lodging:check-in');
  assert.deepEqual(JSON.parse(checkIn.outcome), { kind: 'lodging-check-in', canonicalId: inn.canonicalId,
    room: first.id, currencyRef: 'adventure:coin', units: 120, stayRevision: checkIn.revision });

  report.lodging = { canonicalId: inn.canonicalId, sourceVersion: inn.sourceVersion, guestRooms: inn.rooms.length,
    innkeeper, checkIn, spent: 120, wallet: wallet - 120, ledgerAfterBooking: paidBytes };
  report.stage = 'cold reopen the paid ' + pairLabel + ' room entitlement';
  await save();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await wait(() => document.querySelector('#scene').dataset.mobWriter === 'active');
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  const coldPaid = await ledger(scope);
  assert.equal(coldPaid, paidBytes);
  report.lodging.coldEntitlementSha256 = sha(coldPaid);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();

  const rest = page.getByRole('button', { name: 'Rest in rented room' });
  await stand(at(second.stance, 0));
  assert.equal(await rest.isVisible(), false);
  await stand(at(first.stance, 0));
  await rest.tap();
  await wait(label => document.querySelector('#status').textContent === 'You rest in the ' + label.toLowerCase() + '.', first.label);
  const final = await ledger(scope), saved = JSON.parse(final);
  assert.deepEqual(JSON.parse(saved.state).lodging, { funds: 120, stay: null });
  assert.equal(saved.receipts.at(-1).request.source, 'civ:lodging:rest');
  assert.equal(await rest.isVisible(), false);
  assert.deepEqual(saved.receipts.slice(0, paid.revision), paid.receipts);
  assert.equal(JSON.parse(saved.state).merchantAccount.wallet, wallet - 120);
  Object.assign(report.lodging, { rest: saved.receipts.at(-1), ledgerAfterRest: final,
    exactColdEntitlement: true, wrongRoomRefused: true, repeatRefused: true });
  return final;
}

function frostfoldViews(stage, at, inn, guests) {
  // Use the last paved cell on the original approach. The earlier rise at Z 2813
  // exposed the capture stance to the cold profile's surviving creature encounter.
  const exterior = scoped.qualification.linkedRoad.find(point => point.join(',') === '-433,10,2817');
  assert.ok(exterior, 'The original Frostfold road has no exterior capture stance');
  const pavement = stage.road.find(({ at: [x, y, z] }) => x === exterior[0] && y + 1 === exterior[1] && z === exterior[2]);
  assert.ok(pavement, 'The exact paved Frostfold exterior capture stance is missing');
  const atPavement = (x, y, z) => x === pavement.at[0] && y === pavement.at[1] && z === pavement.at[2];
  const exteriorGrounded = pavedRoadPosition({
    get: (x, y, z) => atPavement(x, y, z) ? pavement.state.id : 0,
    getPack2State: (x, y, z) => atPavement(x, y, z) ? pavement.state : null,
  }, ...exterior);
  const center = ([x, y, z]) => [x + .5, y, z + .5];
  const reception = center(at(inn.publicCell));
  return [
    ['exterior-roof', center(exterior), at([9, 6, 8.5], 0), center([exteriorGrounded.x, exteriorGrounded.feet, exteriorGrounded.z])],
    ['reception', reception, at([10.5, 1.4, 4.5], 0)],
    ['commons-sconce', reception, at([7.5, 3.5, 2.5], 0)],
    ...guests.map(({ id, bed, stance }) => [id, stance, [bed[0] + .5, bed[1] + .35, bed[2] + .5]]),
  ];
}

async function captureDesertWorkplaces(receiptBytes) {
  assert.equal(report.release, desertPaid.release);
  const landmark = desertPaid.bathService?.landmark;
  if (landmark) assert.deepEqual(await readBathLandmark(landmark.id), landmark);
  else assert.ok(grainOnly);
  assert.equal(sha(receiptBytes), desertPaid.cold.ledgerSha256);
  report.visual = { pendingCanonicalReview: true, planSha256: sha(desertPlanBytes), paidEvidenceSha256: sha(desertVisualBytes),
    paidLedgerSha256: sha(receiptBytes), viewport: viewport.viewport, selections: [],
    ...(desertInitialBytes && { initialVisualProofSha256: sha(desertInitialBytes) }),
    ...(desertPriorSupplementBytes && { priorSupplementSha256: sha(desertPriorSupplementBytes) }) };
  await mkdir(desertPictures);
  if (desertDaylight) {
    await page.locator('#menu').click();
    if (!await page.locator('#advancedMenu').evaluate(menu => menu.open)) {
      await page.locator('#advancedMenu > summary').click();
    }
    await page.locator('#skySetDay').click();
    await page.locator('#closeHelp').click();
    await wait(() => {
      const { skyClockPhaseMs, skySunAltitude } = document.querySelector('#scene').dataset;
      return Number(skyClockPhaseMs) >= 720000 && Number(skyClockPhaseMs) < 750000 && Number(skySunAltitude) > .25 &&
        document.querySelector('#notice').hidden;
    }, undefined, 15000);
    report.visual.daylight = 'Selected noon through the stock Advanced menu SET DAY control';
  }
  for (const { plot, visibleSources, views } of desertPlan.selections) {
    const { canonicalId } = plot;
    const step = { plot, captures: [] };
    report.visual.selections.push(step);
    for (const { id, stance, aim, grounded: groundedStance = stance, pavement, visiblePaving, threshold } of views) {
      report.stage = 'capture ' + canonicalId + ' ' + id;
      report.visual.pending = { canonicalId, id, stance, aim };
      await save();
      await stand(stance, groundedStance);
      const frame = await page.evaluate(point => {
        window.__mythwroughtTest.aimAtStagedPoint(...point);
        return Number(document.querySelector('#scene').dataset.renderedFrames);
      }, aim);
      await wait(frame => {
        const canvas = document.querySelector('#scene');
        return Number(canvas.dataset.renderedFrames) > frame + 4 && Number(canvas.dataset.pendingChunks) === 0;
      }, frame);
      if (!step.mountedOriginals) {
        const mismatches = await page.evaluate(rows => {
          const game = window.__mythwroughtTest;
          return rows.filter(({ at, asset, owner, numericId, orientation, variant }) => {
            if (owner === 'live') return game.block(...at) !== numericId;
            const fixture = owner === 'pack3' ? game.pack3Block(...at) :
              owner === 'manual14' ? game.manual14Block(...at) : game.pack5Block(...at);
            if (owner === 'pack3') return fixture?.asset !== asset || fixture.yaw !== orientation;
            if (owner === 'manual14') return fixture?.asset !== asset || fixture.numericId !== numericId || fixture.orientation !== orientation;
            return fixture?.symbolicId !== asset || fixture.variant !== variant || fixture.rotation !== orientation ||
              fixture.anchor?.join(',') !== at.join(',');
          }).slice(0, 10);
        }, visibleSources);
        assert.deepEqual(mismatches, [], 'Mounted original geometry differs from the native capture plan');
        step.mountedOriginals = visibleSources.length;
      }
      if (pavement) assert.equal(await page.evaluate(at => window.__mythwroughtTest.block(...at), pavement), VILLAGE_ROAD_PAVING_ID);
      if (visiblePaving) {
        const required = desertPlan.qasrThreshold ? { 'entrance-sill': 6, 'paved-grade': 12, 'front-base': 11 }[id] : 8;
        assert.equal(visiblePaving.length, required);
        const mounted = await page.evaluate(rows => rows.map(at => window.__mythwroughtTest.block(...at)), visiblePaving);
        assert.ok(mounted.every(block => block === VILLAGE_ROAD_PAVING_ID));
      }
      const workerClear = desertPlan.sungateOasiscourtSupplement && id === 'entrance' && await wait(({ site, threshold }) => {
        const worker = window.__mythwroughtTest?.ordinaryVillageWorkday('barn-worker', site)?.actor;
        return worker?.grounded && worker.position[2] > threshold[2] + 7 && { id: worker.id, position: worker.position };
      }, { site: scope.site, threshold }, 25000).then(result => result.jsonValue());
      const observation = await page.evaluate(daylight => {
        const game = window.__mythwroughtTest, scene = document.querySelector('#scene').dataset;
        const { glError, contextLost } = game.mobAcceptanceSnapshot();
        return { pose: game.m5ObservedPose(), terrainVertices: Number(scene.renderedMeshVertices),
          indexedDraws: Number(scene.pack3IndexedDraws), indexedSections: Number(scene.pack3IndexedSections),
          faults: game.gpuUploadFaults(), glError, contextLost, offline: !navigator.onLine, health: game.mobStatus()?.health,
          ...(daylight && { sky: { clock: scene.skyClockTime, phaseMs: Number(scene.skyClockPhaseMs), sunAltitude: Number(scene.skySunAltitude) } }) };
      }, Boolean(desertDaylight));
      if (desertDaylight) {
        assert.ok(observation.sky.phaseMs >= 720000 && observation.sky.phaseMs < 750000 && observation.sky.sunAltitude > .25,
          'The actual original entrance capture must retain clear daytime lighting');
      }
      assert.ok(observation.pose.onGround && !observation.pose.creative && observation.offline && observation.terrainVertices > 0);
      assert.ok(Math.hypot(observation.pose.x - groundedStance[0], observation.pose.feet - groundedStance[1],
        observation.pose.z - groundedStance[2]) < .06);
      assert.deepEqual([observation.faults, observation.glError, observation.contextLost], [[], 0, false]);
      const name = canonicalId.replaceAll(':', '-') + '-' + id + '.png';
      const png = await page.screenshot({ path: join(desertPictures, name) });
      step.captures.push({ id, name, sha256: sha(png), observation, ...(workerClear && { naturallyClearWorker: workerClear }) });
      delete report.visual.pending;
      await save();
    }
  }
  assert.equal(await ledger(scope), receiptBytes);
  if (landmark) {
    assert.deepEqual(await readBathLandmark(landmark.id), landmark);
    report.visual.exactPaidLedgerAndBathLandmarkRetained = true;
  } else report.visual.exactPaidLedgerRetained = true;
  const phase = desertPlan.rearOnly ? 'rear ' : desertPlan.entranceOnly ? 'entrance ' : desertInitial ? 'supplemental ' : '';
  report.stage = 'original Desert workplace ' + phase + 'visual evidence captured for review';
}

async function capturePairedInn(receiptBytes) {
  const inn = pairInn;
  const plot = selection.find(entry => entry.canonicalId === inn.canonicalId);
  assert.deepEqual([plot.sourceVersion, plot.turns], [inn.sourceVersion, inn.turns]);
  const at = tradePlacementTransform(inn, plot);
  const { stage } = openVillagePlacementStage(scoped.paving, scope);
  const roofBytes = forestVisual ? null : stage.staged.pack3[0];
  const roof = forestVisual ? forestVisual.roof.cells.map(at => ({ at })) : JSON.parse(roofBytes).entries;
  assert.equal(roof.length, forestVisual ? 753 : 306);
  const table = at(inn.fixture.at);
  const sconce = forestVisual ? null : at([7, 3, 2]);
  const guests = scoped.qualification.guests;
  assert.equal(guests.length, inn.rooms.length);
  const views = forestVisual ? forestVisual.views.map(({ id, stance, aim, grounded, pavement }) =>
    [id, stance, aim, grounded, pavement]) : frostfoldViews(stage, at, inn, guests);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await mkdir(visualDirectory);
  report.visual = { canonicalId: inn.canonicalId, sourceVersion: inn.sourceVersion, turns: plot.turns, scope,
    viewport: viewport.viewport, paidLedgerSha256: sha(receiptBytes), ...(paidBytes && { paidEvidenceSha256: sha(paidBytes) }),
    captures: [] };
  for (const [id, stance, aim, groundedStance = stance, pavement] of views) {
    report.stage = 'capture ' + pairLabel + ' ' + id;
    report.visual.pending = { id, stance, groundedStance, aim, phase: 'grounded-stance' };
    await save();
    await stand(stance, groundedStance);
    const frame = await page.evaluate(point => {
      window.__mythwroughtTest.aimAtStagedPoint(...point);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, aim);
    report.visual.pending.phase = 'settled-render';
    report.visual.pending.startFrame = frame;
    await wait(({ frame, exterior }) => {
      const canvas = document.querySelector('#scene');
      return Number(canvas.dataset.renderedFrames) > frame + 4 && Number(canvas.dataset.pendingChunks) === 0 &&
        (!exterior || Number(canvas.dataset.pack3IndexedDraws) > 0);
    }, { frame, exterior: !forestVisual && id === 'exterior-roof' });
    const observed = await page.evaluate(async ({ roof, table, sconce, guests, key, liveWood, manual, pavement }) => {
      const game = window.__mythwroughtTest, scene = document.querySelector('#scene').dataset;
      const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const roofOverlay = liveWood ? null : mountainV8Storage(localStorage).getItem(key) ?? localStorage.getItem(key);
      const { glError, contextLost } = game.mobAcceptanceSnapshot();
      return { pose: game.m5ObservedPose(), draws: Number(scene.pack3IndexedDraws),
        indexedSections: Number(scene.pack3IndexedSections), roofOverlay,
        roof: roof.map(({ at }) => liveWood ? game.block(...at) : game.pack3Block(...at)),
        table: game.manual14Block(...table), sconce: sconce && game.manual14Block(...sconce),
        manual: manual.map(({ at }) => game.manual14Block(...at)),
        pavement: pavement && game.block(...pavement), terrainVertices: Number(scene.renderedMeshVertices),
        beds: guests.map(({ bed }) => game.pack5Block(...bed)),
        faults: game.gpuUploadFaults(), glError, contextLost, offline: !navigator.onLine };
    }, { roof, table, sconce, guests, key: pack3OverlayKey(scope.seed),
      liveWood: Boolean(forestVisual), manual: forestVisual?.manual ?? [], pavement });
    assert.ok(observed.pose.onGround && !observed.pose.creative && observed.offline && observed.glError === 0 && !observed.contextLost);
    assert.ok(Math.hypot(observed.pose.x - groundedStance[0], observed.pose.feet - groundedStance[1],
      observed.pose.z - groundedStance[2]) < .06);
    assert.deepEqual(observed.faults, []);
    if (forestVisual) {
      assert.ok(observed.terrainVertices > 0 && observed.roof.every(id => id === forestVisual.roof.numericId));
      assert.deepEqual(observed.manual.map(({ at, asset, numericId, orientation }) => ({ at, asset, numericId, orientation })),
        forestVisual.manual);
      assert.deepEqual([observed.table.asset, observed.table.orientation], [inn.fixture.asset, plot.turns]);
      if (pavement) assert.equal(observed.pavement, VILLAGE_ROAD_PAVING_ID);
    } else {
      assert.ok(observed.roofOverlay === roofBytes, 'The mounted Pack 3 save differs from the paired stage');
      assert.deepEqual(observed.roof.map(({ at, asset, yaw }) => [at, asset, yaw]),
        roof.map(({ at, asset, orientation }) => [at, asset, orientation]));
      assert.deepEqual([observed.table?.asset, observed.table?.orientation, observed.sconce?.asset, observed.sconce?.orientation],
        ['pack4:059', 0, 'pack4:064', 2]);
    }
    assert.deepEqual(observed.beds.map(({ anchor, symbolicId, variant, rotation }) => [anchor, symbolicId, variant, rotation]),
      guests.map(({ bed, variant, rotation }) => [bed, 'pack5:082', variant, rotation]));
    const filename = id + '.png';
    const screenshot = await page.screenshot({ path: join(visualDirectory, filename) });
    report.visual.captures.push({ id, filename, sha256: sha(screenshot), bytes: screenshot.length,
      pose: observed.pose, aim, draws: observed.draws, indexedSections: observed.indexedSections,
      ...(forestVisual && { terrainVertices: observed.terrainVertices, pavement }) });
  }
  delete report.visual.pending;
  assert.deepEqual(report.errors, []);
  assert.ok(await ledger(scope) === receiptBytes, 'The original paid ledger changed during visual verification');
  Object.assign(report.visual, { roofCells: roof.length, table,
    ...(forestVisual ? { roofMaterial: forestVisual.roof.asset, nativePlanSha256: sha(visualBytes), lantern: forestVisual.lantern,
      originalManualCells: forestVisual.manual.length, pendingCanonicalReview: true } : { roofOverlaySha256: sha(roofBytes), sconce }),
    beds: guests.map(({ id, bed }) => ({ id, bed })), offline: true, glError: 0, contextLost: false });
  report.stage = 'original ' + pairLabel + ' stock visual evidence captured for review';
}
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
async function independentlyReopenQasr(launch) {
  const target = new URL(launch);
  target.searchParams.set('civ-offline-reopen', desertUpdatedRelease + '-qasr-independent-cold');
  await context.setOffline(true);
  assert.ok((await page.goto(target.href, { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.release, desertUpdatedRelease);
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest;
    const profile = game?.fourBiomeProfile();
    return !navigator.onLine && profile?.seed === seed && profile.generator === generator &&
      game.ordinarySettlementStatus().saveLease && document.querySelector('#scene').dataset.mobWriter === 'active';
  }, scope, 420000);
  assert.ok(await reuseExactScopedFixture());
  report.receipts = { placementSha256, pavedStageSha256 };
  const before = await ledger(scope);
  assert.equal(sha(before), sungateBathCold.cold.ledgerSha256);
  const recovered = await readDesertCourtService();
  assert.deepEqual(recovered.landmark, sungateBathCold.bathService.landmark);
  const workers = [];
  for (const [occupation, expected] of [['barn-worker', sungateBathCold.barnWorkday], ['bath-attendant', sungateBathCold.bathWorkday]]) {
    const worker = await wait(({ occupation, site, id, registrationRevision, placementRevision }) => {
      const current = window.__mythwroughtTest?.ordinaryVillageWorkday(occupation, site);
      return current?.id === id && current.registrationRevision === registrationRevision &&
        current.placementRevision === placementRevision && current;
    }, { occupation, site: scope.site, id: expected.id, registrationRevision: expected.registrationRevision,
      placementRevision: expected.placementRevision }).then(handle => handle.jsonValue());
    workers.push({ occupation, id: worker.id, registrationRevision: worker.registrationRevision,
      placementRevision: worker.placementRevision });
  }
  assert.equal(await ledger(scope), before);
  const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([glError, contextLost, report.errors], [0, false, []]);
  report.stage = 'original Qasr bath landmark, paid grain ledger and workdays recovered in an independent offline context';
  report.independentCold = { installedBathProofSha256: sha(sungateBathColdBytes), ledgerSha256: sha(before),
    receiptSetUnchanged: true, purchaseReplayed: false, bathReplayed: false, offline: true, glError, contextLost, workers,
    bathService: recovered };
}

async function setWhitehookDay() {
  await page.locator('#menu').click();
  if (!await page.locator('#advancedMenu').evaluate(menu => menu.open)) {
    await page.locator('#advancedMenu > summary').click();
  }
  await page.locator('#skySetDay').click();
  await page.locator('#closeHelp').click();
  return wait(() => {
    const scene = document.querySelector('#scene').dataset;
    const phaseMs = Number(scene.skyClockPhaseMs), sunAltitude = Number(scene.skySunAltitude);
    return phaseMs >= 720000 && phaseMs < 750000 && sunAltitude > .25 && document.querySelector('#notice').hidden &&
      { phaseMs, sunAltitude };
  }, undefined, 15000).then(handle => handle.jsonValue());
}

async function waitForWhitehookOutdoors() {
  report.stage = 'wait for the original Whitehook worker at the verified outdoor approach';
  report.outdoorWait = { requestedStance: whitehookOutdoorStance };
  await save();
  report.outdoorWait.stance = await stand(whitehookOutdoorStance);
  report.outdoorWait.stockDaylight = await setWhitehookDay();
  await save();
  const waiting = await wait(({ site, expected, stance, hostileSpecies }) => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    const worker = game.ordinaryVillageWorkday('barn-worker', site);
    const { health, elapsed } = game.mobStatus() ?? {};
    const observations = window.whitehookOutdoorHealth ??= [];
    if (!pose) return false;
    if (Number.isFinite(health) && observations.at(-1)?.health !== health) {
      const threats = game.mobRoster().filter(({ species, position: [x, y, z] }) =>
        hostileSpecies.includes(species) && Math.hypot(x - pose.x, y - pose.feet, z - pose.z) <= 12);
      observations.push({ health, elapsed, pose, threats });
    }
    if (Math.hypot(pose.x - stance[0], pose.z - stance[2]) > 2) return { interrupted: true, pose, observations };
    if (worker?.id === expected.id && worker.registrationRevision === expected.registrationRevision &&
        worker.placementRevision === expected.placementRevision && worker.actor?.grounded && worker.completedCycles > 0) {
      return { worker, pose, observations };
    }
    return false;
  }, { site: scope.site, expected: whitehookRetry.barnInterruption.worker, stance: whitehookOutdoorStance,
    hostileSpecies: speciesRegistry.filter(({ classification }) => classification === 'hostile').map(({ id }) => id) }, 240000)
    .then(handle => handle.jsonValue());
  report.outdoorWait.result = waiting;
  await save();
  assert.ok(!waiting.interrupted && waiting.worker && waiting.pose.onGround && !waiting.pose.creative,
    'Survival must retain the original grounded outdoor stance while the Whitehook worker completes its first cycle');
}

async function reopenWhitehookProof() {
  const known = whitehookPaid.barnWorkday;
  const worker = await wait(({ site, id, registrationRevision, placementRevision }) => {
    const observed = window.__mythwroughtTest?.ordinaryVillageWorkday('barn-worker', site);
    return observed?.id === id && observed.registrationRevision === registrationRevision &&
      observed.placementRevision === placementRevision && observed;
  }, { site: scope.site, id: known.id, registrationRevision: known.registrationRevision,
    placementRevision: known.placementRevision }).then(handle => handle.jsonValue());
  const paid = await ledger(scope);
  const { revision, state, receipts: saved } = JSON.parse(paid);
  assert.deepEqual(saved.map(({ request }) => request.source), whitehookLedgerSources);
  if (whitehookInterruptedAfterPurchase) {
    assert.deepEqual([revision, JSON.parse(state)], [whitehookPaid.failedLedger.revision, whitehookPaid.failedLedger.state]);
  } else assert.equal(sha(paid), whitehookPaid.cold.ledgerSha256);
  assert.deepEqual(saved.filter(({ request }) => request.source === 'civ:commerce:action'), [whitehookPaid.grain.purchase]);
  assert.deepEqual(saved.filter(({ request }) => request.source === 'civ:commerce:restock').map(({ outcome }) => JSON.parse(outcome)),
    [whitehookPaid.grain.restock]);
  const gpu = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([await page.evaluate(() => navigator.onLine), gpu.glError, gpu.contextLost, report.errors], [false, 0, false, []]);
  report.independentCold = { paidProofSha256: sha(whitehookPaidBytes), ledgerSha256: sha(paid), fullLedger: paid, exactReceipts: true,
    paidActionReplayed: false, stockTransactions: 1, offline: true, worker,
    ...(whitehookInterruptedAfterPurchase && { archiveComparison: 'Exact archived paid state, seven receipt sources, restock outcome and full stock action',
      inheritedFullLedgerDigest: false }) };
  report.stage = 'original Whitehook workday, grain receipt, and signed road recovered in an independent offline context';
  await save();
  if (whitehookPlan) await captureWhitehook(paid);
  if (whitehookPaidSave) {
    report.paidSave = await preserveWhitehookPaidStorage(paid, worker.id);
    await save();
  }
}
async function preserveWhitehookPaidStorage(paid, workerId) {
  const expected = await page.evaluate(async ({ identity, originalKey }) => {
    const [{ V8_ACTIVE_KEY, V8_STORAGE_PREFIX }, { villagePlacementSaveKeys }, { worldSlotKey, SELECTED_SEED_KEY },
      { combinedVillagePlacementScope }, { villagePlacementSiteWorldId }, { GAMEPLAY_DB, GAMEPLAY_STORE }] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/civilization/placement-save-repair.mjs'),
      import('/src/seeds.mjs'), import('/src/civilization/service-placement.mjs'), import('/src/civilization/placement-stage.mjs'),
      import('/src/age-of-integration/gameplay-transactions.mjs'),
    ]);
    const { seed, generator, site } = identity;
    const saveKeys = Object.values(villagePlacementSaveKeys(seed, { includePack3: true })).flat();
    const baseKey = V8_STORAGE_PREFIX + worldSlotKey(seed);
    const indexKey = baseKey + '-civ-ordinary-sites-v1';
    const workdayKey = V8_STORAGE_PREFIX + 'mythwrought-civ-' + site + ':' + originalKey + '-workday-v1:' + seed;
    const locals = [V8_ACTIVE_KEY, V8_STORAGE_PREFIX + SELECTED_SEED_KEY, ...saveKeys.map(key => V8_STORAGE_PREFIX + key),
      indexKey, workdayKey];
    const { worldId, profileId, generation } = combinedVillagePlacementScope(identity);
    const citizenWorldId = villagePlacementSiteWorldId(identity);
    return { locals, baseKey, indexKey, workdayKey, db: V8_STORAGE_PREFIX + GAMEPLAY_DB, store: GAMEPLAY_STORE,
      paidKey: JSON.stringify([worldId, profileId, generation]),
      citizenKey: JSON.stringify([citizenWorldId, generator, 'civ-snow-village-barn-worker']),
      lineageKeys: [...new Set([JSON.stringify([worldId, profileId]), JSON.stringify([citizenWorldId, generator])])] };
  }, { identity: scope, originalKey: original.key });
  const inventory = await context.storageState({ indexedDB: true });
  const key = new URL(origin).origin;
  assert.deepEqual(inventory.origins.map(row => row.origin), [key]);
  const [domain] = inventory.origins;
  const localStorage = domain.localStorage.filter(({ name }) => expected.locals.includes(name));
  const local = new Map(localStorage.map(({ name, value }) => [name, value]));
  assert.ok(local.has(expected.baseKey) && local.has(expected.indexKey) && local.has(expected.workdayKey));
  const index = JSON.parse(local.get(expected.indexKey));
  assert.deepEqual(index.sites.map(({ scope, placementSha256, pavedStageSha256 }) => [scope.site, placementSha256, pavedStageSha256]),
    [[scope.site, placementSha256, pavedStageSha256]]);
  const workday = JSON.parse(JSON.parse(local.get(expected.workdayKey)).payload);
  assert.deepEqual([workday.id, workday.placement], [workerId, placementSha256]);
  const db = domain.indexedDB.find(({ name }) => name === expected.db);
  const store = db?.stores.find(({ name }) => name === expected.store);
  const keys = [expected.paidKey, expected.citizenKey, ...expected.lineageKeys];
  const records = store?.records.filter(({ key }) => keys.includes(key));
  assert.ok(records);
  assert.equal(records.find(({ key }) => key === expected.paidKey)?.value, paid);
  const citizenBytes = records.find(({ key }) => key === expected.citizenKey)?.value;
  assert.equal(JSON.parse(JSON.parse(citizenBytes).state).id, workerId);
  const storageState = { cookies: [], origins: [{ origin: key, localStorage,
    indexedDB: [{ ...db, stores: [{ ...store, records }] }] }] };
  const archive = gzipSync(JSON.stringify({ schema: 1, origin: key, release: report.release, seed: scope.seed,
    generator: scope.generator, scope, manifest: whitehookManifest, receiptSha256: sha(paid),
    placementSha256, pavedStageSha256, terrainSha256: sha(local.get(expected.baseKey)), storageState }));
  await writeFile(whitehookPaidSave, archive, { flag: 'wx' });
  return { sha256: sha(archive), bytes: archive.length, localStorageEntries: localStorage.length,
    indexedDBRecords: records.length, cookies: 0, release: report.release };
}

async function captureWhitehook(paid) {
  await mkdir(whitehookVisualDir);
  report.visual = { pendingCanonicalReview: true, planSha256: sha(whitehookPlanBytes), captures: [], viewport: viewport.viewport,
    ...(whitehookPlan.originalCaptureSha256 && { firstCaptureSha256: whitehookPlan.originalCaptureSha256 }) };
  const mismatches = await page.evaluate(rows => {
    const game = window.__mythwroughtTest;
    return rows.filter(({ at, asset, owner, numericId, orientation }) => {
      if (owner === 'live') return game.block(...at) !== numericId;
      if (owner === 'pack3') {
        const surface = game.pack3Block(...at);
        return surface?.asset !== asset || surface.yaw !== orientation;
      }
      const fixture = game.manual14Block(...at);
      return fixture?.asset !== asset || fixture.numericId !== numericId || fixture.orientation !== orientation;
    }).slice(0, 10);
  }, whitehookPlan.visibleSources);
  assert.deepEqual(mismatches, [], 'The installed Whitehook roof and fittings must match the original cap and template');
  report.visual.mountedOriginals = whitehookPlan.visibleSources.length;
  report.visual.stockDaylight = await setWhitehookDay();
  for (const { id, stance, aim, grounded, visiblePaving } of whitehookPlan.views) {
    report.stage = 'capture original Whitehook ' + id;
    report.visual.pending = { id, stance, aim };
    await save();
    await stand(stance, grounded);
    const frame = await page.evaluate(point => {
      window.__mythwroughtTest.aimAtStagedPoint(...point);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, aim);
    await wait(prior => {
      const scene = document.querySelector('#scene').dataset;
      return Number(scene.renderedFrames) > prior + 4 && Number(scene.pendingChunks) === 0 &&
        Number(scene.skyClockPhaseMs) >= 720000 && Number(scene.skyClockPhaseMs) < 750000 && Number(scene.skySunAltitude) > .25;
    }, frame);
    if (visiblePaving) {
      const actual = await page.evaluate(cells => cells.map(at => window.__mythwroughtTest.block(...at)), visiblePaving);
      assert.ok(visiblePaving.length >= 3 && actual.every(id => id === VILLAGE_ROAD_PAVING_ID));
    }
    const observed = await page.evaluate(() => {
      const game = window.__mythwroughtTest, scene = document.querySelector('#scene').dataset;
      const { glError, contextLost } = game.mobAcceptanceSnapshot();
      return { pose: game.m5ObservedPose(), offline: !navigator.onLine, glError, contextLost, faults: game.gpuUploadFaults(),
        terrainVertices: Number(scene.renderedMeshVertices), indexedSections: Number(scene.pack3IndexedSections),
        daylight: { phaseMs: Number(scene.skyClockPhaseMs), sunAltitude: Number(scene.skySunAltitude) } };
    });
    assert.ok(observed.pose.onGround && !observed.pose.creative && observed.offline && observed.terrainVertices > 0);
    assert.deepEqual([observed.glError, observed.contextLost, observed.faults], [0, false, []]);
    assert.ok(observed.daylight.phaseMs >= 720000 && observed.daylight.phaseMs < 750000 && observed.daylight.sunAltitude > .25);
    const name = 'whitehook-' + id + '.png';
    report.visual.captures.push({ id, name, sha256: sha(await page.screenshot({ path: join(whitehookVisualDir, name) })), observed });
    delete report.visual.pending;
    await save();
  }
  assert.deepEqual(report.errors, []);
  assert.equal(await ledger(scope), paid);
  report.visual.exactPaidLedgerRetained = true;
  report.stage = 'original Whitehook daylight views captured for individual review';
}

async function runQualification() {
  const launch = origin + (scoped ? '?alpha-preview' : '?alpha-preview&civ-qualification=reviewed-procedural-snow-38612');
  if (sungateBathCold) return independentlyReopenQasr(launch);
  const reopenPair = Boolean((pairPath || whitehook) && reuseScopedFixture);
  if (reopenPair) {
    report.stage = 'cold reopen the existing ' + pairLabel + ' browser profile';
    await save();
    if (desertResume || sungatePaid && !desertPaid) await upgradeDesertServiceProfile(launch, (desertResume ?? sungatePaid).release);
    else {
      await context.setOffline(true);
      const target = new URL(launch);
      if (whitehook) {
        let phase = 'independent';
        if (whitehookRetry) phase = 'outdoor-retry';
        if (whitehookPlan) phase = whitehookPlan.originalCaptureSha256 ? 'visual-supplement' : 'visual';
        target.searchParams.set('civ-offline-reopen', whitehookRelease + '-whitehook-' + phase);
      }
      const response = await page.goto(target.href, { waitUntil: 'domcontentloaded' });
      assert.ok(response?.fromServiceWorker());
      if (whitehook) report.openedOfflineWorkerDocument = true;
    }
  } else if (isolated) {
    const bootstrap = origin + 'native-stage-start';
    await page.route(bootstrap, route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }));
    await page.goto(bootstrap);
    await page.unroute(bootstrap);
  } else {
    await page.goto(launch, { waitUntil: 'domcontentloaded' });
    report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  }
  if (!reopenPair) {
    report.stage = isolated ? 'start the recovery shell for the scoped ' + regionLabel + ' receipt' : 'start the exact Snow browser runtime';
    await save();
    if (!isolated) await wait(() => Boolean(window.__mythwroughtTest), undefined, 420000);
    report.stage = 'install and verify the complete offline cache';
    await save();
    assert.equal(await page.evaluate(async () => {
      const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    }), true);
  }
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  const initial = isolated ? null : await page.evaluate(() => window.__mythwroughtTest.fourBiomeProfile());
  report.initial = initial;
  report.stage = 'recover the original placement and road';
  await save();
  if (scoped) {
    const recovered = reuseScopedFixture ? await reuseExactScopedFixture() : await recoverScopedSettlementFixture(page, {
      identity: scope, ...scoped, expected: [placementSha256, pavedStageSha256], name: originalSettlement?.name ?? 'Frostgate',
    });
    assert.ok(recovered);
    if (!reopenPair) {
      if (isolated) await page.evaluate(async () => {
        const { RENDER_PREF } = await import('/src/render-budget.mjs');
        localStorage.setItem(RENDER_PREF, 'battery');
      });
      const response = isolated ? await page.goto(launch, { waitUntil: 'domcontentloaded' }) :
        await page.reload({ waitUntil: 'domcontentloaded' });
      assert.ok(response.fromServiceWorker());
    }
  } else if (initial?.seed !== scope.seed || initial?.generator !== scope.generator) {
    await page.locator('#menu').tap();
    await page.locator('#newWorld').tap();
  }
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest;
    const profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && document.querySelector('#scene').dataset.mobWriter === 'active';
  }, scope, 420000);
  if (isolated) {
    report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content', { timeout: 120000 });
    assert.ok(report.release);
    if (whitehook) assert.equal(report.release, whitehookRelease);
    if (alderlampsAdmittedRelease) assert.equal(report.release, alderlampsAdmittedRelease);
  }
  const placed = await receipts(scope);
  assert.deepEqual([placed.placementSha256, placed.pavedStageSha256], [placementSha256, pavedStageSha256]);
  report.receipts = { placementSha256, pavedStageSha256 };
  if (isolated) {
    report.settlement = await page.evaluate(site => window.__mythwroughtTest.ordinaryVillageAcceptance(site), scope.site);
    assert.deepEqual([report.settlement.site, report.settlement.name], [{ ...scope, isolated: true }, originalSettlement.name]);
  }
  if (whitehook) {
    if (whitehookPaid) {
      await reopenWhitehookProof();
      return;
    }
    report.unpaidLedgerSha256 = expectUnpaidPair(await ledger(scope));
    if (whitehookRetry) {
      assert.equal(report.unpaidLedgerSha256, whitehookRetry.unpaidLedgerSha256);
      await waitForWhitehookOutdoors();
    }
  }
  if (alderlampsPath || desertPath) {
    if (!acceptedStay && !desertResume && !desertPaid && !sungatePaid) report.unpaidLedgerSha256 = expectUnpaidPair(await ledger(scope));
    report.worldLease = await wait(({ seed, generator }) => {
      const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile(), status = game?.ordinarySettlementStatus();
      return profile?.seed === seed && profile.generator === generator && status?.enabled && status.saveLease &&
        !navigator.onLine && { seed, generator, saveLease: status.saveLease, offline: true };
    }, scope).then(value => value.jsonValue());
    const installedCatalog = await page.evaluate(async ({ barn, other, classification, sungateBath }) => {
      const { openOrdinaryDesertProduction } = await import('/src/civilization/ordinary-desert-production.mjs');
      const { catalog, qualifiedVersions } = await openOrdinaryDesertProduction();
      const barnEntry = catalog.get(barn), companionEntry = catalog.get(other);
      let bathBinding;
      if (sungateBath) {
        const { originalDesertHearthWorkplaces } = await import('/assets/civilization/ordinary-desert-production/hearth-workplaces.mjs');
        const { sourceVersion, turns, publicService } = originalDesertHearthWorkplaces.find(row => row.canonicalId === other);
        bathBinding = { sourceVersion, turns, publicService };
      }
      return { originalVersions: catalog.query({}).length, qualifiedVersions, barnVersion: barnEntry.sourceVersion,
        barnTurns: barnEntry.placement?.orientations ?? null, barnEligible: barnEntry.settlements.includes(classification),
        companionVersion: companionEntry.sourceVersion, companionEligible: companionEntry.settlements.includes(classification),
        companionTurns: companionEntry.placement?.orientations ?? null,
        offline: !navigator.onLine, ...(bathBinding && { bathBinding }) };
    }, { barn: pairBarn.canonicalId, other: companion.canonicalId, classification, sungateBath });
    const { companionVersion, companionEligible, companionTurns, bathBinding, ...catalogFields } = installedCatalog;
    report.productionCatalog = { ...catalogFields, ...(desertPath ? { bathEligible: companionEligible } : { innEligible: companionEligible }),
      ...(sungateBath && { bathCatalogVersion: companionVersion, bathBinding }),
      ...(alderlampsAdmittedRelease && { innVersion: companionVersion, innTurns: companionTurns }) };
    const { originalVersions, barnVersion, barnTurns, barnEligible, offline } = catalogFields;
    const expectedBarnEligibility = !desertPath || sungateBath;
    const expectedCompanionEligibility = saffronacre || Boolean(alderlampsAdmittedRelease);
    assert.deepEqual([originalVersions, barnEligible, companionEligible, offline],
      [3030, expectedBarnEligibility, expectedCompanionEligibility, true]);
    if (alderlampsAdmittedRelease) {
      assert.deepEqual([companionVersion, companionTurns], [companion.sourceVersion, [companion.turns]]);
    }
    if (expectedBarnEligibility) assert.deepEqual([barnVersion, barnTurns], [pairBarn.sourceVersion, [pairBarn.turns]]);
    if (sungateBath) {
      assert.deepEqual([catalogFields.qualifiedVersions, companionVersion], [196, null]);
      assert.deepEqual(bathBinding, { sourceVersion: pairBath.sourceVersion, turns: pairBath.turns, publicService: 'bathhouse' });
    }
  }
  const advanced = page.locator('#advancedMenu');
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#renderPreset').selectOption('battery');
  await page.locator('#closeHelp').tap();
  if (acceptedStay) {
    assert.equal(report.release, acceptedStay.release);
    await capturePairedInn(acceptedStay.lodging.ledgerAfterRest);
    return;
  }
  if (desertPaid) {
    await captureDesertWorkplaces(await ledger(scope));
    return;
  }

  let expectedLedger, purchaseWallet;
  if (desertResume) {
    assert.equal(report.release, desertUpdatedRelease);
    expectedLedger = expectRecoveredDesertGrain(await ledger(scope));
    report.resumedFrom = { sha256: sha(desertResumeBytes), rawSha256: sha(priorDesertReport),
      exactPurchasedLedgerSha256: sha(expectedLedger), purchaseReplayed: false };
    report.grain = desertResume.grain;
    report.barnWorkday = desertResume.barnWorkday;
  } else if (sungatePaid) {
    assert.equal(report.release, desertUpdatedRelease);
    expectedLedger = await ledger(scope);
    assert.equal(sha(expectedLedger), sungatePaid.cold.ledgerSha256);
    report.resumedFrom = { release: sungatePaid.release, sha256: sha(sungatePaidBytes), rawSha256: sha(sungatePaidRaw),
      exactPurchasedLedgerSha256: sha(expectedLedger), purchaseReplayed: false };
    report.grain = sungatePaid.grain;
    report.barnWorkday = sungatePaid.barnWorkday;
    assert.ok(!await readBathLandmark(settlementLandmarkId(scope.site, pairBath.key)),
      'The first Qasr stock action requires an unused bath landmark');
  } else if (!original || original.occupation === 'barn-worker') {
    const barn = original ?? pairBarn;
    const goods = alderlampsPath ? { title: 'Plant Fiber', id: 'artifice:material:plant-fiber' } :
      { title: 'Threshed Grain', id: 'artifice:material:threshed-grain' };
    const staffIntent = barn ? barn.intents.rest[barn.publicShift] : 'attend-sled-receiving';
    const merchantId = barn?.canonicalId ?? 'r1:farm-barn:snow:small:001';
    report.stage = 'staffed ' + regionLabel + ' ' + goods.title.toLowerCase() + ' purchase';
    report.barnStance = await visit('farm-barn', barn?.publicCell ?? [8, 1, 5]);
    if (!scoped) {
      report.firstVisit = await workplace('barn-worker');
      if (report.firstVisit?.workday?.completedCycles === 0) assert.equal(report.firstVisit.tradeAvailable, false);
    }
    const hostileSpecies = (pairPath || whitehook) && speciesRegistry.filter(species => species.classification === 'hostile').map(({ id }) => id);
    const service = await wait(({ site, staffIntent, hostileSpecies, stance }) => {
      const game = window.__mythwroughtTest;
      const observed = site ? game?.ordinaryVillageWorkday('barn-worker', site) : game?.stockSnowWorkplace?.('barn-worker');
      const worker = site ? observed : observed?.workday;
      const pose = game?.m5ObservedPose();
      if (hostileSpecies && pose) {
        const { health, elapsed } = game.mobStatus() ?? {};
        const observations = window.fircrestHealthObservations ??= [];
        if (Number.isFinite(health) && observations.at(-1)?.health !== health) {
          const nearbyHostiles = game.mobRoster().filter(({ species, position: [x, y, z] }) =>
            hostileSpecies.includes(species) && Math.hypot(x - pose.x, y - pose.feet, z - pose.z) <= 12);
          observations.push({ health, elapsed, pose, nearbyHostiles });
        }
        if (Math.hypot(pose.x - stance.x, pose.z - stance.z) > 4) {
          return { interrupted: { pose, health, worker, status: document.querySelector('#status')?.textContent }, observations };
        }
      }
      return worker?.actor?.grounded && worker.intent === staffIntent && worker.completedCycles > 0 &&
        { observed, observations: window.fircrestHealthObservations };
    }, { site: scoped && scope.site, staffIntent, hostileSpecies, stance: report.barnStance },
    240000).then(handle => handle.jsonValue());
    if (service.observations) report[desertPair ? desertPair.grainName.toLowerCase() + 'HealthObservations' :
      alderlampsPath ? 'fernhookHealthObservations' : whitehook ? 'whitehookHealthObservations' : 'fircrestHealthObservations'] = service.observations;
    if (service.interrupted) {
      report.barnInterruption = service.interrupted;
      throw Error('Survival left the original ' + (desertPair?.grainName ?? (alderlampsPath ? 'Fernhook' : whitehook ? 'Whitehook' : 'Fircrest')) + ' counter before service');
    }
    report.barnWorkday = service.observed;
    await save();
    assert.ok(report.barnWorkday, 'The original ' + regionLabel + ' barn worker must be registered');
    const trade = page.getByRole('button', { name: 'Trade', exact: true });
    const panelName = 'Trade at ' + (barn?.building ?? 'Snowroot Provision Barn');
    const panel = page.getByRole('dialog', { name: panelName, exact: true });
    report.counterAttempts = [];
    for (let attempt = 0; attempt < 4; attempt++) {
      await trade.tap({ timeout: 240000 }).catch(async error => {
        if (error.name !== 'TimeoutError' || !await panel.isVisible()) throw error;
      });
      const visible = await panel.waitFor({ state: 'visible', timeout: 15000 }).then(() => true, error => {
        if (error.name !== 'TimeoutError') throw error;
        return false;
      });
      const current = await workplace('barn-worker');
      const openDialog = await page.locator('dialog[open]').first().getAttribute('aria-label', { timeout: 1000 }).catch(() => null);
      const opened = visible || openDialog === panelName;
      report.counterAttempts.push({ opened, openDialog, current });
      await save();
      if (opened) break;
      assert.equal(openDialog, null);
    }
    await panel.waitFor({ state: 'visible', timeout: 120000 });
    const offer = panel.locator('article').filter({ hasText: 'Buy ' + goods.title }).getByRole('button', { name: 'Review offer', exact: true });
    await offer.tap({ timeout: 240000 });
    await panel.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
    await panel.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
    await panel.getByText('Trade confirmed.', { exact: true }).waitFor();
    await panel.getByRole('button', { name: 'Close', exact: true }).tap();
    const tradeBytes = await ledger(scope), gameplay = JSON.parse(tradeBytes), state = JSON.parse(gameplay.state);
    assert.equal(state.inventory.stock[goods.id], 1);
    assert.equal(state.merchantAccount.wallet, 880);
    const restock = gameplay.receipts.find(receipt => receipt.request.source === 'civ:commerce:restock' &&
      JSON.parse(receipt.outcome).merchantId === merchantId);
    assert.ok(restock && JSON.parse(restock.outcome).cycle > 0);
    const tradeReport = { account: state.merchantAccount, inventory: state.inventory, restock: JSON.parse(restock.outcome) };
    if (desertPath || whitehook) assert.deepEqual([tradeReport.restock.cycle, tradeReport.restock.quantity], [1, 1]);
    report[alderlampsPath ? 'fiber' : 'grain'] = tradeReport;
    if (barn) {
      const purchase = gameplay.receipts.find(receipt => receipt.request.source === 'civ:commerce:action' &&
        JSON.parse(receipt.outcome).merchantId === merchantId);
      assert.ok(purchase?.revision > restock.revision);
      const { itemId, side, quantity, totalUnits } = JSON.parse(purchase.outcome);
      assert.deepEqual([itemId, side, quantity, totalUnits], [goods.id, 'buy', 1, 120]);
      tradeReport.purchase = purchase;
    }
    expectedLedger = tradeBytes;
    if (whitehook||ordinaryWhitehook) {
      report.paidLedgerSha256 = sha(tradeBytes);
      await save();
      assert.deepEqual(JSON.parse(tradeBytes).receipts.map(({ request }) => request.source), whitehookLedgerSources);
    }
    purchaseWallet = state.merchantAccount.wallet;
  }

  if (desertCourt) {
    report.stage = 'recover the recorded Desert bathing court visit';
    assert.equal(sha(expectedLedger), desertCourt.resumedFrom.exactPurchasedLedgerSha256);
    report.bathStance = desertCourt.bathStance;
    report.bathWorkday = desertCourt.bathWorkday;
    report.bathService = await readDesertCourtService();
    report.bathService.resumedFrom = { sha256: sha(desertCourtBytes), useReplayed: false };
    await save();
  } else if (desertPath && !grainOnly || !pairPath && (!original || original.occupation === 'bath-attendant')) {
    const bath = pairBath || original;
    const bathLabel = bath?.building ?? 'Hearthfrost Winter Baths';
    report.stage = 'staffed ' + regionLabel + ' bathhouse';
    report.bathStance = await visit('bathhouse', bath?.publicCell ?? [4, 1, 11]);
    report.bathWorkday = await workplace('bath-attendant');
    await save();
    if (!bath) assert.ok(report.bathWorkday, 'The original Hearthfrost attendant must be registered');
    const facility = desertPath ? 'bathing court' : 'warm room';
    const warm = page.getByRole('button', { name: 'Use the ' + facility, exact: true });
    await warm.waitFor({ state: 'visible', timeout: 240000 });
    if (bath) {
      report.bathWorkday = await workplace('bath-attendant');
      assert.equal(report.bathWorkday?.intent, bath.intents.rest[bath.publicShift]);
      assert.ok(report.bathWorkday.actor.grounded);
    }
    await warm.tap();
    if (sungateBath) {
      report.firstBathTap = { label: 'Use the bathing court', paidTradeReplayed: false };
      await save();
    }
    await wait(message => document.querySelector('#status').textContent === message,
      'You use the staffed ' + facility + ' at ' + bathLabel + '.');
    await page.locator('#miniMapButton').tap();
    await page.locator('#navLandmarkList').getByRole('option', { name: bathLabel, exact: true }).waitFor({ state: 'attached' });
    await page.locator('#closeExploration').tap();
    if (desertPath) {
      report.bathService = await readDesertCourtService();
      await save();
    }
  }
  if (lodgingPath) {
    report.wholeSettlementQualified = false;
    report.stage = 'staffed ' + pairLabel + ' table and paid guest room';
    await save();
    expectedLedger = await verifyPairedLodging(purchaseWallet);
  }
  expectedLedger ??= await ledger(scope);

  report.stage = 'cold reviewed ' + regionLabel + ' services';
  await save();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await wait(() => document.querySelector('#scene').dataset.mobWriter === 'active');
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  const reopened = await receipts(scope);
  assert.deepEqual([reopened.placementSha256, reopened.pavedStageSha256], [placementSha256, pavedStageSha256]);
  const coldLedger = await ledger(scope);
  assert.equal(coldLedger, expectedLedger);
  if (desertPath && !grainOnly) {
    const { landmark } = report.bathService;
    assert.deepEqual(await readBathLandmark(landmark.id), landmark);
    report.bathService.exactColdLandmark = true;
  }
  assert.deepEqual(report.errors, []);
  report.stage = 'representative installed Snow workday, service and cold recovery verified';
  if (original) {
    const worker = report.barnWorkday ?? report.bathWorkday;
    await wait(({ occupation, site, id, registrationRevision }) => {
      const citizen = window.__mythwroughtTest?.ordinaryVillageWorkday(occupation, site);
      return citizen?.id === id && citizen.registrationRevision === registrationRevision;
    }, { occupation: original.occupation, site: scope.site, id: worker.id, registrationRevision: worker.registrationRevision });
    const gpu = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
    assert.deepEqual([gpu.glError, gpu.contextLost], [0, false]);
    report.cold = { exactLedger: true, exactReceipts: true, recoveredWorker: worker.id,
      offline: true, glError: gpu.glError, contextLost: gpu.contextLost };
    report.stage = 'normal Settings Save and independent stopped-origin recovery';
    const landmarkId=settlementLandmarkId(scope.site,original.key),landmark=await readBathLandmark(landmarkId);
    if(!ordinaryWhitehook)assert.deepEqual([landmark?.kind,landmark?.label],['institution',original.building]);
    const workdayKey='mythwrought-civ-'+scope.site+':'+original.key+'-workday-v1:'+scope.seed;
    const getWorkday=()=>page.evaluate(async key=>{const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');return mountainV8Storage(localStorage).getItem(key)},workdayKey);
    await page.locator('#menu').tap();
    const advanced=page.locator('#advancedMenu');if(!await advanced.evaluate(n=>n.open))await advanced.locator('summary').tap();
    await page.locator('#save').tap();
    const saved=await getWorkday(), shift=JSON.parse(JSON.parse(saved).payload);
    assert.deepEqual([shift.id,shift.placement],[worker.id,placementSha256]);
    const storedLedger=await ledger(scope), saveStatus=await page.locator('#status').textContent();
    await context.close();await stopServing();assert.equal(await originState(),'ECONNREFUSED');
    context=await chromium.launchPersistentContext(directory,{executablePath,...viewport});page=context.pages()[0]??await context.newPage();
    page.on('pageerror',e=>report.errors.push(e.message));
    await page.addInitScript(key=>{globalThis.coldWorkday=localStorage.getItem(key)},'mythwrought-mountain-v8-isolated-v1:'+workdayKey);
    assert.ok((await page.goto(origin+'?alpha-preview',{waitUntil:'domcontentloaded'})).fromServiceWorker());
    await wait(()=>document.querySelector('#scene').dataset.mobWriter==='active');
    await wait(({occupation,site,id,registrationRevision})=>{const c=window.__mythwroughtTest?.ordinaryVillageWorkday(occupation,site);return c?.id===id&&c.registrationRevision===registrationRevision},{occupation:original.occupation,site:scope.site,id:worker.id,registrationRevision:worker.registrationRevision});
    assert.deepEqual(await readBathLandmark(landmarkId),landmark);assert.deepEqual(await ledger(scope),storedLedger);
    const recovered=await receipts(scope);assert.deepEqual([recovered.placementSha256,recovered.pavedStageSha256],[placementSha256,pavedStageSha256]);
    assert.equal(await page.evaluate(()=>globalThis.coldWorkday),saved);const cold=await getWorkday();assert.deepEqual([JSON.parse(JSON.parse(cold).payload).id,JSON.parse(JSON.parse(cold).payload).placement],[worker.id,placementSha256]);
    report.stoppedOrigin={originState:'ECONNREFUSED',saveStatus,workdaySha256:sha(saved),coldWorkdaySha256:sha(cold),sameWorker:true,samePlacement:true,exactLedger:true,landmark};
    report.stage=ordinaryWhitehook?'ordinary Whitehook staffed grain purchase saved from Settings and recovered with its server stopped':'original Snow bath saved from Settings and recovered with its server stopped';
    if (whitehook) {
      report.cold = { ...report.cold, ledgerSha256: sha(coldLedger), stockTransactions: 1 };
      report.stage = whitehookPaidStage;
    }
  } else if (pairPath) {
    const staffed = [['barn-worker', report.barnWorkday]];
    if (!grainOnly) staffed.push(desertPath ? ['bath-attendant', report.bathWorkday] : ['innkeeper', report.lodging.innkeeper]);
    for (const [occupation, worker] of staffed) {
      await wait(({ site, occupation, id, registrationRevision }) => {
        const citizen = window.__mythwroughtTest?.ordinaryVillageWorkday(occupation, site);
        return citizen?.id === id && citizen.registrationRevision === registrationRevision;
      }, { site: scope.site, occupation, id: worker.id, registrationRevision: worker.registrationRevision });
    }
    const gpu = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
    assert.deepEqual([gpu.glError, gpu.contextLost], [0, false]);
    if (report.lodging) report.lodging.exactCold = true;
    report.cold = { exactLedger: true, exactReceipts: true, ledgerSha256: sha(coldLedger),
      offline: true, glError: gpu.glError, contextLost: gpu.contextLost };
    if (grainOnly || sungateBath) {
      const saved = JSON.parse(coldLedger);
      const purchases = saved.receipts.filter(receipt => receipt.request.source === 'civ:commerce:action');
      const restocks = saved.receipts.filter(receipt => receipt.request.source === 'civ:commerce:restock');
      assert.deepEqual(purchases, [report.grain.purchase]);
      assert.deepEqual(restocks.map(receipt => JSON.parse(receipt.outcome)), [report.grain.restock]);
      report.cold.stockTransactions = purchases.length;
    }
    report.stage = desertPair ? desertServiceStage :
      'original ' + pairLabel + ' paid check-in and rest recovered offline in scoped ' + regionLabel + ' service fixture';
    if (visualDirectory) {
      await save();
      await capturePairedInn(coldLedger);
    }
  }
}
try {
  await runQualification();
} catch (error) {
  report.failure = error.message;
  report.failedBarnWorkday = await workplace('barn-worker').catch(() => null);
  report.failedBathWorkday = await workplace('bath-attendant').catch(() => null);
  const bytes = await ledger(scope).catch(() => null);
  if (bytes) {
    const { revision, state, receipts } = JSON.parse(bytes);
    report.failedLedger = { revision, state: JSON.parse(state), sources: receipts.map(receipt => receipt.request.source) };
  }
  report.observed = await page.evaluate(site => ({ notice: document.querySelector('#notice')?.textContent,
    status: document.querySelector('#status')?.textContent, writer: document.querySelector('#scene')?.dataset.mobWriter,
    profile: window.__mythwroughtTest?.fourBiomeProfile(), settlement: window.__mythwroughtTest?.ordinaryVillageAcceptance(site),
    ordinaryStatus: window.__mythwroughtTest?.ordinarySettlementStatus() }), scope.site).catch(() => null);
  if (report.visual?.pending) report.visual.pending.observed = await page.evaluate(() => {
    const { renderedFrames, pendingChunks, pack3IndexedDraws, pack3IndexedSections } = document.querySelector('#scene').dataset;
    return { pose: window.__mythwroughtTest?.m5ObservedPose(), renderedFrames, pendingChunks, pack3IndexedDraws, pack3IndexedSections };
  }).catch(() => null);
  throw error;
} finally {
  if (whitehook) report.endedAt = new Date().toISOString();
  await save();
  await context.close();
  await browser?.close();
  await stopServing();
}
