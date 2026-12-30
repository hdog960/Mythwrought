import {verifyGeneratedMaterialReleaseSource} from './verify-generated-material-release.mjs';
// Verify one installed workday from its files. Emits no admission or catalog entries.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { deliveryStockForPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { materialWorkshopForPlot } from '../../src/civilization/original-material-workshops.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { routePosition } from '../../src/civilization/workplace-citizen.mjs';
import { saveFingerprint } from '../../src/persistence.mjs';
import { checkKnownColdCustody } from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';
import { verifyMaterialWorkshopNative } from './material-workshop-native.mjs';
import { verifyCompanionPins } from './read-tracked-pool-receipt.mjs';

const sha = data => createHash('sha256').update(Buffer.isBuffer(data) || typeof data === 'string'
  ? data : JSON.stringify(data)).digest('hex');
const root = fileURLToPath(new URL('../../', import.meta.url));

export function verifyMaterialWorkshop(dir) {
  return verifyMaterialWorkshopRetainedPinned(name=>readFileSync(join(dir,name)),readFileSync(join(root,'nonblock-stage-assets.json')),name=>readFileSync(join(root,name)));
}
// Owner-reviewed historical proof may provide exact archived bytes, never an unpinned current manifest substitute.
export function verifyMaterialWorkshopRetainedPinned(read,baseManifestBytes,readSourceFile){
  assert(typeof read==='function'&&typeof readSourceFile==='function');
  const open=name=>JSON.parse(read(name));
  const receipt = open('job-ready-receipt.json');
  assert.ok(verifyCompanionPins(receipt, read));
  const r = open('report.json'), cold=open('retained-cold-report.json'), clone=open('profile-custody-summary.json'), witness = open('witness.json'), manifest = open('private-manifest.json');
  const native = read('native.json'), pair = read('pair.json');
  const { scope, plot, nativeSha256, pairSha256 } = verifyMaterialWorkshopNative(native, pair);
  const { placement, paving } = JSON.parse(pair), pins = [sha(placement), sha(paving)];
  const { stage } = openVillagePlacementStage(paving, scope), row = materialWorkshopForPlot(plot);
  const { canonicalId, sourceVersion, occupation, stockPolicyRevision } = row;
  const source = read('original-source.json'), blueprint = JSON.parse(source);
  assert.equal(sha(source), sourceVersion);
  assert.deepEqual(gunzipSync(read('service.json.gz')), source);
  assert.deepEqual([blueprint.id, blueprint.type, blueprint.biome, blueprint.size],
    [row.producerId ?? canonicalId, occupation, row.biome, row.size]);
  assert.equal(receipt.producerId, row.producerId);
  const nativeReport = JSON.parse(native);
  assert.deepEqual([receipt.nativeSha256, receipt.builderHead, receipt.builderTree],
    [nativeSha256, nativeReport.builderHead, nativeReport.builderTree]);
  assert.equal(nativeReport.results[0].accepted.interiors.courses.length, blueprint.navigation.edges.length);
  assert.deepEqual([receipt.id, receipt.version, receipt.role, receipt.verifiedFunctional, receipt.ordinarySitesVerified,
    receipt.catalogSitesRequired, receipt.admitted], [canonicalId, sourceVersion, occupation, true, 1, 2, false]);
  assert.deepEqual([r.scope, witness.scope, r.plot, witness.plot, r.role, r.expected, r.nativeSha256, r.pairSha256,
    r.manifestSha256, r.runnerSha256], [scope, scope, plot, plot, occupation, pins, nativeSha256, pairSha256,
    sha(read('private-manifest.json')), sha(read('actual-runner.mjs'))]);
  const base = JSON.parse(baseManifestBytes);
  // Only the private geometry/catalog overlay and the generated shell files may differ.
  for (const [name, digest] of Object.entries(base.assets)) {
    if (!name.startsWith('./src/') && name !== './assets/civilization/alpha-1515-scope.mjs') continue;
    const canonical=readSourceFile(name,digest);assert.equal(sha(canonical),digest,name);
    if(name==='./src/app-update.mjs'&&manifest.assets[name]!==digest){verifyGeneratedMaterialReleaseSource(canonical,read('private-app-update.mjs'),manifest.assets[name]);continue;}
    assert.equal(manifest.assets[name],digest,name);
  }
  const service = './assets/civilization/ordinary-desert-production/services/' + sourceVersion + '.json.gz';
  assert.equal(manifest.assets[service], sha(read('service.json.gz')));
  assert.deepEqual([canonicalId,sourceVersion,scope.seed],['r3:carpenter:temperate:small:2','4bffebab6a655fbd537f8d1de0180a2b48f4d7398be17df448fc2ccf48b20e88',27194]);
  assert.deepEqual([r.candidateOnly,r.admitted,r.installed,r.verified,r.errors,r.settingsSave,r.originClosed],[true,false,true,false,[],'World edits verified and saved','ECONNREFUSED']);
  assert(r.failure.includes('verifyMaterialInteriorRayScope')&&r.failure.includes('proof.left.length>0&&proof.right.length>0'));
  assert.equal(sha(read('report.json')),'dd9df23a3177873c68ad3f4e0dbbc059a207cb7dac85758a0c4711ff652a93cf');assert.equal(sha(read('failure.png')),'4a2c3d226f3262ef272cb4098197e7152367fbcefe5190797bba7bee7dcd6ade');
  assert.equal(sha(read('retained-cold-report.json')),'afeb5880d9f39ecb2ac6bcca2cef8843c099e7bda1f09c7694fba9c0c43767ba');
  assert.deepEqual([cold.schema,cold.ready,cold.closed,cold.originalUntouched,cold.noTrade,cold.noSave,cold.noRoleReplay,cold.exactLedger,cold.exactWorkday,cold.fromServiceWorker,cold.offline,cold.admitted,cold.authority,cold.originClosed],['mythwrought.material-workshop-retained-cold.v1',true,true,true,true,true,true,true,true,true,true,false,false,'ECONNREFUSED']);
  assert.deepEqual([cold.scope,cold.plot,cold.nativeSha256,cold.pairSha256,cold.manifestSha256,cold.priorFailedReport,cold.priorFailurePng,cold.workdaySha256,cold.ledgerSha256],[scope,plot,nativeSha256,pairSha256,r.manifestSha256,sha(read('report.json')),sha(read('failure.png')),r.saved.workdaySha256,r.saved.ledgerSha256]);
  assert.equal(clone.rawCustodySha256,cold.profileCloneReceiptSha256);assert.equal(clone.rawCustodySha256,'dff357614397513beff6aaaa3c4e4d339225ad49e9d8c3c75135805cd98c428a');assert.equal(clone.treeSha256,cold.profileTreeSha256);assert(clone.separateInodes&&clone.workday.latest.matches&&clone.workday.latest.idMatches&&clone.workday.latest.placementMatches);assert.equal(clone.workday.latest.sha256,r.saved.workdaySha256);assert.equal(clone.workday.latest.cycle,r.saved.cycle);assert.deepEqual(cold.documentHistory.rows.slice(0,3),clone.history.rows);assert.equal(cold.documentHistory.rows.length,4);assert(cold.documentHistory.rows[3].visitUs>clone.history.rows[2].visitUs&&cold.documentHistory.rows[3].url===cold.origin+'/?alpha-preview');assert.equal(cold.origin,r.custody.origin);
  assert.deepEqual(cold.beforeBanks,r.warmOwners);assert.deepEqual(cold.afterBanks,cold.beforeBanks);assert(cold.healthChecks.length>=3&&[...r.healthChecks,...cold.healthChecks].every(h=>h.lease&&h.state==='ready'&&h.firstHealth===100&&h.measured.health===100&&h.measured.authority==='canonical'));  const at = (p, step = 0) => p.map((v, i) => plot.origin[i] + v + (i === 1 ? 0 : step));
  const station = at(row.route.at(-1), .5), customer = at(row.publicCell);
  const fixtures = row.fixtures.map(f => ({ ...f, point: at(f.at) }));
  assert.deepEqual([witness.route, r.fixtures, witness.fixtures], [
    { route: row.route.map(p => at(p, .5)), publicCell: customer }, fixtures, fixtures]);
  for (const fixture of fixtures) assert.ok(blueprint.modules.some(m => m.cells.some(c =>
    c[3] === fixture.asset && c.slice(0, 3).join() === fixture.at.join())));
  const id = scope.site + ':' + row.key + ':' + occupation;
  assert.deepEqual([r.workerId, receipt.workerId, witness.workerId, witness.role, receipt.scope, receipt.origin,
    receipt.fixtures, receipt.settlement, witness.name, receipt.placementContractSha256, witness.placementContractSha256],
    [id, id, id, occupation, scope, plot.origin, fixtures, r.name, r.name, row.placementContractSha256, row.placementContractSha256]);
  function verifyWorker(w, returning = false) {
    assert.equal(w.id, id);
    assert.equal(w.registrationRevision, r.warm.serving.w.registrationRevision);
    assert.equal(w.placementRevision, r.warm.serving.w.placementRevision);
    assert.ok(w.actor.grounded && w.completedCycles > 0 && Math.abs(w.actor.position[1] - station[1]) <= .025);
    assert.equal(w.intent, returning ? row.intents.travel[1] : row.intents.rest[0]);
    if (!returning) assert.ok(Math.hypot(w.actor.position[0] - station[0], w.actor.position[2] - station[2]) <= .18);
  }
  for (const w of [r.warm.serving.w, ...r.trades.map(t => t.worker)]) verifyWorker(w);
  const after = cold.observation;
  if (after) assert.deepEqual([after.w, after.p, after.phase, after.tradeAvailable],
    [cold.observation.w, cold.observation.p, 'reopened', !after.from]);
  if (!after?.from) verifyWorker(cold.observation.w);
  else {
    // Match each observation to the closest point along the actual reverse
    // course. Segments are unit axis steps, so the projection is fractional.
    const route = witness.route.route.slice().reverse();
    const progress = ({ w, phase, tradeAvailable }) => {
      verifyWorker(w, true);
      assert.deepEqual([phase, tradeAvailable, w.restored, w.completedCycles],
        ['reopened', false, true, r.saved.cycle]);
      const [x, , z] = w.actor.position;
      let nearest = Infinity, distance;
      for (let i = 0; i < route.length - 1; i++) {
        const [a, , b] = route[i], dx = route[i + 1][0] - a, dz = route[i + 1][2] - b;
        const t = Math.max(0, Math.min(1, (x - a) * dx + (z - b) * dz));
        const error = Math.hypot(x - a - t * dx, z - b - t * dz);
        if (error < nearest) { nearest = error; distance = i + t; }
      }
      assert.ok(nearest <= .18);
      return distance;
    };
    assert.equal(after.w.actor.id, after.from.w.actor.id);
    assert.ok(after.ms > after.from.ms && progress(after) > progress(after.from) + .1);
  }
  for (const p of [r.warm.serving.p, cold.observation.p, ...(after?.from ? [after.from.p] : [])]) {
    assert.ok(p.onGround && !p.creative && p.seed === scope.seed && Math.abs(p.feet - customer[1]) <= .025);
    assert.deepEqual([Math.floor(p.x), Math.floor(p.z)], [customer[0], customer[2]]);
  }
  const walked = r.customerWalk.completed;
  assert.ok(!r.customerWalk.blocked && walked.length >= 2 && r.walkedIn === walked.length);
  assert.deepEqual(walked.map(c => c.point), witness.customerWalk);
  assert.deepEqual(walked.at(-1).point, at(row.publicCell, .5));
  assert.ok(walked.every(({ reached: p }) => p.onGround && !p.creative && p.seed === scope.seed));
  const bankHashes = Object.fromEntries(Object.entries(stage.staged).map(([k, v]) => [k, sha(v)]));
  assert.deepEqual(r.warmOwners, { receipt: { placementSha256: pins[0], pavedStageSha256: pins[1], plots: stage.plots },
    banks: bankHashes, road: stage.road.map(() => 71) });
  assert.deepEqual(r.warmOwners, r.coldOwners);

  const policy = deliveryStockForPolicy(stockPolicyRevision), recipe = policy.crafting;
  assert.deepEqual(r.supply, policy);
  const ledger = open('ledger.json'), state = JSON.parse(ledger.state), { terms } = state.merchantOffer;
  const entries = name => ledger.receipts.filter(x => x.request.source === 'civ:commerce:' + name).map(x => JSON.parse(x.outcome));
  assert.deepEqual([terms.merchantId, terms.placementVersion, terms.itemId, terms.stock, terms.stockCapacity,
    terms.stockPolicyRevision, terms.currencyRef], [canonicalId, sourceVersion, policy.itemId, 0, 8, stockPolicyRevision, 'adventure:coin']);
  const lots = entries('restock'), trades = entries('action');
  assert.deepEqual([lots, trades], [r.restock, r.trades.map(t => t.actual)]);
  assert.deepEqual(receipt.deliveries, lots);
  assert.deepEqual(trades.map(t => [t.merchantId, t.itemId, t.side, t.quantity, t.totalUnits]),
    [[canonicalId, policy.itemId, 'buy', 1, 120], [canonicalId, policy.itemId, 'sell', 1, 80]]);
  let prior = 0, produced = 0;
  for (const lot of lots) {
    const count = lot.cycle - prior;
    assert.ok(Number.isSafeInteger(count) && count > 0 && lot.cycle <= policy.foundingLots);
    assert.deepEqual(lot, { kind: 'adventure-merchant-restock', merchantId: canonicalId, itemId: policy.itemId,
      cycle: lot.cycle, quantity: count * recipe.outputs[0].quantity, recipeId: recipe.id,
      consumed: recipe.ingredients.map(i => ({ ...i, quantity: count * i.quantity })) });
    prior = lot.cycle;
    produced += lot.quantity;
  }
  assert.ok(produced > 0 && prior <= r.saved.cycle);
  const account = state.merchantAccount;
  assert.deepEqual(account, r.account);
  assert.deepEqual(r.trades.map(t => [t.side, t.units, t.merchantAccount.wallet,
    t.merchantAccount.funds, t.merchantAccount.stock]),
    [['buy', 120, 880, 1120, produced - 1], ['sell', 80, 960, 1040, produced]]);
  assert.deepEqual([account.wallet, account.funds, account.stock, account.lastSupplyCycle,
    r.trades[0].stock[policy.itemId], state.inventory.stock[policy.itemId] ?? 0], [960, 1040, produced, prior, 1, 0]);
  const saved = open('workday.json'), day = JSON.parse(saved.payload);
  const path = witness.route.route;
  assert.ok(routePosition(day.movement, path[0], [path.slice(1), path.slice(0, -1).reverse()]));
  assert.deepEqual([saved.checksum, day.id, day.placement, day.movement.completedCycles],
    [saveFingerprint(saved.payload), id, pins[0], r.saved.cycle]);
  assert.deepEqual([r.saved.ledgerSha256, r.saved.workdaySha256, r.saved.ownership],
    [sha(read('ledger.json')), sha(read('workday.json')), pins]);
  assert(cold.observation.w.restored&&cold.observation.w.completedCycles===r.saved.cycle&&cold.workerAfter.restored&&cold.workerAfter.id===id&&cold.workerAfter.actor.grounded&&cold.workerAfter.completedCycles===r.saved.cycle);assert.equal(r.failureState.worker.id,id);assert(r.failureState.worker.restored&&r.failureState.venue.tradeAvailable);assert.deepEqual([r.failureState.worker.registrationRevision,r.failureState.worker.placementRevision],[cold.observation.w.registrationRevision,cold.observation.w.placementRevision]);
  assert.ok(r.frontage.witness.ready && r.frontage.consecutive >= 4);
  for (const [file, digest] of Object.entries({ front: r.frontage.sha256, worker: r.workerSha256,
    'cold-worker': cold.strictInterior.imageSha256, quote: r.quoteSha256, trade: r.tradeSha256, 'settings-save': r.saveSha256 })) {
    const png = read(file + '.png');
    assert.equal(sha(png), digest);
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  }
  return { canonicalId, sourceVersion, scope, origin: plot.origin, worker: id, recipe: recipe.id, produced,
    reportSha256: receipt.reportSha256, pairSha256, manifestSha256: r.manifestSha256, admitted: false };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert(process.argv.length > 2, 'Pass one or more workshop evidence directories');
  for (const dir of process.argv.slice(2)) console.log(JSON.stringify(verifyMaterialWorkshop(dir)));
}

