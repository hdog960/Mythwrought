import assert from 'node:assert/strict';import {readFile,writeFile,mkdir} from 'node:fs/promises';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';import {join} from 'node:path';
import {openOrdinaryDesertProduction} from '../../src/civilization/ordinary-desert-production.mjs';import {openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';import {planInitialPrestigeFrontage} from './plan-initial-prestige-frontage.mjs';
import {openForestTownCandidateReview,verifyForestTownCandidateStagePair,describeForestTownCandidateContext} from './forest-town-candidate-receiver.mjs';import {createPrestigeLotBudget,LOT_DEADLINE_MS} from './prestige-lot-budget.mjs';
const [builder,requestPath,requestPin,output,mode,...extra]=process.argv.slice(2);
assert(builder&&requestPath&&/^[a-f0-9]{64}$/.test(requestPin??'')&&output&&!extra.length&&(mode===undefined||mode==='--describe-site'),'BUILDER REQUEST REQUEST_SHA256 NEW_OUTPUT [--describe-site]');
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o)),start=performance.now();
const bytes=await readFile(requestPath);assert.equal(sha(bytes),requestPin);const request=JSON.parse(bytes);
const {site,alternate,heldLots,bounds,beforeArchive,archiveSha256,beforeSha256}=request;
assert(/^[a-f0-9]{64}$/.test(archiveSha256)&&/^[a-f0-9]{64}$/.test(beforeSha256)&&typeof beforeArchive==='string'&&bounds.maxChecks===1&&bounds.targetScores===1);
const evidence=await readFile(beforeArchive);assert.equal(sha(evidence),archiveSha256);const archived=JSON.parse(gunzipSync(evidence));
const scope=villagePlacementStageScope(archived.placement);assert(scope);
const {stage}=openVillagePlacementStage(archived.placement,scope);const archivedBefore=stage.before;assert.equal(hash(archivedBefore),beforeSha256);
// Historical v120 archives can predate the Pack3 bank. This explicit empty-bank migration never changes existing bytes.
const before=Object.hasOwn(archivedBefore,'pack3')?archivedBefore:{...archivedBefore,pack3:[null,null]};
assert(before.pack3.every(v=>v===null),'pristine candidate requires empty Pack3 owner');
const [seed,rx,rz]=site.id.split(':').slice(2).map(Number);assert.equal(scope.seed,seed);assert.equal(scope.generator,'mythwrought-world-ascension-v120');
const assets=new URL('../../assets/civilization/',import.meta.url);
const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
const handle=await openForestTownCandidateReview({builder,stock,site,alternate,heldLots});assert(handle,'Forest Town source/role/class not eligible');
const storage=draftVillagePlacementStorage(seed,before),opened=openM2World(storage,planM2WorldChoice(String(seed)));assert.equal(opened.source,'primary');assert.equal(opened.world.seed,seed);
const world=opened.world;mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
const readback=readVillagePlacementSave(storage,seed,{includePack3:true});assert.deepEqual(readback,before);
const currentBeforeSha256=hash(readback);assert.equal(currentBeforeSha256,request.currentBeforeSha256);
const context=describeForestTownCandidateContext(handle,{site,world,catalog:handle.catalog,source:handle.source});
if(mode==='--describe-site'||!context.ok){
  assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}),before);
  await mkdir(output);
  const summary={ok:false,state:mode==='--describe-site'?'stock-descriptor-only':context.reason,descriptor:context,scope:handle.scope,source:handle.source,archivedBeforeSha256:beforeSha256,beforeSha256:currentBeforeSha256,sourceUnchanged:true,authority:'none',admitted:false,installed:false};
  await writeFile(join(output,'descriptor.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(summary));if(!context.ok)process.exitCode=1;
}else{
const result=await planInitialPrestigeFrontage({world,storage,site,catalog:handle.catalog,source:handle.source,beforeSha256:currentBeforeSha256,siteSha256:hash(site),bounds,forestTownCandidate:handle,lotBudget:createPrestigeLotBudget(()=>performance.now(),start+LOT_DEADLINE_MS),
 buildHearthsDoorSuccessor(blueprint){assert.equal(hash(blueprint),handle.source.sourceVersion);return buildReviewedHearthOverlay(blueprint,handle.source.sourceVersion,{fixtureOverlays:{[blueprint.id]:{sourceVersion:handle.source.sourceVersion,overrides:[]}}},buildHearthsDoorSuccessor);}});
assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}),before);
const {pair,...summary}=result;await mkdir(output);
if(pair){assert(verifyForestTownCandidateStagePair(handle,pair,currentBeforeSha256));const b=JSON.stringify(pair)+'\n';await writeFile(join(output,'pair.json'),b,{flag:'wx'});summary.pairSha256=sha(b);}
Object.assign(summary,{requestPin,scope:handle.scope,source:handle.source,archivedBeforeSha256:beforeSha256,beforeSha256:currentBeforeSha256,milliseconds:Math.round(performance.now()-start),sourceUnchanged:true,authority:'detached-only',grantsAuthority:false,admitted:false,installed:false});
await writeFile(join(output,'summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(summary));if(!result.ok)process.exitCode=1;

}
