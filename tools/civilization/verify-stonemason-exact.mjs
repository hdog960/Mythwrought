import {verifyGeneratedMaterialReleaseSource} from './verify-generated-material-release.mjs';
// Verify one installed workday from its files. Emits no admission or catalog entries.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { deliveryStockForPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { stonemasonForPlot } from '../../src/civilization/original-stonemasons.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { routePosition } from '../../src/civilization/workplace-citizen.mjs';
import { saveFingerprint } from '../../src/persistence.mjs';
import { checkKnownColdCustody } from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';
import { verifyStonemasonNative } from './stonemason-native-exact.mjs';
import { verifyCompanionPins } from './read-tracked-pool-receipt.mjs';

const sha = data => createHash('sha256').update(Buffer.isBuffer(data) || typeof data === 'string'
  ? data : JSON.stringify(data)).digest('hex');
const root = fileURLToPath(new URL('../../', import.meta.url));

export function verifyMaterialWorkshop(dir) {
  return verifyMaterialWorkshopPinned(name=>readFileSync(join(dir,name)),readFileSync(join(root,'nonblock-stage-assets.json')),name=>readFileSync(join(root,name)));
}
// Owner-reviewed historical proof may provide exact archived bytes, never an unpinned current manifest substitute.
export function verifyMaterialWorkshopPinned(read,baseManifestBytes,readSourceFile){
  assert(typeof read==='function'&&typeof readSourceFile==='function');
  const open=name=>JSON.parse(read(name));
  const receipt = open('job-ready-receipt.json');
  assert.ok(verifyCompanionPins(receipt, read));
  const r = open('report.json'), witness = open('witness.json'), manifest = open('private-manifest.json');
  const native = read('native.json'), pair = read('pair.json');
  const { scope, plot, nativeSha256, pairSha256 } = verifyStonemasonNative(native, pair);
  const { placement, paving } = JSON.parse(pair), pins = [sha(placement), sha(paving)];
  const { stage } = openVillagePlacementStage(paving, scope), row = stonemasonForPlot(plot);
  const { canonicalId, sourceVersion, occupation, stockPolicyRevision } = row;
  const source = read('original-source.json'), blueprint = JSON.parse(source);
  assert.equal(sha(source), sourceVersion);
  assert.deepEqual(gunzipSync(read('service.json.gz')), source);
  const exactTemperateMedium=canonicalId==='r3a:stonemason:temperate:medium:1'&&sourceVersion==='f800c04400e30dfa0dc05a8fd8a086a63d014767998d2e349e73a9f9292c28ad';
  assert.deepEqual([blueprint.id, blueprint.type, blueprint.biome, blueprint.size],
    [row.producerId ?? canonicalId, occupation, row.biome, exactTemperateMedium?'medium':'small']);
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
  assert.deepEqual([r.candidateOnly, r.admitted, r.installed, r.verified, r.jobReady, r.errors, r.settingsSave,
    r.originClosed], [true, false, true, true, true, [], 'World edits verified and saved', 'ECONNREFUSED']);
  const at = (p, step = 0) => p.map((v, i) => plot.origin[i] + v + (i === 1 ? 0 : step));
  const station = at(row.route.at(-1), .5), customer = at(row.publicCell);
  const fixtures = row.fixtures.map(f => ({ ...f, point: at(f.at) }));
  if(exactTemperateMedium){assert.equal(row.route.length,28);assert.deepEqual(row.fixtures.map(f=>[f.at,f.numericId,f.orientation,f.variant]),[[[6,2,5],15,0,'lower'],[[19,2,21],15,0,'lower']]);}
  assert.deepEqual([witness.route, r.fixtures, witness.fixtures], [
    { route: row.route.map(p => at(p, .5)), publicCell: customer }, fixtures, fixtures]);
  for (const fixture of fixtures) assert.ok(blueprint.modules.some(m => m.cells.some(c =>
    fixture.orientation===0 && fixture.variant==='lower' && ((exactTemperateMedium&&['6,2,5','19,2,21'].includes(fixture.at.join())&&fixture.numericId===15&&c[3]==='pack1:007'&&c[4]?.orientation==='north'&&Object.keys(c[4].state??{}).length===0)||(canonicalId==='r3a:stonemason:desert:small:1'&&sourceVersion==='2fe3af5f4d9e7f7e73a26f2070442ef52bc2ab2da0f2a756a5baafb190dab839'&&['6,2,7','15,2,21'].includes(fixture.at.join())&&fixture.numericId===15&&c[3]==='pack1:007'&&c[4]?.orientation==='north'&&Object.keys(c[4].state??{}).length===0)||(canonicalId==='r3a:stonemason:mountain:small:1'&&sourceVersion==='82c94e8920d79b3bc24f50179aa61350314539186454fb0f3849428a8b3d0679'&&['6,2,6','17,2,18'].includes(fixture.at.join())&&fixture.numericId===15&&c[3]==='pack1:007'&&c[4]?.orientation==='north'&&Object.keys(c[4].state??{}).length===0)||(canonicalId==='r3a:stonemason:snow:small:1'&&sourceVersion==='86cab3de4becfb1fedab41d0fcb37c8603ddfe82ad19f8df205f664135420fe6'&&fixture.numericId===15&&c[3]==='pack1:007'&&c[4]?.orientation==='north')||(canonicalId==='r3a:stonemason:temperate:small:1'&&sourceVersion==='343dca485c8474f251668ca7fdf676f8522c7538f0472073fb5807483ea29598'&&((fixture.at.join()==='3,2,7'&&fixture.numericId===15&&c[3]==='pack1:007')||(fixture.at.join()==='17,2,12'&&fixture.numericId===18&&c[3]==='pack1:010'))&&c.length===4)) && c.slice(0, 3).join() === fixture.at.join())));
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
  const after = r.cold.observation;
  if (after) assert.deepEqual([after.w, after.p, after.phase, after.tradeAvailable],
    [r.cold.restored, r.cold.customer, 'reopened', !after.from]);
  if (!after?.from) verifyWorker(r.cold.restored);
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
  for (const p of [r.warm.serving.p, r.cold.customer, ...(after?.from ? [after.from.p] : [])]) {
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
    terms.stockPolicyRevision, terms.currencyRef], [canonicalId, sourceVersion, policy.itemId, 0, policy.capacity, stockPolicyRevision, 'adventure:coin']);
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
  assert.deepEqual([r.cold.exactLedger, r.cold.exactWorkday, r.cold.fromServiceWorker, r.cold.restored.restored,
    r.cold.glError, r.cold.contextLost], [true, true, true, true, 0, false]);
  assert.ok(r.cold.startedMs > r.warm.closedMs && r.cold.restored.completedCycles >= r.saved.cycle);
  checkKnownColdCustody(r.custody, open('cold-audit.json'));
  assert.ok(r.frontage.witness.ready && r.frontage.consecutive >= 4);
  for (const [file, digest] of Object.entries({ front: r.frontage.sha256, worker: r.workerSha256,
    'cold-worker': r.coldWorkerSha256, quote: r.quoteSha256, trade: r.tradeSha256, 'settings-save': r.saveSha256 })) {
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

