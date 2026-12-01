import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
import {diagnoseReturn35,returnOverlay35} from '../src/aetherwilds/archive-return-thirtyfive.mjs';
import {undergroundStaging36,issuedOverlay36} from '../src/aetherwilds/return-staging-thirtysix.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2803,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,3896,-60,3496,{experimental:true,kind:'four',rotation:3}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan,archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,ret=diagnoseReturn35(w,p,wing,archive,a,{experimental:true,side:-1,offset:2,clearance:3,width:1}).plan;
assert.ok(ret);
const r={plan:p,variant:'compact-archive',approach:a,open:[0,1],wing,archive,branchOpen:true,archiveOpen:true},q={...r,variant:'compact-return',returnPlan:ret,returnOpen:true},s=undergroundStaging36(w,{experimental:true});
const first=s.replace(0,[r]);assert.ok(first.ok,first.reason);const held=s.snapshot();
for(const bad of [{...q,archiveOpen:false},{...q,branchOpen:false},{...q,open:[0]},{...q,returnPlan:{...ret}},{...q,approach:{...a}}]){assert.equal(s.replace(1,[bad]).reason,'invalid-plan');assert.deepEqual(s.snapshot(),held);}
const next=s.replace(1,[{...q,returnOpen:false}]);assert.ok(next.ok,next.reason);
const last=s.replace(2,[q]);assert.ok(last.ok,last.reason);assert.equal(last.peakBytes,next.state.bytes+last.state.bytes);assert.ok(last.peakBytes<=2097152);
const key=v=>[v.x,v.y,v.z].join(','),v=s.inspect(3)[0],o=issuedOverlay36(w,q),m=new Map(o.changes.map(c=>[key(c),c])),seen=new Set(),actual=returnOverlay35(w,p,wing,archive,ret,{experimental:true,mainOpen:[0,1],branchOpen:true,archiveOpen:true,returnOpen:true});assert.equal(v.returnOpen,true);
for(const c of a.cells){assert.ok(!m.has(key(c)));assert.ok(c.x>=v.bounds.L&&c.x<=v.bounds.R&&c.z>=v.bounds.F&&c.z<=v.bounds.B&&c.y>=v.bounds.minY&&c.y<=v.bounds.maxY);}
for(const {id,data} of v.buffers)for(let j=0;j<data.length;j+=5){const [x,y,z,old,next]=data.slice(j,j+5),k=[x,y,z].join(','),c=m.get(k);assert.ok(c&&!seen.has(k));seen.add(k);assert.equal(id,[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(','));assert.equal(v.palette[old],c.old);assert.equal(v.palette[next],c.material);assert.equal(actual.cell(x,y,z),c.material);assert.ok(x>=v.bounds.L&&x<=v.bounds.R&&y>=v.bounds.minY&&y<=v.bounds.maxY&&z>=v.bounds.F&&z<=v.bounds.B);}
assert.equal(seen.size,m.size);assert.equal(s.inspect(2),null);assert.ok(s.release(3,true).ok);
const cap=Math.max(first.state.bytes,last.state.bytes),limited=undergroundStaging36(w,{experimental:true,byteCap:cap});assert.ok(limited.replace(0,[r]).ok);const before=limited.snapshot();assert.equal(limited.replace(1,[q]).reason,'byte-cap');assert.deepEqual(limited.snapshot(),before);
console.log(JSON.stringify({descriptors:seen.size,oldBytes:first.state.bytes,closedBytes:next.state.bytes,openBytes:last.state.bytes,peak:Math.max(next.peakBytes,last.peakBytes),section:Math.max(...last.peakSections.map(v=>v.bytes))}));
