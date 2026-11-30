import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseUnderground25,undergroundOverlay25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import {undergroundPuzzle26} from '../src/aetherwilds/underground-puzzle-twentysix.mjs';
import {undergroundStaging26} from '../src/aetherwilds/underground-staging-twentysix.mjs';
let checks=0,descriptors=0,sections=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const make=worldSeed=>createComposedWorld(createAetherwildsProvider({worldSeed,isolatedCandidate:true}),{expandedMorphology:true});
const w=make(1900),p=diagnoseUnderground25(w,1952,-40,-3520,{experimental:true,kind:'entry-trial',rotation:1}).plan;
const req=variant=>({plan:p,variant}),l=undergroundStaging26(w,{experimental:true});
const first=l.replace(0,[req('closed')]);ok(first.ok);const prior=l.snapshot();eq(l.replace(0,[req('open')]).reason,'revision');eq(l.replace(1,[req('open'),req('closed')]).reason,'duplicate');eq(l.snapshot(),prior);
const next=l.replace(1,[req('open')]);ok(next.ok);eq(next.peakBytes,first.state.bytes+next.state.bytes);
for(const s of next.peakSections){eq(s.bytes,(first.state.sections.find(v=>v.id===s.id)?.bytes??0)+(next.state.sections.find(v=>v.id===s.id)?.bytes??0));ok(s.bytes<=884736);sections++;}
function inspect(l,w,requests,rev){const data=l.inspect(rev);eq(data.length,requests.length);for(const d of data){const r=requests.find(v=>v.plan.id===d.id),o=r.variant==='base'?undergroundOverlay25(w,r.plan,{experimental:true}):undergroundPuzzle26(w,r.plan,{experimental:true,open:r.variant==='open'}),m=new Map(o.changes.map(c=>[[c.x,c.y,c.z].join(','),c])),seen=new Set();let bytes=0;
for(const b of d.buffers){bytes+=b.data.byteLength;for(let i=0;i<b.data.length;i+=5){const [x,y,z,old,next]=b.data.slice(i,i+5),k=[x,y,z].join(','),v=m.get(k);ok(v&&!seen.has(k));seen.add(k);eq(b.id,[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(','));eq(d.palette[old],v.old);eq(d.palette[next],v.material);descriptors++;}}eq(seen.size,m.size);eq(d.bytes,bytes+d.palette.reduce((s,v)=>s+v.length*2,0));}}
inspect(l,w,[req('open')],2);
const maxSingle=Math.max(...first.state.sections.map(v=>v.bytes),...next.state.sections.map(v=>v.bytes)),maxPeak=Math.max(...next.peakSections.map(v=>v.bytes));ok(maxPeak>maxSingle);
const narrow=undergroundStaging26(w,{experimental:true,sectionCap:maxSingle});ok(narrow.replace(0,[req('closed')]).ok);const save=narrow.snapshot();eq(narrow.replace(1,[req('open')]).reason,'section-cap');eq(narrow.snapshot(),save);ok(narrow.release(1).ok);ok(narrow.replace(2,[req('open')]).ok);
const tiny=undergroundStaging26(w,{experimental:true,byteCap:next.peakBytes-1});ok(tiny.replace(0,[req('closed')]).ok);eq(tiny.replace(1,[req('open')]).reason,'byte-cap');ok(l.release(2,true).ok);eq(l.snapshot().bytes,0);eq(l.replace(3,[req('closed')]).reason,'closed');
const v=make(2601),specs=[[-3784,-55,-1064,2],[56,-55,-1112,0],[3528,-63,3112,0]],crypts=specs.map(([x,y,z,rotation])=>({variant:'base',plan:diagnoseUnderground25(v,x,y,z,{experimental:true,kind:'crypt',rotation}).plan}));const multi=undergroundStaging26(v,{experimental:true});const r=multi.replace(0,crypts);ok(r.ok);eq(r.state.sites.length,3);inspect(multi,v,crypts,1);eq(multi.replace(1,[req('open')]).reason,'invalid-plan');
const duplicateLocation={variant:'base',plan:diagnoseUnderground25(v,56,-55,-1112,{experimental:true,kind:'crypt',rotation:0}).plan};eq(multi.replace(1,[crypts[1],duplicateLocation]).reason,'duplicate');
console.log(JSON.stringify({checks,descriptors,sections,firstBytes:first.state.bytes,nextBytes:next.state.bytes,peakBytes:next.peakBytes,maxSingle,maxPeak,multiBytes:r.state.bytes,multiSites:r.state.sites.length}));
