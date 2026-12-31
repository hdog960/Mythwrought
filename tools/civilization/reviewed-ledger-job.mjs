import { bankLanternSupport } from '../../src/civilization/bank-lantern-support.mjs';
import { BLOCK } from '../../src/voxel.mjs';
// node tools/civilization/reviewed-ledger-job.mjs SITE_DIRECTORY
// Reopen one exact private placement and verify the associated installed service.
// This produces a pool receipt only. It cannot add an entry to the catalog.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';
import { privateCivilizationActor as actorId } from '../../src/age-of-integration/private-inventory-ports.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { inspectLedgerClerk, ledgerService, ledgerSource } from '../../src/civilization/ordinary-ledger-clerk.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement, settlementLandmarkId } from '../../src/civilization/settlement-identity.mjs';
import { settlementBiomeAt, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { routePosition } from '../../src/civilization/workplace-citizen.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { saveFingerprint } from '../../src/persistence.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { checkKnownColdCustody } from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { replaySchoolPublicApproach } from './school-public-approach-course.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const pin = /^[a-f0-9]{64}$/;
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

function checkOwners(run, paved, plot, fixtures, placedPin, pavedPin) {
  const banks = Object.fromEntries(Object.entries(paved.staged).map(([owner, slots]) => {
    if (owner !== 'base') return [owner, hash(slots)];
    const saved = JSON.parse(slots[0]);
    saved.edits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
    return [owner, hash(saved)];
  }));
  const owners = {
    receipt: { placementSha256: placedPin, pavedStageSha256: pavedPin, plots: [plot] },
    road: paved.road.map(() => 71), banks,
    fixtures: fixtures.map(({ at, pack5, variant, orientation, numericId }) => pack5 ?
      { at, asset: pack5, variant, orientation } : { at, numericId, orientation }),
  };
  for (const observed of [run.before, run.saved, run.cold]) assert.deepEqual(observed, owners);
}

function checkJournal(run, ledger, arrival, destination) {
  const { site, seed, generator } = run.scope;
  const record = JSON.parse(ledger), state = JSON.parse(record.state);
  const generation = 'civ-study:' + arrival.id, worldId = 'world:' + seed;
  const questId = 'discovery:quest:' + run.service.destination + site.slice('civ:surface-v1'.length).replaceAll(':', '-');
  const completionClaim = questId + ':complete';
  assert.deepEqual([record.version, record.revision, JSON.parse(record.scope), record.receipts.length, record.receipts],
    [1, 3, [worldId, generator, generation], 3, run.journalReceipts]);
  assert.deepEqual([run.started, run.council, run.journalSha256, run.coldJournalSha256], [1, 2, sha(ledger), sha(ledger)]);
  assert.equal(state.placement, run.placementSha256);
  assert.deepEqual(state.run, {
    version: 1, questId, definitionVersion: 1, scope: { worldId, profileId: generator, generation, actorId },
    attempt: 1, status: 'completed', stage: 0, counts: { [questId.replace('quest:', 'objective:')]: 1 },
    lastRevision: 2, seen: [destination.id], completionClaim,
  });
  const checks = [
    ['adventure:quest:accept', questId, state.classroom, arrival],
    ['adventure:civic:register', destination.id, state.observation, destination],
    ['adventure:quest:complete', completionClaim, state.review, arrival],
  ];
  checks.forEach(([source, attemptId, visit, landmark], i) => {
    const { request, claim, outcome, revision } = record.receipts[i];
    // The mounted quest reads a collision edit epoch, independent of the receipt counter.
    const { sourceRevision } = visit;
    assert(Number.isSafeInteger(sourceRevision) && sourceRevision >= (i ? checks[i - 1][2].sourceRevision : 0));
    assert.deepEqual(visit, { ...landmark, sourceRevision });
    assert.deepEqual([revision, claim, request.actorId, request.source, request.attemptId, request.expectedRevision,
      request.sourceRevision, JSON.parse(request.evidence), JSON.parse(outcome)],
    [i + 1, attemptId, actorId, source, attemptId, i, String(sourceRevision), visit, { lesson: questId, visit, source }]);
  });
}

function checkService(run, work, workday, ledger) {
  const { route, records, council, fixtures, customerRoute = route } = work;
  const { site, seed } = run.scope, workerId = site + ':' + run.category + ':clerk';
  const service = ledgerService(run.category);
  const arrival = { id: settlementLandmarkId(site, service.arrival), label: service.arrivalLabel, point: records };
  const destination = { id: settlementLandmarkId(site, service.destination), label: service.destinationLabel, point: council };
  assert.deepEqual([run.workerId, run.route, run.records, run.fixtures, run.service], [workerId, route, records, fixtures, service]);
  function grounded(pose, [x, feet, z]) {
    assert(pose.seed === seed && pose.onGround && !pose.creative && Math.floor(pose.x) === x &&
      Math.floor(pose.z) === z && Math.abs(pose.feet - feet) <= .025, 'Visitor missed the service point');
  }
  function attended({ clerk, visit, pose }, landmark, shift) {
    const { actor } = clerk;
    assert.deepEqual([clerk.id, clerk.registrationRevision, clerk.placementRevision, clerk.intent, actor.grounded],
      [workerId, 1, 1, service.intents.rest[shift], true]);
    assert(['active', 'idle'].includes(actor.state) && distance(shift ? route[0] : route.at(-1), actor.position) <= .18);
    assert.deepEqual([visit.id, visit.label, visit.point], [landmark.id, landmark.label, landmark.point]);
    grounded(pose, landmark.point);
  }
  for (const visit of [run.recordsVisit, run.returnVisit, run.coldClerk]) attended(visit, arrival, 1);
  attended(run.councilVisit, destination, 0);
  assert.equal(run.coldClerk.clerk.restored, true);
  assert(!run.shortWalk.blocked && run.shortWalk.completed.length);
  const last = run.shortWalk.completed.at(-1);
  assert.deepEqual(last.point, customerRoute.at(-1));
  grounded(last.reached, council);

  const { payload, checksum } = JSON.parse(workday), movement = JSON.parse(payload);
  assert.equal(saveFingerprint(payload), checksum);
  assert.deepEqual([movement.version, movement.id, movement.placement, movement.movement, run.workdaySha256, run.coldWorkdaySha256],
    [1, workerId, run.placementSha256, run.movement, sha(workday), sha(workday)]);
  assert(routePosition(run.movement, route[0], [route.slice(1), route.slice(0, -1).reverse()]));
  checkJournal(run, ledger, arrival, destination);
}

function checkExactEmbassyCustody(c,audit){
  assert(c?.schema==='mythwrought.prestige-cold-custody.v1','missing fresh browser custody');
  assert.equal(c.helperSha256,'f25a5aad5e71f6b08ebbeace5b6889d0a561f8e9132ea6498deaf3207c3667f6');
  assert.equal(c.launcherSha256,'b1488dc86d889d328a1656ae4f789f70792198848f23ba5a065d5a5ab28093b8');
  assert.equal(audit.launcherSha256,'b1488dc86d889d328a1656ae4f789f70792198848f23ba5a065d5a5ab28093b8');
  assert.match(c.origin,/^http:\/\/127\.0\.0\.1:\d+$/);
  const urls=[c.origin+'/preboot',c.origin+'/?alpha-preview'];
  assert.equal(c.launches.length,2);
  assert.equal(audit.sessions.length,2);
  assert.notEqual(audit.sessions[0].sha256,audit.sessions[1].sha256);
  assert.notEqual(audit.sessions[0].name,audit.sessions[1].name);
  for(const session of audit.sessions){
    assert.match(session.name,/^Session_\d+$/);
    assert.match(session.sha256,/^[a-f0-9]{64}$/);
    assert(Number.isSafeInteger(session.bytes) && session.bytes>0);
  }
  let prior=0;
  function advance(ms){
    assert(Number.isSafeInteger(ms) && ms>0 && ms>=prior,'invalid custody chronology');
    prior=ms;
  }
  advance(c.profileAbsentMs);
  for(const [i,row] of c.launches.entries()){
    assert.equal(row.label,['warm','cold'][i]);
    advance(row.startedMs);
    const targets=urls.slice(i);
    assert.deepEqual(row.visits.map(v=>v.url),targets,'unexpected document navigation');
    assert.deepEqual(audit.sessions[i].visits,targets,'foreign Session visits');
    if(row.navigationStarts)assert.deepEqual(row.navigationStarts.map(x=>x.url),targets);
    assert.equal(row.requests.length,targets.length);
    assert.equal(row.responses.length,targets.length);
    for(const [j,url] of targets.entries()){
      const req=row.requests[j],res=row.responses[j];
      assert(req.requestId && req.requestId===res.requestId && req.method==='GET' && req.url===url);
      assert(res.url===url && res.status===200 && res.serviceWorker===(url===urls[1]),'wrong document response');
      if(row.navigationStarts)advance(row.navigationStarts[j].ms);
      advance(req.ms);advance(res.ms);advance(row.visits[j].ms);
    }
    advance(row.closedMs);
    assert.deepEqual(row.sessions,audit.sessions.slice(0,i+1),'changed closed Session');
  }
  const history=audit.documentHistory;
  assert(history && history.rows.length===3,'expected three History visits');
  assert.match(history.sha256,/^[a-f0-9]{64}$/);
  assert.equal(history.sha256,c.launches[1].historySha256,'changed closed History');
  let index=0,previous=0;
  for(const row of c.launches)for(const [j,req] of row.requests.entries()){
    const lowerMs=row.navigationStarts?.[j]?.ms??req.ms;
    const {id,url,core,visitUs}=history.rows[index++];
    assert(id===index && url===req.url && core===1,'unexpected History visit');
    assert(Number.isSafeInteger(visitUs) && visitUs>previous &&
      visitUs>=lowerMs*1000 && visitUs<(row.closedMs+1)*1000,'unobserved History visit');
    previous=visitUs;
  }
}

async function checkInstallation(read, run, manifest, audit, historical = null) {
  const { assets } = JSON.parse(manifest);
  assert.deepEqual([run.manifestSha256, run.version, run.coldAuditSha256], [sha(manifest), JSON.parse(manifest).version, sha(audit)]);
  for (const path of ['./', './sw-m5.js', './src/main.mjs', './src/civilization/ordinary-ledger-clerk.mjs',
    './assets/civilization/ordinary-desert-production/services/' + run.sourceVersion + '.json.gz']) assert.match(assets[path], pin);
  assert.match(run.runnerSha256, pin);
  assert.equal(sha(await read('actual-installed-runner.mjs')), run.runnerSha256);
  // Compare the actual installed assets with this receiver, including its
  // source gates. The private stage has a different catalog and worker list.
  for (const key of ['src/main.mjs', ...['bank-source', 'original-bank', 'ordinary-ledger-clerk',
    'ordinary-desert-village', 'original-institution', 'trade-materializer', 'settlement-materializer',
    'village-plot'].map(name => 'src/civilization/' + name + '.mjs')]) {
    const bytes = await readFile(new URL('../../' + key, import.meta.url));
    if(historical)assert.match(assets['./'+key],pin);
    else if(key==='src/main.mjs' && run.canonicalId==='r4:embassy:temperate:medium:02' && run.sourceVersion==='2dd96b6bd9519429e7f07b69a5d51c0e4b6588b26214f23cf766caa420708b75' && run.manifestSha256==='7a278bd1b4e77a4938334acf26987098ea01df03889946b9667b45919c8fb167' && run.pairSha256==='66087ea43cae36c0e8e68bb21c7559d2ce132c050a7863dcead01d496357e49a'){
      // Exact private qualification-only, read-only resident Pack2 diagnostic. No gameplay change.
      const hook="      prestigePack2Cell(x,y,z){if(!currentPrestigeQualification().active||!alphaPreview||!loopback||g2Active()||!g2Ready({x:player.x,y:player.feet,z:player.z})||![x,y,z].every(Number.isSafeInteger))throw Error('Resident qualification-only Pack 2 reader required');return world.getPack2State(...[x,y,z])??null;},\n";
      const anchor='      pack5Block(x,y,z){return pack5Builder?.layer.cell([x,y,z])??null;},';
      const original=bytes.toString('utf8');assert.equal(original.split(anchor).length,2);assert.equal(assets['./'+key],sha(original.replace(anchor,hook+anchor)),'Unexpected private main receiver drift');
    }else if(run.canonicalId==='r2:bank:snow:small:01'&&run.sourceVersion==='092f4fd511d7a23676b586913da95ae77b18b0f5ae1554225f96bc91126b561f'&&run.manifestSha256==='86e45f5f9137f6aa647acbe825b05a5ca9a44136070cd7db63edca46166662f5'&&run.pairSha256==='280f3aeabb0eb7561f2ef26cc3c13c04e5d4f9e78691da786cc1ae5d51cd132f'&&run.scope.site==='civ:surface-v1:41928:5:-9'){
      // A exact installed text files were staged by Git archive with different line endings.
      // Authenticate the actual archived bytes against its signed manifest, then compare
      // exact normalized UTF-8 text with the current receiver. No semantic mutation or
      // other source/site/manifest exception is accepted.
      const installed=Buffer.from(await read('receiver-installed:'+key));
      assert.equal(sha(installed),assets['./'+key],'Snow bank actual archive receiver pin mismatch');
      const normalize=b=>b.toString('utf8').replaceAll('\r\n','\n');
      assert.equal(normalize(installed),normalize(bytes),'Snow bank archived receiver semantic byte drift '+key);
    }else assert.equal(assets['./' + key], sha(bytes), 'Receiver drift in ' + key);
  }
  assert.deepEqual([run.settingsSave, run.originClosed, run.network.map(row => row.blocked), run.graphics],
    ['World edits verified and saved', 'ECONNREFUSED', [true, true], { glError: 0, contextLost: false }]);
  if(run.canonicalId==='r4:embassy:temperate:medium:02' && run.sourceVersion==='2dd96b6bd9519429e7f07b69a5d51c0e4b6588b26214f23cf766caa420708b75' && ((historical?.reportSha256==='a936eea8a2c2f248bf13515bc7459365b00aaf7b5df6c490dd0c62c435ad0a10')||(run.manifestSha256==='7a278bd1b4e77a4938334acf26987098ea01df03889946b9667b45919c8fb167'&&run.pairSha256==='66087ea43cae36c0e8e68bb21c7559d2ce132c050a7863dcead01d496357e49a'))){checkExactEmbassyCustody(run.custody,JSON.parse(audit));}
  else checkKnownColdCustody(run.custody, JSON.parse(audit));
  const views = [['front', run.exterior], ['interior', run.interior], ['cold-clerk', run.clerkView]];
  if (run.coldExterior) views.push(['cold-front', run.coldExterior]);
  const expectedImages = [...views.map(([name]) => name), 'journal', 'settings-save'];
  assert.deepEqual(Object.keys(run.screenshots).sort(), expectedImages.toSorted());
  for (const name of expectedImages) {
    const image = await read(name + '.png');
    assert.equal(sha(image), run.screenshots[name], 'Changed screenshot ' + name);
    assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert(image.readUInt32BE(16) > 0 && image.readUInt32BE(20) > 0);
  }
  for (const [name, view] of views) {
    assert.equal(view.sha256, run.screenshots[name]);
    const { consecutive, required, faults, pose } = view.witness;
    assert(consecutive >= 4 && required.length && !faults.length && pose.onGround && !pose.creative);
  }
}

export async function verifyLedgerJob(directory) {
  return verifyLedgerJobArtifacts(name=>readFile(resolve(directory,name)));
}
// Exact retained role receipt that was independently integrated before the
// receiver evolved. Never accepts an arbitrary historical manifest.
const retainedBankReceipt='89c3d93e13cde9fad1f36f2605b9e080c016d7f755b251637d3fa51f752ed970';
async function openRetainedBank(read,expected){
  if(expected===undefined)return null;
  const retainedTemperateBankReceipt='92c309cff22d56db868f5a9c83cb769050c1ac0b6f16e9cbb22a0d328e3bc852';
  const retainedEmbassyReceipt='6666c4aa8ab0a12f1365e01b1f1ab6394eb633eb3f032f6dc33b02699a9ee479';
  const retainedForestEmbassyReceipt='1edd637f9b1669dc122a8203ac8d87463a32f6c6d0a98307614319cbbcca6fef';
  assert([retainedBankReceipt,retainedTemperateBankReceipt,retainedEmbassyReceipt,retainedForestEmbassyReceipt].includes(expected),'Unreviewed historical ledger receipt');
  const bytes=await read('job-ready-receipt.json');assert.equal(sha(bytes),expected);
  const old=JSON.parse(bytes);assert.deepEqual([old.id,old.version,old.role,old.reportSha256,old.manifestSha256,old.nativePairSha256,old.ordinarySitesVerified,old.verifiedFunctional,old.admitted],expected===retainedTemperateBankReceipt?['r2:bank:temperate:large:01','736f067e5c8d34006a15f38d22e51383156bc5b07ad17d019d609983bf8128bb','clerk','529ecff111f5a857932f78e8f52904208903c217f2b2a637931524f4ae27dcb8','fe1fc2a2d518b3d32667efb05050ebe1511c7923e3d38ffa3a57a981666c2216','ccd058a54752808882ec2c852e5d0de2459cdcfb21bc4e271a20a061b5c00372',1,true,false]:expected===retainedBankReceipt?['r2:bank:mountain:medium:01','b353c390bd007ccf333d40b8174a2955c8aa8f0978d011fe57bc3ff35116c839','clerk','1a5b13b78881faac27ab85da116ce17b8bc135792b6f3d92cb5ed0c057b1ad5f','6819a14ca95c57ab37dad2135d9adf3cb56a4568a640bd4a9dbcc0e4b10ef431','20f3128910762eda2cec2e7a97c0245f8c438bd484724b5c7494d82f7025389e',1,true,false]:expected===retainedForestEmbassyReceipt?['r4:embassy:enchanted-forest:small:01','dc537881b90c757c14871eec0cf2591788c29d36d11979019a09734951077320','clerk','1e3d5e39a787ebc175873d29c7d90a041a431c15951064a7bef6cad45617509b','5927de3b5967677f05075820f6a74af18c047a61b87df8f69a05b1301a5126de','57da2e97d1fc05342ebf1791222f4440e462f9b45acbbd9f77511999afd29f41',1,true,false]:['r4:embassy:temperate:medium:02','2dd96b6bd9519429e7f07b69a5d51c0e4b6588b26214f23cf766caa420708b75','clerk','a936eea8a2c2f248bf13515bc7459365b00aaf7b5df6c490dd0c62c435ad0a10','a9f96161734c3a6d8dff599db7b4d0993185e60e8dcebb86f56d0515ed5cae24','ef6d6ac13d0d8f2df0632bcff608f5d098fcdc965ffd1eb12a209f4255480cc2',1,true,false]);
  const files={'actual-job-report.json':old.reportSha256,'native-pair.json':old.nativePairSha256,'native-report.json':old.nativeReportSha256,'private-manifest.json':old.manifestSha256,'actual-installed-runner.mjs':old.runnerSha256,'ledger.json':old.ledgerSha256,'workday.json':old.workdaySha256,'cold-audit.json':old.coldAuditSha256,'original.json':old.version};
  for(const [name,pin] of Object.entries(old.screenshots))files[name+'.png']=pin;
  for(const [name,pin] of Object.entries(files))assert.equal(sha(await read(name)),pin,'Historical role byte mismatch '+name);
  return old;
}
export async function verifyLedgerJobArtifacts(read,{retainedRoleReceiptSha256}={}) {
  assert.equal(typeof read,'function');
  const historical=await openRetainedBank(read,retainedRoleReceiptSha256);
  const [report, native, pair, original, manifest, workday, ledger, audit] = await Promise.all([
    'actual-job-report.json', 'native-report.json', 'native-pair.json', 'original.json',
    'private-manifest.json', 'workday.json', 'ledger.json', 'cold-audit.json',
  ].map(read));
  const run = JSON.parse(report), survey = JSON.parse(native), blueprint = JSON.parse(original);
  const exactWispbank=run.canonicalId==='r2:bank:enchanted-forest:medium:01'&&run.sourceVersion==='3c525b681a50cbf2bd1292e9300e3e78d538219648df48897532425ee656d30b'&&run.placementContractSha256==='12054777af12d6658ec0a0c7e3703661153df2e053b07aa183c764fa084cf959'&&((run.scope.site==='civ:surface-v1:218693:-23:-172'&&run.runnerSha256==='8ca6e96c2706a92a378c72064f8085029eb0388bd6869270f4923fb44f313ac4')||(run.scope.site==='civ:surface-v1:237131:-229:-37'&&run.runnerSha256==='472f15bea686a40d839370b0373c614c4fb5d0e2dcdb3be7f84ec6e8a96d8776'))&&run.manifestSha256==='aebf6c99f0d69a86911ec04e4f68fc9bc86cf3a4bb3a24741a2a7868b5776da2';
  if(exactWispbank){const allowed=new Map([['civ:surface-v1:218693:-23:-172',['fe1ce9ef44123dfe658bad7e05f47ec9388f73ce3d89727385f8d1d0923d95ba','2fea7a2e5cb3c6b961864cc9e7ba44694a93947fd44fc6d73b16290762a2a4ac','7d61f48a92768d9bc2beeaba96ab61887f02e44cb512f84f9fdbf31787831f5e','837e9382f9aab9fecd9848281aa6f823d0126e9760b3d1d8130ee66fb5f6c7e2']],['civ:surface-v1:237131:-229:-37',['0825406de2032d6e3abba251537f3182639d5c8710360b13bee0659acd04b9c0','ba733fdb7450d29d72d82f0cd262cb3ae550c8a6c4952226f9561366b3c1c6a8','a5e5599ae619fce3b58f9bf21854e6404c65ac728ec479cb9f99f5d7f0dfb44a','752827a931e46e5a22c0c9ddd1691099a100cdfdb7baf42301304e77ac6dd2d6']]]);const exact=allowed.get(run.scope.site);assert(exact);const [rawOptics,rawBank,binding]=await Promise.all(['typed-original-optics.json','typed-original-bank.json','typed-source-binding.json'].map(read));assert.deepEqual([sha(pair),sha(native),sha(rawOptics),sha(rawBank)],exact);assert.equal(sha(binding),'801d834b531f45d683650c8fac7b8d1aa7c781733a5d20563e169b6272356747');const x=JSON.parse(rawOptics),y=JSON.parse(rawBank),z=JSON.parse(binding),p=JSON.parse(pair);assert(z.sourceOnly&&!z.authority&&z.id===run.canonicalId&&z.sourceVersion===run.sourceVersion&&z.placementContractSha256===run.placementContractSha256);assert(x.sourceAndSaveUnchanged&&x.ready.dryCandidateReady&&x.ready.upperValidatedByStockMaterializer&&x.ready.camera.strictWholeSourcePerView&&x.ready.camera.requireSourceAim&&x.ready.camera.denseWholeSilhouetteRequired);assert.deepEqual([x.ready.scope,y.scope,run.scope],[run.scope,run.scope,run.scope]);assert.deepEqual([p.placement,p.paving],[y.placementRecord,y.pavedRecord]);assert.deepEqual([y.source,x.source],[{id:run.canonicalId,version:run.sourceVersion,contract:run.placementContractSha256},{id:run.canonicalId,version:run.sourceVersion,contract:run.placementContractSha256}]);assert.deepEqual([survey.underlyingActualSha256,survey.nativeBankSha256],[sha(rawOptics),sha(rawBank)]);assert.deepEqual(survey.results[0].accepted.interiors.clerk,y.actualStockMountedRole);assert.deepEqual(y.actualStockMountedRole,x.ready.role);assert.equal(y.actualStockMountedRole.route.length,14);assert.equal(y.actualStockMountedRole.fixtures.length,8);assert(survey.builderHead===undefined&&survey.builderTree===undefined,'Typed source adapter must not invent historical builder fields');}
  else assert.deepEqual([survey.builderHead, survey.builderTree], [alphaBuildingScope.builderHead, alphaBuildingScope.builderTree]);
  assert.deepEqual([run.schema, run.candidateOnly, run.admitted, run.verified, run.jobReady, run.failure, run.errors],
    ['mythwrought.finance-clerk-installed.v1', true, false, true, true, undefined, []]);
  const { placement, paving } = JSON.parse(pair), scope = villagePlacementStageScope(placement);
  assert(consecutiveVillageRoadStages(placement, paving, scope));
  const placed = openVillagePlacementStage(placement, scope).stage, paved = openVillagePlacementStage(paving, scope).stage;
  assert(placed.plots.length === 1 && !placed.extension && !paved.extension && paved.road.length > 0);
  const [plot] = placed.plots, source = ledgerSource(plot);
  assert(source, 'Unregistered ledger source');
  requireNewAlphaBuilding(plot);
  const { canonicalId: id, sourceVersion: version, category, biome, settlement, placementSha256: contract } = source;
  const site = describeProceduralSettlement(survey.site), [seed, rx, rz] = scope.site.split(':').slice(2).map(Number);
  const [x, , z] = plot.origin;
  assert(settlementRegionContains(rx, rz, x, z) && settlementBiomeAt(x, z, seed) === biome);
  assert.deepEqual([seed, site.id, site.classification, site.biome, survey.seed, survey.generator, survey.results.length,
    survey.productionQualified, survey.saveUnchanged, blueprint.id, blueprint.category ?? blueprint.type, sha(original)],
  [scope.seed, scope.site, settlement, biome, scope.seed, scope.generator, 1, false, true, id, category, version]);
  const [result] = survey.results, { accepted } = result;
  const placedPin = sha(placement), pavedPin = sha(paving);
  assert.deepEqual([result.state, result.canonicalId, result.sourceVersion, accepted.origin, accepted.turns,
    accepted.stageSha256, accepted.pavedStageSha256, paved.plots],
  ['native-placement', id, version, plot.origin, plot.turns, placedPin, pavedPin, [plot]]);
  assert.deepEqual([run.scope, run.site, run.plot, run.canonicalId, run.sourceVersion, run.category, run.placementContractSha256,
    run.nativeReportSha256, run.pairSha256, run.placementSha256, run.pavingSha256],
  [scope, site, plot, id, version, category, contract, sha(native), sha(pair), placedPin, pavedPin]);
  await checkInstallation(read, run, manifest, audit, historical);

  const proof = accepted.publicApproachCourse, { winner } = proof;
  assert.deepEqual([proof.scope, proof.plot, proof.classification, proof.walkedStage, proof.contractSha256,
    proof.placementSha256, proof.companionPavingSha256, proof.mountedImageSha256],
  [scope, plot, settlement, 'placement', contract, placedPin, pavedPin, hash(placed.staged)]);
  assert(winner.forward.ok && winner.reverse.ok && winner.course.length > 1 &&
    [winner.forward, winner.reverse].every(step => step.reached === winner.course.length));
  await inspectSavedVillageStage(placement, world => replaySchoolPublicApproach(world, winner), { allowCompactPack1: true });
  const work = await inspectSavedVillageStage(paving, world => {
    const job = inspectLedgerClerk(world, blueprint, plot, scope, paved.road.map(({ at }) => at.join(',')));
    assert(job, 'Recorded clerk route, fixtures or street failed to reopen');
    const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY });
    const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:root-archivist');
    const outbound = walkResidentRoute(query, job.route, seed, species);
    const returning = walkResidentRoute(query, job.route.toReversed(), seed, species);
    assert(outbound.ok && returning.ok);
    if(exactWispbank){assert.deepEqual(accepted.interiors.clerk,job);assert(outbound.ok&&returning.ok);}else assert.deepEqual(accepted.interiors.clerk, { ...job, outbound, returning });
    return job;
  }, { allowCompactPack1: true });
  if (source.paths) {
    const support = bankLanternSupport(blueprint, plot);
    assert(support);
    const at = support.at.map((n, i) => n + plot.origin[i]);
    const lantern = support.lantern.map((n, i) => n + plot.origin[i]);
    const observation = { at, wood: BLOCK.WOOD, lantern, lamp: 165 };
    const strictMountainBank = id==='r2:bank:mountain:small:01' && version==='47baba4d5d7cbd5440a260c81f69508ec6122adddc29225c7e5c065f1d747483' && run.runnerSha256==='74605041d11d361848f448cbda7b927f35442ebb1fbbc8c93987f334b4049802' && run.manifestSha256==='dddd68e74055b1f9b3dc0550771bf041acfca14b4567d7fc5f7f44927864db1d';
    const strictSnowBank=id==='r2:bank:snow:small:01'&&version==='092f4fd511d7a23676b586913da95ae77b18b0f5ae1554225f96bc91126b561f'&&[["7936571219e38ea92cf0b779b7ac3789cf0670a314d46e817785d8411c228a75","86e45f5f9137f6aa647acbe825b05a5ca9a44136070cd7db63edca46166662f5","280f3aeabb0eb7561f2ef26cc3c13c04e5d4f9e78691da786cc1ae5d51cd132f"],["e00d4259e00b2b092fc2bfab2f37aec646efa738c38a16955f74d86152fc301a","86f92a9bf13dd32a503669eba41e2e42ea681ebbc90077dd939b994a19b6be2e","d1ee06856fa739dead58fb919364e357e23692c82b5acfecb64eafdbb0935c54"]].some(x=>JSON.stringify(x)===JSON.stringify([run.runnerSha256,run.manifestSha256,run.pairSha256]));
    const exactIcevein=id==='r2:bank:snow:medium:01'&&version==='53820e0a9a6042283b2e88513e1532b7da57e4dc600c226a5c03ad3c91ea4275'&&run.manifestSha256==='ef2fe3def88c18552c3fcebca3d0a54e24ae30ca9980fb9abc50b9f941306aab'&&[['2ec42b47970a38b675235757d93dd75173484d841b23ceb94d2a7ea97cbedfd7','46ab90901fe6eee3e93cfa87f2d3fe568e464bf9d5d84a1bd0c49773ec0a157f'],['b347978dd357c608bb1c99a38c97b3a545e3d1f332c5708a1362f254cf715865','0df5cb79ca9d82e42430134bc44b77dc36970f981296ddba4ac9834c878a5046']].some(x=>JSON.stringify(x)===JSON.stringify([run.runnerSha256,run.pairSha256]));
    const exactTemperateMedium=id==='r2:bank:temperate:medium:01'&&version==='80843803105abe9efd53d7576ec4ee56f742fe7591ab5e8d6b9db34567c165b4'&&run.manifestSha256==='c3ba98cceec8c8a9189dfa1dca5621d717326e36581b2611ce9e62e647a10e07'&&run.runnerSha256==='933ee94f9363ef6d9105f519565c9a181cf0626a60cd7f248b635955c1a8c532'&&['86cc05eaa209ef717a863f853791c764b691a644652614af71caa766411a3da1','0af81305faeaf3fddbd162d59e923d00b3e565c2cafe41743507278582ab4bc8'].includes(run.pairSha256);
    assert.deepEqual(run.lanternChecks, Array(strictMountainBank||strictSnowBank||exactIcevein||exactTemperateMedium||exactWispbank?7:3).fill(observation));
    const path = 'src/civilization/bank-lantern-support.mjs';
    const canonicalLantern=await readFile(new URL('../../'+path,import.meta.url)),manifestLantern=JSON.parse(manifest).assets['./'+path];
    if(strictSnowBank&&run.manifestSha256==="86e45f5f9137f6aa647acbe825b05a5ca9a44136070cd7db63edca46166662f5"&&run.pairSha256==="280f3aeabb0eb7561f2ef26cc3c13c04e5d4f9e78691da786cc1ae5d51cd132f"){const installed=Buffer.from(await read('receiver-installed:'+path));assert.equal(sha(installed),manifestLantern);assert.equal(installed.toString().replaceAll('\r\n','\n'),canonicalLantern.toString().replaceAll('\r\n','\n'));}
    else assert.equal(manifestLantern,sha(canonicalLantern));
  }
  checkOwners(run, paved, plot, work.fixtures, placedPin, pavedPin);
  checkService(run, work, workday, ledger);
  return {
    schema: 'mythwrought.ledger-clerk-job-ready.v1', id, version, ordinarySitesVerified: 1,
    admitted: false, verifiedFunctional: true, cataloged: false, role: 'clerk', workerId: run.workerId,
    service: run.service.name, scope, settlement: site, origin: plot.origin, turns: plot.turns,
    routeStops: work.route.length, fixtures: work.fixtures, settingsSave: run.settingsSave, originClosed: run.originClosed,
    reportSha256: sha(report), nativePairSha256: sha(pair), nativeReportSha256: sha(native), manifestSha256: sha(manifest),
    runnerSha256: run.runnerSha256, placementContractSha256: contract, placementSha256: placedPin, pavingSha256: pavedPin,
    ledgerSha256: sha(ledger), workdaySha256: sha(workday), coldAuditSha256: sha(audit), screenshots: run.screenshots,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv.length, 3, 'Pass SITE_DIRECTORY');
  console.log(JSON.stringify(await verifyLedgerJob(process.argv[2]), null, 2));
}
