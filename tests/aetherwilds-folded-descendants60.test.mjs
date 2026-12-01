import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57} from '../src/aetherwilds/folded-primary-fiftyseven.mjs';
import {diagnoseFoldedBranch59} from '../src/aetherwilds/folded-branches-fiftynine.mjs';
import {foldedCombined59} from '../src/aetherwilds/folded-branch-staging-fiftynine.mjs';
import {diagnoseFoldedDescendant60,foldedDescendantOverlay60} from '../src/aetherwilds/folded-descendants-sixty.mjs';
import {supportedStairRoute54} from '../src/aetherwilds/vertical-wing-fiftyfour.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan;assert.ok(p);
const branches=['crossing','reservoir'].map((kind,i)=>diagnoseFoldedBranch59(w,p,{experimental:true,kind,maxAttempts:i?1:22}).plan);assert.ok(branches.every(Boolean));
const base=foldedCombined59(w,p,branches,{experimental:true,open:branches.map(v=>v.id)});assert.ok(base);
const summary=[];
for(const kind of ['archive','council']){const d=diagnoseFoldedDescendant60(w,p,branches,{experimental:true,kind,maxAttempts:240});if(!d.plan){summary.push({kind,reason:d.reason,attempts:d.attempts,columns:d.columns,reasons:d.reasons,doors:d.doors});continue;}
 const q=d.plan,o=foldedDescendantOverlay60(w,p,branches,q,{experimental:true,open:true}),c=foldedDescendantOverlay60(w,p,branches,q,{experimental:true});assert.ok(o&&c);assert.ok(supportedStairRoute54(o.cell,q.route));assert.ok(supportedStairRoute54(o.cell,[...q.route].reverse()));assert.equal(supportedStairRoute54(c.cell,q.route),false);assert.equal(foldedDescendantOverlay60(w,p,branches,{...q},{experimental:true,open:true}),null);
 const doors=new Set(q.door.map(key));for(const v of base.changes)if(!doors.has(key(v)))assert.equal(o.cell(v.x,v.y,v.z),v.material);for(const b of branches)assert.ok(supportedStairRoute54(o.cell,b.route));assert.ok(supportedStairRoute54(o.cell,p.route));assert.ok(o.changes.length<=96000);
 summary.push({kind,id:q.id,anchor:q.anchor,attempts:d.attempts,columns:d.columns,route:q.route.length,changes:q.changes,total:o.changes.length,authored:q.authored,rise:q.rise,reasons:d.reasons,doors:d.doors});}
console.log(JSON.stringify(summary));
