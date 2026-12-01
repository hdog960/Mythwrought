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
import {buildSeal63,sealedOverlay63,auditFoldedStage63} from '../src/aetherwilds/folded-sealing-sixtythree.mjs';
import {supportedStairRoute54} from '../src/aetherwilds/vertical-wing-fiftyfour.mjs';
const all=[...bs,a,...x,...v],primary=[0,1,2],open=all.map(q=>q.id),shortcuts=[];
for(const edge of dungeonGraph15(1).edges.filter(e=>e.gate==='return-verified')){const q=diagnoseShortcut63(w,p,bs,a,x,v,shortcuts,{experimental:true,from:edge.from,to:edge.to,maxVisited:60000}).plan;assert.ok(q);shortcuts.push(q);}
const returns=shortcuts.map(q=>q.id);
import {entranceBoundary63} from '../src/aetherwilds/folded-entrance-boundary-sixtythree.mjs';
import {foldedController63,foldedCompleteOverlay63} from '../src/aetherwilds/folded-complete-controller-sixtythree.mjs';
import {decodeSection55} from '../src/aetherwilds/packed-staging-fiftyfive.mjs';
const seal=buildSeal63(w,p,bs,a,x,v,shortcuts,{experimental:true});
const boundary=entranceBoundary63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true});assert.ok(boundary);assert.ok(boundary.safe);
const c=foldedController63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,revision:63});assert.ok(c);let s=c.snapshot();
const key=q=>[q.x,q.y,q.z].join(','),center=q=>({x:q.x+.5,y:q.y,z:q.z+.5}),ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,expectedStageRevision:s.stageRevision});
const event=(q,i,kind='branch')=>{const route=i===undefined?q.route:p.route,g=i===undefined?q.gate:q.cells,j=route.findIndex(v=>key(v)===key(g[0]));return {...ev(),...(i===undefined?{kind,branch:q.id,from:q.edge.from,to:q.edge.to}:{kind:'gate',gate:i,from:q.from,to:q.to}),start:center(route[j-1]),end:center(route[j+1])};};
function advance(e){const old=s;assert.equal(c.advance(s,{...e,expectedRevision:s.revision-1}),null);assert.equal(c.advance(s,{...e,pending:true}),null);s=c.advance(s,e);assert.ok(s);assert.equal(c.advance(old,e),null);}
assert.equal(c.advance(s,event(shortcuts[0],undefined,'return')),null);advance(event(p.gates[0],0));
for(const i of [1,2,0]){const d=p.devices[i],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true};advance(e);}
advance(event(p.gates[1],1));advance(event(p.gates[2],2));for(const q of all)advance(event(q));
const summary=[];function check(){const o=foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary:s.primary,open:s.open,returns:s.returns}),inspect=c.inspect(s),exact=new Map(o.changes.map(v=>[key(v),v]));let count=0;for(const b of inspect.buffers)for(const d of decodeSection55(b.id,b.data,inspect.palette)){const q=exact.get(key(d));assert.ok(q);assert.equal(d.old,q.old);assert.equal(d.material,q.material);assert.equal(w.cell(d.x,d.y,d.z),d.old);exact.delete(key(d));count++;}assert.equal(exact.size,0);for(const q of shortcuts){assert.equal(supportedStairRoute54(o.cell,q.route),s.returns.includes(q.id));if(s.returns.includes(q.id))assert.ok(supportedStairRoute54(o.cell,[...q.route].reverse()));}assert.ok(s.peakBytes<=2097152);assert.ok(s.maxSection<=884736);summary.push({rev:s.revision,stage:s.stageRevision,returns:s.returns.length,decoded:count,peak:s.peakBytes,section:s.maxSection});}
check();assert.equal(c.advance(s,event(shortcuts[1],undefined,'return')),null);
for(const q of shortcuts){const e=event(q,undefined,'return');assert.equal(c.advance(s,{...e,start:e.end,end:e.start}),null);advance(e);check();}
assert.equal(s.revision,81);assert.equal(s.stageRevision,16);assert.ok(s.frontierComplete);assert.ok(c.close(s));assert.equal(c.inspect(s),null);
console.log(JSON.stringify({boundary,summary,complete:s.frontierComplete}));
