import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57,foldedPrimaryOverlay57} from '../src/aetherwilds/folded-primary-fiftyseven.mjs';
import {foldedProgression59,foldedBody59,foldedReach59,ray59,sweep59} from '../src/aetherwilds/folded-progression-fiftynine.mjs';
import {diagnoseFoldedBranch59,foldedBranchOverlay59} from '../src/aetherwilds/folded-branches-fiftynine.mjs';
import {supportedStairRoute54} from '../src/aetherwilds/vertical-wing-fiftyfour.mjs';
const AIR='aw:air',key=v=>[v.x,v.y,v.z].join(','),center=v=>({x:v.x+.5,y:v.y,z:v.z+.5});
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan;assert.ok(p);
const c=foldedProgression59(w,p,{experimental:true,revision:59});assert.ok(c);assert.equal(foldedProgression59(w,p,{experimental:true}),null);let s=c.snapshot();
const ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,expectedStageRevision:s.stageRevision});
const gate=i=>{const g=p.gates[i],j=p.route.findIndex(v=>key(v)===key(g.cells[0]));return {...ev(),kind:'gate',gate:i,from:g.from,to:g.to,start:center(p.route[j-1]),end:center(p.route[j+1])};};
const reach=[foldedReach59(w,p,[]).rooms.length];assert.equal(reach[0],1);assert.equal(c.advance(s,gate(1)),null);
let old=s;s=c.advance(s,gate(0));assert.ok(s);reach.push(foldedReach59(w,p,s.open).rooms.length);assert.equal(c.advance(old,gate(0)),null);assert.equal(c.advance(s,gate(1)),null);
const rays=[];for(const i of [1,2,0]){const d=p.devices[i],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true};
 const hit=ray59(foldedBody59(w,p,s.open),e.origin,e.target);assert.equal(key(hit),key(d.interaction));assert.equal(c.advance(s,{...e,target:e.origin}),null);assert.equal(c.advance(s,{...e,cueObserved:false}),null);assert.equal(c.advance(s,{...e,expectedStageRevision:s.stageRevision-1}),null);old=s;s=c.advance(s,e);assert.ok(s);assert.equal(c.advance(old,e),null);rays.push({device:d.id,hit:key(hit),material:hit.material});}
 assert.ok(s.puzzle.complete);
 for(const i of [1,2]){const e=gate(i);assert.equal(c.advance(s,{...e,start:e.end,end:e.start}),null);assert.equal(c.advance(s,{...e,pending:true}),null);old=s;s=c.advance(s,e);assert.ok(s);assert.equal(c.advance(old,e),null);reach.push(foldedReach59(w,p,s.open).rooms.length);}
 assert.ok(s.primaryComplete);assert.equal(s.stageRevision,4);assert.equal(s.revision,65);assert.equal(reach.join(','),'1,2,3,4');assert.ok(c.close(s));assert.equal(c.staging(s),null);console.log(JSON.stringify({controller:{revision:s.revision,stages:s.stageRevision,reach,rays,complete:s.primaryComplete}}));
const base=foldedPrimaryOverlay57(w,p,{experimental:true,open:[0,1,2]}),results=[];
for(const kind of ['crossing','reservoir']){const d=diagnoseFoldedBranch59(w,p,{experimental:true,kind,maxAttempts:240});if(!d.plan){results.push({kind,reason:d.reason,attempts:d.attempts,columns:d.columns,reasons:d.reasons,doors:d.doors});continue;}
 const q=d.plan,o=foldedBranchOverlay59(w,p,q,{experimental:true,open:true}),c=foldedBranchOverlay59(w,p,q,{experimental:true});assert.ok(o&&c);assert.ok(supportedStairRoute54(o.cell,q.route));assert.ok(supportedStairRoute54(o.cell,[...q.route].reverse()));assert.equal(supportedStairRoute54(c.cell,q.route),false);assert.equal(foldedBranchOverlay59(w,p,{...q},{experimental:true,open:true}),null);const door=new Set(q.door.map(key));for(const v of base.changes)if(!door.has(key(v)))assert.equal(o.cell(v.x,v.y,v.z),v.material);assert.ok(o.changes.length<=96000);
 results.push({kind,id:q.id,attempts:d.attempts,columns:d.columns,route:q.route.length,changes:q.changes,total:o.changes.length,authored:q.authored,rise:q.rise,reasons:d.reasons,doors:d.doors});}
 console.log(JSON.stringify({branches:results}));
