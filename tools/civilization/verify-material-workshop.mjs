import{validateNaturalMaterialWorkday}from'../../tests/helpers/civ-material-natural-closed-workday.mjs';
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
  return verifyMaterialWorkshopPinned(name=>readFileSync(join(dir,name)),readFileSync(join(root,'nonblock-stage-assets.json')),name=>readFileSync(join(root,name)));
}
// Owner-reviewed historical proof may provide exact archived bytes, never an unpinned current manifest substitute.
export function verifyMaterialWorkshopPinned(read,baseManifestBytes,readSourceFile){
  assert(typeof read==='function'&&typeof readSourceFile==='function');
  const open=name=>JSON.parse(read(name));
  const receipt = open('job-ready-receipt.json'),supplemented=receipt.schema==='mythwrought.material-workshop-supplemented-one-site.v1';const supplement=supplemented?open('cold-supplement-report.json'):null;
  assert.ok(verifyCompanionPins(receipt, read));
  const r = open('report.json'), witness = open('witness.json'), manifest = open('private-manifest.json');
  const native = read('native.json'), pair = read('pair.json');
  const mountainSupplement=supplemented&&r.plot.canonicalId==='r3a:carpenter:mountain:large:1'&&r.plot.sourceVersion==='28d3797cdf4545981cd815dde2583183a7d8b6ec443c033940ba657a24652d9b'&&sha(read('report.json'))==='350b64cfcf07e1b5ec38f98993640dd0fa9c1255f3ee1c3f24b8886e5637ec41';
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
  assert.deepEqual([r.candidateOnly, r.admitted, r.installed, r.verified, supplemented?(r.jobReady??false):r.jobReady, r.errors, r.settingsSave,
    r.originClosed], [true, false, true, !supplemented, !supplemented, [], 'World edits verified and saved', 'ECONNREFUSED']);
  if(supplemented){assert(r.failure?.includes('Actor not naturally posted')&&(mountainSupplement||(r.plot.canonicalId==='r3a:carpenter:enchanted-forest:medium:1'&&r.plot.sourceVersion==='40ff724a5636f1b6aa5d192776634124adaa96172b64c1c300c9246341e90397')));assert(supplement.schema==='mythwrought.material-cold-actor-exterior-supplement.v1'&&(mountainSupplement?(!supplement.ready&&sha(read('cold-supplement-report.json'))==='c8159fd6ad1932c4571d602c5d4f65c78127e14399a8f3bba5ad6dbcc455e583'&&supplement.failure.includes('[Object: null prototype]')):supplement.ready)&&!supplement.authority&&!supplement.admitted&&supplement.visualOnly&&!supplement.workdayReplayed&&!supplement.saveInvoked&&!supplement.tradeInvoked&&!supplement.placementInvoked);assert.deepEqual([receipt.coldSupplementSha256,supplement.originalReportSha256,supplement.source,supplement.version,supplement.scope,supplement.plot,supplement.manifestSha256,supplement.nativeSha256,supplement.pairSha256],[sha(read('cold-supplement-report.json')),sha(read('report.json')),canonicalId,sourceVersion,scope,plot,r.manifestSha256,nativeSha256,pairSha256]);assert.deepEqual([supplement.beforeOwners,supplement.afterOwners],[r.coldOwners,r.coldOwners]);assert((mountainSupplement?!supplement.originalProfileUnchanged:supplement.originalProfileUnchanged)&&supplement.fromServiceWorker&&supplement.workdayIdentityAndNaturalProgressionVerified&&supplement.exactLedger&&supplement.exactWorkday&&supplement.offlineRecoveryVerified&&!supplement.errors.length&&supplement.naturalPostedGate.residentFrames.length>=4);}
  const coldWorker=supplemented?supplement.supplementActorObservation:r.cold.restored,coldCustomer=supplemented?supplement.coldCustomer:r.cold.customer;
  const at = (p, step = 0) => p.map((v, i) => plot.origin[i] + v + (i === 1 ? 0 : step));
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
  const after = supplemented?null:r.cold.observation;
  if (after) assert.deepEqual([after.w, after.p, after.phase, after.tradeAvailable],
    [r.cold.restored, r.cold.customer, 'reopened', !after.from]);
  if (!after?.from) verifyWorker(coldWorker);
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
  for (const p of [r.warm.serving.p, coldCustomer, ...(after?.from ? [after.from.p] : [])]) {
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
  if(!supplemented){
    assert.deepEqual([r.cold.exactLedger, r.cold.exactWorkday, r.cold.fromServiceWorker, r.cold.restored.restored,r.cold.glError, r.cold.contextLost],[true,true,true,true,0,false]);assert.ok(r.cold.startedMs>r.warm.closedMs&&coldWorker.completedCycles>=r.saved.cycle);checkKnownColdCustody(r.custody,open('cold-audit.json'));
  }else{
    const audit=open('cold-audit.json'),profile=open('closed-profile-proof.json'),live=open('cold-supplement-live-receipt.json'),originalLive=open('root-live-receipt.json');assert(audit.schema==='mythwrought.independent-failed-run-closed-profile-audit.v1'&&audit.originalColdCloseWasNotRecorded&&audit.stoppedOriginObserved&&audit.originalReportSha256===sha(read('report.json'))&&(mountainSupplement?audit.originalGoSha256===originalLive.originalGoSha256:audit.originalLiveReceiptSha256===sha(read('root-live-receipt.json'))));assert(originalLive.exitCode===1&&originalLive.pinsUnchanged&&((mountainSupplement&&live.exitCode===1)||(!mountainSupplement&&live.exitCode===0))&&live.pinsUnchanged&&live.visualOnly&&!live.publicationAuthorized);assert(profile.originalUnchanged&&profile.profileCopyFresh&&profile.coldAuditSha256===sha(read('cold-audit.json'))&&profile.originalReportSha256===sha(read('report.json'))&&(mountainSupplement?supplement.profileProofSha256===profile.rawProfileProofSha256:supplement.profileProofSha256===sha(read('closed-profile-proof.json'))));if(mountainSupplement){
      const closure=open('independent-post-close-readback-v3.json'),technical=open('ROOT-post-close-technical-v3.json');assert.equal(sha(read('ROOT-post-close-technical-v3.json')),'9e215485004c6c74bc03e465a971753bfd83c295f08a91d7ae7502f6590590e4');assert.equal(sha(read('independent-post-close-readback-v3.json')),'93c92b305141967357c456ae958c5e9da0fc607158a6e6565a30e32a5396cecd');assert(closure.readyForIndependentTypedReview&&closure.rawReportStillHeld&&closure.rawContinuationExitCode===1&&closure.originalProfileUnchangedVerified&&closure.originStoppedAfterVerified&&closure.newSessionVerified&&closure.exactColdNavigationVerified&&closure.sameHardwareRendererVerified&&closure.actualOwnerBanksEqual&&closure.ledgerEqualityActuallyAssertedBeforeAfterInRaw);assert.deepEqual([closure.originalHeldReportSha256,closure.rawContinuationReportSha256,closure.rawContinuationExitReceiptSha256],[sha(read('report.json')),sha(read('cold-supplement-report.json')),sha(read('cold-supplement-live-receipt.json'))]);assert.deepEqual([technical.schema,technical.signer,technical.decision,technical.authority,technical.publicationAuthorized,technical.source,technical.version,technical.site],['mythwrought.root-material-post-close-continuation-technical-review.v1','Root','PASS',false,false,canonicalId,sourceVersion,scope.site]);assert(technical.rawContinuationExitCode===1&&technical.rawOriginalAndContinuationReportsStillHeld&&technical.noSyntheticSuccess&&technical.actualClosedOriginAndHistory&&technical.actualStockRoleAndColdImageVerified&&technical.actualOriginalProfileUnchanged&&!technical.warmPaidReplay&&!technical.saveReplay);assert.deepEqual([technical.rawOriginalReportSha256,technical.rawContinuationReportSha256,technical.rawContinuationExitReceiptSha256,technical.rawOriginalHeldReceiptSha256,technical.postCloseReadbackSha256,technical.safeProfileProofSha256],[sha(read('report.json')),sha(read('cold-supplement-report.json')),sha(read('cold-supplement-live-receipt.json')),sha(read('root-live-receipt.json')),sha(read('independent-post-close-readback-v3.json')),sha(read('closed-profile-proof.json'))]);
      assert.equal(sha(read('root-live-receipt.json')),'7d6ed3464668dff8cce331311d07b86782d95da7f519c6a44a1eaa5a228a7741');assert.deepEqual([originalLive.signer,originalLive.decision,originalLive.rootObservedExit,originalLive.catalogCredit,originalLive.reportSha256,originalLive.originalGoSha256],['Root','HELD',true,false,sha(read('report.json')),'b2e52dbe84d3c892efee5f7f9377d0e72e5cd0452b8ef5efb1144d5c9f7a82bf']);
      assert.equal(sha(read('original-held-cold-worker-strict-interior.json')),'78dff14910a57585965cd1f9a9efae16b095424fab7f456b82ea7d4c43f015d2');const refused=open('original-held-cold-worker-strict-interior.json').capture;assert(!refused.ready&&refused.samples.length===1328&&refused.samples.every(x=>!x.ready&&x.reason==='Actor not naturally posted'));
      assert.deepEqual([profile.schema,profile.authority,profile.rawProfileProofSha256,profile.inventorySha256,profile.files,profile.bytes,profile.priorHistorySha256],['mythwrought.material-cold-continuation-safe-profile-proof.v1',false,'b0231baed5e009e01c2b257fd2355c6926103579fa27b91be1b68dacf73f6206','5dc79c0ebf5dbf0f886bf836efe950a1271cc1a7fe9b1f33ba92a6b454d2544d',2484,64465662,audit.documentHistory.sha256]);assert.deepEqual(profile.priorSessionPins,audit.sessions.map(x=>x.sha256));
      assert(!('originalProfile'in profile)&&!('cloneProfile'in profile)&&!('inventory'in profile)&&live.goSha256==='e44fa2e56590d819442ba6a8e62f0114951a9ff504b68d4b4fdce8620f586c35'&&live.reportSha256===sha(read('cold-supplement-report.json')));
      assert(supplement.originStoppedBefore&&closure.originStoppedAfterVerified&&supplement.fromServiceWorker&&typeof supplement.navigatorOnlineObserved==='boolean'&&supplement.cachedBodySha256===manifest.assets['./']);const nav=supplement.continuationNavigation,url=r.custody.origin+'/?alpha-preview';assert(nav.contextOfflineSetAfterCDP&&nav.cdpOfflineSet&&nav.closedMs>nav.navigationMs);assert.deepEqual(nav.requests.map(x=>[x.method,x.url]),[['GET',url]]);assert.deepEqual(nav.responses.map(x=>[x.status,x.url,x.serviceWorker]),[[200,url,true]]);assert.deepEqual(nav.visits.map(x=>x.url),[url]);assert.equal(nav.requests[0].requestId,nav.responses[0].requestId);const history=closure.history;assert.equal(history.rows.length,4);assert.deepEqual(history.rows.slice(0,3),audit.documentHistory.rows);const visit=history.rows[3];assert(visit.id===4&&visit.url===url&&visit.core===1&&visit.visitUs>=nav.navigationMs*1000&&visit.visitUs<(nav.closedMs+1)*1000);assert(closure.sessions.some(x=>x.visits.length===1&&x.visits[0]===url&&!audit.sessions.some(y=>y.sha256===x.sha256)));
      const adapter=r.nativeRenderer[0];assert(r.nativeRenderer.length===3&&supplement.nativeRenderer.length===2);for(const x of [...r.nativeRenderer,...supplement.nativeRenderer])assert(x.hardwareCandidate&&!x.contextLost&&x.webgl2&&x.debugExtension&&x.renderer===adapter.renderer&&x.vendor===adapter.vendor&&/D3D11|Direct3D11/i.test(x.renderer)&&!/swiftshader|llvmpipe|software|warp\b/i.test(x.renderer));
      const route=witness.route.route,old=read('workday.json').toString(),initial=read('initial-natural-workday.json').toString(),final=read('final-natural-workday.json').toString(),identity={workerId:r.workerId,placement:r.expected[0],route,minCycle:r.saved.cycle,maxCycle:r.failureState.worker.completedCycles};assert.deepEqual(validateNaturalMaterialWorkday(initial,old,identity),supplement.initialWorkday);assert.deepEqual(validateNaturalMaterialWorkday(final,old,{...identity,minCycle:supplement.initialWorkday.completedCycles,maxCycle:Number.MAX_SAFE_INTEGER}),supplement.finalWorkday);assert.deepEqual([sha(initial),sha(final),initial===old],[supplement.initialWorkdaySha256,supplement.finalWorkdaySha256,supplement.initialWorkdayExactSavedBytes]);
    }const [warm,cold]=r.custody.launches;assert(warm.closedMs&&cold.startedMs>warm.closedMs&&!cold.closedMs&&cold.responses.length===1&&cold.responses[0].serviceWorker&&cold.responses[0].status===200);assert.deepEqual(audit.documentHistory.rows.map(x=>x.url),[r.custody.origin+'/preboot',r.custody.origin+'/?alpha-preview',r.custody.origin+'/?alpha-preview']);assert(supplement.originalSavedLedgerSha256===r.saved.ledgerSha256&&supplement.originalSavedWorkdaySha256===r.saved.workdaySha256&&coldWorker.restored&&coldWorker.completedCycles>=r.saved.cycle);assert(supplement.initialWorkday.naturalMovementOnly&&supplement.finalWorkday.naturalMovementOnly&&supplement.finalWorkday.completedCycles>=supplement.initialWorkday.completedCycles);const cw=open('cold-worker-strict-interior.json'),cap=cw.capture;assert.deepEqual([sha(read('cold-worker-strict-interior.json')),sha(read('cold-worker.png')),cap.imageSha256],[supplement.coldWorkerWitnessSha256,supplement.coldWorkerSha256,supplement.coldWorkerSha256]);assert(cap.ready&&cap.normalStockOnly&&cw.rayProof.left.length&&cw.rayProof.right.length&&cap.actorBracket?.actualDrawProved&&!cap.actorBracket.opticalPending&&cap.actorBracket.samples.length===6&&cap.actorOptical?.clear&&cap.actorOptical.actualTargets.length===6&&cap.actorOptical.actualTargets.every(p=>p.left.length&&p.right.length));for(const [prefix,digest]of [['',r.sourceVisualReportSha256],['cold-',supplement.coldSourceVisualReportSha256]]){const name=prefix+'source-visual-report.json',vis=open(name);assert.equal(sha(read(name)),digest);assert.deepEqual([vis.sourceVersion,vis.pairSha256],[sourceVersion,pairSha256]);assert(vis.visualUnion.ok&&!vis.visualUnion.uncovered.length&&vis.visualUnion.views.length===2&&vis.visualUnion.captured.length===2);for(const v of vis.visualUnion.captured){assert(v.ready&&!v.faults.length);assert.equal(sha(read(prefix+v.imageName)),v.imageSha256);}}
  }  assert.ok(r.frontage.witness.ready && r.frontage.consecutive >= 4);
  for (const [file, digest] of Object.entries({ front: r.frontage.sha256, worker: r.workerSha256,
    'cold-worker': supplemented?supplement.coldWorkerSha256:r.coldWorkerSha256, quote: r.quoteSha256, trade: r.tradeSha256, 'settings-save': r.saveSha256 })) {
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



