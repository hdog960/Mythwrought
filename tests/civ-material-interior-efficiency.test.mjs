import assert from 'node:assert/strict';import{test}from'node:test';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{rememberMaterialInteriorPreflight,reuseMaterialInteriorPreflight}from'./helpers/civ-material-interior-preflight-cache.mjs';import{deriveMaterialInteriorScope}from'./helpers/civ-material-strict-interior-visual.mjs';import{screenProjectedMaterialInterior}from'../tools/civilization/material-interior-residency-rank.mjs';import{openVillagePlacementStage,villagePlacementStageScope}from'../src/civilization/placement-stage.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),art=new URL('../docs/developer-checkpoints/evidence/2026-12-29/temperate-carpenter-730/artifacts/',import.meta.url),blob=h=>{const b=readFileSync(new URL(h,art));assert.equal(sha(b),h);return JSON.parse(b);};
test('immutable exact real archived native counter preflight can reuse only exact target/aspect/source/manifest/pair',()=>{
 const blueprint=blob('ae8186ffbac8ca4a0e4f80fd2420af93b81bd8d362f97eb37a4e1cde1234a296'),pair=blob('6ae483484f5450b160135f8e4138138669bade89b9752f84dc4e7ae569ffb010'),report=blob('7db3e1f70cae2dd8475d68bbf7666f8cfc4b26ab34d9d175176cad53516e43dd'),proof=blob('6313a8efc841a76732f24971d3603f034976d461adeb5efacdcd2e210c06fc4c'),stage=openVillagePlacementStage(pair.paving,villagePlacementStageScope(pair.placement)).stage,scope=deriveMaterialInteriorScope({blueprint,plot:stage.plots[0],stage}),identity={manifestSha256:report.manifestSha256,pairSha256:report.pairSha256,nativeSha256:proof.nativeSha256},args={target:proof.target,aspect:proof.aspect},token=rememberMaterialInteriorPreflight(scope,identity,proof);
 assert.deepEqual(reuseMaterialInteriorPreflight(token,scope,identity,args),proof);
 for(const k of Object.keys(identity))assert.equal(reuseMaterialInteriorPreflight(token,scope,{...identity,[k]:'0'.repeat(64)},args),null);
 assert.equal(reuseMaterialInteriorPreflight(token,scope,identity,{...args,aspect:args.aspect+1e-12}),null);
 assert.equal(reuseMaterialInteriorPreflight(token,scope,identity,{...args,target:args.target.map((v,i)=>i===0?v+1e-9:v)}),null);
 assert.equal(reuseMaterialInteriorPreflight({},scope,identity,args),null);
 assert.throws(()=>reuseMaterialInteriorPreflight(token,{...scope,rows:scope.rows.slice(1)},identity,args));
 const other=reuseMaterialInteriorPreflight(token,scope,identity,args);other.left.length=0;assert.deepEqual(reuseMaterialInteriorPreflight(token,scope,identity,args),proof);
});
test('exact approved Mountain carpenter projected source screens known accepted A and risky B original; never caps owner count or grants placement',()=>{
 const base=new URL('../docs/developer-checkpoints/evidence/2026-12-29/scout-six-workshops-frostwake/311/',import.meta.url),blueprint=JSON.parse(readFileSync(new URL('repaired-source.json',base))),contract=JSON.parse(readFileSync(new URL('repaired-contract.json',base))),aspect=774/596,a=screenProjectedMaterialInterior({blueprint,contract,origin:[-19658,18,-25744],aspect}),b=screenProjectedMaterialInterior({blueprint,contract,origin:[17979,18,6413],aspect});
 assert.equal(a.authority,false);assert.equal(b.actualDrawProved,false);assert(a.results.some(x=>x.seat.join()=== '-19642,20,-25724'&&!x.highOuterGroundRisk));
 for(const seat of [[17994,20,6433],[17995,20,6433],[17994,20,6435],[17992,20,6433]]){const r=b.results.find(x=>x.seat.join()===seat.join());assert(r?.highOuterGroundRisk);assert.equal(r.outerGround.length,3);assert.equal(r.visible.length,18);}
 assert(b.preferred.length>0);assert(b.results.some(x=>!x.highOuterGroundRisk&&x.visible.length>8),'large source not rejected merely by owner count');
 assert.throws(()=>screenProjectedMaterialInterior({blueprint,contract:{...contract,sourceVersion:'0'.repeat(64)},origin:b.plot.origin,aspect}));
 assert.throws(()=>screenProjectedMaterialInterior({blueprint,contract:{...contract,orientations:[1]},origin:b.plot.origin,aspect}));
});
