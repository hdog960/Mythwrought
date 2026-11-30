import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseFamily29} from '../src/aetherwilds/underground-family-twentynine.mjs';
import {diagnoseFamily28} from '../src/aetherwilds/underground-family-twentyeight.mjs';
import {undergroundStaging30,issuedOverlay30} from '../src/aetherwilds/underground-staging-thirty.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2820,isolatedCandidate:true}),{expandedMorphology:true});
const a=diagnoseFamily29(w,-696,-65,-3752,{experimental:true,kind:'family13a',rotation:1}).plan;
const b=diagnoseFamily29(w,-2232,-65,-2600,{experimental:true,kind:'family13b',rotation:1}).plan;
const c=diagnoseFamily28(w,-3400,-46,-3800,{experimental:true,kind:'family12',rotation:0}).plan;
assert.ok(a&&b&&c);
const requests=[{plan:a,variant:'family29'},{plan:b,variant:'family29'},{plan:c,variant:'family28'}];
const s=undergroundStaging30(w,{experimental:true});const r=s.replace(0,requests);assert.ok(r.ok,r.reason);assert.equal(r.state.sites.length,3);
let descriptors=0;for(const [i,v] of s.inspect(1).entries()){
 const m=new Map(issuedOverlay30(w,requests[i]).changes.map(c=>[[c.x,c.y,c.z].join(','),c])),seen=new Set();
 for(const {id,data} of v.buffers)for(let j=0;j<data.length;j+=5){const [x,y,z,old,next]=data.slice(j,j+5),k=[x,y,z].join(','),c=m.get(k);assert.ok(c&&!seen.has(k));seen.add(k);assert.equal(id,[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(','));assert.equal(v.palette[old],c.old);assert.equal(v.palette[next],c.material);descriptors++;}
 assert.equal(seen.size,m.size);
}
const before=s.snapshot();assert.equal(s.replace(1,[requests[0],requests[0]]).reason,'duplicate');assert.deepEqual(s.snapshot(),before);
const a2=diagnoseFamily29(w,-696,-65,-3752,{experimental:true,kind:'family13b',rotation:1}).plan;assert.ok(a2);
assert.equal(s.replace(1,[requests[0],{plan:a2,variant:'family29'}]).reason,'spatial-conflict');assert.deepEqual(s.snapshot(),before);
assert.ok(s.release(1,true).ok);assert.equal(s.snapshot().bytes,0);console.log(JSON.stringify({descriptors,bytes:r.state.bytes,sites:3}));
