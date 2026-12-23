import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {previewForestRootUnion} from '../tools/civilization/preview-forest-root-union.dev.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
// Synthetic unit controls; not native world or authorization.
function fx(){
 const before='a'.repeat(64), bounds={clear:[[-1,10,-1],[3,12,2]],read:[[-2,8,-2],[4,13,3]]};
 const rows=[[0,10,0,409],[0,9,0,408],[1,10,0,410],[1,9,0,408]];
 const sources=[0,1].map(x=>({root:[x,8,0],sourceKey:String(x),enchanted:true,postHeadroomCells:rows.filter(r=>r[0]===x)}));
 const args={before,bounds,boundsSha:hash(bounds),roots:sources.map(s=>({root:s.root,key:s.sourceKey,sha:hash(s.postHeadroomCells),anchor:[s.root[0],10,0]}))};
 const ports={current:()=>before,chunk:()=>({sources,rows:rows.map(r=>({at:r.slice(0,3),reason:'emitted-unique',sourceKey:String(r[0]),emittedMaterial:r[3],claimants:[{sourceKey:String(r[0]),material:r[3]}]}))}),
 read:(...at)=>{const row=rows.find(r=>String(r.slice(0,3))===String(at));return row?{id:row[3],safe:true,layer:'environment-tree'}:{id:0,safe:true,layer:'air'};}};
 return {args,ports};
}
test('two full roots including lower trunks, deterministic immutable advisory',()=>{
 const {args,ports}=fx(), r=previewForestRootUnion(args,ports);
 assert.equal(r.ok,true);assert.equal(r.wouldClear.length,4);assert.equal(r.grantsClearance,false);assert.equal(Object.isFrozen(r.wouldClear[0]),true);
 assert.deepEqual(previewForestRootUnion({...args,roots:args.roots.toReversed()},ports),r);
});
test('no proposal on stale, water, saved AIR, unknown, mixed, gap, bounds or duplicate',()=>{
 for(const edit of [
  (a,p)=>{let calls=0;p.current=()=>calls++?false:a.before;},
  (a,p)=>{const old=p.read;p.read=(...r)=>r.join() === '2,10,0'?{id:76,safe:false}:old(...r);},
  (a,p)=>{const old=p.read;p.read=(...r)=>r.join() === '0,9,0'?{id:0,safe:false,layer:'saved-edit'}:old(...r);},
  (a,p)=>{p.read=()=>null;},
  (a,p)=>{const old=p.chunk;p.chunk=(...c)=>{const r=old(...c);r.rows[0].claimants.push({sourceKey:'other',material:409});return r;};},
  (a)=>{a.roots.pop();},
  (a)=>{a.boundsSha='0'.repeat(64);},
  (a)=>{a.roots.push(a.roots[0]);},
 ]){
  const {args,ports}=fx();edit(args,ports);const r=previewForestRootUnion(args,ports);assert.equal(r.ok,false);assert.deepEqual(r.wouldClear,[]);
 }
});
