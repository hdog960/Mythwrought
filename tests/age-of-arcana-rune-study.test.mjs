import test from 'node:test';
import assert from 'node:assert/strict';
import {caveRuneVertices} from '../src/cave-runes.mjs';
import {inspectRuneStudySource,createRuneStudyReview} from '../src/age-of-arcana/rune-study.mjs';

function fixture(){
 // Controlled natural/edited voxel fixture; original renderer supplies all sigils.
 const edits=new Map();
 const baseAt=(x,y,z)=>y<=2&&x%2===0?3:0;
 const world={seed:173,get:(x,y,z)=>edits.get([x,y,z].join(','))??baseAt(x,y,z)};
 const terrain={chunkSize:16,minY:-3,maxY:19,heightAt:()=>10,baseAt};
 const v=caveRuneVertices(world,0,0,terrain);assert.ok(v.length>0);
 const first=v.slice(0,540);
 const axis=[0,2].find(k=>Array.from({length:60},(_,i)=>first[i*9+k]).every(n=>n===first[k]));
 assert.notEqual(axis,undefined);
 const plane=first[axis],floor=Math.floor(plane),side=plane-floor<.5?1:-1;
 const hit=[Math.floor(first[0]),Math.floor(first[1]),Math.floor(first[2])];
 hit[axis]=side===1?floor-1:floor+1;
 const adjacent=[...hit];adjacent[axis]+=side;
 const eye=hit.map((n,k)=>k===axis?plane+side*.6:n+.5);
 const ctx={world,terrain,target:{hit,adjacent},eye,worldId:'w',profileId:'p',generation:'g',enabled:true,mode:'survival',writable:true,inCombat:false,hostileEngagement:false,interrupted:false,now:0};
 return {ctx,edits,hit,adjacent};
}
test('MA1 reads an actual emitted rune, rejects removed or obscured source',()=>{
 const {ctx,edits,hit,adjacent}=fixture();
 const result=inspectRuneStudySource(ctx);
 assert.ok(result);assert.deepEqual(result.cell,hit);assert.equal(result.eligibleForXp,false);
 assert.equal(inspectRuneStudySource({...ctx,eye:[100,100,100]}),null);
 assert.equal(inspectRuneStudySource({...ctx,target:{hit,adjacent:[hit[0],hit[1]+1,hit[2]]}}),null);
 edits.set(adjacent.join(','),3);assert.equal(inspectRuneStudySource(ctx),null);
 edits.clear();edits.set(hit.join(','),0);assert.equal(inspectRuneStudySource(ctx),null);
});
test('MA1 requires sustained original source and never emits an authoritative reward',()=>{
 const {ctx}=fixture();const review=createRuneStudyReview({readContext:()=>ctx});
 assert.equal(review.begin().ok,true);assert.equal(review.begin().ok,false);
 for(const t of [250,500,750]){ctx.now=t;assert.equal(review.advance().kind,'study-progress-review');}
 ctx.now=1000;const result=review.advance();assert.equal(result.kind,'study-completed-review');
 assert.equal(result.authoritative,false);assert.equal(result.committed,false);assert.equal(result.eligibleForXp,false);
 assert.equal(review.begin().reason,'session-repeat');assert.equal(review.advance().ok,false);
});
test('MA0 denies disabled, combat, creative, stale, cancelled and changed-world attempts',()=>{
 const {ctx}=fixture();const review=createRuneStudyReview({readContext:()=>ctx});
 for(const [key,bad] of [['enabled',false],['mode','creative'],['writable',false],['inCombat',true],['hostileEngagement',true],['interrupted',true]]){
  const old=ctx[key];ctx[key]=bad;assert.equal(review.begin().ok,false);ctx[key]=old;
 }
 assert.equal(review.begin().ok,true);ctx.now=400;assert.equal(review.advance().ok,false);
 assert.equal(review.begin().ok,true);ctx.now=450;assert.equal(review.cancel().ok,false);assert.equal(review.advance().ok,false);
 assert.equal(review.begin().ok,true);ctx.now=550;ctx.world={...ctx.world};assert.equal(review.advance().ok,false);
 ctx.now=500;assert.equal(review.begin().ok,false);
});
test('MA1 rejects source identity change and geometry changes mid-study',()=>{
 const {ctx,edits,hit}=fixture();const review=createRuneStudyReview({readContext:()=>ctx});
 assert.equal(review.begin().ok,true);ctx.now=100;ctx.generation='other';assert.equal(review.advance().ok,false);
 assert.equal(review.begin().ok,true);ctx.now=200;edits.set(hit.join(','),0);assert.equal(review.advance().ok,false);
});
