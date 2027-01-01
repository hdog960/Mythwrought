import assert from'node:assert/strict';
import {createHash} from'node:crypto';
import {readFileSync,writeFileSync} from'node:fs';
import {pathToFileURL} from'node:url';
import {materialWorkshops} from'../../src/civilization/original-material-workshops.mjs';
import {stonemasons} from'../../src/civilization/original-stonemasons.mjs';
import {villageLumberyardForPlot} from'../../src/civilization/original-village-lumberyards.mjs';
import {originalModuleStaticPlacements} from'../../src/civilization/settlement-materializer.mjs';
import {resolveOriginalManual14Construction} from'../../src/civilization/manual14-expanded-world.mjs';
import {openOrdinaryDesertProduction} from'../../src/civilization/ordinary-desert-production.mjs';
import {verifyMaterialWorkshopNative} from'./material-workshop-native.mjs';
import {verifyStonemasonNative} from'./stonemason-native-exact.mjs';
function exactYardExteriorRole(plot){if(plot.canonicalId!=='r3:lumberyard:desert:medium:3'||plot.sourceVersion!=='2a26dd73d4887800567ac45dff143cdb74ff7dedadf48d7775808e1704282009'||plot.turns!==0)return null;const row=villageLumberyardForPlot(plot);return row?.placementContractSha256==='bdfc830823a1e21e762bf60636befd259e32c5e969755945253d2f9cb646ff4f'&&row.classification==='village'&&row.biome==='desert'&&row.occupation==='lumber-worker'&&row.extents.x===41&&row.extents.z===38&&plot.turns===0&&(plot.placementContractSha256===undefined||plot.placementContractSha256===row.placementContractSha256)?row:null;} 
function exactMaterialExteriorRole(plot){const yard=exactYardExteriorRole(plot),rows=[...materialWorkshops,...stonemasons,...(yard?[yard]:[])].filter(s=>s.canonicalId===plot.canonicalId&&s.sourceVersion===plot.sourceVersion);assert.equal(rows.length,1,'Unregistered or ambiguous exact material-workshop source');return rows[0];}
function exactNativeFamily(nativeBytes,pairBytes){const n=JSON.parse(nativeBytes);assert.equal(n.results?.length,1);const r=n.results[0],row=exactMaterialExteriorRole({canonicalId:r.canonicalId,sourceVersion:r.sourceVersion,turns:0});assert(row.occupation!=='lumber-worker','Lumberyard must use separate exact stock village-yard native/role verifier, not workshop native conversion');return stonemasons.includes(row)?verifyStonemasonNative(nativeBytes,pairBytes):verifyMaterialWorkshopNative(nativeBytes,pairBytes);}
import {inspectSavedVillageStage} from'./village-plot-replay.mjs';
import {sourceOwnerKeys} from'../../tests/helpers/civ-prestige-visual-views.mjs';
import {materialBalancedShellPlan,balancedShellSight,validateMaterialShellFramingPlan,assertFreshMaterialComposition} from'./material-balanced-shell-plan.mjs';
import {validateShopWarmExteriorSeats,captureShopWarmExterior} from'./shop-warm-exterior-plan-union-private-DOT.mjs';
import{withQualificationCanvasMode}from'../../tests/helpers/civ-qualification-owned-canvas-mode.mjs';
import{awaitOwnedCanvasLayout}from'../../tests/helpers/civ-shop-owned-canvas-readiness.mjs';
import{projectSourceEnvelopeBounds,requireFullSourceEnvelope}from'./source-composition-screen.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v)),hex=/^[a-f0-9]{64}$/,vec=(v,int=false)=>Array.isArray(v)&&v.length===3&&v.every(int?Number.isSafeInteger:Number.isFinite);
export const MATERIAL_EXTERIOR_VIEWPORT=Object.freeze({width:932,height:520});
export const MATERIAL_EXTERIOR_CANVAS=Object.freeze({width:596,height:459,aspect:774/596});
export const MATERIAL_WIDE_VIEWPORT=Object.freeze({width:1600,height:656});
export const MATERIAL_WIDE_CANVAS=Object.freeze({width:1252,height:595,aspect:1252/595});
export function materialExteriorDrawingSize(plan){const {width,height}=plan.canvas;assert(Number.isSafeInteger(width)&&Number.isSafeInteger(height)&&width>0&&height>0&&plan.aspect===width/height);return {width,height};}
export function validateMaterialExteriorCanvas(actual,plan){
 assert.deepEqual([actual.width,actual.height],[plan.canvas.width,plan.canvas.height],'Actual stock scene dimensions differ from sealed exterior plan');
 assert.equal(actual.aspect,plan.aspect,'Actual renderer aspect differs from sealed exterior plan');return true;
}
export function materialExteriorIdentity({scope,plot,blueprint,manifestSha256,pairSha256,nativeReportSha256}){
 const row=exactMaterialExteriorRole(plot);
 assert(row&&plot.turns===0,'Unregistered exact material-workshop source');
 assert.equal(blueprint.id,row.producerId??row.canonicalId);assert.equal(hash(blueprint),plot.sourceVersion,'Workshop source payload changed');
 for(const v of [manifestSha256,pairSha256,nativeReportSha256,plot.sourceVersion])assert.match(v,hex);
 return {scope,plot,sourceVersion:plot.sourceVersion,sourcePayloadSha256:plot.sourceVersion,manifestSha256,pairSha256,nativeReportSha256};
}
export function validateMaterialWarmExteriorPlan(plan,input,{fresh=false}={}){
 const {scope,plot,blueprint}=input,actual=materialExteriorIdentity(input),row=exactMaterialExteriorRole(plot);
 assert.equal(plan.schema,'mythwrought.material-workshop-warm-exterior-plan.v1');
 for(const [k,v]of Object.entries(actual))assert.deepEqual(plan[k],v,'Exterior plan identity or seal changed: '+k);
 const wide=plan.canvasMode==="balanced-wide-v1";assert.equal(plan.aspect,(wide?MATERIAL_WIDE_CANVAS:MATERIAL_EXTERIOR_CANVAS).aspect);assert.deepEqual(plan.viewport,wide?MATERIAL_WIDE_VIEWPORT:MATERIAL_EXTERIOR_VIEWPORT);assert.deepEqual(plan.canvas,wide?MATERIAL_WIDE_CANVAS:MATERIAL_EXTERIOR_CANVAS);assert(['strict','complete-union'].includes(plan.coverageMode));
 const [x,y,z]=plot.origin,rows=originalModuleStaticPlacements(blueprint,plot.sourceVersion).map(p=>({...p,at:p.at.map((n,i)=>n+plot.origin[i])})),owners=sourceOwnerKeys(rows),covered=new Set(),labels=new Set();
 assert.deepEqual(plan.owners,owners);assert.deepEqual(plan.uncovered,[]);assert(plan.views?.length>0&&plan.views.length<=6);
 for(const v of plan.views){assert(typeof v.label==='string'&&v.label&&!labels.has(v.label)&&vec(v.seat,true)&&vec(v.target));labels.add(v.label);assert(v.seat[0]<x||v.seat[0]>=x+row.extents.x||v.seat[2]<z||v.seat[2]>=z+row.extents.z,'Exterior seat inside exact source');assert(v.countable?.length>0&&new Set(v.countable).size===v.countable.length&&v.countable.every(k=>owners.includes(k)));for(const k of v.countable)covered.add(k);}
 assert(owners.every(k=>covered.has(k)),'Incomplete predicted source owner union');validateMaterialShellFramingPlan(plan);if(fresh)assertFreshMaterialComposition(plan);return {plan,rows,owners};
}
export async function prepareMaterialWarmExteriorPlan(sourceBytes,pairBytes,nativeBytes,manifestBytes,{catalog}={}){
 const blueprint=JSON.parse(sourceBytes),manifest=JSON.parse(manifestBytes),{paving}=JSON.parse(pairBytes),{scope,plot,nativeSha256,pairSha256}=exactNativeFamily(nativeBytes,pairBytes);assert(manifest.assets['./']&&sha(sourceBytes)===plot.sourceVersion);
 const row=exactMaterialExteriorRole(plot),input={scope,plot,blueprint,manifestSha256:sha(manifestBytes),pairSha256,nativeReportSha256:nativeSha256},identity=materialExteriorIdentity(input),aspect=MATERIAL_EXTERIOR_CANVAS.aspect;
 assert(catalog&&typeof catalog.get==='function','Exact staged catalog resolver required');
 const mounted=catalog.get(plot.canonicalId);assert.equal(mounted?.sourceVersion,plot.sourceVersion);assert.equal(hash(mounted.placement),row.placementContractSha256);
 const rows=originalModuleStaticPlacements(blueprint,plot.sourceVersion).map(p=>({...p,at:p.at.map((n,i)=>n+plot.origin[i])})),span=Math.max(row.extents.x,row.extents.z);
 return inspectSavedVillageStage(paving,world=>{
  const chosen=materialBalancedShellPlan(world,rows,{plot,aspect});
  const plan={schema:'mythwrought.material-workshop-warm-exterior-plan.v1',...identity,aspect,viewport:MATERIAL_EXTERIOR_VIEWPORT,canvas:MATERIAL_EXTERIOR_CANVAS,...chosen},checked=validateMaterialWarmExteriorPlan(plan,input,{fresh:true});validateShopWarmExteriorSeats(world,checked);return plan;
 },{allowCompactPack1:true,resolveManual14Source:source=>resolveOriginalManual14Construction(catalog,source)});
}
export async function assertMaterialExteriorLiveCanvas(page,plan){
 const actual=await page.evaluate(()=>{const canvas=document.querySelector('#scene'),rect=canvas.getBoundingClientRect();return {width:Math.round(rect.width),height:Math.round(rect.height),aspect:canvas.width/canvas.height};});
 return validateMaterialExteriorCanvas(actual,plan);
}
export async function captureMaterialWarmExterior(page,checked,identity,io){
 assertFreshMaterialComposition(checked.plan);if(checked.plan.canvasMode==="balanced-wide-v1"){const drawing=materialExteriorDrawingSize(checked.plan);return withQualificationCanvasMode(page,drawing,async()=>{const layout=await awaitOwnedCanvasLayout(page,drawing,{layoutBatch:true,record:async trace=>{await io.writeFile(io.file("source-exterior-layout.json"),JSON.stringify(trace,null,2)+"\n",{flag:"wx"});}});assert.equal(layout.measured.renderPreset,"balanced");return captureMaterialExteriorInMode(page,checked,identity,io);});}return captureMaterialExteriorInMode(page,checked,identity,io);
}
async function captureMaterialExteriorInMode(page,checked,identity,io){await assertMaterialExteriorLiveCanvas(page,checked.plan);
 const actual=await captureShopWarmExterior(page,checked,identity,io);
 for(const c of actual.receipt.visualUnion.captured){assert.equal(c.frame.camera.aspect,checked.plan.aspect,'Actual stock camera aspect differs from sealed exterior plan');const v=checked.plan.views.find(v=>v.label===c.label);assert(v,'Actual visual view outside sealed plan');if(!v.kind)requireFullSourceEnvelope({compositionEnvelope:projectSourceEnvelopeBounds(checked.rows,c.frame.camera)});}
 return actual;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [stage,s,p,n,m,out]=process.argv.slice(2);assert(out,'STAGE SOURCE PAIR NATIVE MANIFEST OUTPUT');const base=new URL('http://localhost/assets/civilization/'),{openOrdinaryDesertProduction:openStaged}=await import(pathToFileURL(stage+'/src/civilization/ordinary-desert-production.mjs').href),{catalog}=await openStaged({assets:base,fetcher:async url=>new Response(readFileSync(stage+'/assets/civilization/'+new URL(url).pathname.slice(base.pathname.length)))}),started=performance.now(),plan=await prepareMaterialWarmExteriorPlan(...[s,p,n,m].map(x=>readFileSync(x)),{catalog});writeFileSync(out,JSON.stringify(plan,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({owners:plan.owners.length,views:plan.views.length,coverageMode:plan.coverageMode,elapsedMs:performance.now()-started,uncovered:plan.uncovered}));
}


