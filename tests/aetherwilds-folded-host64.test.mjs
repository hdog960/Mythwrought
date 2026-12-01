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
const identity=Object.freeze({profileId:'fixture-profile',generationId:'g1',residencyId:'aw-resident-1',terrainEpoch:4}),center=q=>({x:q.x+.5,y:q.y,z:q.z+.5}),key=q=>[q.x,q.y,q.z].join(',');
let host={...identity,dimension:'aetherwilds_v1',siteId:p.id,resident:true,ownerActive:true,pending:false,revision:100,lastRequestId:null,player:center(p.route[0]),progress:initialFoldedHostProgress64(64)},allow=true,mutate=false,authorizations=0;
const readCanonical=()=>host,authorize=command=>{authorizations++;if(mutate)host={...host,terrainEpoch:5};return allow;},c=foldedHostController64(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,revision:64,identity,readCanonical,authorize});assert.ok(c);let s=c.snapshot(),commits=0,aborts=0,denials=0,summary=[];
const ev=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,expectedStageRevision:s.stageRevision});
const event=(q,i,kind='branch')=>{const route=i===undefined?q.route:p.route,g=i===undefined?q.gate:q.cells,j=route.findIndex(v=>key(v)===key(g[0]));return {...ev(),...(i===undefined?{kind,branch:q.id,from:q.edge.from,to:q.edge.to}:{kind:'gate',gate:i,from:q.from,to:q.to}),start:center(route[j-1]),end:center(route[j+1])};};
const deny=(fn)=>{assert.equal(fn(),null);denials++;},position=e=>e.kind==='puzzle'?center(e.position):e.start;
function advance(e,exercise=false){host={...host,player:position(e)};const old=s,before=host,oldRevision=host.revision;deny(()=>c.prepare(s,{...e,expectedRevision:s.revision-1}));deny(()=>c.prepare(s,{...e,pending:true}));
 if(exercise){for(const patch of [{resident:false},{ownerActive:false},{generationId:'g2'},{residencyId:'other'},{terrainEpoch:5},{siteId:'wrong'},{pending:true},{player:{...host.player,x:host.player.x+1}},{progress:{...host.progress,stageRevision:999}}]){host={...before,...patch};deny(()=>c.prepare(s,e));}host=before;allow=false;deny(()=>c.prepare(s,e));allow=true;mutate=true;deny(()=>c.prepare(s,e));mutate=false;host=before;
 const cmd=c.prepare(s,e);assert.ok(cmd);assert.equal(c.snapshot(),s);assert.equal(c.inspect(s),null);assert.equal(c.close(s),false);deny(()=>c.prepare(s,e));host={...before,pending:true};assert.equal(c.abort(s,cmd,{id:cmd.id,durable:true,outcome:'not-committed',revision:oldRevision}),false);host=before;assert.equal(c.abort(s,cmd,{id:cmd.id,durable:true,outcome:'not-committed',revision:oldRevision}),true);aborts++;assert.equal(c.pending(),null);}
 const command=c.prepare(s,e);assert.ok(command);assert.equal(c.expectedRevision,undefined);assert.equal(command.expectedRevision,oldRevision);assert.equal(c.snapshot(),s);assert.equal(c.pending(),command);assert.equal(c.inspect(s),null);deny(()=>c.settle(s,command,{id:command.id,durable:true,outcome:'committed',revision:oldRevision+1}));
 const receipt={id:command.id,durable:true,outcome:'committed',revision:oldRevision+1};host={...host,revision:oldRevision+1,lastRequestId:command.id,progress:command.nextProgress,player:command.destination};
 deny(()=>c.settle(s,{...command},receipt));deny(()=>c.settle(s,command,{...receipt,durable:1}));const committed=host;host={...host,terrainEpoch:5};deny(()=>c.settle(s,command,receipt));host=committed;s=c.settle(s,command,receipt);assert.ok(s);assert.equal(s.revision,old.revision+1);assert.equal(c.pending(),null);deny(()=>c.settle(old,command,receipt));commits++;summary.push({kind:e.kind,revision:s.revision,stage:s.stageRevision,hostRevision:host.revision,returns:s.returns.length,peak:s.peakBytes,section:s.maxSection});}
advance(event(p.gates[0],0),true);
for(const i of [1,2,0]){const d=p.devices[i],e={...ev(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true};advance(e);}
advance(event(p.gates[1],1));advance(event(p.gates[2],2));
assert.equal(s.revision,70);assert.equal(s.stageRevision,4);assert.equal(host.revision,106);assert.ok(!s.frontierComplete);assert.ok(c.inspect(s));assert.equal(c.close(s),true);assert.equal(c.inspect(s),null);
assert.equal(commits,6);assert.equal(aborts,1);assert.equal(denials,54);console.log(JSON.stringify({summary,commits,aborts,denials,authorizations}));
