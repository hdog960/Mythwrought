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
import {certifyShortcut64,shortcutGateWitness64,shortcutCertificateMatches64} from '../src/aetherwilds/folded-shortcut-traversal-sixtyfour.mjs';
const summary=[];let transitions=0,segments=0,gateWitnesses=0;
for(let i=0;i<shortcuts.length;i++){const q=shortcuts[i],closed=returns.slice(0,i),opened=returns.slice(0,i+1),g=shortcutGateWitness64(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,index:i});assert.ok(g);assert.ok(g.closedDenied&&g.openBoth);gateWitnesses++;
for(const reverse of [false,true]){
 const cert=certifyShortcut64(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns:opened,id:q.id,reverse});assert.ok(cert);assert.equal(cert.steps.length,q.route.length-1);assert.equal(cert.rise-cert.drop,reverse?q.route[0].y-q.route.at(-1).y:q.route.at(-1).y-q.route[0].y);
 assert.equal(certifyShortcut64(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns:closed,id:q.id,reverse}),null);
 assert.ok(shortcutCertificateMatches64(w,cert,{siteId:p.id,primary,open,returns:opened}));assert.equal(shortcutCertificateMatches64(w,cert,{siteId:p.id,primary,open,returns:closed}),false);assert.equal(shortcutCertificateMatches64(w,{...cert},{siteId:p.id,primary,open,returns:opened}),false);
 transitions+=cert.steps.length;segments+=cert.segments;summary.push({edge:cert.edge,reverse,positions:cert.route.length,steps:cert.steps.length,rise:cert.rise,drop:cert.drop,segments:cert.segments});}
}
assert.equal(transitions,492);assert.equal(segments,600);assert.equal(gateWitnesses,4);console.log(JSON.stringify({summary,transitions,segments,gateWitnesses}));
