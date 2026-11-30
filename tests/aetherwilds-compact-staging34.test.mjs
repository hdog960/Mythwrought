import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {undergroundStaging34,issuedOverlay34} from '../src/aetherwilds/compact-staging-thirtyfour.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
for(const [seed,x,y,z,rotation] of [[2900,3896,-63,856,2],[2803,3896,-60,3496,3]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan;
 const r={plan:p,variant:'compact',approach:a,open:[0,1]},q={...r,variant:'compact-wing',wing,branchOpen:true},s=undergroundStaging34(w,{experimental:true});
 const first=s.replace(0,[r]);assert.ok(first.ok,first.reason);const held=s.snapshot();assert.equal(s.replace(1,[{...q,open:[0]}]).reason,'invalid-plan');assert.deepEqual(s.snapshot(),held);
 assert.equal(s.replace(1,[{...q,approach:{...a}}]).reason,'invalid-plan');assert.deepEqual(s.snapshot(),held);
 assert.equal(s.replace(1,[r,q]).reason,'duplicate');assert.deepEqual(s.snapshot(),held);
 const next=s.replace(1,[q]);assert.ok(next.ok,next.reason);assert.equal(next.peakBytes,first.state.bytes+next.state.bytes);assert.ok(next.peakBytes<=2097152);
 const v=s.inspect(2)[0],o=issuedOverlay34(w,q),m=new Map(o.changes.map(c=>[key(c),c])),seen=new Set();assert.equal(v.branchOpen,true);
 for(const c of a.cells){assert.ok(!m.has(key(c)));assert.ok(c.x>=v.bounds.L&&c.x<=v.bounds.R&&c.z>=v.bounds.F&&c.z<=v.bounds.B&&c.y>=v.bounds.minY&&c.y<=v.bounds.maxY);}
 for(const {id,data} of v.buffers)for(let j=0;j<data.length;j+=5){const [x,y,z,old,next]=data.slice(j,j+5),k=[x,y,z].join(','),c=m.get(k);assert.ok(c&&!seen.has(k));seen.add(k);assert.equal(id,[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(','));assert.equal(v.palette[old],c.old);assert.equal(v.palette[next],c.material);assert.equal(o.cell(x,y,z),c.material);}
 assert.equal(seen.size,m.size);assert.ok(s.release(2,true).ok);
 const cap=Math.max(first.state.bytes,next.state.bytes),limited=undergroundStaging34(w,{experimental:true,byteCap:cap});assert.ok(limited.replace(0,[r]).ok);const before=limited.snapshot();assert.equal(limited.replace(1,[q]).reason,'byte-cap');assert.deepEqual(limited.snapshot(),before);
 console.log(JSON.stringify({seed,descriptors:seen.size,oldBytes:first.state.bytes,newBytes:next.state.bytes,peak:next.peakBytes,section:Math.max(...next.peakSections.map(v=>v.bytes))}));
}
