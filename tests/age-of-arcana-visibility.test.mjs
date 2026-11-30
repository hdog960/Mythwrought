import test from 'node:test';
import assert from 'node:assert/strict';
import {caveRuneVertices,CAVE_RUNE_LIMITS} from '../src/cave-runes.mjs';
import {inspectRuneStudySource,createRuneStudyReview} from '../src/age-of-arcana/rune-study.mjs';
import {prepareAttunementReview} from '../src/age-of-arcana/attunement-review.mjs';
function fixture(cx=0,cz=0){
 const edits=new Map(),baseAt=(x,y,z)=>y<=2&&x%2===0?3:0;
 const world={seed:173,get:(x,y,z)=>edits.get([x,y,z].join(','))??baseAt(x,y,z)};
 const terrain={chunkSize:16,minY:-3,maxY:19,heightAt:()=>10,baseAt};
 const v=caveRuneVertices(world,cx,cz,terrain);assert.ok(v.length>0);
 const count=CAVE_RUNE_LIMITS.verticesPerSigil,first=v.slice(0,count*9);
 const axis=[0,2].find(k=>Array.from({length:count},(_,i)=>first[i*9+k]).every(n=>n===first[k]));
 assert.notEqual(axis,undefined);
 const plane=first[axis],floor=Math.floor(plane),side=plane-floor<.5?1:-1;
 const hit=[Math.floor(first[0]),Math.floor(first[1]),Math.floor(first[2])];hit[axis]=side===1?floor-1:floor+1;
 const adjacent=[...hit];adjacent[axis]+=side;
 const eye=hit.map((n,k)=>k===axis?plane+side*.6:n+.5);
 const ctx={world,terrain,target:{hit,adjacent},eye,worldId:'w',profileId:'p',generation:'g',enabled:true,mode:'survival',writable:true,inCombat:false,hostileEngagement:false,interrupted:false,now:0,attemptId:'a1'};
 return {ctx,edits,hit,adjacent,axis};
}
function remote(f){
 const tangent=f.axis===0?2:0;
 f.ctx.eye[tangent]+=3;
 const cell=[...f.adjacent];cell[tangent]+=1;
 return cell;
}
test('MA1 real renderer remains unchanged but intervening voxel denies study and attunement',()=>{
 const f=fixture(),wall=remote(f),source=inspectRuneStudySource(f.ctx);assert.ok(source);
 const before=caveRuneVertices(f.ctx.world,0,0,f.ctx.terrain);
 const binding={sourceId:source.sourceId,revision:1,bound:false};
 const attempt=()=>prepareAttunementReview({readContext:()=>f.ctx,readBinding:()=>binding});
 assert.equal(attempt().ok,true);
 f.edits.set(wall.join(','),3);
 assert.deepEqual(caveRuneVertices(f.ctx.world,0,0,f.ctx.terrain),before);
 assert.equal(inspectRuneStudySource(f.ctx),null);assert.equal(attempt().ok,false);
 f.edits.clear();assert.equal(attempt().ok,true);
});
test('MA1 cancels a sustained study when intervening geometry changes',()=>{
 const f=fixture(),wall=remote(f),study=createRuneStudyReview({readContext:()=>f.ctx});
 assert.equal(study.begin().ok,true);f.ctx.now=250;assert.equal(study.advance().ok,true);
 f.edits.set(wall.join(','),3);f.ctx.now=500;assert.equal(study.advance().reason,'interrupted-or-stale');
 f.edits.clear();f.ctx.now=750;assert.equal(study.advance().reason,'no-active-study');
});
test('MA1 fails closed for occupied sidecars on sightline or source',()=>{
 const f=fixture(),wall=remote(f);assert.ok(inspectRuneStudySource(f.ctx));
 for(const [layer,method] of [['pack3Runtime','get'],['manual14Layer','get'],['pack5Layer','cell']]){
  for(const cell of [wall,f.hit]){
   f.ctx.world[layer]={[method]:c=>c.join(',')===cell.join(',')?{id:1}:null};
   assert.equal(inspectRuneStudySource(f.ctx),null);
  }
  delete f.ctx.world[layer];assert.ok(inspectRuneStudySource(f.ctx));
 }
});
test('MA1 bounds geometry queries and denies invalid voxel reads',()=>{
 const f=fixture();assert.ok(inspectRuneStudySource(f.ctx));
 for(const t of [{minY:-1000000},{maxY:1000000},{minY:5,maxY:5},{air:9},{minY:.5}]){
  assert.equal(inspectRuneStudySource({...f.ctx,terrain:{...f.ctx.terrain,...t}}),null);
 }
 const get=f.ctx.world.get;f.ctx.world.get=(...c)=>c.join(',')===f.adjacent.join(',')?undefined:get(...c);
 assert.equal(inspectRuneStudySource(f.ctx),null);
});
test('MA1 valid negative chunk face remains discoverable',()=>{
 const f=fixture(-1,-1);assert.ok(inspectRuneStudySource(f.ctx));
 assert.ok(f.hit[0]<0&&f.hit[2]<0);
});
