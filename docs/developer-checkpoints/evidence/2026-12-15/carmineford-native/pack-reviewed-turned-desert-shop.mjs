import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {originalDesertShopWorkplaces} from '../../../../../src/civilization/original-desert-shop-workplaces.mjs';
import {originalShopWares} from '../../../../../src/civilization/original-shop-wares.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../../../../src/civilization/placement-stage.mjs';
import {settlementClassForSite} from '../../../../../src/civilization/settlement-identity.mjs';
import {openPinnedBuilderSources} from '../../../../../tools/civilization/pinned-builder-sources.mjs';
import {readOriginalGeometryTransfer} from '../../../../../tools/civilization/original-geometry-transfer.mjs';
import {openOriginalServiceProduction,writeOriginalServiceProduction} from '../../../../../tools/civilization/write-original-service-production.mjs';

const [builder,production,output,transfer,paidPath,reviewPath,...extra]=process.argv.slice(2);
assert.ok(reviewPath&&!extra.length);
const started=performance.now();
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const pointer=(sha256,id)=>'sha256:'+sha256+'#'+id;
async function readJson(path){
 const bytes=await readFile(path);
 return {data:JSON.parse(path.endsWith('.gz')?gunzipSync(bytes):bytes),sha256:hash(bytes)};
}
const [{builderHead,builderTree,git,inherited,sources},paid,review]=await Promise.all([
 openPinnedBuilderSources(builder),readJson(paidPath),readJson(reviewPath)]);
const {canonicalId,sourceVersion,identity,release,manifestSha256,workerSha256}=paid.data;
const contract=originalDesertShopWorkplaces.find(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion);
const original=sources.get(canonicalId), ware=originalShopWares.find(row=>row.canonicalId===canonicalId);
assert.ok(contract&&original&&ware);
assert.equal(original.version,sourceVersion);
assert.equal(original.sourceBlob,git('rev-parse',builderHead+':'+original.sourcePath));
assert.deepEqual([paid.data.installedTradeUI,paid.data.processColdRecovery,paid.data.errors,
 paid.data.productionAdmitted,paid.data.ordinaryCityQualified],[true,true,[],false,false]);
const sale=JSON.parse(paid.data.purchase.outcome);
const stock=paid.data.deliveries.map(row=>({revision:row.revision,outcome:JSON.parse(row.outcome)}))
 .find(({outcome})=>outcome.merchantId===canonicalId&&outcome.itemId===ware.item.id);
assert.deepEqual([sale.merchantId,sale.itemId,sale.side,sale.quantity,sale.totalUnits],[canonicalId,ware.item.id,'buy',1,120]);
assert.ok(stock&&stock.revision<paid.data.purchase.revision&&paid.data.workday.actor.grounded&&paid.data.workday.completedCycles>=1);
assert.equal(paid.data.workday.intent,contract.intents.rest[contract.publicShift]);
assert.ok(paid.data.movement.completed.length>0&&paid.data.movement.completed.every(({reached})=>reached.onGround&&!reached.creative));
assert.deepEqual(paid.data.movement.stalls,[]);
const {visualApproval,scope,paidReportSha256,terrain,visual,reviewerDecision}=review.data;
assert.deepEqual([visualApproval,scope,paidReportSha256],[true,identity,paid.sha256]);
assert.ok(typeof reviewerDecision==='string'&&reviewerDecision.trim().length>0);
assert.deepEqual(visual.required,['frontage','rear','entrance','original-fittings']);
assert.ok(visual.views.length>=7&&visual.required.every(kind=>visual.views.some(view=>view.coverage.includes(kind))));
const reportDirectory=dirname(reviewPath);
const reports=new Map();
const observedViews=new Set();
for(const {reportPath,reportSha256,id,screenshotFile,screenshotSha256,coverage} of visual.views){
 assert.ok(coverage.length&&coverage.every(kind=>visual.required.includes(kind)));
 assert.ok(!observedViews.has(screenshotSha256)&&/^[a-f0-9]{64}$/.test(screenshotSha256));
 observedViews.add(screenshotSha256);
 const path=resolve(reportDirectory,reportPath);
 if(!reports.has(path)) reports.set(path,await readJson(path));
 const report=reports.get(path);
 assert.equal(report.sha256,reportSha256);
 assert.deepEqual([report.data.identity,report.data.canonicalId,report.data.sourceVersion,report.data.release,
  report.data.manifestSha256,report.data.workerSha256,report.data.expected,report.data.errors],
 [identity,canonicalId,sourceVersion,release,manifestSha256,workerSha256,paid.data.expected,[]]);
 const capture=report.data.captures.find(view=>view.id===id);
 assert.equal(capture.sha256,screenshotSha256);
 assert.deepEqual([capture.observed.pose.onGround,capture.observed.pose.creative,capture.observed.glError,capture.observed.contextLost],
 [true,false,0,false]);
 assert.ok(capture.observed.phase>=720000&&capture.observed.phase<750000&&capture.observed.sun>.25);
 const png=await readFile(resolve(reportDirectory,screenshotFile));
 assert.deepEqual([hash(png),png.subarray(0,8).toString('hex')],[screenshotSha256,'89504e470d0a1a0a']);
 if(coverage.includes('original-fittings')) assert.ok(capture.observed.pack5DrawCalls>0);
}
assert.equal(terrain.length,2);
const siteProofs=await Promise.all(terrain.map(async ({reportPath,placementPath,pavingPath})=>{
 const [report,sourceBytes,pavedBytes]=await Promise.all([readJson(resolve(reportDirectory,reportPath)),
  readFile(resolve(reportDirectory,placementPath)).then(gunzipSync),
  readFile(resolve(reportDirectory,pavingPath)).then(gunzipSync)]);
 const data=report.data;
 const originalScope={seed:data.seed,site:data.site.id,generator:data.generator};
 assert.deepEqual([data.builderHead,data.builderTree,data.saveUnchanged,data.site.biome,settlementClassForSite(data.site.id)],
  [builderHead,builderTree,true,'desert','city']);
 const sourceRow=data.results.find(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion);
 assert.equal(sourceRow.state,'native-placement');
 const {accepted}=sourceRow;
 assert.ok(accepted.foundations>0&&accepted.mountedEntrances.length&&accepted.interiors.workday.verifiedMovementTicks.every(ticks=>ticks>0));
 assert.deepEqual([accepted.turns,hash(sourceBytes)],[contract.turns,accepted.stageSha256]);
 assert.ok(consecutiveVillageRoadStages(sourceBytes.toString(),pavedBytes.toString(),originalScope));
 const {stage}=openVillagePlacementStage(pavedBytes.toString(),originalScope);
 const plot={canonicalId,sourceVersion,turns:contract.turns,origin:accepted.origin};
 assert.deepEqual(stage.plots,[plot]);
 return {scope:originalScope,plot,report:report.sha256,placement:accepted.stageSha256,paving:hash(pavedBytes),entrances:accepted.mountedEntrances.length};
}));
assert.equal(new Set(siteProofs.map(({scope})=>scope.seed)).size,siteProofs.length);
const active=siteProofs.find(({scope})=>scope.site===identity.site);
assert.deepEqual([active.placement,active.paving],paid.data.expected);

const [{catalog,packet,geometry},{blueprint,archiveRead},{createTradeFixtureContract}]=await Promise.all([
 openOriginalServiceProduction(production,{builderHead,builderTree}),
 readOriginalGeometryTransfer(inherited,original,transfer),
 import(pathToFileURL(resolve(builder,'tools/building-pool/fixture-placement-contracts.mjs')))]);
assert.ok(!packet.admissions.some(row=>row.canonicalId===canonicalId)&&!catalog.sources.some(row=>row.canonicalId===canonicalId));
const placement=createTradeFixtureContract(blueprint,{sourceVersion,turns:contract.turns,maxFoundationCells:3000});
assert.ok(siteProofs.every(site=>site.entrances===placement.entrances.length));
const payload=Buffer.from(JSON.stringify(blueprint));
assert.deepEqual([hash(payload),blueprint.id,blueprint.extents.x,blueprint.extents.z],
 [sourceVersion,canonicalId,contract.extents.x,contract.extents.z]);
catalog.sources.push({...original,sourceSelection:'bounded'});
catalog.geometry.records.push({canonicalId,version:sourceVersion,sourcePath:original.sourcePath,
 sourceExport:original.sourceExport,sourceBlob:original.sourceBlob,producerId:blueprint.id,bytes:payload.length});
geometry[sourceVersion]='ordinary-desert-production/services';
const entry={canonicalId,sourceVersion,turns:contract.turns,classes:['city'],item:ware.item.id,role:contract.occupation,
 source:{path:original.sourcePath,blob:original.sourceBlob},placement,terrainEvidence:siteProofs,
 native:pointer(active.report,canonicalId),placementReceipt:pointer(active.paving,canonicalId),
 functional:pointer(paid.sha256,canonicalId),originalVisual:pointer(review.sha256,canonicalId)};
const generated=await writeOriginalServiceProduction({output,builderHead,builderTree,catalog,packet,geometry,
 entries:[entry],payloads:new Map([[sourceVersion,payload]]),candidateOnly:true});
console.log(JSON.stringify({...generated,archiveReads:Number(archiveRead),milliseconds:Math.round(performance.now()-started)}));
