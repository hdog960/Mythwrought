import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deriveMaterialInteriorScope,deriveMaterialInteriorRayProof,verifyMaterialInteriorRayScope,verifyMaterialInteriorFrame,verifyMaterialInteriorPhysical} from './helpers/civ-material-strict-interior-visual.mjs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';
import {verifyCapturedCanvasRaster} from './helpers/civ-owned-canvas-raster.mjs';
const root=new URL('../docs/developer-checkpoints/evidence/2026-12-29/temperate-carpenter-730/artifacts/',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex'),blob=h=>{const b=readFileSync(new URL(h,root));assert.equal(sha(b),h);return b},j=h=>JSON.parse(blob(h));
const blueprint=j('ae8186ffbac8ca4a0e4f80fd2420af93b81bd8d362f97eb37a4e1cde1234a296'),pair=j('6ae483484f5450b160135f8e4138138669bade89b9752f84dc4e7ae569ffb010'),stage=openVillagePlacementStage(pair.paving,villagePlacementStageScope(pair.placement)).stage,scope=deriveMaterialInteriorScope({blueprint,plot:stage.plots[0],stage}),ray=j('6313a8efc841a76732f24971d3603f034976d461adeb5efacdcd2e210c06fc4c'),d=j('7db3e1f70cae2dd8475d68bbf7666f8cfc4b26ab34d9d175176cad53516e43dd'),a=d.capture;
const inputs={target:ray.target,seat:ray.seat,priorFrame:a.priorFrame,expectedOwners:ray.prediction.visible};
test('actual retained cold recovery immutable full shell, nine owners, genuine strict frame and PNG',()=>{
 assert(d.ready&&d.noRoleReplay&&d.noTrade&&d.noSave&&d.closed&&d.originalUntouched);
 assert.equal(scope.rows.length,1911);assert.equal(scope.physical.length,1049);assert.equal(scope.physicalSha256,a.shellPhysicalSha256);
 assert.equal(a.stable.length,4);assert.equal(verifyMaterialInteriorRayScope(scope,ray).length,3);
 verifyMaterialInteriorPhysical(scope,a.beforePhysical);verifyMaterialInteriorPhysical(scope,a.afterPhysical);
 for(const [i,v] of a.stable.entries()){if(i)assert.equal(v.frame.frame,a.stable[i-1].frame.frame+1);assert(verifyMaterialInteriorFrame(scope,v.frame,{...inputs,...v}).ready);}
 const png=blob('00201fb8a75c7bd126f83605e2781dab154c11c64fc8007e38e1e7ac12b940cd');
 assert.equal(sha(png),a.imageSha256);assert.deepEqual(verifyCapturedCanvasRaster(png,a.beforeCanvas,a.afterCanvas,a.beforeLocator,a.afterLocator,a.beforeCanvas.drawing),a.raster);
 assert.equal(d.rejectedOriginalColdPng,'8ec9df3b925dcf8e63678ab405bd7faf9e8fb8e0acc839d3760e0ffa98a50b28');assert.notEqual(d.rejectedOriginalColdPng,a.imageSha256);
});
test('wrong source, omitted source owners, invented wall and incomplete physical rows refuse',()=>{
 assert.throws(()=>deriveMaterialInteriorScope({blueprint:{...blueprint,modules:blueprint.modules.slice(1)},plot:stage.plots[0],stage}));
 assert.throws(()=>verifyMaterialInteriorRayScope(scope,{...ray,prediction:{...ray.prediction,visible:ray.prediction.visible.slice(1)}}));
 assert.throws(()=>verifyMaterialInteriorRayScope(scope,{...ray,left:[]}));
 assert.throws(()=>verifyMaterialInteriorRayScope(scope,{...ray,left:[{...ray.left[0],owner:'false'}]}));
 assert.throws(()=>verifyMaterialInteriorPhysical(scope,a.beforePhysical.slice(1)));
});
test('preview, GL fault, pending pack page, stale frame and shifted seat refuse',()=>{
 const v=a.stable[0],opts={...inputs,...v};
 for(const x of[{previewStatus:{active:true}},{faults:['fault']},{pack5Pending:1},{priorFrame:v.frame.frame},{seat:[ray.seat[0]+1,...ray.seat.slice(1)]}])assert.throws(()=>verifyMaterialInteriorFrame(scope,v.frame,{...opts,...x}));
});

test('current stock actual native bank rederives the exact original counter view and ray hits',async()=>{
 const {inspectSavedVillageStage}=await import('../tools/civilization/village-plot-replay.mjs'),{openOrdinaryDesertProduction}=await import('../src/civilization/ordinary-desert-production.mjs'),{resolveOriginalManual14Construction}=await import('../src/civilization/manual14-expanded-world.mjs');
 const assets=new URL('http://localhost/assets/civilization/'),{catalog}=await openOrdinaryDesertProduction({assets,fetcher:async url=>new Response(readFileSync(new URL('../assets/civilization/'+new URL(url).pathname.slice(assets.pathname.length),import.meta.url)))});
 const actual=await inspectSavedVillageStage(pair.paving,world=>deriveMaterialInteriorRayProof(world,scope,{seat:ray.seat,target:ray.target,aspect:ray.aspect}),{allowCompactPack1:true,resolveManual14Source:source=>resolveOriginalManual14Construction(catalog,source)});
 for(const key of ['prediction','samples','left','right'])assert.deepEqual(actual[key],ray[key]);
});
