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
const all=[...bs,a,...x,...v],primary=[0,1,2],open=all.map(q=>q.id),certs=[],summary=[];
for(const q of v)for(const reverse of [false,true]){const cert=certifyStacked62(w,p,bs,a,x,v,{experimental:true,primary,open,kind:q.kind,reverse});assert.ok(cert);assert.equal(cert.rise-cert.drop,reverse?-q.rise:q.rise);assert.equal(certifyStacked62(w,p,bs,a,x,v,{experimental:true,primary,open:open.slice(0,all.indexOf(q)),kind:q.kind,reverse}),null);certs.push(cert);}
for(const edge of dungeonGraph15(1).edges.filter(e=>e.gate==='return-verified')){const cert=certifyReturn62(w,p,bs,a,x,v,{experimental:true,primary,open,from:edge.from,to:edge.to});assert.ok(cert);assert.equal(cert.shortcut,false);const q=all.find(q=>q.edge.to===edge.from);assert.equal(certifyReturn62(w,p,bs,a,x,v,{experimental:true,primary,open:open.slice(0,all.indexOf(q)),from:edge.from,to:edge.to}),null);certs.push(cert);}
for(const cert of certs){assert.equal(foldedRoutePreview62(w,{...cert},{experimental:true}),null);const c=foldedRoutePreview62(w,cert,{experimental:true,revision:76});assert.ok(c);let s=c.snapshot();for(const step of cert.steps)for(let i=1;i<step.poses.length;i++){const e={certificate:cert,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,from:s.position,to:step.poses[i]},old=s;assert.equal(c.advance(s,{...e,expectedRevision:s.revision-1}),null);assert.equal(c.advance(s,{...e,pending:true}),null);assert.equal(c.advance(s,{...e,to:e.from}),null);s=c.advance(s,e);assert.ok(s);assert.equal(c.advance(old,e),null);}assert.ok(s.complete);assert.equal(s.revision,76+cert.segments);assert.ok(c.close(s));summary.push({kind:cert.kind,edge:cert.edge,positions:cert.route.length,steps:cert.steps.length,rise:cert.rise,drop:cert.drop,segments:cert.segments});}
console.log(JSON.stringify(summary));
