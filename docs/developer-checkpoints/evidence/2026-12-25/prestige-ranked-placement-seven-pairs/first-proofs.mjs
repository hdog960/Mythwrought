/**
 * Recover the eight existing first proofs using the exact git objects at the
 * handoff base. Read-only. Print a reproducible ledger with source and stage pins.
 * node first-proofs.mjs GAME BUILDER INNS_JSON GEOMETRY_DIRECTORY > first-proofs.json
 */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [game,builder,innFile,geometry] = process.argv.slice(2);
assert(geometry,'GAME BUILDER INNS_JSON GEOMETRY_DIRECTORY');
const base='13a2fbe7f4b5df8760f4561274bab0dd48d3fce6';
const sources=[
  ['r1:inn:enchanted-forest:medium:005','24/moonweave-job-ready'],
  ['r1:inn:enchanted-forest:medium:003','25/claude-three-working-inns/moonmoss-inn-job-ready/site-1'],
  ['r4:schoolhouse:enchanted-forest:medium:02','24/pixel-enchanted-forest-medium-02-school-job-ready'],
  ['r4:schoolhouse:snow:large:01','24/pixel-snow-large-01-school-job-ready'],
  ['r4:civic-hall:snow:large:05','25/pixel-town-snow-large-05-job-ready'],
  ['r1:inn:desert:large:004','25/claude-three-working-inns/sunspire-inn-job-ready/site-1'],
  ['r3:watchtower:mountain:large:2','25/gizmo-mountain-large2-watchtower-verified-job-ready'],
  ['r2:bank:mountain:small:02','25/business-pool-03-finance/bank-mountain']
];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const hash=obj=>sha(JSON.stringify(obj));
const repoImport=name=>import(pathToFileURL(resolve(game,name)));
const {openPinnedBuilderSources,authenticatePinnedBlueprint}=await repoImport('tools/civilization/pinned-builder-sources.mjs');
const {readOriginalGeometryTransfer}=await repoImport('tools/civilization/original-geometry-transfer.mjs');
const {openVillagePlacementStage,consecutiveVillageRoadStages}=await repoImport('src/civilization/placement-stage.mjs');
const {originalInstitutionPlacement}=await repoImport('src/civilization/original-institution.mjs');
const {originalModulePlacement}=await repoImport('src/civilization/original-module-placement-contract.mjs');
const {builderHead,builderTree,inherited,sources:pins,git}=await openPinnedBuilderSources(builder);
const {createPlacementContract}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
const {createTradeFixtureContract}=await import(pathToFileURL(resolve(builder,'tools/building-pool/fixture-placement-contracts.mjs')));
const intrinsic=JSON.parse(readFileSync(innFile));
assert.deepEqual([intrinsic.builderHead,intrinsic.builderTree],[builderHead,builderTree]);
const rows=[];
for(const [canonicalId,short] of sources){
  const dir='docs/developer-checkpoints/evidence/2026-12-'+short;
  const [,category,biome,size]=canonicalId.split(':');
  const bank=category==="bank",inn=category==='inn',school=category==='schoolhouse',hall=category==='civic-hall',tower=category==='watchtower';
  const prestige=short.includes('moonweave'),claude=short.includes('claude');
  const firstFiles={};
  function get(key,name) {
    const path=dir+'/'+name;
    const bytes=execFileSync('git',['show',base+':'+path],{cwd:game,maxBuffer:32*1024*1024});
    const sha256=sha(bytes);
    assert.equal(sha(readFileSync(resolve(game,path))),sha256,'Changed first proof '+path);
    firstFiles[key]={path,sha256};
    return JSON.parse(bytes);
  }
  const receipt=get('receipt','job-ready-receipt.json');
  const pair=get('pair',claude||tower||bank?'native-pair.json':'pair.json');
  const native=get('native',prestige?'native-summary.json':claude||tower||bank?'native-report.json':'native.json');
  get('installed',school?'stock-report.json':hall?'report.json':prestige?'actual-report.json':'actual-job-report.json');
  const original=pins.get(canonicalId), sourceVersion=original.version;
  const {sourcePath,sourceBlob,sourceRef,sourceExport}=original;
  assert.equal(git('rev-parse',builderHead+':'+sourcePath),sourceBlob);
  assert.equal(inherited.get(canonicalId).sourceVersion,sourceVersion);
  assert.deepEqual([receipt.entry?.canonicalId??receipt.canonicalId??receipt.id??receipt.source,receipt.sourcePin??receipt.sourceVersion??receipt.version],[canonicalId,sourceVersion]);
  assert.equal(receipt.ordinarySitesVerified,1);
  if(!bank)assert.equal(receipt.catalogSitesRequired,2);
  assert.equal(receipt.admitted??receipt.cataloged,false);
  assert.equal(receipt.sites?.[0].evidence.gameplay.artifactSha256??receipt.evidence?.report??receipt.pins?.report??receipt.reportSha256, firstFiles.installed.sha256);
  if(hall) assert.equal(receipt.evidence.native,firstFiles.native.sha256);
  else assert.equal(receipt.sites?.[0].evidence.road.artifactSha256??receipt.pins?.pair??receipt.nativePairSha256??receipt.pairSha256,firstFiles.pair.sha256);
  if(claude) assert.equal(receipt.pins.native,firstFiles.native.sha256);
  const scope=pair.scope??{site:native.site.id,seed:native.seed,generator:native.generator};
  assert.equal(scope.generator,'mythwrought-world-ascension-v120');
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  const placement=openVillagePlacementStage(pair.placement,scope).stage;
  const paving=openVillagePlacementStage(pair.paving,scope).stage;
  const plot=placement.plots[0];
  assert.deepEqual(placement.plots,[{canonicalId,sourceVersion,origin:plot.origin,turns:plot.turns}]);
  assert.deepEqual(placement.plots,paving.plots);
  assert(paving.road.length>0);
  const placementSha256=sha(pair.placement),pavingSha256=sha(pair.paving);
  if(prestige){
    assert.equal(native.ok,true);assert.equal(native.sourceUnchanged,true);
    assert.equal(native.pairSha256,firstFiles.pair.sha256);
    assert.deepEqual(native.proposal.scope,scope);
    assert.deepEqual(native.proposal.pose,{origin:plot.origin,turns:plot.turns});
  } else {
    assert.deepEqual([native.builderHead,native.builderTree,native.site.id,native.seed,native.generator,native.site.biome],[builderHead,builderTree,scope.site,scope.seed,scope.generator,biome]);
    assert(native.saveUnchanged);
    const [result]=native.results;
    assert.deepEqual([result.canonicalId,result.sourceVersion,result.state],[canonicalId,sourceVersion,'native-placement']);
    const accepted=result.accepted;
    assert.deepEqual([accepted.origin,accepted.turns,accepted.stageSha256,accepted.pavedStageSha256],[plot.origin,plot.turns,placementSha256,pavingSha256]);
  }
  assert(['.json','.json.gz'].some(ext=>existsSync(resolve(geometry,sourceVersion+ext))),'Missing source transfer '+canonicalId);
  const {blueprint}=await readOriginalGeometryTransfer(inherited,original,geometry);
  assert.equal(authenticatePinnedBlueprint(blueprint,original),sourceVersion);
  let placementSource;
  if(inn){
    const row=intrinsic.results.find(x=>x.canonicalId===canonicalId);
    assert.deepEqual([row.state,row.sourceVersion,row.producer],['native-compatible',sourceVersion,{path:sourcePath,blob:sourceBlob}]);
    placementSource=row.placement;
    assert.equal(hash(placementSource),prestige?native.source.placementContractSha256:receipt.contract);
  } else if(bank) {
    assert.equal(receipt.nativeReportSha256,firstFiles.native.sha256);
    assert.equal(hash(get('source','original.json')),sourceVersion);
    placementSource=createPlacementContract(createTradeFixtureContract(blueprint,{sourceVersion,turns:0,maxFoundationCells:3000}));
  } else placementSource=tower?originalModulePlacement(blueprint,sourceVersion,biome):originalInstitutionPlacement(blueprint,sourceVersion).placement;
  assert(placementSource.orientations.includes(plot.turns));
  const contract=createPlacementContract({...placementSource,orientations:[plot.turns]});
  const turnContractSha256=hash(contract);
  if(bank) assert.equal(turnContractSha256,receipt.placementContractSha256);
  if(school) assert.equal(turnContractSha256,receipt.entry.placementContractSha256);
  if(hall) assert.equal(turnContractSha256,'7f23a920606c1563c482c12e9c86cc7190d420b2ffa9328517ba69afa348fe9e');
  const classification=prestige?native.pendingIntrinsic.settlement:native.site.classification;
  rows.push({canonicalId,sourceVersion,sourcePath,sourceBlob,sourceRef,sourceExport,biome,size,classification,
    dimensions:contract.dimensions,sourceOrientations:placementSource.orientations,
    nativePlacementSha256:hash(placementSource),turnContractSha256,first:{...scope,origin:plot.origin,turns:plot.turns,
      roadCells:paving.road.length,placementSha256,pavingSha256,nativeReportedMs:native.milliseconds,files:firstFiles}});
}
process.stdout.write(JSON.stringify({base,builderHead,builderTree,rows},null,2)+'\n');
