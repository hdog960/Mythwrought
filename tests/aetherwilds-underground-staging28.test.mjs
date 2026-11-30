import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseSpine28} from '../src/aetherwilds/natural-spine-twentyeight.mjs';
import {diagnoseFamily28} from '../src/aetherwilds/underground-family-twentyeight.mjs';
import {diagnoseFamily27} from '../src/aetherwilds/underground-family-twentyseven.mjs';
import {diagnoseUnderground25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import {undergroundStaging28,issuedOverlay28} from '../src/aetherwilds/underground-staging-twentyeight.mjs';
let checks=0,descriptors=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const make=seed=>createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
const w=make(2800),p=diagnoseSpine28(w,1224,-64,-3416,{experimental:true,kind:'four',rotation:1}).plan,stage=undergroundStaging28(w,{experimental:true});
const req=open=>({plan:p,variant:'spine',open}),a=stage.replace(0,[req([])]);ok(a.ok,a.reason);const b=stage.replace(1,[req([0,1,2])]);ok(b.ok,b.reason);eq(b.peakBytes,a.state.bytes+b.state.bytes);eq(b.state.sites[0].open,[0,1,2]);
const check=(w,stage,request,rev)=>{const view=issuedOverlay28(w,request),data=stage.inspect(rev)[0],m=new Map(view.changes.map(v=>[[v.x,v.y,v.z].join(','),v])),seen=new Set();
 for(const buf of data.buffers)for(let i=0;i<buf.data.length;i+=5){const [x,y,z,old,next]=buf.data.slice(i,i+5),key=[x,y,z].join(','),v=m.get(key);ok(v&&!seen.has(key));seen.add(key);eq(buf.id,[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(','));eq(data.palette[old],v.old);eq(data.palette[next],v.material);descriptors++;}
 eq(seen.size,m.size);};
check(w,stage,req([0,1,2]),2);
const maxPeak=Math.max(...b.peakSections.map(v=>v.bytes)),maxSingle=Math.max(...a.state.sections.map(v=>v.bytes),...b.state.sections.map(v=>v.bytes)),narrow=undergroundStaging28(w,{experimental:true,sectionCap:maxSingle});ok(narrow.replace(0,[req([])]).ok);const before=narrow.snapshot();eq(narrow.replace(1,[req([0,1,2])]).reason,'section-cap');eq(narrow.snapshot(),before);ok(maxPeak>maxSingle);
const current=stage.snapshot();eq(stage.replace(2,[req([0,0])]).reason,'invalid-plan');eq(stage.snapshot(),current);eq(stage.replace(2,[req([]),req([0])]).reason,'duplicate');
const cases=[[2810,1592,-60,-3800,0,'family10','family28',diagnoseFamily28],[2710,2360,-62,-3800,0,'family11','family27',diagnoseFamily27],[2700,-2616,-61,1624,1,'entry-trial','open',diagnoseUnderground25],[2820,-3400,-46,-3800,0,'family12','family28',diagnoseFamily28]];
const additional=[];for(const [seed,x,y,z,rotation,kind,variant,diagnose] of cases){const v=make(seed),plan=diagnose(v,x,y,z,{experimental:true,kind,rotation}).plan,request={plan,variant},s=undergroundStaging28(v,{experimental:true}),r=s.replace(0,[request]);ok(r.ok,r.reason);check(v,s,request,1);eq(stage.replace(2,[request]).reason,'invalid-plan');additional.push({variant,kind,bytes:r.state.bytes,sections:r.state.sections.length});}
ok(stage.release(2,true).ok);eq(stage.snapshot().bytes,0);
console.log(JSON.stringify({checks,descriptors,closedBytes:a.state.bytes,openBytes:b.state.bytes,peak:b.peakBytes,maxPeak,maxSingle,additional}));
