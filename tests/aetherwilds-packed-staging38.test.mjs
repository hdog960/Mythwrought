import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
import {diagnoseReturn35} from '../src/aetherwilds/archive-return-thirtyfive.mjs';
import {diagnoseReservoir36} from '../src/aetherwilds/reservoir-wing-thirtysix.mjs';
import {diagnoseFoldedSanctum35} from '../src/aetherwilds/folded-sanctum-thirtyfive.mjs';
import {diagnosePrismaticWing37} from '../src/aetherwilds/prismatic-wings-thirtyseven.mjs';
import {undergroundStaging38,issuedOverlay38,decodeSection38} from '../src/aetherwilds/packed-staging-thirtyeight.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
for(const [seed,x,y,z,rotation,prism] of [[2803,3896,-60,3496,3,false],[2900,-712,-63,424,3,true],[2701,-712,-60,-680,3,true]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:prism?'three':'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true});let q,closed;
 if(prism){const f=diagnoseFoldedSanctum35(w,p,a,{experimental:true,side:1,offset:2}).plan,c=diagnosePrismaticWing37(w,p,f,a,{experimental:true,kind:'crossing',side:-1,offset:seed===2900?-3:-4}).plan,r=diagnosePrismaticWing37(w,p,f,a,{experimental:true,kind:'reservoir',side:1,offset:seed===2900?-4:2}).plan;
 q={plan:p,variant:'prismatic-composite',approach:a,open:[0,1],folded:f,sanctumOpen:true,wings:[{plan:c,open:true},{plan:r,open:true}]};closed={...q,sanctumOpen:false,wings:q.wings.map(v=>({...v,open:false}))};
 }else{const wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan,res=diagnoseReservoir36(w,p,a,{experimental:true,side:1,offset:-4}).plan,archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,ret=diagnoseReturn35(w,p,wing,archive,a,{experimental:true,side:-1,offset:2,clearance:3,width:1}).plan;
 const base={plan:p,variant:'compact-return',approach:a,open:[0,1],wing,archive,returnPlan:ret,branchOpen:true,archiveOpen:true,returnOpen:true};q={plan:p,variant:'regional-composite',base,approach:a,open:base.open,reservoir:res,reservoirOpen:true,council:null,councilOpen:false};closed={...q,reservoirOpen:false};}
 const s=undergroundStaging38(w,{experimental:true,byteCap:800000}),first=s.replace(0,[closed]);assert.ok(first.ok,first.reason);const next=s.replace(1,[q]);assert.ok(next.ok,next.reason);assert.ok(next.peakBytes<800000);assert.equal(next.peakBytes,first.state.bytes+next.state.bytes);
 const o=issuedOverlay38(w,q),m=new Map(o.changes.map(v=>[key(v),v])),v=s.inspect(2)[0],seen=new Set();let packed=0;
 for(const {id,data} of v.buffers){assert.ok(data instanceof Uint16Array);packed+=data.byteLength;const decoded=decodeSection38(id,data,v.palette);assert.ok(decoded);for(const c of decoded){const k=key(c),t=m.get(k);assert.ok(t&&!seen.has(k));seen.add(k);assert.equal(c.old,t.old);assert.equal(c.material,t.material);assert.equal(o.cell(c.x,c.y,c.z),c.material);}}
 assert.equal(seen.size,m.size);assert.equal(packed,m.size*6);for(const c of a.cells){assert.ok(!seen.has(key(c)));assert.ok(c.x>=v.bounds.L&&c.x<=v.bounds.R&&c.z>=v.bounds.F&&c.z<=v.bounds.B&&c.y>=v.bounds.minY&&c.y<=v.bounds.maxY);}
 const before=s.snapshot();assert.equal(s.replace(2,[{...q,approach:{...a}}]).reason,'invalid-plan');assert.deepEqual(s.snapshot(),before);assert.equal(s.replace(1,[q]).reason,'revision');assert.deepEqual(s.snapshot(),before);v.buffers[0].data[0]=65535;assert.ok(s.inspect(2)[0].buffers[0].data[0]<4096);assert.equal(decodeSection38('0,0,0',new Uint16Array([4096,0,0]),['x']),null);
 const cap=Math.max(first.state.bytes,next.state.bytes),limited=undergroundStaging38(w,{experimental:true,byteCap:cap});assert.ok(limited.replace(0,[closed]).ok);const held=limited.snapshot();assert.equal(limited.replace(1,[q]).reason,'byte-cap');assert.deepEqual(limited.snapshot(),held);assert.ok(s.release(2,true).ok);
 console.log(JSON.stringify({seed,descriptors:seen.size,packed,peak:next.peakBytes,maxSection:Math.max(...next.peakSections.map(v=>v.bytes)),bytes:next.state.bytes}));
}
