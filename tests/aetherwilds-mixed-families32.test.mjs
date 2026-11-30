import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseFamily29} from '../src/aetherwilds/underground-family-twentynine.mjs';
import {diagnoseFamily30} from '../src/aetherwilds/underground-family-thirty.mjs';
import {undergroundStaging30,issuedOverlay30} from '../src/aetherwilds/underground-staging-thirty.mjs';
const make=()=>createComposedWorld(createAetherwildsProvider({worldSeed:2820,isolatedCandidate:true}),{expandedMorphology:true});
const w=make(),a=diagnoseFamily29(w,-696,-65,-3752,{experimental:true,kind:'family13a',rotation:1}).plan,b=diagnoseFamily30(w,-2232,-65,-2600,{experimental:true,kind:'family15',rotation:1}).plan,c=diagnoseFamily30(w,-1096,-51,40,{experimental:true,kind:'family14',rotation:0}).plan,d=diagnoseFamily30(w,-696,-65,-3752,{experimental:true,kind:'family14',rotation:1}).plan;
assert.ok(a&&b&&c&&d);
const ra={plan:a,variant:'family29'},rb={plan:b,variant:'family30'},rc={plan:c,variant:'family30'},rd={plan:d,variant:'family30'},s=undergroundStaging30(w,{experimental:true});
const first=s.replace(0,[ra,rb,rc]);assert.ok(first.ok,first.reason);
const old=s.snapshot(),oldInspect=s.inspect(1);assert.equal(old.sites.length,3);
assert.equal(s.replace(1,[ra,rd]).reason,'spatial-conflict');assert.deepEqual(s.snapshot(),old);
const foreign=diagnoseFamily30(make(),-696,-65,-3752,{experimental:true,kind:'family14',rotation:1}).plan;
assert.ok(foreign);assert.equal(s.replace(1,[{plan:foreign,variant:'family30'}]).reason,'invalid-plan');assert.deepEqual(s.snapshot(),old);
const replacement=s.replace(1,[rd,rb,rc]);assert.ok(replacement.ok,replacement.reason);assert.equal(replacement.peakBytes,old.bytes+replacement.state.bytes);assert.equal(s.inspect(1),null);
let descriptors=0;
for(const [i,v] of s.inspect(2).entries()){
 const view=issuedOverlay30(w,[rd,rb,rc][i]),m=new Map(view.changes.map(c=>[[c.x,c.y,c.z].join(','),c])),seen=new Set();
 for(const {id,data} of v.buffers)for(let j=0;j<data.length;j+=5){const [x,y,z,old,next]=data.slice(j,j+5),k=[x,y,z].join(','),c=m.get(k);assert.ok(c&&!seen.has(k));seen.add(k);assert.equal(id,[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(','));assert.equal(v.palette[old],c.old);assert.equal(v.palette[next],c.material);descriptors++;}
 assert.equal(seen.size,m.size);
}
const current=s.snapshot(),copy=s.inspect(2);copy[0].buffers[0].data[0]=123456789;assert.ok(s.inspect(2)[0].buffers[0].data[0]!==123456789);assert.equal(s.replace(1,[ra]).reason,'revision');assert.deepEqual(s.snapshot(),current);
const cap=Math.max(first.state.bytes,replacement.state.bytes),limited=undergroundStaging30(w,{experimental:true,byteCap:cap});assert.ok(limited.replace(0,[ra,rb,rc]).ok);const held=limited.snapshot();assert.equal(limited.replace(1,[rd,rb,rc]).reason,'byte-cap');assert.deepEqual(limited.snapshot(),held);
assert.ok(s.release(2,true).ok);assert.equal(s.snapshot().bytes,0);assert.equal(s.replace(3,[ra]).reason,'closed');
console.log(JSON.stringify({descriptors,oldBytes:first.state.bytes,newBytes:replacement.state.bytes,peakBytes:replacement.peakBytes,maxPeakSection:Math.max(...replacement.peakSections.map(v=>v.bytes)),sites:3}));
