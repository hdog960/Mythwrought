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
const seal=buildSeal63(w,p,bs,a,x,v,shortcuts,{experimental:true});assert.ok(seal);
const base=shortcutOverlay63(w,p,bs,a,x,v,shortcuts,{experimental:true,primary,open,returns}),after=sealedOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns});
assert.ok(after);assert.equal(after.changes.length,base.changes.length+seal.changes);assert.ok(after.changes.length<=96000);assert.equal(sealedOverlay63(w,p,bs,a,x,v,shortcuts,{...seal},{experimental:true,primary,open,returns}),null);
for(const c of base.changes)assert.equal(after.cell(c.x,c.y,c.z),c.material);for(const q of [p,...all,...shortcuts]){assert.ok(supportedStairRoute54(after.cell,q.route));assert.ok(supportedStairRoute54(after.cell,[...q.route].reverse()));}
const summary=[];for(let i=0;i<=11;i++){const pp=primary.slice(0,Math.min(3,i)),oo=open.slice(0,Math.max(0,i-3)),d=auditFoldedStage63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary:pp,open:oo});assert.ok(d);assert.equal(d.missing.length,0);summary.push({stage:i,reachable:d.reachable.length,expected:d.expected.length,extra:d.extra,missing:d.missing,flood:d.flood,air:d.air,faces:d.faces,external:d.external,mouth:d.mouth});}
const end=auditFoldedStage63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns});assert.ok(end);assert.equal(end.reachable.length,12);
assert.equal(seal.before,4);assert.equal(seal.after,1);assert.equal(seal.changes,3);assert.deepEqual(summary.map(s=>[s.stage,s.reachable,s.expected,s.extra,s.external]),[[0,1,1,[],1],[1,2,2,[],1],[2,3,3,[],1],[3,4,4,[],1],[4,5,5,[],1],[5,6,6,[],1],[6,7,7,[],1],[7,8,8,[],1],[8,9,9,[],1],[9,10,10,[],1],[10,11,11,[],1],[11,12,12,[],1]]);console.log(JSON.stringify({seal,summary,end}));
