import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const [target, builderRoot] = process.argv.slice(2);
const read = name => readFile(new URL(name, import.meta.url));
const load = name => import(pathToFileURL(resolve(name)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const json = (bytes, gz = false) => JSON.parse(gz ? gunzipSync(bytes) : bytes);
const encode = value => Buffer.from(JSON.stringify(value));
const pinned = async (bytes, digest) => {
  const data = await bytes;
  assert.equal(sha(data), digest);
  return data;
};
const [
  { authenticatePinnedBlueprint }, { openOriginalServiceProduction, writeQualifiedOriginalServiceProduction },
  { assessOriginalProductionIntake, openProductionQualificationReceipt },
  { consecutiveVillageRoadStages, openVillagePlacementStage }, { verifyOrdinarySettlementLocation },
  { nativeJournalDatabases }, { settlementClassForSite }, { saffroncupOriginal },
] = await Promise.all([
  'tools/civilization/pinned-builder-sources.mjs', 'tools/civilization/write-original-service-production.mjs',
  'tools/civilization/production-qualification-receipts.mjs', 'src/civilization/placement-stage.mjs',
  'src/civilization/ordinary-settlement-index.mjs', 'tests/helpers/duplicative-rpg-native-journal-db.mjs',
  'src/civilization/settlement-identity.mjs', 'src/civilization/saffroncup-town-identity.mjs',
].map(load));

const pins = json(await read('reviewed-pins.json'));
const { canonicalId, sourceVersion } = saffroncupOriginal;
assert.equal(sourceVersion, '7759cee2c1d425e665f34aec72e27c5d4c3bc83a7d6bdab732d96e848b81d2d9');
const builderHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const builderTree = '37724a4ae58188243c8482dc97f36ba1cdc39b37';
const historical = 'assets/civilization/seed19-town';
const native = 'docs/building-pool/unified/qualification/inns-and-taverns-native.json';
const visuals = 'docs/building-pool/unified/qualification/saffroncup-visuals';
const evening = 'docs/developer-checkpoints/evidence/2026-12-17/saffroncup-eastern-town';
const first = 'docs/developer-checkpoints/evidence/2026-12-17/saffroncup-ordinary-town';
const productionDir = 'assets/civilization/ordinary-desert-production';
const production = await openOriginalServiceProduction(productionDir,{builderHead,builderTree});
const prior = structuredClone(production.packet.admissions);
assert.equal(prior.length, 212);
assert.ok(!prior.some(row => row.canonicalId === canonicalId));
assert.equal(hash(production.packet), pins.priorApprovalSha256);

const seed19 = json(await readFile(join(historical,'catalog.json.gz')),true);
assert.equal(seed19.geometry.builderTree,builderTree);
const source = seed19.sources.find(row => row.canonicalId === canonicalId);
const record = seed19.geometry.records.find(row => row.canonicalId === canonicalId);
assert.equal(source.sourceBlob,'d9e3323f866a0dcccdcbca880800e534e063f2e9');
assert.equal(record.sourceBlob,source.sourceBlob);
const producer = await readFile(join(builderRoot,source.sourcePath));
const gitBlobSha = createHash('sha1').update('blob ' + producer.length + '\0').update(producer).digest('hex');
assert.equal(gitBlobSha,source.sourceBlob);
const payload = gunzipSync(await readFile(join(historical,sourceVersion+'.json.gz')));
assert.equal(authenticatePinnedBlueprint(json(payload),source),sourceVersion);
assert.equal(payload.length,record.bytes);
const row = json(await readFile(join(historical,'approvals.json.gz')),true).admissions.find(row => row.canonicalId === canonicalId);
const { placement } = row;
assert.deepEqual([row.sourceVersion,row.settlements,placement.orientations],[sourceVersion,['town'],[0]]);
const [originalNative, originalVisuals, installedVisuals] = await Promise.all([
  pinned(readFile(join(builderRoot,native)), 'd3eeb41bcd3af7d220c695a424453894a4f5bf2957891e197253bcac6ff6de8a'),
  pinned(readFile(join(builderRoot,visuals,'manifest.json')), '869fb86432fd751f70d42a78a874463ff0e7226a213c163c75d257afa4938ec9'),
  pinned(readFile(join(evening,'exterior-and-journal.json')), 'a756efa02e2acf4ee7542cab1d3d4e44b01c7af6fb4e97fb5b27166e3317231a'),
]);
const geometryEvidence = json(originalNative).rows.find(row => row.canonicalId === canonicalId);
assert.deepEqual([geometryEvidence.version,geometryEvidence.cells,geometryEvidence.turns,geometryEvidence.contactColumns],
  [sourceVersion,4234,0,882]);
assert.equal(geometryEvidence.replay.reachableFromEntrance,581);
assert.deepEqual([geometryEvidence.replay.blockedOpenPositions,geometryEvidence.replay.blockedRouteEdges],[0,0]);
assert.equal(geometryEvidence.entrance.road,true);
const manifest = json(originalVisuals);
assert.deepEqual([manifest.version,manifest.sourceBlob,manifest.totalImages],[sourceVersion,source.sourceBlob,6]);
assert.equal(manifest.captures.length,6);
for(const frame of manifest.captures) {
  const bytes = await pinned(readFile(join(builderRoot,visuals,frame.file)),frame.sha256);
  assert.equal(bytes.length,frame.bytes);
  assert.ok(frame.foreground > 0 && frame.gpuError === 0);
}
const visualReview = json(installedVisuals);
const earlierTown = json(await pinned(readFile(join(evening,'decision.json')),
  'ba8c9a23a38421d73f117a2d56289cdbc9a16949ad479f957f62c5f705e81349'));
assert.equal(earlierTown.original.sourceVersion,sourceVersion);
assert.equal(earlierTown.original.turns,0);
assert.equal(earlierTown.stage.manifestSha256,visualReview.seal);
assert.equal(visualReview.snapshots.length,2);
for (const frame of visualReview.snapshots) {
  await pinned(readFile(join(evening,frame.label+'.png')),frame.pngSha256);
  assert.equal(frame.grounded.onGround,true);
  assert.deepEqual(frame.gl,[0,false,[]]);
}

const closure = [
  'src/civilization/ordinary-saffroncup-publican.mjs','src/civilization/saffroncup-town-identity.mjs',
  'src/civilization/saffroncup-stock-terms.mjs','src/civilization/stock-settlement-commerce.mjs',
  'src/civilization/settlement-materializer.mjs','src/civilization/settlement-catalog-offer.mjs',
];
const currentClosures = await Promise.all(closure.map(async name => [name,sha(await readFile(name))]));
assert.deepEqual(currentClosures,pins.closures);
const subject = { canonicalId,sourceVersion,role:'staffed-tavern-ledger',
  placementContractSha256:hash(placement),prefabDependenciesSha256:hash(currentClosures) };
const [installed, normalSave, coldSave] = await Promise.all([
  pinned(readFile(join(first,'report.json.gz')), '2c2ddff96c7154e2dc0d8094028293742cbad09176a549055e13955162b1cca4').then(x=>json(x,true)),
  pinned(readFile(join(first,'settings-saved.json.gz')), '604cbe2dac7fc79e3af873754e63a5c4d164013143cfc1f3364ca52f49546532').then(x=>json(x,true)),
  pinned(readFile(join(first,'disconnected.json.gz')), 'fd601d58ec7d6d2e6e4aafd4db0d77e013cc353ec738baeb3f67c98a8f87d4bf').then(x=>json(x,true)),
]);
assert.equal(installed.manifest,'bcfb12800b2a9dcd18687dec8a5a0c5bc7454ea9f93c2cddd1ccc6ad0cea1a6a');
assert.equal(installed.failure,undefined);
assert.deepEqual(installed.errors,[]);
const phase = label => installed.phases.find(row => row.label === label);
assert.equal(phase('Selector-backed Saffroncup publican reached the authored ledger').worker.actor.grounded,true);
assert.equal(phase('Selector-backed Saffroncup publican reached the authored ledger').worker.intent,'staff-tavern-ledger');
assert.ok(phase('Normal Settings Save with world, worker and owner bytes retained').ms <
  phase('Origin stopped and refused').ms &&
  phase('Origin stopped and refused').ms < phase('Independent disconnected recovery matched').ms);
assert.equal(coldSave.online,false);
assert.equal(coldSave.journal,normalSave.journal);
assert.equal(coldSave.worker,normalSave.worker);
assert.deepEqual(coldSave.primary,normalSave.primary);
const paid = json(normalSave.journal);
const trades = paid.receipts.filter(row => row.request.source === 'civ:commerce:action');
assert.equal(trades.length,1);
const bought = json(trades[0].outcome);
assert.deepEqual([bought.merchantId,bought.side,bought.itemId,bought.quantity,bought.totalUnits],
  [canonicalId,'buy','artifice:material:dry-twig',1,120]);
const outcome = json(paid.state);
assert.deepEqual([outcome.merchantOffer.terms.placementVersion,outcome.merchantAccount.wallet,
  outcome.merchantAccount.stock,outcome.inventory.stock[bought.itemId]],[sourceVersion,880,7,1]);

async function verifyHost(input) {
  const assets = input.installed
    ? [join(first,'native-stages.json.gz'),join(first,'native-selection.json'),join(first,'native-movement.jsonl')]
    : ['second-stages.json.gz','second-selection.json','second-movement.jsonl'];
  const [archived,selected,movement] = await Promise.all(assets.map((path,index)=>
    pinned(input.installed ? readFile(path) : read(path),input.assets[index])));
  const batch = json(archived,true), plan = json(selected);
  const trace = String(movement).trim().split('\n').map(line=>json(line));
  const route = trace.at(-1);
  const scope = {seed:input.seed,site:'civ:surface-v1:'+input.seed+':'+input.region.join(':'),
    generator:'mythwrought-world-ascension-v120'};
  assert.deepEqual([batch.scope,plan.scope],[scope,scope]);
  assert.equal(settlementClassForSite(scope.site),'town');
  assert.equal(plan.ownerState,'placed');
  assert.equal(plan.admissions,0);
  assert.ok(!plan.failure && !plan.serviceRefusals.length);
  assert.ok(consecutiveVillageRoadStages(batch.placement,batch.paving,scope));
  const unpaved = openVillagePlacementStage(batch.placement,scope).stage;
  const paved = openVillagePlacementStage(batch.paving,scope).stage;
  assert.deepEqual([sha(batch.placement),sha(batch.paving)],input.stages);
  assert.deepEqual(plan.stageDigests,input.stages);
  assert.deepEqual([hash(unpaved.before),plan.beforeImage],[input.baseline,input.baseline]);
  assert.deepEqual([unpaved.plots.length,paved.road.length],[input.buildings,input.pavers]);
  const original = unpaved.plots.find(row=>row.canonicalId===canonicalId);
  assert.deepEqual([original.sourceVersion,original.origin,original.turns],[sourceVersion,input.origin,0]);
  assert.equal(plan.plots.findIndex(row=>row.canonicalId===canonicalId),input.index);
  assert.ok(unpaved.plots.some(row=>row.canonicalId===batch.role.lodging.canonicalId));
  assert.equal(batch.role.staff,input.staff);
  assert.equal(hash(batch.role.course),route.routeSha);
  for(const traverse of [route.forward,route.reverse])
    assert.deepEqual([traverse.ok,traverse.reached,traverse.grounded],[true,batch.role.course.length,true]);

  const {indexedDB,databases} = nativeJournalDatabases();
  for(const [db,tables] of batch.journal)
    databases.set(db,new Map(tables.map(([table,rows])=>[table,new Map(rows)])));
  const location = {scope,placementSha256:input.stages[0],pavedStageSha256:input.stages[1]};
  const current = ident=>hash(ident)===hash(scope);
  assert.equal(await verifyOrdinarySettlementLocation(indexedDB,location,current),true);
  assert.equal(await verifyOrdinarySettlementLocation(indexedDB,{...location,pavedStageSha256:location.placementSha256},current),false);
  if(input.installed) {
    assert.deepEqual(installed.scope,scope);
    assert.deepEqual(installed.stageDigests,input.stages);
    assert.deepEqual(normalSave.signedScope,input.stages);
    assert.equal(phase('Selector-backed Saffroncup publican reached the authored ledger').worker.id,input.staff);
  }
  return { scope, original, batch, route, plan, input };
}

const hosts = await Promise.all(pins.hosts.map(verifyHost));
assert.deepEqual(hosts.map(host=>host.input.installed),[true,false]);
const evidenceFor = (record,checks) => {
  const bytes = encode(record), digest=sha(bytes);
  return {bytes,digest,evidence:Object.fromEntries(checks.map(assertion=>[assertion,{assertion,artifactSha256:digest}]))};
};
async function authenticate(kind, scope, artifact) {
  const evidence = artifact.evidence;
  const receipt = encode({schema:'mythwrought.production-qualification-receipt.v1',kind,subject,...(scope && {scope}),evidence});
  const opened = await openProductionQualificationReceipt({bytes:receipt,expectedSha256:sha(receipt),
    readArtifact:digest=>digest===artifact.digest ? artifact.bytes : null,
    verifyAssertion:({check,reference,receipt,bytes})=>
      hash(receipt.subject)===hash(subject) && hash(receipt.scope??null)===hash(scope??null) &&
      reference.artifactSha256===sha(bytes) && Object.hasOwn(evidence,check),
  });
  return { opened, receipt };
}

const prefabArtifact = evidenceFor({subject,sourceBlob:source.sourceBlob,builderHead,builderTree,
  native:sha(originalNative),builderVisuals:sha(originalVisuals),installedPaintAndSilhouette:sha(installedVisuals),
  structuralCells:geometryEvidence.cells,contactColumns:geometryEvidence.contactColumns,
  sectionBudgetEvidence:hosts.map(({input})=>input.assets[0]),
  groundedRoleWitness:pins.hosts[0].stages,closure:currentClosures},
['structure','collision','entrance','foundationContract','renderBudget','visual','authoredRole']);
const prefab = await authenticate('prefab',null,prefabArtifact);

const siteProofs = await Promise.all(hosts.map(async ({scope,original,plan,route,input})=>{
  const claims=['bearing','road'];
  if(input.installed) claims.push('gameplay','settingsSave','offlineRecovery');
  const reviewed={...scope,classification:'town',biome:'desert',origin:original.origin,turns:0,
    baselineSha256:plan.beforeImage,placementSha256:input.stages[0],pavingSha256:input.stages[1],
    runtimeDependenciesSha256:input.installed?installed.manifest:pins.currentSeal,
    placementAuthority:'ordinary',servicePath:input.installed?'ordinary':'unverified'};
  const artifact=evidenceFor({reviewed,selectionBytes:input.assets[1],verifiedPairedStockPlacement:input.assets[0],
    pavers:plan.pavers,route,stockPurchase:input.installed ? bought : null,
    normalSave:input.installed ? '604cbe2dac7fc79e3af873754e63a5c4d164013143cfc1f3364ca52f49546532':null,
    disconnected:input.installed ? 'fd601d58ec7d6d2e6e4aafd4db0d77e013cc353ec738baeb3f67c98a8f87d4bf':null},claims);
  return { reviewed, artifact, ...await authenticate('site',reviewed,artifact) };
}));
const entry={ ...subject,classes:['town'],biome:'desert',turns:0,placement };
const request={entry,prefab:prefab.opened,sites:siteProofs.map(proof=>proof.opened),
  expectedScopes:siteProofs.map(proof=>proof.reviewed)};
const disposition=assessOriginalProductionIntake(request);
assert.equal(disposition.state,'ready-for-owner-write');
assert.deepEqual(assessOriginalProductionIntake({...request,sites:[request.sites[0]]}).missing,
  [{classification:'town',check:'independent-ordinary-placement',count:1}]);
assert.throws(()=>assessOriginalProductionIntake({...request,expectedScopes:[request.expectedScopes[0]]}),/differs/);
assert.equal(assessOriginalProductionIntake({...request,entry:{...entry,sourceVersion:'0'.repeat(64)}}).state,'needs-prefab-receipt');
production.catalog.sources.push({...source,sourceSelection:'bounded'});
production.catalog.geometry.records.push(record);
production.geometry[sourceVersion]='seed19-town';
const result=await writeQualifiedOriginalServiceProduction({output:target,builderHead,builderTree,...production,
  expectedApprovalSha256:pins.priorApprovalSha256,reviewedEntries:[request],payloads:new Map([[sourceVersion,payload]])});
assert.deepEqual([result.newlyAdmitted,result.qualifiedVersions,result.geometryReads],[1,213,1]);
const approvals = await readFile(join(target,'production-approvals.json.gz'));
const after = json(approvals,true).admissions;
assert.deepEqual(after.slice(0,212),prior);
assert.deepEqual(after.slice(212).map(({canonicalId,sourceVersion,settlements})=>[canonicalId,sourceVersion,settlements]),
  [[canonicalId,sourceVersion,['town']]]);
const notes = {disposition:disposition.state,priorRows:212,afterRows:213,
  added:[{canonicalId,sourceVersion,classes:['town']}],published:false,strictSettlementDelta:0,
  approvalBytesSha256:sha(approvals),...result};
await Promise.all([
  writeFile(join(target,'intake-result.json'),encode(notes)),
  writeFile(join(target,'prefab-receipt.json'),prefab.receipt),
  writeFile(join(target,'prefab-evidence.json'),prefabArtifact.bytes),
  ...siteProofs.flatMap(({receipt,artifact},index)=>[
    writeFile(join(target,'site-'+index+'-receipt.json'),receipt),
    writeFile(join(target,'site-'+index+'-evidence.json'),artifact.bytes),
  ]),
]);
console.log(JSON.stringify(notes));
