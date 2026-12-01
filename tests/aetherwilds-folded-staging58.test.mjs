import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57,foldedPrimaryOverlay57} from '../src/aetherwilds/folded-primary-fiftyseven.mjs';
import {foldedStaging58} from '../src/aetherwilds/folded-staging-fiftyeight.mjs';
import {decodeSection55} from '../src/aetherwilds/packed-staging-fiftyfive.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan;assert.ok(p);assert.equal(p.changes,25288);
const s=foldedStaging58(w,p,{experimental:true});assert.ok(s);assert.equal(foldedStaging58(w,{...p},{experimental:true}),null);
const summary=[];
for(let i=0;i<=3;i++){
 const open=Array.from({length:i},(_,j)=>j),r=s.replace(i,open);assert.ok(r.ok,r.reason);assert.equal(r.state.revision,i+1);assert.ok(r.peakBytes<=2097152);assert.ok(r.peakSections.every(v=>v.bytes<=884736));
 const before=s.snapshot();assert.equal(s.replace(i,open).ok,false);assert.equal(s.replace(i+1,[2]).ok,false);assert.equal(s.snapshot().revision,before.revision);
 const inspect=s.inspect(i+1),view=foldedPrimaryOverlay57(w,p,{experimental:true,open}),exact=new Map(view.changes.map(v=>[key(v),v]));let count=0;
 for(const b of inspect.buffers)for(const d of decodeSection55(b.id,b.data,inspect.palette)){const e=exact.get(key(d));assert.ok(e);assert.equal(d.old,e.old);assert.equal(d.material,e.material);assert.equal(w.cell(d.x,d.y,d.z),d.old);exact.delete(key(d));count++;}
 assert.equal(exact.size,0);assert.equal(count,view.changes.length);
 for(const g of p.gates)for(const v of g.cells)assert.equal(view.cell(v.x,v.y,v.z)==='aw:air',g.id<i);
 const detached=inspect.buffers[0].data;detached[0]=65535;assert.ok(s.inspect(i+1).buffers[0].data[0]<4096);
 summary.push({open,decoded:count,peakBytes:r.peakBytes,maxSection:Math.max(...r.peakSections.map(v=>v.bytes))});
}
assert.ok(s.release(4,true).ok);assert.equal(s.snapshot().bytes,0);assert.equal(s.replace(5,[]).ok,false);
const tiny=foldedStaging58(w,p,{experimental:true,byteCap:1});assert.ok(tiny);assert.equal(tiny.replace(0,[]).reason,'byte-cap');assert.equal(tiny.snapshot().revision,0);
const limited=foldedStaging58(w,p,{experimental:true,sectionCap:1});assert.equal(limited.replace(0,[]).reason,'section-cap');assert.equal(limited.snapshot().revision,0);
console.log(JSON.stringify({id:p.id,stages:summary}));
