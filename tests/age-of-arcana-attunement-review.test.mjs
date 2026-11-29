import test from 'node:test';
import assert from 'node:assert/strict';
import {caveRuneVertices,CAVE_RUNE_LIMITS} from '../src/cave-runes.mjs';
import {inspectRuneStudySource} from '../src/age-of-arcana/rune-study.mjs';
import {prepareAttunementReview} from '../src/age-of-arcana/attunement-review.mjs';
function fixture(cx=0,cz=0){
 const edits=new Map(),baseAt=(x,y,z)=>y<=2&&x%2===0?3:0;
 const world={seed:173,get:(x,y,z)=>edits.get([x,y,z].join(','))??baseAt(x,y,z)};
 const terrain={chunkSize:16,minY:-3,maxY:19,heightAt:()=>10,baseAt};
 const v=caveRuneVertices(world,cx,cz,terrain);assert.ok(v.length>0);
 const count=CAVE_RUNE_LIMITS.verticesPerSigil;
 const first=v.slice(0,count*9);
 const axis=[0,2].find(k=>Array.from({length:count},(_,i)=>first[i*9+k]).every(n=>n===first[k]));
 assert.notEqual(axis,undefined);
 const plane=first[axis],floor=Math.floor(plane),side=plane-floor<.5?1:-1;
 const hit=[Math.floor(first[0]),Math.floor(first[1]),Math.floor(first[2])];hit[axis]=side===1?floor-1:floor+1;
 const adjacent=[...hit];adjacent[axis]+=side;
 const eye=hit.map((n,k)=>k===axis?plane+side*.6:n+.5);
 const ctx={world,terrain,target:{hit,adjacent},eye,worldId:'w',profileId:'p',generation:'g',enabled:true,mode:'survival',writable:true,inCombat:false,hostileEngagement:false,interrupted:false,now:1,attemptId:'a1'};
 const source=inspectRuneStudySource(ctx);assert.ok(source);
 const binding={sourceId:source.sourceId,revision:7,bound:false};
 return {ctx,edits,binding,source,run:(readBinding=()=>binding,readContext=()=>ctx)=>prepareAttunementReview({readContext,readBinding})};
}
test('MA2 proposal uses real rendered face, no committed state or grant',()=>{
 const f=fixture(),before=JSON.stringify(f.binding),r=f.run();
 assert.equal(r.ok,true);assert.equal(r.source.sourceId,f.source.sourceId);assert.equal(r.expectedRevision,7);
 assert.equal(r.authoritative,false);assert.equal(r.committed,false);assert.equal(r.eligibleForXp,false);
 assert.equal(JSON.stringify(f.binding),before);assert.ok(Object.isFrozen(r));
});
test('MA2 denies already bound across new review calls and missing or foreign binding snapshots',()=>{
 const f=fixture();f.binding.bound=true;assert.equal(f.run().reason,'already-bound');
 assert.equal(f.run().reason,'already-bound');f.binding.bound=false;
 for(const bad of [null,{...f.binding,sourceId:'foreign'},{...f.binding,revision:-1},{...f.binding,bound:0}])assert.equal(f.run(()=>bad).ok,false);
});
test('MA2 denies revision race and mutable readback race',()=>{
 const f=fixture();let reads=0;
 assert.equal(f.run(()=>{if(++reads===2)f.binding.revision++;return f.binding;}).reason,'stale-binding');
 reads=0;assert.equal(f.run(()=>{if(++reads===2)f.binding.bound=true;return f.binding;}).reason,'stale-binding');
});
test('MA2 denies combat, interruption, removed source and profile/attempt changes',()=>{
 const f=fixture();for(const [k,v] of [['inCombat',true],['hostileEngagement',true],['interrupted',true],['enabled',false],['mode','creative'],['writable',false]]){
  const old=f.ctx[k];f.ctx[k]=v;assert.equal(f.run().ok,false);f.ctx[k]=old;
 }
 for(const [k,v] of [['profileId','p2'],['generation','g2'],['attemptId','a2'],['now',2]]){
  let reads=0;assert.equal(f.run(undefined,()=>++reads===1?f.ctx:{...f.ctx,[k]:v}).reason,'stale-context');
 }
 assert.equal(f.run(()=>{f.edits.set(f.ctx.target.hit.join(','),0);return f.binding;}).reason,'stale-context');
});
test('MA2 rejects exceptions and different world instances',()=>{
 const f=fixture();assert.equal(f.run(()=>{throw Error('unavailable');}).reason,'unavailable');
 let reads=0;assert.equal(f.run(undefined,()=>++reads===1?f.ctx:{...f.ctx,world:{...f.ctx.world}}).reason,'stale-context');
});
