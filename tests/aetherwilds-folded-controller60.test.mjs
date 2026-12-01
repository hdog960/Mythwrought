import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57} from '../src/aetherwilds/folded-primary-fiftyseven.mjs';
import {diagnoseFoldedBranch59} from '../src/aetherwilds/folded-branches-fiftynine.mjs';
import {diagnoseFoldedDescendant60} from '../src/aetherwilds/folded-descendants-sixty.mjs';
import {foldedController60,foldedSevenOverlay60} from '../src/aetherwilds/folded-controller-sixty.mjs';
import {decodeSection55} from '../src/aetherwilds/packed-staging-fiftyfive.mjs';
import {supportedStairRoute54} from '../src/aetherwilds/vertical-wing-fiftyfour.mjs';
const key=v=>[v.x,v.y,v.z].join(','),center=v=>({x:v.x+.5,y:v.y,z:v.z+.5});
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan;assert.ok(p);
const bs=['crossing','reservoir'].map((kind,i)=>diagnoseFoldedBranch59(w,p,{experimental:true,kind,maxAttempts:i?1:22}).plan);assert.ok(bs.every(Boolean));
const a=diagnoseFoldedDescendant60(w,p,bs,{experimental:true,kind:'archive',maxAttempts:2}).plan;assert.ok(a);const all=[...bs,a];
assert.equal(foldedController60(w,p,bs,{...a},{experimental:true}),null);
const c=foldedController60(w,p,bs,a,{experimental:true,revision:60});assert.ok(c);assert.equal(foldedController60(w,p,bs,a,{experimental:true}),null);let s=c.snapshot();
const ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,expectedStageRevision:s.stageRevision});
const event=(q,i)=>{const route=i===undefined?q.route:p.route,g=i===undefined?q.gate:q.cells,j=route.findIndex(v=>key(v)===key(g[0]));return {...ev(),...(i===undefined?{kind:'branch',branch:q.id,from:q.edge.from,to:q.edge.to}:{kind:'gate',gate:i,from:q.from,to:q.to}),start:center(route[j-1]),end:center(route[j+1])};};
const summary=[];function check(){const o=foldedSevenOverlay60(w,p,bs,a,{experimental:true,primary:s.primary,open:s.open}),inspect=c.inspect(s),exact=new Map(o.changes.map(v=>[key(v),v]));let count=0;for(const b of inspect.buffers)for(const d of decodeSection55(b.id,b.data,inspect.palette)){const v=exact.get(key(d));assert.ok(v);assert.equal(d.old,v.old);assert.equal(d.material,v.material);assert.equal(w.cell(d.x,d.y,d.z),d.old);exact.delete(key(d));count++;}assert.equal(exact.size,0);for(const q of all){assert.equal(supportedStairRoute54(o.cell,q.route),s.open.includes(q.id));if(s.open.includes(q.id))assert.ok(supportedStairRoute54(o.cell,[...q.route].reverse()));}assert.ok(s.peakBytes<=2097152);assert.ok(s.maxSection<=884736);summary.push({rev:s.revision,stage:s.stageRevision,primary:s.primary.length,branches:s.open.length,decoded:count,peak:s.peakBytes,section:s.maxSection});}
function advance(e){const old=s;assert.equal(c.advance(s,{...e,expectedRevision:s.revision-1}),null);assert.equal(c.advance(s,{...e,pending:true}),null);s=c.advance(s,e);assert.ok(s);assert.equal(c.advance(old,e),null);}
check();assert.equal(c.advance(s,event(a)),null);advance(event(p.gates[0],0));check();assert.equal(c.advance(s,event(p.gates[1],1)),null);
for(const i of [1,2,0]){const d=p.devices[i],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true};assert.equal(c.advance(s,{...e,target:e.origin}),null);advance(e);}
assert.ok(s.puzzle.complete);advance(event(p.gates[1],1));check();advance(event(p.gates[2],2));check();assert.equal(c.advance(s,event(a)),null);
for(const q of all){const e=event(q);assert.equal(c.advance(s,{...e,start:e.end,end:e.start}),null);advance(e);check();}
assert.equal(s.revision,69);assert.equal(s.stageRevision,7);assert.ok(s.frontierComplete);assert.ok(c.close(s));assert.equal(c.inspect(s),null);
console.log(JSON.stringify({summary,rooms:7,complete:s.frontierComplete}));
