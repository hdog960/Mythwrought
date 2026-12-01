import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57,foldedPrimaryOverlay57} from '../src/aetherwilds/folded-primary-fiftyseven.mjs';
import {diagnoseFoldedBranch59} from '../src/aetherwilds/folded-branches-fiftynine.mjs';
import {foldedCombined59,foldedBranchStaging59} from '../src/aetherwilds/folded-branch-staging-fiftynine.mjs';
import {supportedStairRoute54} from '../src/aetherwilds/vertical-wing-fiftyfour.mjs';
import {decodeSection55} from '../src/aetherwilds/packed-staging-fiftyfive.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan;assert.ok(p);
const branches=['crossing','reservoir'].map((kind,i)=>diagnoseFoldedBranch59(w,p,{experimental:true,kind,maxAttempts:i?1:22}).plan);assert.ok(branches.every(Boolean));
const st=foldedBranchStaging59(w,p,branches,{experimental:true});assert.ok(st);assert.equal(foldedBranchStaging59(w,p,[branches[0],{...branches[1]}],{experimental:true}),null);
const summary=[];for(let i=0;i<=2;i++){const open=branches.slice(0,i).map(v=>v.id),result=st.replace(i,open);assert.ok(result.ok,result.reason);const o=foldedCombined59(w,p,branches,{experimental:true,open});assert.ok(o);
 assert.ok(supportedStairRoute54(o.cell,p.route));
 for(let j=0;j<2;j++){const q=branches[j];assert.equal(supportedStairRoute54(o.cell,q.route),j<i);if(j<i)assert.ok(supportedStairRoute54(o.cell,[...q.route].reverse()));}
 const inspect=st.inspect(i+1),exact=new Map(o.changes.map(v=>[key(v),v]));let decoded=0;
 for(const b of inspect.buffers)for(const d of decodeSection55(b.id,b.data,inspect.palette)){const v=exact.get(key(d));assert.ok(v);assert.equal(d.old,v.old);assert.equal(d.material,v.material);assert.equal(w.cell(d.x,d.y,d.z),d.old);exact.delete(key(d));decoded++;}
 assert.equal(exact.size,0);assert.equal(decoded,o.changes.length);assert.ok(result.peakBytes<=2097152);assert.ok(result.peakSections.every(v=>v.bytes<=884736));assert.equal(st.replace(i,open).ok,false);assert.equal(st.replace(i+1,[branches[1].id]).ok,false);assert.equal(st.snapshot().revision,i+1);
 summary.push({open:i,decoded,peakBytes:result.peakBytes,maxSection:Math.max(...result.peakSections.map(v=>v.bytes))});}
assert.ok(st.release(3,true).ok);assert.equal(st.snapshot().bytes,0);
console.log(JSON.stringify({stages:summary,rooms:6}));
