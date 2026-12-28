import test from 'node:test';import assert from 'node:assert/strict';import{prefixMask,selectMeasuredSpatialWindows}from'./spatial-stock-window-nomination.mjs';
const size=80,contract={dimensions:[4,4,4],setbacks:1,entrances:[{at:[1,0,0],facing:'north'}]},stride=size+1,mask=pts=>prefixMask(size,(x,z)=>pts.some(p=>p[0]===x&&p[1]===z)),sum=(m,l,t,r,b)=>m[b*stride+r]-m[b*stride+l]-m[t*stride+r]+m[t*stride+l],terrain={size,stride,startX:0,startZ:0,missing:mask([]),top:new Int16Array(size*size).fill(8)},pose=(x,z)=>({center:[x,9,z],turns:0,road:0}),args={terrain,contract,ranked:{poses:[pose(20,20),pose(40,40),pose(60,60)]},index:{marks:mask([]),sum},occupied:()=>false,biomeAt:()=>'forest',inRegion:()=>true,biome:'forest',basePick:()=>({baseY:9,maxCut:0,maxFill:0,unknown:0})};
test('three distinct actual ranked windows, no authority',()=>{const r=selectMeasuredSpatialWindows(args);assert.equal(r.chosen.length,3);assert(r.chosen.every(x=>x.course.length===9&&!x.placementAuthority));});
test('pre-indexed Forest surface landmark halo refuses even when root cell outside footprint',()=>{const halo=[];for(let x=11;x<=19;x++)for(let z=16;z<=24;z++)halo.push([x,z]);const r=selectMeasuredSpatialWindows({...args,index:{marks:mask(halo),sum}});assert.equal(r.denied.landmark,1);assert.equal(r.chosen.length,2)});
test('owner margin and zero biome allowance conservative',()=>{const r=selectMeasuredSpatialWindows({...args,occupied:(x,z)=>x===17&&z===20,biomeAt:(x,z)=>x===40&&z===40?'snow':'forest'});assert.equal(r.denied.owner,1);assert.equal(r.denied.biome,1);assert.equal(r.chosen.length,1)});
test('missing actual road bearing and prior refused center cannot become positive',()=>{const r=selectMeasuredSpatialWindows({...args,priorCenters:[[20,20]],terrain:{...terrain,missing:mask([[39,30]])}});assert.equal(r.denied.old,1);assert.equal(r.denied.road,1);assert.equal(r.chosen.length,1)});
test('unsafe grade refused',()=>{const r=selectMeasuredSpatialWindows({...args,basePick:()=>({baseY:9,maxCut:6,maxFill:0,unknown:0})});assert.equal(r.chosen.length,0);assert.equal(r.denied.bearing,3);});
import{completeCoreNegativePredicate}from'./spatial-stock-window-nomination.mjs';
test('sparse first 96 stock candidates cannot hide rare complete core beyond top truncation',()=>{
 const t={...terrain,stride,missing:mask([[20,20]])},pred=completeCoreNegativePredicate(t,contract);
 const ranked=[...Array.from({length:96},()=>({origin:[18,9,18],turns:0})),{origin:[38,9,38],turns:0}];
 assert.equal(ranked.slice(0,96).filter(p=>!pred.screenPose(p)).length,0);
 pred.rejected.missingCore=0;
 assert.deepEqual(ranked.filter(p=>!pred.screenPose(p)).slice(0,96),[ranked.at(-1)]);assert.equal(pred.rejected.missingCore,96);
});
import fs from'node:fs';
test('retained measured Forest candidate was genuinely sparse, exact early reject of actual 82 missing columns',()=>{
 const f=JSON.parse(fs.readFileSync(new URL('./spatial-stock-window-measured-fixture.json',import.meta.url),'utf8').replace(/^\uFEFF/,''));
 assert.equal(f.cacheSha256,'956f50eaac815b5d96fd75b9c782230f1c30ec80d780ee8200df12934df329ff');assert.equal(f.rows.flatMap(r=>Array.from(r)).filter(x=>x==='1').length,82);
 const t={size:f.size,stride:f.size+1,startX:f.cropOrigin[0],startZ:f.cropOrigin[1],missing:prefixMask(f.size,(x,z)=>f.rows[z][x]==='1')},p=completeCoreNegativePredicate(t,{dimensions:f.dimensions,setbacks:1});
 assert.equal(p.screenPose({origin:f.origin,turns:0}),true);assert.equal(p.rejected.missingCore,1);
});
test('near Z and overlapping rotations are excluded; exactly one source-width separation accepted',()=>{
 const poses=[pose(20,20),{...pose(20,21),turns:1},{...pose(25,22),turns:2},pose(20,28),pose(40,40)];
 const r=selectMeasuredSpatialWindows({...args,ranked:{poses}});assert.deepEqual(r.chosen.map(p=>p.center),[[20,20],[20,28],[40,40]]);assert.equal(r.denied.spacing,2);
});
test('invalid stride, malformed masks and negative margin fail closed; edges refuse before prefix lookup',()=>{
 assert.throws(()=>selectMeasuredSpatialWindows({...args,terrain:{...terrain,stride:80}}),/stride/);
 assert.throws(()=>completeCoreNegativePredicate({...terrain,stride:80},contract),/stride/);
 assert.throws(()=>selectMeasuredSpatialWindows({...args,index:{...args.index,marks:new Uint32Array(1)}}),/index/);
 assert.throws(()=>selectMeasuredSpatialWindows({...args,contract:{...contract,setbacks:-1}}),/margin/);
 const r=selectMeasuredSpatialWindows({...args,ranked:{poses:[pose(3,20),pose(77,20),pose(40,40)]}});assert.equal(r.denied.landmark,2);assert.equal(r.chosen.length,1);
 const p=completeCoreNegativePredicate(terrain,contract);assert.equal(p.screenPose({origin:[0,9,20],turns:0}),true);assert.equal(p.screenPose({origin:[77,9,20],turns:0}),true);
});
test('nonfinite or negative stock road scores refused independently of valid bearing',()=>{
 const r=selectMeasuredSpatialWindows({...args,ranked:{poses:[{...pose(20,20),road:Infinity},{...pose(40,40),road:NaN},{...pose(60,60),road:-1}]}});
 assert.equal(r.denied.road,3);assert.equal(r.denied.bearing,0);assert.equal(r.chosen.length,0);
});
