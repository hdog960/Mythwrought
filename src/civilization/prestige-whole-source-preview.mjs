/** Private explicit whole-source qualification preview. Normal Alpha never gains a
 * grant: exact active isolated qualification, signed installed stages and compiled
 * stock source plus actual physical inventory are mandatory. */
import {physicalRegionAt,physicalBodyRegions,runtimeMeshKey} from '../world-height.mjs';
import {createMobSourceRevision} from '../mobs/source-edit-epoch.mjs';
const settlementStageDigest=async record=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(record))),x=>x.toString(16).padStart(2,'0')).join('');
const issued=new WeakMap(),digest=/^[a-f0-9]{64}$/,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const MAX_OWNERS=64,MAX_UPPER=24,MAX_RESIDENT_BYTES=64*1024*1024;
const denied=reason=>{throw Error('Whole source preview refused: '+reason);};
const exact=(a,b,why)=>{if(!same(a,b))denied(why);};
const keyFor=c=>runtimeMeshKey(c.cx,c.cz,c.section);
const validHealth=h=>Number.isFinite(h)&&h===100;
function active(q,scope){return q?.active===true&&q.naturalBirthAllowed===false&&q.site===scope.site&&q.seed===scope.seed&&q.generator===scope.generator&&digest.test(q.placementSha256)&&digest.test(q.pavedStageSha256);}
function physicalCell(world,c,at){
 if(c.asset==='live:stone'||c.asset==='live:wood')return world.get(...at)===(c.asset==='live:stone'?3:4);
 const orientation=['north','east','south','west'].indexOf(c.orientation);
 if(orientation<0)return false;
 if(/^pack3:\d{3}$/.test(c.asset)){const v=world.pack3Runtime?.get(at);return v?.asset===c.asset&&v.yaw===orientation;}
 if(/^pack4:\d{3}$/.test(c.asset)){const v=world.manual14Layer?.get(at);return v?.asset===c.asset&&v.orientation===orientation;}
 return false; // Fail closed until another stock asset family has an exact mapping.
}
export async function openWholeSourcePreview({request,world,catalog,qualification,readQualification,readHealth,readFaults}){
 if(!request||request.visualOnly!==true||request.optIn!==true||!active(qualification,request.scope)||!validHealth(readHealth())||readFaults().length)denied('scope-health-opt-in');
 const {scope,plot,placement,paving,seat,limits,pairBytes,manifestSha256}=request;
 if(typeof pairBytes!=='string'||!digest.test(manifestSha256))denied('exact-pair-manifest');const pair=JSON.parse(pairBytes);exact([pair.placement,pair.paving],[placement,paving],'pair-bytes');const pairSha256=await settlementStageDigest(pairBytes);
 if(plot.turns!==0||!Array.isArray(seat)||seat.length!==3||!seat.every(Number.isSafeInteger)||typeof placement!=='string'||typeof paving!=='string')denied('unsupported-source-pose');
 if(!limits||!Number.isSafeInteger(limits.totalOwners)||limits.totalOwners<25||limits.totalOwners>MAX_OWNERS||!Number.isSafeInteger(limits.upperOwners)||limits.upperOwners<8||limits.upperOwners>MAX_UPPER||!Number.isSafeInteger(limits.residentBytes)||limits.residentBytes<1024*1024||limits.residentBytes>MAX_RESIDENT_BYTES)denied('budget-limits');
 exact(await settlementStageDigest(placement),qualification.placementSha256,'placement-pin');exact(await settlementStageDigest(paving),qualification.pavedStageSha256,'paving-pin');
 const {openVillagePlacementStage,consecutiveVillageRoadStages}=await import('./placement-stage.mjs');
 if(!consecutiveVillageRoadStages(placement,paving,scope))denied('signed-stage-link');
 const P=openVillagePlacementStage(placement,scope).stage,R=openVillagePlacementStage(paving,scope).stage;
 if(P.plots.filter(p=>same(p,plot)).length!==1||R.plots.filter(p=>same(p,plot)).length!==1)denied('exact-plot');
 const entry=catalog.get(plot.canonicalId);if(entry?.canonicalId!==plot.canonicalId||entry.sourceVersion!==plot.sourceVersion||!entry.settlements?.includes(request.classification))denied('compiled-catalog-source');
 const blueprint=await catalog.loadBlueprint(plot.canonicalId,{settlement:request.classification,version:plot.sourceVersion});
 if(blueprint?.id!==plot.canonicalId||!Array.isArray(blueprint.placements)||!blueprint.placements.length||await settlementStageDigest(JSON.stringify(blueprint))!==plot.sourceVersion)denied('compiled-payload');
 if(!active(readQualification(),scope)||!same(readQualification(),qualification)||!validHealth(readHealth())||readFaults().length)denied('stale-scope');
 const rows=[],owners=new Map(),cells=new Set();for(const c of blueprint.placements){if(!Array.isArray(c.at)||c.at.length!==3||!c.at.every(Number.isSafeInteger))denied('source-coordinate');const at=c.at.map((n,i)=>n+plot.origin[i]),id=at.join();if(cells.has(id)||!physicalCell(world,c,at))denied('actual-source-inventory');cells.add(id);rows.push({at});const region=physicalRegionAt(...at);if(!region||region.kind==='depth')denied('unsupported-source-section');owners.set(region.key,{cx:region.cx,cz:region.cz,section:region.kind==='upper'?region.section+1:0,occupied:true});}
 if(owners.size>limits.totalOwners||[...owners.values()].filter(c=>c.section>0).length>limits.upperOwners)denied('source-owner-budget');
 const revision=createMobSourceRevision(world),sourceRevision=revision();const grant=Object.freeze({});issued.set(grant,{revision,sourceRevision,world,scope,plot,pairSha256,manifestSha256,seat:[...seat],qualification,readQualification,readHealth,readFaults,owners,limits:{...limits},rows,allowed:null,revoked:false});return grant;
}
function current(grant){const p=issued.get(grant);if(!p||p.revoked||p.revision()!==p.sourceRevision||!active(p.readQualification(),p.scope)||!same(p.qualification,p.readQualification())||!validHealth(p.readHealth())||p.readFaults().length)denied('stale-or-unhealthy');return p;}
export function revokeWholeSourcePreview(grant){const p=issued.get(grant);if(p)p.revoked=true;}
export function previewSelection(grant,stock,player,world){
 const p=current(grant);if(p.world!==world||!player.onGround||Math.abs(player.x-p.seat[0]-.5)>.15||Math.abs(player.z-p.seat[2]-.5)>.15||Math.abs(player.feet-p.seat[1])>.06)denied('exact-grounded-seat');
 const desired=new Map(stock.map(c=>[keyFor(c),c]));
 for(const [id,c]of p.owners)if(!desired.has(id))desired.set(id,c);
 const body=physicalBodyRegions(player);if(!body)denied('body-outside-world');for(const c of body)if(!desired.has(c.key))desired.set(c.key,{cx:c.cx,cz:c.cz,section:c.kind==='upper'?c.section+1:c.section,required:true,occupied:true});
 if(desired.size>p.limits.totalOwners||[...desired.values()].filter(c=>c.section>0).length>p.limits.upperOwners)denied('selection-budget');
 p.allowed=new Set(desired.keys());return [...desired.values()];
}
export function previewUpperLimit(grant,capacity,keys){const p=current(grant);if(!p.allowed||!Number.isSafeInteger(capacity)||capacity>p.limits.upperOwners||keys.some(k=>!p.allowed.has(k)))denied('upper-owner-scope');return p.limits.upperOwners;}
export function previewResidentBudget(grant,rows,{stagedBytes=0}={}){const p=current(grant);if(!p.allowed||rows.some(x=>!p.allowed.has(x.key)||!Number.isSafeInteger(x.bytes)||x.bytes<0)||new Set(rows.map(x=>x.key)).size!==rows.length)denied('actual-resident-inventory');
 if(!Number.isSafeInteger(stagedBytes)||stagedBytes<0)denied('invalid-staging-bytes');const bytes=rows.reduce((a,b)=>a+b.bytes,0);if(rows.length>p.limits.totalOwners||rows.filter(x=>x.key.startsWith('sky:')).length>p.limits.upperOwners||bytes+stagedBytes>p.limits.residentBytes)denied('resident-byte-budget');return {measured:stagedBytes===0,stagedBytes,peakBytes:bytes+stagedBytes,budgetVerified:true,residentBytes:bytes,residentByteLimit:p.limits.residentBytes,scope:p.scope,pairSha256:p.pairSha256,manifestSha256:p.manifestSha256,sourceVersion:p.plot.sourceVersion,sourceOwners:[...p.owners.keys()].sort(),residentOwners:rows.length};
}
export function previewSourceStatus(grant,player,world){const p=current(grant);if(player&&(world!==p.world||!player.onGround||Math.abs(player.x-p.seat[0]-.5)>.15||Math.abs(player.z-p.seat[2]-.5)>.15||Math.abs(player.feet-p.seat[1])>.06))denied('observer-seat-changed');return {scope:p.scope,plot:p.plot,pairSha256:p.pairSha256,manifestSha256:p.manifestSha256,sourceOwners:[...p.owners.keys()].sort(),limits:{...p.limits},allowed:p.allowed?[...p.allowed].sort():[]};}
