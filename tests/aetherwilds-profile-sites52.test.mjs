import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {diagnoseCompact33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
import {diagnoseReservoir36} from '../src/aetherwilds/reservoir-wing-thirtysix.mjs';
import {diagnoseCouncil37} from '../src/aetherwilds/council-wing-thirtyseven.mjs';
import {diagnoseWorkshop38} from '../src/aetherwilds/workshop-wing-thirtyeight.mjs';
import {diagnoseObservatory39} from '../src/aetherwilds/observatory-wing-thirtynine.mjs';
import {diagnoseInteriorReturn41} from '../src/aetherwilds/interior-return-fortyone.mjs';
import {diagnoseTrialReturn42} from '../src/aetherwilds/trial-return-fortytwo.mjs';
import {diagnoseBent40} from '../src/aetherwilds/bent-extension-forty.mjs';
import {diagnosePortalChamber43,portalChamberComposite43} from '../src/aetherwilds/portal-chamber-fortythree.mjs';
import {undergroundStaging43,issuedOverlay43,decodeSection43} from '../src/aetherwilds/packed-staging-fortythree.mjs';
const key=v=>[v.x,v.y,v.z].join(','),AIR='aw:air';
function reach(v,start){const f=[start],seen=new Set([key(start)]),b=v.bounds;for(let i=0;i<f.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=f[i],q={x:u.x+dx,y:u.y,z:u.z+dz};if(q.x<b.L||q.x>b.R||q.z<b.F||q.z>b.B||seen.has(key(q))||v.cell(q.x,q.y-1,q.z)===AIR||v.cell(q.x,q.y,q.z)!==AIR||v.cell(q.x,q.y+1,q.z)!==AIR)continue;seen.add(key(q));f.push(q);}return seen;}
import {diagnoseRegionalPortal46,regionalPortalComposite46} from '../src/aetherwilds/regional-portal-fortysix.mjs';
import {undergroundStaging46,issuedOverlay46,decodeSection46} from '../src/aetherwilds/packed-staging-fortysix.mjs';
import {diagnoseSparsePortal47,sparsePortalComposite47} from '../src/aetherwilds/sparse-portal-fortyseven.mjs';
import {undergroundStaging47,issuedOverlay47,decodeSection47} from '../src/aetherwilds/packed-staging-fortyseven.mjs';
import {diagnoseReturn35} from '../src/aetherwilds/archive-return-thirtyfive.mjs';
import {diagnoseFoldedSanctum35} from '../src/aetherwilds/folded-sanctum-thirtyfive.mjs';
import {diagnosePrismaticWing37} from '../src/aetherwilds/prismatic-wings-thirtyseven.mjs';
import {diagnoseCompactPortal48,compactPortalComposite48} from '../src/aetherwilds/compact-portal-fortyeight.mjs';
import {undergroundStaging48,issuedOverlay48,decodeSection48} from '../src/aetherwilds/packed-staging-fortyeight.mjs';
import {diagnoseTrialPortal49,trialPortalComposite49} from '../src/aetherwilds/trial-portal-fortynine.mjs';
import {undergroundStaging49,issuedOverlay49,decodeSection49} from '../src/aetherwilds/packed-staging-fortynine.mjs';
import {compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {naturalCaveCenter51,surveyProfileSites52,screenProfile52} from '../src/aetherwilds/profile-sites-fiftytwo.mjs';
import {BIOMES} from '../src/aetherwilds/provider.mjs';
assert.equal(BIOMES[1],'elderwood');assert.equal(BIOMES[2],'fungal-expanse');assert.equal(surveyProfileSites52(BIOMES[1]),null);assert.equal(surveyProfileSites52(BIOMES[2],{experimental:true,maxCenters:513}),null);
for(const bi of [1,2]){
 const biome=BIOMES[bi],s=surveyProfileSites52(biome,{experimental:true,maxCenters:512,maxFull:32,maxRecords:3});assert.ok(s.stats.biomeMatches>0);assert.ok(s.stats.shapeFloors>0);assert.ok(s.stats.actualFloors>0);assert.ok(s.stats.centers<=512&&s.stats.full<=64);assert.ok(s.stats.actualFloors<=s.stats.shapeFloors);assert.equal(s.stats.screened,s.stats.full+Object.values(s.stats.profileRejects).reduce((a,b)=>a+b,0));assert.ok(s.stats.screenColumns>0);
 console.log(JSON.stringify({biome,...s.stats,reasons:s.reasons,records:s.records.map(({seed,x,y,z,rotation,center})=>({seed,x,y,z,rotation,center}))}));
 for(const {w,p,approach:a,seed,x,y,z,rotation,center} of s.records){
 assert.equal(w.surface(x,z).biome,biome);assert.equal(w.cell(x,y,z),AIR);assert.equal(w.cell(x,y+1,z),AIR);assert.ok(w.cell(x,y-1,z)!==AIR);assert.deepEqual(center,naturalCaveCenter51(w.metadata.seed,Math.floor(x/64),Math.floor(z/64)));assert.ok(p.roomIds.length===4&&a.path.length>=5);
 let choice=null;
 // Try genuinely different parent sides at each fresh site; combined issued overlay is the admission guard.
 for(const side of [-1,1]){for(const off of [-2,2,-3,3]){const wing=diagnoseOptional33(w,p,a,{experimental:true,side,offset:off}).plan;if(!wing)continue;const base={plan:p,approach:a,wing,variant:'compact-wing',open:[0,1,2],branchOpen:true};
 for(const rs of [-1,1]){for(const ro of [-4,4]){const res=diagnoseReservoir36(w,p,a,{experimental:true,side:rs,offset:ro}).plan;if(!res)continue;for(const bs of [-1,1]){for(const bo of [-1,1,-3,3]){const council=diagnoseBent40(w,p,res,a,{experimental:true,kind:'council',side:bs,offset:bo,gap:3}).plan;if(!council)continue;const req={plan:p,approach:a,base,open:base.open,variant:'bent-council',reservoir:res,reservoirOpen:true,council,councilOpen:true};if(issuedOverlay49(w,req)){choice={req,wing,res,council,side,off,rs,ro,bs,bo};break;}}if(choice)break;}if(choice)break;}if(choice)break;}if(choice)break;}if(choice)break;}
 if(!choice){console.log(JSON.stringify({biome,seed,x,y,z,rotation,reason:'no-combined-parent'}));continue;}
 let prior=choice.req,anchors=[...p.anchors,choice.wing.anchor,choice.res.anchor,choice.council.anchor],parent=issuedOverlay49(w,prior);
 const initial=reach(parent,p.route[0]);for(const v of anchors)assert.ok(initial.has(key(v)));for(const v of a.cells)assert.equal(parent.cell(v.x,v.y,v.z),v.material);
 console.log(JSON.stringify({biome,seed,x,y,z,rotation,parent:{side:choice.side,off:choice.off,rs:choice.rs,ro:choice.ro,bs:choice.bs,bo:choice.bo},rooms:anchors.length,combined:parent.changes.length}));
 const wrap=(b,q,on)=>({plan:p,approach:a,base:b,open:b.open,variant:'trial-portal49',chamber:q,chamberOpen:on});
 for(const kind of ['archive','workshop','observatory','vault','retreat']){
 const d=diagnoseTrialPortal49(w,prior,{experimental:true,kind,maxAttempts:720});console.log(JSON.stringify({biome,seed,kind,reason:d.reason,attempts:d.attempts,reasons:d.reasons}));if(!d.plan)continue;
 const q=d.plan,old=issuedOverlay49(w,prior),closed=trialPortalComposite49(w,prior,q,{experimental:true,open:false}),open=trialPortalComposite49(w,prior,q,{experimental:true,open:true});assert.ok(old&&closed&&open);const doors=new Set(q.door.map(key));for(const c of old.changes)if(!doors.has(key(c)))assert.equal(open.cell(c.x,c.y,c.z),c.material);
 const last=q.route.at(-2),dx=q.anchor.x-last.x,dz=q.anchor.z-last.z;for(const c of roomCatalog19(bi)[{archive:5,workshop:8,observatory:9,vault:10,retreat:11}[kind]].cells)assert.equal(open.cell(q.anchor.x+dx*c.z-dz*c.x,q.anchor.y-1+c.y,q.anchor.z+dz*c.z+dx*c.x),c.material);
 for(const c of q.route){assert.ok(open.cell(c.x,c.y-1,c.z)!==AIR);assert.equal(open.cell(c.x,c.y,c.z),AIR);assert.equal(open.cell(c.x,c.y+1,c.z),AIR);}
 const before=reach(closed,p.route[0]),after=reach(open,p.route[0]);assert.equal(before.has(key(q.anchor)),false);assert.ok(after.has(key(q.anchor)));for(const v of anchors){assert.ok(before.has(key(v)));assert.ok(after.has(key(v)));}
 const st=undergroundStaging49(w,{experimental:true});assert.ok(st.replace(0,[wrap(prior,q,false)]).ok);const next=st.replace(1,[wrap(prior,q,true)]);assert.ok(next.ok,next.reason);const v=st.inspect(2)[0],m=new Map(open.changes.map(c=>[key(c),c]));let n=0;for(const {id,data} of v.buffers)for(const c of decodeSection49(id,data,v.palette)){const k=key(c),t=m.get(k);assert.ok(t);assert.equal(c.old,t.old);assert.equal(c.material,t.material);assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(open.cell(c.x,c.y,c.z),c.material);m.delete(k);n++;}assert.equal(m.size,0);assert.ok(st.release(2,true).ok);
 prior=wrap(prior,q,true);anchors.push(q.anchor);console.log(JSON.stringify({biome,seed,x,y,z,rotation,kind,admitted:true,combined:n,peak:next.peakBytes,rooms:anchors.length,route:q.route.length,edits:q.changes}));
 }
 if(anchors.length===12)break;
 }
}
