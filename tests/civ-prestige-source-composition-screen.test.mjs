import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{fullSourceComposition,requireFullSourceComposition,projectSourceEnvelopeBounds,fullSourceEnvelope,requireFullSourceEnvelope}from'../tools/civilization/source-composition-screen.mjs';import{assertFreshMaterialComposition,validateMaterialShellFramingPlan}from'../tools/civilization/material-balanced-shell-plan.mjs';import{originalModuleStaticPlacements}from'../src/civilization/settlement-materializer.mjs';import{stockCamera}from'./helpers/civ-prestige-visual-views.mjs';const read=n=>JSON.parse(fs.readFileSync(new URL('./fixtures/prestige-composition/'+n,import.meta.url))),bad=read('forest-cropped.json').views[0],good=read('forest-complement.json').views[0];const source=JSON.parse(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-27/pixel-forest-medium2-forge-job-ready/source.json',import.meta.url))),version='96345f8a0d1e5a80e81122025aa5a9051178b6ac018a09e4c7f1121ff0929ad5',rows=originalModuleStaticPlacements(source,version).map(r=>({...r,at:r.at.map((n,i)=>n+[1133,10,1206][i])}));for(const v of [bad,good])v.compositionEnvelope=projectSourceEnvelopeBounds(rows,stockCamera(v.seat,v.target,596/459).camera);
test('actual voxel corner envelope rejects cropped and accepts real alternate',()=>{assert.equal(good.compositionEnvelope.corners,3893*8);assert(!fullSourceEnvelope(bad.compositionEnvelope));assert(fullSourceEnvelope(good.compositionEnvelope));assert(requireFullSourceEnvelope(good));assert.throws(()=>requireFullSourceEnvelope(bad));});
test('actual complete18/18 Forest owner witness still rejects clipped chimney/shell projection',()=>{assert.equal(bad.countable.length,18);assert(!fullSourceComposition(bad.sight));assert.throws(()=>requireFullSourceComposition(bad))});test('actual native exact18/18 alternate source whole-shell projection and distinct side passes',()=>{assert.equal(good.countable.length,18);assert(fullSourceComposition(good.sight));assert(requireFullSourceComposition(good,{priorSeat:bad.seat}))});for(const[name,mutate]of [['same prior pose',v=>v.seat=bad.seat],['source behind',v=>v.sight.behind=1],['clipped roof',v=>v.sight.bounds[3]=1.01],['edge barely visible but no margin',v=>v.sight.bounds[1]=.97],['nonfinite projection',v=>v.sight.bounds[0]=NaN],['missing target',v=>delete v.target]])test('refuse '+name,()=>{const v=structuredClone(good);mutate(v);assert.throws(()=>requireFullSourceComposition(v,{priorSeat:bad.seat}))});

test('legacy exact owner evidence stays read-verifiable but cannot fresh dispatch',()=>{const p=read('forest-cropped.json');p.views=[bad];p.complementaryShellFraming=[{label:bad.label,sight:bad.sight}];assert(validateMaterialShellFramingPlan(p));assert.throws(()=>assertFreshMaterialComposition(p));assert.throws(()=>assertFreshMaterialComposition({...p,compositionPolicy:'whole-shell-margin-v1'}));});
import {screenSourceSight} from '../tools/civilization/material-balanced-shell-plan.mjs';
import {sourceOwnerKeys} from './helpers/civ-prestige-visual-views.mjs';

test('archived center fit is insufficient for fresh six-percent corner margins',()=>{
 const p=read('forest-complement.json');
 p.views=[good];
 p.complementaryShellFraming=[{label:good.label,sight:good.sight}];
 p.compositionPolicy='whole-shell-margin-v1';
 assert(fullSourceComposition(good.sight));
 assert(fullSourceEnvelope(good.compositionEnvelope));
 assert(!fullSourceComposition(good.compositionEnvelope));
 assert.throws(()=>assertFreshMaterialComposition(p),/margin/);
});

test('a re-aimed whole shell meets the fresh margin and still requires every source owner',()=>{
 // Project the same 3893 authored cells in isolation. This is a geometric
 // validator control, not a new terrain, role or installed camera receipt.
 const p=read('forest-complement.json'),v=structuredClone(good);
 const cells=new Set(rows.map(r=>r.at.join()));
 const world={get:(x,y,z)=>cells.has([x,y,z].join())?1:0};
 assert.deepEqual(sourceOwnerKeys(rows),p.owners);
 v.target[1]+=1;
 v.sight=screenSourceSight(world,rows,v,p.aspect);
 v.compositionEnvelope=projectSourceEnvelopeBounds(rows,stockCamera(v.seat,v.target,p.aspect).camera);
 p.views=[v];
 p.complementaryShellFraming=[{label:v.label,sight:v.sight}];
 p.compositionPolicy='whole-shell-margin-v1';
 assert(assertFreshMaterialComposition(p));
 const broken=structuredClone(p);
 broken.views[0].countable.pop();
 assert.throws(()=>assertFreshMaterialComposition(broken),/owner union/);
});
