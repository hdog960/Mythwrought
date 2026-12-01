import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57} from '../src/aetherwilds/folded-primary-fiftyseven.mjs';
import {diagnoseFoldedBranch59} from '../src/aetherwilds/folded-branches-fiftynine.mjs';
import {diagnoseFoldedDescendant60} from '../src/aetherwilds/folded-descendants-sixty.mjs';
import {diagnoseFoldedExpansion61} from '../src/aetherwilds/folded-expansion-sixtyone.mjs';
import {diagnoseVertical62} from '../src/aetherwilds/folded-vertical-sixtytwo.mjs';
import {certifyStacked62,certifyReturn62,foldedRoutePreview62} from '../src/aetherwilds/folded-route-certificates-sixtytwo.mjs';
import {dungeonGraph15} from '../src/aetherwilds/dungeon-fifteen.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan;
const bs=['crossing','reservoir'].map((kind,i)=>diagnoseFoldedBranch59(w,p,{experimental:true,kind,maxAttempts:i?1:22}).plan),a=diagnoseFoldedDescendant60(w,p,bs,{experimental:true,kind:'archive',maxAttempts:2}).plan,x=[],v=[];
for(const [kind,maxAttempts] of [['workshop',15],['observatory',18]])x.push(diagnoseFoldedExpansion61(w,p,bs,a,x,{experimental:true,kind,maxAttempts}).plan);
for(const [kind,maxAttempts] of [['council',24],['vault',6],['retreat',1]])v.push(diagnoseVertical62(w,p,bs,a,x,v,{experimental:true,kind,maxAttempts}).plan);
import {diagnoseShortcut63,shortcutOverlay63} from '../src/aetherwilds/folded-shortcuts-sixtythree.mjs';
import {supportedStairRoute54} from '../src/aetherwilds/vertical-wing-fiftyfour.mjs';
const all=[...bs,a,...x,...v],primary=[0,1,2],open=all.map(q=>q.id),prior=[],summary=[],K=q=>[q.x,q.y,q.z].join(',');
for(const edge of dungeonGraph15(1).edges.filter(e=>e.gate==='return-verified')){
 const d=diagnoseShortcut63(w,p,bs,a,x,v,prior,{experimental:true,from:edge.from,to:edge.to,maxVisited:60000}),q=d.plan;const rec={edge,reason:d.reason,visited:d.visited,columns:d.columns,intervals:d.intervals,starts:d.starts,ends:d.ends,attempts:d.attempts,reasons:d.reasons,retrace:d.retrace,...(q?{id:q.id,route:q.route.length,spine:q.spine.length,changes:q.changes,wallCells:q.wallCells}: {})};summary.push(rec);if(!q)continue;
 const before=shortcutOverlay63(w,p,bs,a,x,v,prior,{experimental:true,primary,open,returns:prior.map(q=>q.id)}),next=[...prior,q],after=shortcutOverlay63(w,p,bs,a,x,v,next,{experimental:true,primary,open,returns:next.map(q=>q.id)}),closed=shortcutOverlay63(w,p,bs,a,x,v,next,{experimental:true,primary,open,returns:prior.map(q=>q.id)});
 assert.ok(after&&closed);assert.ok(q.route.length<q.retrace);assert.ok(supportedStairRoute54(after.cell,q.route));assert.ok(supportedStairRoute54(after.cell,[...q.route].reverse()));assert.ok(!supportedStairRoute54(closed.cell,q.route));const door=new Set(q.door.map(K));for(const c of before.changes)if(!door.has(K(c)))assert.equal(after.cell(c.x,c.y,c.z),c.material);for(const b of [p,...all,...prior])assert.ok(supportedStairRoute54(after.cell,b.route));assert.ok(after.changes.length<=96000);assert.equal(shortcutOverlay63(w,p,bs,a,x,v,[...prior,{...q}],{experimental:true,primary,open}),null);assert.equal(shortcutOverlay63(w,p,bs,a,x,v,next,{experimental:true,primary,open:[],returns:[q.id]}),null);prior.push(q);
}
assert.equal(prior.length,4);
console.log(JSON.stringify(summary));
