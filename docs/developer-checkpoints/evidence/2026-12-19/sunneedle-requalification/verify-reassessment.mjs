import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const [repo,run,expectedProvenance]=process.argv.slice(2);
assert.ok(repo&&run&&expectedProvenance,'Usage: node verify.mjs <historical canonical checkout> <pending run dir> <independently verified provenance digest>');
const sha=b=>createHash('sha256').update(b).digest('hex'),json=JSON.stringify,eq=assert.deepEqual;
const raw=(base,name)=>readFile(resolve(base,name)),get=async(base,name,pin,gunzip=false)=>{let b=await raw(base,name);if(gunzip)b=gunzipSync(b);if(pin)assert.equal(sha(b),pin,name);return b;};
const p=async(...a)=>JSON.parse(await get(...a));
const evidence=resolve(repo,'docs/developer-checkpoints/evidence/2026-12-19/sunneedle-town-catalog');
const lib=rel=>import(pathToFileURL(resolve(run,'runtime',rel)));
const {openOriginalServiceProduction}=await lib('tools/civilization/write-original-service-production.mjs');
const {openProductionQualificationReceipt,assessOriginalProductionIntake}=await lib('tools/civilization/production-qualification-receipts.mjs');
const {consecutiveVillageRoadStages,openVillagePlacementStage}=await lib('src/civilization/placement-stage.mjs');
const H={pre:'114764d48da26decde2323871aa07e69bfe95ff0',head:'d71cc8c833d6768296758f64c9b30f717b1470d5',
 archive:'9f658d021a6e88d586903fc1a4c0971034800bb3d69b63b585f7ed30ea7c3c21',proof:'109fc7f025ea373f7ada8811bfbc41f15ac7e75465d281b6d0fa89db1d230cb2',
 capture:'815a8ef43c54f37a4375f81e47236c76ef00e17604fef0ae5c40044376ba2572',prefab:'0c077bc2b3a003989fa29fcabce345ab9149602cf6ff763122cbffaae7d70c9e',
 old:'0d4b8d6d3f1c76241a5bfeb889a1f1d83289e9c405b606c342b2a535f8c4f6cf',invalid:'fa7fde0ae99d1e4f159d42e7f807675e8573f150231ded29693b80ea8bec752c',
 warm:'3e058a007a909b9c3dcd7ed823a5d3460d6ea837d161b1747960401a05c21634',cold:'ffb0d98d0ace1facdfd61624311b247252e8ccfbc90f9e5bd31752bd4329bd0e',
 native:'e0c9994eb2124a38aee503dd2215d44bd69616d56edc7ab906d7a66b46094b64',pair:'a639efa99c150d2dc8ca512f256601bde379cd5444f6ac0f689827d32c59ef69',
 seal:'f515662427d52ddfb15e8e109e99a452becfb9399fda188bcf407e6803333a48',intrinsic:'fe65e4853f30fb0f0c49f0ac17aa1247169f792611c28e342bf1df7f8ac609a3',
 builder:'adcdef7351e4c18a0129c50624cad4f7889e828b'};
const src='c24c7a2ea6acf8a02daf4b4673da7fc83bdfb9654b6847e1e0a4103b118f3ce0',id='r1:greenhouse:desert:medium:001',contract='bb5aeede700835cc6c0a48eb624ebc119410d0f9ee94642a67ac3535c29eaf95';
const frozen=await p(run,'provenance.json',expectedProvenance);
eq([frozen.runtimeCommit,frozen.previous217,frozen.unchangedAdmissionRows,frozen.elapsedNativeMs,frozen.exactCandidate],[H.head,H.pre,217,67305,src]);
assert.match(frozen.command,/--production --class=town --seed=2131249359 --region=6,5 --generator=mythwrought-world-ascension-v120 --capture-town-road=/);
for(const [name,pin] of Object.entries(frozen.artifacts))await get(run,name,pin);
await get(run,'runtime.tar',H.archive);
const dependencies={runtimeInputGitArchive:H.archive,runtimeCommit:H.head,executedAudit:frozen.artifacts['runtime/tools/civilization/audit-ordinary-village-cohort.mjs'],effectiveCatalogPins:frozen.artifacts['pending/catalog-pins.mjs'],pendingApprovalPacket:frozen.pendingApprovalBytes};
const cat='assets/civilization/ordinary-desert-production', base=resolve(run,'base',cat),active=resolve(repo,cat),pending=resolve(run,'pending');
const builderTree=(await p(resolve(base),'catalog.json.gz',undefined,true)).geometry.builderTree;
const catalogs=await Promise.all([base,active,pending].map(dir=>openOriginalServiceProduction(dir,{builderHead:H.builder,builderTree})));
const [baseline,current,candidate]=catalogs,others=x=>x.filter(q=>q.canonicalId!==id);
for(const x of catalogs.slice(1))for(const [a,b] of [[baseline.packet.admissions,x.packet.admissions],[baseline.catalog.sources,x.catalog.sources],[baseline.catalog.geometry.records,x.catalog.geometry.records]])eq(json(a),json(others(b)));
eq(catalogs.map(x=>x.packet.admissions.length),[217,218,218]);
eq(sha(json(candidate.packet)),frozen.pendingApprovalBytes);
assert.equal((await p(run,'pending/decision.json',frozen.pendingDecision)).status,'pending-canonical-review');
const existing=current.packet.admissions.find(a=>a.canonicalId===id),pendingRow=candidate.packet.admissions.find(a=>a.canonicalId===id);
assert.notDeepEqual(existing,pendingRow);eq([pendingRow.sourceVersion,sha(json(pendingRow.placement)),pendingRow.settlements],[src,contract,['town']]);
await get(pending,'services/'+src+'.json.gz',src,true);
const [cap,summary]=await Promise.all([p(run,'native-capture.json',H.capture),p(run,'summary.json',H.proof)]);
assert.equal(cap.kind,'candidate-only-native-road-diagnostic');
const sc={site:'civ:surface-v1:2131249359:6:5',seed:2131249359,generator:'mythwrought-world-ascension-v120'};eq(cap.scope,sc);
const placement=cap.placement.bytes,paving=cap.paving.bytes;
eq([sha(placement),sha(paving)],['3992920ba3ed65b8cf34c66d4b96fe098e80d41251ce789fe8c3f4076f4ed2a1','6da20fe34445ef0a0db0d15ccb66d7967f6b32b31fae2b644f5a77ff84cf69ba']);
eq(await p(run,'summary.json.1.stages.json',frozen.artifacts['summary.json.1.stages.json']),{placement,paving});
assert.ok(consecutiveVillageRoadStages(placement,paving,sc));
const a=openVillagePlacementStage(placement,sc).stage,b=openVillagePlacementStage(paving,sc).stage, row=summary.rows[0],pose={origin:[4920,9,4094],turns:0};
eq(sha(json(a.before)),cap.placement.beforeSha256);eq(cap.placement.beforeSha256,frozen.heldPristineDigest);
eq(JSON.parse(a.before.base[0]),{schema:1,seed:sc.seed,edits:[]});for(const k of ['pack2','manual14','pack5','pack3'])assert.ok(a.before[k].every(x=>x===null));
eq(row.site.center,[5040,6,4218]);eq([row.seed,row.generator,row.site.id,row.site.classification,row.site.biome,row.state,row.nativeMilliseconds],[sc.seed,sc.generator,sc.site,'town','desert','native-draft',67305]);
eq([a.plots.length,b.plots.length,b.road.length],[13,13,1052]);eq(a.plots,b.plots);
const owned=new Map(JSON.parse(b.staged.pack2[0]).cells.map(q=>[q.slice(0,3).join(','),q]));for(const q of b.road){const x=owned.get(q.at.join(','));assert.ok(x&&x[3]===q.state.id&&json(x[4])===json(q.state));}
const stockPlot={canonicalId:id,sourceVersion:src,...pose},plot=row.plots.find(q=>q.canonicalId===id);
eq(b.plots.filter(q=>q.canonicalId===id),[stockPlot]);eq([plot.ok,plot.sourceVersion,plot.origin,plot.turns],[true,src,pose.origin,0]);
eq([plot.foundation.length,plot.foundationCells,plot.foundation.reduce((n,i)=>n+i.toYExclusive-i.fromY,0)],[505,668,668]);
eq(new Set(plot.foundation.map(x=>x.x+','+x.z)).size,505);
eq(plot.entrances,[{at:[4934,10,4095],facing:'north',road:true}]);
eq(row.travel.approaches.find(q=>q.canonicalId===id),{canonicalId:id,sourceVersion:src,positions:[[4934,9,4093],[4934,8,4092],[4934,8,4091],[4934,8,4090],[4934,8,4089]]});
const street=row.travel.streets[11],check=row.roads.at(-1).checks.find(q=>json(q.pair)==='[8,12]'&&q.length===153);
eq([street.length,street[0],street.at(-2),street.at(-1)],[153,[5049,8,4052],[4934,8,4088],[4934,8,4089]]);
assert.ok(b.road.some(q=>json(q.at)==='[4934,7,4088]')&&row.roads.at(-1).complete&&row.roads.at(-1).connected.length===13);
for(const dir of ['forward','reverse'])eq([check[dir].ok,check[dir].reached,check[dir].reason],[true,153,null]);
eq(cap.observedServices,{ok:true,beds:16,minimumResidents:16,missing:[]});
const names={prefab:'prefab-receipt.json',old:'site-2-receipt.json',invalid:'site-1-receipt.json'};
const packets=Object.fromEntries(await Promise.all(Object.keys(names).map(async k=>[k,await get(evidence,names[k],H[k])])));
const [pf,old,bad]=Object.values(packets).map(b=>JSON.parse(b));
const subject=pf.subject;
eq([subject.canonicalId,subject.sourceVersion,subject.placementContractSha256,subject.role],[id,src,contract,'unmanned-decorative-entry']);
eq(old.subject,subject);
eq([bad.scope.site,bad.scope.placementAuthority],['civ:surface-v1:-1247:2:3','ordinary']);
const reviewedRoster='assets/civilization/negative1247-v55-eastern-desert-town/review.mjs', reviewedReceiver='src/civilization/reviewed-eastern-town-publican.mjs';
await get(repo,reviewedRoster,'3b60ecf6d9609e88071989aec5e469eb50b8d8ba24e4479427459a2e4ff5be03');
const rr=(await import(pathToFileURL(resolve(repo,reviewedRoster)))).review;eq(rr.scope.site,bad.scope.site);eq(rr.selection.find(x=>x.canonicalId===id),{canonicalId:id,sourceVersion:src,origin:bad.scope.origin,turns:bad.scope.turns});
const receive=(await get(repo,reviewedReceiver,'8d8e259ff44400422e86d7e177a68f01f7cfb1f6ffdb4e1af24850bdf277b456')).toString();assert.ok(receive.includes(bad.scope.placementSha256)&&receive.includes(bad.scope.pavingSha256));
const scope={...sc,classification:'town',biome:'desert',...pose,baselineSha256:cap.placement.beforeSha256,runtimeDependenciesSha256:sha(json(dependencies)),placementAuthority:'ordinary',servicePath:'ordinary',placementSha256:sha(placement),pavingSha256:sha(paving)};
const schema='mythwrought.production-qualification-receipt.v1';
const draft={schema,kind:'site',subject,scope,evidence:{bearing:{artifactSha256:H.proof,assertion:'bearing'},road:{artifactSha256:H.capture,assertion:'road'}}};
const [warm,cold,native,int,visual,oldStage,oldRole,invalidWarm]=await Promise.all([
 p(evidence,'prestige-warm.json',H.warm),p(evidence,'prestige-cold.json',H.cold),p(evidence,'apron-native-cold.json',H.native),
 p(evidence,'intrinsic.json.gz',H.intrinsic,true),p(evidence,'prefab-visual-pose.json','5f46e7fe7e6536517245b5de7a7194ff08016e3be027b03a04e5c2f6975ab77f'),
 p(evidence,'apron-stage-pair.json.gz',H.pair,true),p(evidence,'town-native-witness.json','150d663aa4f96e1b9e734e1aef2fa8fe06fe34d53b02e64bacab11455ae3350e'),
 p(evidence,'ordinary-warm.json','3df4c7ce027b4a825a0472e0f64190c528db480fc9a4fb868ce350e3ce6262ba')]);
const os={site:old.scope.site,seed:old.scope.seed,generator:old.scope.generator},op={origin:old.scope.origin,turns:old.scope.turns};
eq(os,{site:'civ:surface-v1:2131249359:-3:-2',seed:sc.seed,generator:sc.generator});
eq(op,{origin:[-1887,13,-1066],turns:0});
eq([sha(oldStage.placement),sha(oldStage.paving)],[old.scope.placementSha256,old.scope.pavingSha256]);
assert.ok(consecutiveVillageRoadStages(oldStage.placement,oldStage.paving,os));
await get(evidence,'ordinary-asset-seal.json.gz',H.seal,true);
const pl=await p(evidence,'apron-plan.json',old.scope.prestigePlanSha256);
eq([pl.scope,pl.pose,pl.beforeSha256],[os,op,old.scope.prestigeBeforeSha256]);
for(const z of [warm,cold,visual]){
 eq([z.scope,z.pose,z.planSha256,z.matchedBeforeSha256,z.sealSha256,z.errors],[os,op,old.scope.prestigePlanSha256,old.scope.prestigeBeforeSha256,H.seal,[]]);
 const l=z.checks.loader;eq([l.id,l.version,l.sourceHash,l.contractHash,l.classes],[id,src,src,contract,['town']]);
}
eq([warm.mode,cold.mode,warm.origin===cold.origin,warm.checks.normalSave,cold.checks.originClosed,cold.checks.fromServiceWorker,cold.checks.exactColdComparison],['warm','cold',true,'World edits verified and saved','ECONNREFUSED',true,true]);
eq(cold.checks.before,warm.checks.afterSave);
const walk=warm.checks.actualWalkBothDirections, rows=warm.checks.groundedRoute;
eq([walk.inbound,walk.returned,rows.length,walk.stockKeys,walk.oneScopedInitialPaverArrival],[9,8,17,true,true]);eq(rows[0].target,rows.at(-1).target);
assert.ok(rows.every(x=>x.actual.onGround&&!x.actual.creative&&x.actual.seed===os.seed)&&warm.checks.inside.onGround&&warm.checks.inside.z>-1065);
for(const state of [warm.checks.before,warm.checks.afterSave,cold.checks.before]){
 eq(state.receipts,[old.scope.placementSha256,old.scope.pavingSha256,1,2]);
 eq([state.retainedPavers,state.newPavers,state.unchangedLots,state.originalGlass,state.planter.workingMechanics,state.planter.block,state.lip,state.entrance],[874,1,14,118,false,4,3,[0,0]]);
 assert.ok(Object.values(state.exactStageOwnerMatches).every(Boolean));
}
eq([native.scope,native.pose,native.beforeSha256,native.planSha256,native.placementSha256,native.pavingSha256],[os,op,old.scope.prestigeBeforeSha256,old.scope.prestigePlanSha256,old.scope.placementSha256,old.scope.pavingSha256]);
assert.ok(native.nativeCold&&native.walkBothWays.length===7&&native.priorLotsUnchanged===14&&native.retainedPaversUnchanged===874);
const i=int.results[0];
eq([i.canonicalId,i.sourceVersion,i.state,i.fixtureOverrides,sha(json(i.placement)),i.structuralBasis.foundationContacts],[id,src,'native-compatible',[],contract,533]);
assert.ok(i.nativeAccess.walkableCellsChecked===383);
eq([oldRole.placement.sourceVersion,oldRole.fixture.workingMechanics],[src,false]);assert.ok(invalidWarm.checks.groundedRoute.length>=8);
const png=await get(evidence,'prefab-visual.png.gz',visual.checks.overhead.sha256,true);eq([...png.subarray(0,8)],[137,80,78,71,13,10,26,10]);
const oldGate={bearing:x=>x.stage===H.pair&&x.native===H.native,road:x=>x.stage===H.pair&&x.native===H.native,
 gameplay:x=>x.browser===H.warm&&x.role===subject.role,settingsSave:x=>x.browser===H.warm,
 offlineRecovery:x=>x.browser===H.cold};
const prefGate={structure:x=>x.intrinsic===H.intrinsic,collision:x=>x.intrinsic===H.intrinsic&&x.warm==='3df4c7ce027b4a825a0472e0f64190c528db480fc9a4fb868ce350e3ce6262ba',
 entrance:x=>x.intrinsic===H.intrinsic&&x.contract===contract,foundationContract:x=>x.intrinsic===H.intrinsic&&x.contacts===533,
 renderBudget:x=>x.intrinsic===H.intrinsic&&x.native===H.native&&x.measuredBy==='exact Stock native pass at deployed cap',
 authoredRole:x=>x.intrinsic===H.intrinsic&&x.native==='150d663aa4f96e1b9e734e1aef2fa8fe06fe34d53b02e64bacab11455ae3350e'&&x.role===subject.role&&x.noProductiveMechanics===true,
 visual:x=>x.illustrationSha256===sha(png)&&x.poseReportSha256==='5f46e7fe7e6536517245b5de7a7194ff08016e3be027b03a04e5c2f6975ab77f'};
async function openHistorical(key,parsed,prefix,checks){
 if(key==='invalid')throw Error('Reviewed -1247 roster excluded from general evidence, despite historic field');
 const artifacts=new Map(await Promise.all(Object.entries(parsed.evidence).map(async ([k,v])=>[v.artifactSha256,await get(evidence,prefix+k+'.json',v.artifactSha256)])));
 return openProductionQualificationReceipt({bytes:packets[key],expectedSha256:H[key],readArtifact:h=>artifacts.get(h),verifyAssertion({check,receipt,bytes}){
   const x=JSON.parse(bytes);return x.gate===check&&json(x.subject)===json(subject)&&json(x.scope)===json(parsed.scope)&&json(receipt.scope)===json(parsed.scope)&&checks[check]?.(x)===true;
 }});
}
await assert.rejects(openHistorical('invalid',bad,'site-1-',{}),/Reviewed -1247/);
const prefab=await openHistorical('prefab',pf,'prefab-',prefGate), valid=await openHistorical('old',old,'site-2-',oldGate);
const dt=Buffer.from(json(draft,null,2)+'\n'),newArtifacts=new Map([[H.proof,await get(run,'summary.json',H.proof)],[H.capture,await get(run,'native-capture.json',H.capture)]]);
const fresh=await openProductionQualificationReceipt({bytes:dt,expectedSha256:sha(dt),readArtifact:h=>newArtifacts.get(h),verifyAssertion({check,receipt,bytes}){
  if(json(receipt.scope)!==json(scope)||json(receipt.subject)!==json(subject))return false;
  const x=JSON.parse(bytes);
  return check==='bearing'?sha(bytes)===H.proof&&x.rows[0].plots.some(q=>q.canonicalId===id&&q.sourceVersion===src&&q.foundationCells===668):
   check==='road'&&sha(bytes)===H.capture&&Object.entries(sc).every(([k,v])=>x.scope[k]===v)&&x.paving.roadCells===1052&&x.paving.sha256===scope.pavingSha256;
}});
const entry={...subject,classes:['town'],biome:'desert',placement:pendingRow.placement};
const assess=(sites,expectedScopes,previous)=>assessOriginalProductionIntake({entry,prefab,sites,expectedScopes,existing:previous});
const dup=assess([valid,valid],[valid.scope]),held=assess([valid],[valid.scope]);
for(const x of [dup,held])assert.ok(x.state==='needs-site-evidence'&&x.missing.some(q=>q.check==='independent-ordinary-placement'&&q.count===1));
assert.throws(()=>assess([fresh,valid],[{...scope,origin:[4921,9,4094]},valid.scope]),/differs/);
const positive=assess([fresh,valid],[scope,valid.scope],baseline.packet.admissions.find(x=>x.canonicalId===id));
eq(positive.state,'ready-for-owner-write');eq(assess([fresh,valid],[scope,valid.scope],existing),{state:'existing',newlyAdmitted:0});
const supplement={status:'unsigned-advisory-draft-no-owner-attestation',reassessmentOnly:true,heldHistoricalSite1:{sha256:H.invalid,reason:'reviewed-hardcoded-roster-not-independent-ordinary-authority'},historicalPrefabSha256:H.prefab,historicalValidPrestigeSiteSha256:H.old,freshPhysicalOnlyDraftSha256:sha(dt),dependencies,from217Test:positive.state,active218ExistingReplayDelta:0,duplicateUniqueScopeCount:1,wrongScope:'refused',receiptDraft:draft};
console.log(json(supplement,null,2));
