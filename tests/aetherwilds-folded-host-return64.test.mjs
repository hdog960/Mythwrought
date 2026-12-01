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
import {foldedHostController64,initialFoldedHostProgress64} from '../src/aetherwilds/folded-host-controller-sixtyfour.mjs';
import {returnFaceDelta64} from '../src/aetherwilds/folded-return-face-delta-sixtyfour.mjs';
const identity={profileId:'fixture-profile',generationId:'g1',residencyId:'aw-resident-1',terrainEpoch:4},center=q=>({x:q.x+.5,y:q.y,z:q.z+.5}),key=q=>[q.x,q.y,q.z].join(',');
let host={...identity,dimension:'aetherwilds_v1',siteId:p.id,resident:true,ownerActive:true,pending:false,revision:100,lastRequestId:null,player:center(p.route[0]),progress:initialFoldedHostProgress64(64)};
const c=foldedHostController64(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,revision:64,identity,readCanonical:()=>host,authorize:()=>true});if(!c)throw Error('setup');let s=c.snapshot(),summary=[],deltas=[];
const ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,expectedStageRevision:s.stageRevision});
const event=(q,i,kind='branch')=>{const route=i===undefined?q.route:p.route,g=i===undefined?q.gate:q.cells,j=route.findIndex(v=>key(v)===key(g[0]));return {...ev(),...(i===undefined?{kind,branch:q.id,from:q.edge.from,to:q.edge.to}:{kind:'gate',gate:i,from:q.from,to:q.to}),start:center(route[j-1]),end:center(route[j+1])};};
function advance(e,check=false){host={...host,player:e.kind==='puzzle'?center(e.position):e.start};const cmd=c.prepare(s,e);if(!cmd)throw Error('prepare '+e.kind);if(check){assert.equal(c.snapshot(),s);assert.equal(c.inspect(s),null);assert.equal(c.prepare(s,e),null);}
 host={...host,revision:host.revision+1,lastRequestId:cmd.id,progress:cmd.nextProgress,player:cmd.destination};const receipt={id:cmd.id,durable:true,outcome:'committed',revision:host.revision};
 if(check){const saved=host;host={...host,residencyId:'revoked'};assert.equal(c.settle(s,cmd,receipt),null);host=saved;}
 const next=c.settle(s,cmd,receipt);if(!next)throw Error('settle '+e.kind);if(check){assert.equal(next.revision,s.revision+1);assert.equal(next.stageRevision,s.stageRevision+1);assert.equal(c.pending(),null);assert.equal(c.settle(s,cmd,receipt),null);summary.push({kind:e.kind,revision:next.revision,stage:next.stageRevision,hostRevision:host.revision,returns:next.returns.length,peak:next.peakBytes,section:next.maxSection});}s=next;}
advance(event(p.gates[0],0));
for(const i of [1,2,0]){const d=p.devices[i];advance({...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true});}
advance(event(p.gates[1],1));advance(event(p.gates[2],2));
for(const q of all)advance(event(q),true);
for(const q of shortcuts)advance(event(q,undefined,'return'),true);
assert.equal(s.revision,82);assert.equal(s.stageRevision,16);assert.equal(host.revision,118);assert.ok(s.frontierComplete);assert.ok(c.close(s));
for(let index=0;index<4;index++){const d=returnFaceDelta64(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,index});assert.ok(d);assert.equal(d.changed.length,3);assert.equal(d.descriptors,80821);assert.ok(d.removed.length>0&&d.added.length>0);for(const f of [...d.added,...d.removed])assert.ok(d.dirty.includes([f.x,f.y,f.z].map(v=>Math.floor(v/16)).join(',')));deltas.push({id:d.id,changed:d.changed.length,sections:d.dirty,removed:d.removed.length,added:d.added.length});}
console.log(JSON.stringify({summary,deltas}));
