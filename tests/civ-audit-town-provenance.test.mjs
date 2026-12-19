import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {openProductionBoundedSettlementCatalog} from '../src/civilization/bounded-building-source.mjs';
import {createBuildingCatalog} from '../assets/civilization/seed42/catalog-runtime.mjs';
import {mkdtemp,rmdir,unlink} from 'node:fs/promises';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {storageForVillageImage} from '../tools/civilization/village-plot-replay.mjs';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {openPendingTownCaptureContext,bindPendingTownCapture,createTownRoadDiagnosticCapture} from '../tools/civilization/capture-town-road-diagnostic.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
test('pending provenance requires its independent manifest pin before touching companion files', async t=>{
 const scratch=await mkdtemp(join(tmpdir(),'pending-town-negative-'));t.after(async()=>{
  for(const name of ['pending-capture.json','baseline-approvals.json.gz','decision.json','must-not-capture.json'])
   await unlink(join(scratch,name)).catch(e=>{if(e.code!=='ENOENT')throw e;});
  await rmdir(scratch);
 });
 const manifestPath=join(scratch,'pending-capture.json');await writeFile(manifestPath,'{}');
 await assert.rejects(()=>openPendingTownCaptureContext({manifestPath,manifestSha256:'0'.repeat(64)}),/manifest pin/);
 await assert.rejects(()=>openPendingTownCaptureContext({manifestPath,manifestSha256:sha('{}')}),/Invalid pending/);
});
const folder=process.env.MYTHWROUGHT_PENDING_TOWN_FROZEN_CONTROL;
test('checked fresh ordinary provenance only, with exact genuine pending-only Coppermarket input', {skip:!folder}, async t=>{
 const scratch=await mkdtemp(join(tmpdir(),'pending-town-'));t.after(async()=>{
  for(const name of ['pending-capture.json','baseline-approvals.json.gz','decision.json','must-not-capture.json'])
   await unlink(join(scratch,name)).catch(e=>{if(e.code!=='ENOENT')throw e;});
  await rmdir(scratch);
 });
 const base=await readFile(join(folder,'base/assets/civilization/ordinary-desert-production/production-approvals.json.gz'));
 const decision=await readFile(join(folder,'pending/decision.json'));
 const effective=gunzipSync(await readFile(join(folder,'pending/production-approvals.json.gz')));
 const {pins}=await import(pathToFileURL(join(folder,'pending/catalog-pins.mjs')));
 assert.equal(sha(gunzipSync(base)),'2a9b4ddabda173c533b1b2935ee6bd4722042d997998952d8a3b6d079d10043a');
 assert.equal(sha(effective),'a1bf05ba074f8e5e114ffc167b17ec41abf9a784ee219ca881ad3a6f536bc5fa');
 const loaded=await openProductionBoundedSettlementCatalog('http://localhost/pinned/',{...pins,createBuildingCatalog,
  fetchGeometry:async url=>new Response(gunzipSync(await readFile(join(folder,'pending',url.pathname.split('/').at(-1)+'.gz'))))});
 assert.equal(loaded.qualifiedVersions,218);
 assert.equal(sha(decision),'8b29600481c969a11e914ff0f181ca960e9456796b9ccdf0c5ec346920819185');
 const scope={site:'civ:surface-v1:2131249359:6:5',seed:2131249359,generator:'mythwrought-world-ascension-v120'};
 const manifest={schema:'mythwrought.pending-town-native-capture.v1',scope,canonicalId:'r1:greenhouse:desert:medium:001',
   baselineApprovalSha256:sha(gunzipSync(base)),pendingDecisionSha256:sha(decision),effectiveApprovalSha256:sha(effective),
   effectiveIndexSha256:pins.expectedIndexSha256};
 const bytes=JSON.stringify(manifest);
 await writeFile(join(scratch,'pending-capture.json'),bytes);
 await writeFile(join(scratch,'baseline-approvals.json.gz'),base);
 await writeFile(join(scratch,'decision.json'),decision);
 const contextInput={manifestPath:join(scratch,'pending-capture.json'),manifestSha256:sha(bytes),pins,effectiveApprovalBytes:effective,expectedBuilderTree:"37724a4ae58188243c8482dc97f36ba1cdc39b37"};
 await assert.rejects(()=>openPendingTownCaptureContext({...contextInput,manifestSha256:'0'.repeat(64)}),/manifest pin/);
 await writeFile(join(scratch,'baseline-approvals.json.gz'),await readFile(join(folder,'pending/production-approvals.json.gz')));
 await assert.rejects(()=>openPendingTownCaptureContext(contextInput),/baseline pin/);
 await writeFile(join(scratch,'baseline-approvals.json.gz'),base);
 await writeFile(join(scratch,'decision.json'),Buffer.concat([decision,Buffer.from(' ')]));
 await assert.rejects(()=>openPendingTownCaptureContext(contextInput),/decision pin/);
 await writeFile(join(scratch,'decision.json'),decision);
 await assert.rejects(()=>openPendingTownCaptureContext({...contextInput,effectiveApprovalBytes:Buffer.from(effective.toString().replace('production-building','replaced--building'))}),/loader pin/);
 const c=await openPendingTownCaptureContext(contextInput);
 assert.equal(loaded.catalog.get(c.target.canonicalId).sourceVersion,c.target.sourceVersion);
 assert.equal(c.baseline.versions,217);assert.equal(c.effective.versions,218);
 const native=JSON.parse(await readFile(join(folder,'summary.json.1.stages.json')));
 assert.equal(sha(native.placement),'3992920ba3ed65b8cf34c66d4b96fe098e80d41251ce789fe8c3f4076f4ed2a1');
 const stage=openVillagePlacementStage(native.placement,scope).stage;
 const surveyed=stage.plots.map(a=>({entry:{canonicalId:a.canonicalId,sourceVersion:a.sourceVersion},candidate:{plan:{origin:a.origin,turns:a.turns}}}));
 const input={...native,scope,stage,surveyed,pristineBefore:stage.before,selection:{production:true,fresh:true,primary:true,regional:false}};
 assert.throws(()=>bindPendingTownCapture(c,{...input,selection:{...input.selection,fresh:false}}),/fresh stock/);
 assert.throws(()=>bindPendingTownCapture(c,{...input,selection:{...input.selection,regional:true}}),/fresh stock/);
 assert.throws(()=>bindPendingTownCapture(c,{...input,pristineBefore:{...stage.before,manual14:['foreign']}}),/pristine before/);
 assert.throws(()=>bindPendingTownCapture(c,{...input,surveyed:surveyed.slice(1)}),/stock survey/);
 const p=bindPendingTownCapture(c,input);
 assert.equal(p.mode,'ordinary-native-selected');assert.equal(p.pristineBeforeSha256,'9df1828309c40753f95c2af334e9e8c353062d787fb90dd0f01b9352a426a244');
 assert.deepEqual(p.target.origin,[4920,9,4094]);
 assert.throws(()=>bindPendingTownCapture(c,{...input,paving:input.placement}),/Nonconsecutive/);
 const {stage:paved}=openVillagePlacementStage(native.paving,scope);
 const road=new Map(paved.road.map(({at,state})=>[at.join(','),state]));
 const receiptOnlyWorld={seed:scope.seed,base:{generationProfile:{generator:scope.generator}},
   save:()=>JSON.parse(paved.staged.base[0]),get:(...at)=>road.get(at.join(','))?.id,getPack2State:(...at)=>road.get(at.join(','))};
 const refusePath=join(scratch,'must-not-capture.json');
 await assert.rejects(()=>createTownRoadDiagnosticCapture(refusePath)({...native,scope,
   storage:storageForVillageImage(scope.seed,paved.staged),reopened:{source:'primary',world:receiptOnlyWorld},
   services:{ok:false,beds:16,minimumResidents:16,missing:['test-only role refusal']},provenance:p}),/Successful mounted stock services/);
 await assert.rejects(()=>readFile(refusePath),{code:'ENOENT'});
 assert.throws(()=>bindPendingTownCapture(c,{...input,scope:{...scope,site:'civ:surface-v1:2131249359:5:-1'}}),/scope/);
});
