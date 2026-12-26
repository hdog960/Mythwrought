import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const BASE='D:/Mythwrought-Local-Workforce-DOT/prestige-settlement-batch-2024',repo='C:/Users/Hunter/AppData/Local/Temp/Mythwrought-Rimecroft-274-Integration-DOT',builder='D:/Mythwrought-Builder-Pinned-Theater-DotReview';
const load=(base,p)=>import(pathToFileURL(base+'/'+p).href);
const {openProductionQualificationReceipt,assessOriginalProductionIntake}=await load(repo,'tools/civilization/production-qualification-receipts.mjs');
const {openOriginalServiceProduction,writeQualifiedOriginalServiceProduction}=await load(repo,'tools/civilization/write-original-service-production.mjs');
const {verifyMaterialWorkshop}=await import('./shared-craft-candidate-runtime/tools/civilization/verify-material-workshop.mjs');
const {originalModuleStaticPlacements}=await import('./shared-craft-candidate-runtime/src/civilization/settlement-materializer.mjs');
const {qualifyVisualViews}=await import('./shared-craft-candidate-runtime/tests/helpers/civ-prestige-visual-views.mjs');
const {openVillagePlacementStage,consecutiveVillageRoadStages}=await load(repo,'src/civilization/placement-stage.mjs');
const at=p=>new URL('./'+p,import.meta.url), read=p=>readFileSync(at(p)),json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const live=JSON.parse(readFileSync('C:/Users/Hunter/Documents/Codex/Mythwrought-Catalog-Queue.json','utf8').replace(/^\uFEFF/,''));
const owner=json('owner-writer-candidate-rev1076.json');assert.equal(live.revision,owner.queueRevision);assert.equal(live.registry.commit,'bd685a5ba77e0a138fd85bdae28695837ebe494b');
assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),live.registry.commit);
const candidate=json('typed-owner-intake-compact-rev1076/writer-candidates.json');assert(candidate.length===2&&candidate.every(c=>c.state==='candidate-owner-assertion-review-required'&&!c.admitted));
const intended=[]; const reviewedEntries=[]; const validators=[];
for(const c of candidate){
 const readArtifact=hash=>{const path=c.artifactPins[hash];assert(path,'Missing reviewed artifact '+hash);const b=read(path);assert.equal(sha(b),hash);return b;};
 const proofs=c.sites.map(s=>{
  const d=s.evidenceDir,native=json(d+'/native.json'),pair=json(d+'/pair.json'),report=json(d+'/report.json'),source=json(d+'/original-source.json');
  const stock=verifyMaterialWorkshop(fileURLToPath(at(d)));
  assert.equal(stock.canonicalId,c.id);assert.equal(stock.sourceVersion,c.entry.sourceVersion);assert.equal(stock.reportSha256,sha(read(d+'/report.json')));assert.equal(stock.pairSha256,sha(read(d+'/pair.json')));
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,report.scope)); const stage=openVillagePlacementStage(pair.paving,report.scope).stage;
  assert.equal(stage.plots.length,1);assert.deepEqual(stage.plots[0],report.plot);
  const fresh=owner.rows.find(r=>r.id===c.id&&r.scope.site===s.scope.site);
  assert(fresh&&fresh.review.state==='pending-root-reservation'&&!fresh.review.conflicts.length&&!fresh.review.unresolved.length);
  assert.deepEqual([fresh.geometry.placementSha256,fresh.geometry.pavingSha256],report.expected);
  const visualReview=json(s.visualPath), visualDir=s.visualPath.slice(0,s.visualPath.lastIndexOf('/')),visual=json(visualDir+'/report.json');
  assert.equal(sha(read(visualDir+'/report.json')),visualReview.reportSha256);assert.deepEqual(visual.before,visual.after);assert(visual.ok&&!visual.workdayRepeated&&!visual.saveInvoked);
  assert.equal(visual.before.ledgerSha256,report.saved.ledgerSha256);
  if(visual.before.workdaySha256!==report.saved.workdaySha256){const diff=visual.retainedWorkdayComparison;assert(diff?.legitimateSameStationRestTick&&diff.originalColdExact);assert.equal(sha(read(visualDir+'/retained-workday.json')),diff.retainedSha256);assert.deepEqual([diff.original.id,diff.original.placement,diff.original.movement.shift,diff.original.movement.waypoint,diff.original.movement.position,diff.original.movement.completedCycles],[diff.retained.id,diff.retained.placement,diff.retained.movement.shift,diff.retained.movement.waypoint,diff.retained.movement.position,diff.retained.movement.completedCycles]);assert(diff.retained.movement.wait>=diff.original.movement.wait&&diff.retained.movement.wait<5);}
  const rows=originalModuleStaticPlacements(source,report.plot.sourceVersion).map(r=>({...r,at:r.at.map((x,i)=>x+report.plot.origin[i])}));
  const views=visual.views.map((v,i)=>{const direct=visualReview.viewReviews[i];assert.equal(direct.imageSha256,v.imageSha256);assert.equal(sha(read(visualDir+'/'+v.image)),v.imageSha256);assert(direct.review.accepted);return{...v,review:direct.review};});
  const union=qualifyVisualViews(rows,views,{coverageMode:'complete-union'});assert(union.ok);assert.deepEqual(union,visualReview.qualification);
  const n=native.results[0],a=n.accepted;
  assert(n.state==='native-placement'&&native.saveUnchanged&&!native.productionQualified);
  assert(a.foundations>0&&a.interiors.courses.length===source.navigation.edges.length&&a.interiors.courses.every(x=>x.movementTicks.length===2&&x.movementTicks.every(y=>y>0)));
  assert(a.publicApproachCourse.winner.forward.ok&&a.publicApproachCourse.winner.reverse.ok&&a.mountedEntrances.length);
  assert.deepEqual(report.coldOwners.road,stage.road.map(()=>71));assert.deepEqual(report.warmOwners.road,stage.road.map(()=>71));
  assert(report.verified&&report.jobReady&&!report.admitted&&report.settingsSave==='World edits verified and saved'&&report.originClosed==='ECONNREFUSED'&&report.cold.exactLedger&&report.cold.exactWorkday&&report.errors.length===0);
  return {s,stock,source,a,report,union,visualReview,checks:{bearing:a.foundations>0,road:stage.road.length>=2,gameplay:report.verified&&report.jobReady,settingsSave:report.settingsSave==='World edits verified and saved',offlineRecovery:report.originClosed==='ECONNREFUSED'&&report.cold.exactLedger&&report.cold.exactWorkday}};
 });
 assert.equal(new Set(proofs.map(p=>p.s.scope.seed)).size,2);
 const scoped=async({check,reference,receipt,bytes})=>{
  assert.equal(receipt.subject.canonicalId,c.id);assert.equal(receipt.subject.sourceVersion,c.entry.sourceVersion);assert.equal(sha(bytes),reference.artifactSha256);
  if(receipt.kind==='site'){const p=proofs.find(p=>p.s.scope.site===receipt.scope.site);assert(p);assert.deepEqual(receipt.scope,p.s.scope);return p.checks[check]===true;}
  assert.equal(receipt.kind,'prefab');const bundle=JSON.parse(bytes);assert.deepEqual(bundle.subject,receipt.subject);
  for(const k of ['source','manifest'])await readArtifact(bundle[k].artifactSha256);
  for(const k of ['native','pairs','functional','visual'])for(const v of bundle[k])await readArtifact(v.artifactSha256);
  const checks={structure:proofs.every(p=>p.stock.sourceVersion===c.entry.sourceVersion),collision:proofs.every(p=>p.a.interiors.courses.every(x=>x.movementTicks.every(y=>y>0))),entrance:proofs.every(p=>p.a.publicApproachCourse.winner.forward.ok&&p.a.publicApproachCourse.winner.reverse.ok),foundationContract:proofs.every(p=>p.a.foundations>0),renderBudget:proofs.every(p=>p.union.ok&&p.report.cold.glError===0&&p.report.cold.contextLost===false),visual:proofs.every(p=>p.union.ok),authoredRole:proofs.every(p=>p.stock.recipe&&p.report.jobReady)};
  return checks[check]===true;
 };
 const prefab=await openProductionQualificationReceipt({bytes:read(c.prefabPath),expectedSha256:c.prefabSha256,readArtifact,verifyAssertion:scoped});
 const sites=await Promise.all(c.sites.map(s=>openProductionQualificationReceipt({bytes:read(s.receiptPath),expectedSha256:s.receiptSha256,readArtifact,verifyAssertion:scoped})));
 const entry=c.entry;
 const assessment=assessOriginalProductionIntake({entry,prefab,sites,expectedScopes:c.expectedScopes});assert.equal(assessment.state,'ready-for-owner-write');
 reviewedEntries.push({entry,prefab,sites,expectedScopes:c.expectedScopes});validators.push({id:c.id,assessment,siteVisuals:proofs.map(p=>({site:p.s.scope.site,owners:p.union.owners.length,siteSeparateProfile:true,sourceVersion:p.stock.sourceVersion,recipe:p.stock.recipe,produced:p.stock.produced})),admitted:false});
}
writeFileSync(at('owner-typed-validated-compact-rev1076.json'),JSON.stringify({kind:'actual-typed-intake-ready-for-root-review',ownerRevision:owner.queueRevision,canonicalHead:live.registry.commit,validators,sharedNativeSetupOnly:true,independentInstalledProfiles:true,notJointlyInstalled:true,admitted:false},null,2)+'\n');
console.log(JSON.stringify(validators.map(v=>({id:v.id,state:v.assessment.state,sites:v.assessment.siteReceiptSha256.length}))));
if(!process.argv.includes('--write-isolated'))process.exit(0);
const {builderHead,builderTree}=json('shared-craft-candidate-runtime/candidate/decision.json');
const ports=await openOriginalServiceProduction(repo+'/assets/civilization/ordinary-desert-production',{builderHead,builderTree});
assert.equal(ports.packet.admissions.length,live.registry.approvedCount);
const output=BASE+'/root-writer-preview-compact-rev1076';assert(!existsSync(output));
const result=await writeQualifiedOriginalServiceProduction({expectedApprovalSha256:sha(JSON.stringify(ports.packet)),reviewedEntries,reportVerification:true,...ports,output,builderHead,builderTree,pendingBuilder:builder,root:repo});
assert.equal(result.newlyAdmitted,2);
writeFileSync(at('root-writer-preview-result-compact-rev1076.json'),JSON.stringify({result,canonicalHead:live.registry.commit,ownerRevision:owner.queueRevision,output,isolated:true,published:false},null,2)+'\n');
console.log(JSON.stringify({output,newlyAdmitted:result.newlyAdmitted,published:false}));

