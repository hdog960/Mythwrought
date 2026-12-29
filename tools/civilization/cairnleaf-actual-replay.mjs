import assert from 'node:assert/strict';

import {createHash} from 'node:crypto';

import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {originalSeedSorting} from '../../src/civilization/original-seed-sorting.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
import {collides,raycast,BLOCK} from '../../src/voxel.mjs';
import {waterImmersion} from '../../src/physics.mjs';
import {physicalRegionAt} from '../../src/world-height.mjs';
import {sourceOwnerKeys,stockCamera,predictStockView} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff,sourceVisualOccupancy} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {veilreachProductionVP} from '../../src/veilreach/native-volume-appearance.mjs';
import {veilreachSideFrustum,veilreachOutsideSideFrustum} from '../../src/veilreach/native-volume-frustum.mjs';
import {nearestAuthoredRayHit} from './worker-interior-visibility-guard.mjs';
import {selected,routeOwners} from './workday-observer.mjs';
const eq=assert.deepStrictEqual,sha=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
export function mountExact(read){
 const raw=f=>read(f),j=f=>JSON.parse(raw(f)),bp=j('original-source.json'),role=j('role.json'),pair=j('pair.json'),{scope,placement,paving}=pair;
 assert(consecutiveVillageRoadStages(placement,paving,scope));const stage=openVillagePlacementStage(paving,scope).stage,[plot]=stage.plots;
 eq([stage.plots.length,plot.turns,bp.id,sha(raw('original-source.json')),sha(bp)],[1,0,plot.canonicalId,plot.sourceVersion,plot.sourceVersion]);
 eq(role,originalSeedSorting.find(r=>r.canonicalId===bp.id&&r.sourceVersion===plot.sourceVersion));eq(role.key,'mountain-cairnleaf');eq(sha(j('contract.json')),role.placementContractSha256);
 const {staticPlacements}=buildReviewedHearthOverlay(bp,plot.sourceVersion,{});eq(staticPlacements,bp.placements);const room=bp.rooms.find(x=>x.id==='potting');eq(room,{id:'potting',min:[8,1,4],max:[25,5,23]});eq(staticPlacements.length,8401);
 const rows=staticPlacements.map(c=>{const at=c.at.map((v,i)=>v+plot.origin[i]),{role,asset}=c,owner=physicalRegionAt(...at).key;
 if(asset.startsWith('live:')){const id=BLOCK[asset.slice(5).toUpperCase()];assert(Number.isInteger(id));return{at,role,asset,owner,id,numericId:id,manual:false,boxes:[[0,0,0,1,1,1]]};}
 assert(/^pack[234]:/.test(asset));const {numericId:id,orientation,variant,selectionBoxes:boxes}=resolveHearthCell(c);return{at,role,asset,owner,id,numericId:id,orientation,...(variant!=null?{variant}:{}),manual:asset.startsWith('pack4:'),boxes};});
 const route=role.routeOffset.map(p=>p.map((v,i)=>v+plot.origin[i]));eq(route.length,54);eq(role.fixtures.length,30);const publicCell=role.publicCell.map((v,i)=>v+plot.origin[i]);eq(role.publicService,'seed-sorting');assert(!role.stockPolicyRevision);const first=role.seedStations[0];eq([first.waypoint,first.label,first.room],[0,'seed-store','potting']);return{bp,role,pair,scope,plot,room,rows,stage,route,publicCell,first};
}
export function domain(m,camera){const local=veilreachSideFrustum(veilreachProductionVP({...camera,eye:[0,0,0]})),world=veilreachSideFrustum(veilreachProductionVP(camera)),view=[],room=[];
 for(const r of m.rows){const at=r.at,rel=at.map((v,i)=>v-camera.eye[i]);if([0,2].every(i=>at[i]-m.plot.origin[i]>=m.room.min[i]-1&&at[i]-m.plot.origin[i]<=m.room.max[i]+1))room.push(r);
 if(!veilreachOutsideSideFrustum(local,[...rel,...rel.map(n=>n+1)])||world.every(({p})=>p[3]+at.reduce((s,x,i)=>s+p[i]*(x+(p[i]>=0?1.125:-.125)),0)>=0))view.push(r);}
 return{rows:view,owners:sourceOwnerKeys(view),roomOwners:sourceOwnerKeys(room),viewPin:sha(view)};
}
export function physicalProof(m,obs){const p=sourceVisualOccupancy(m.rows,obs.ids);assert(p.ok,JSON.stringify(p.failures?.slice(0,4)));eq(obs.manual,m.rows.filter(r=>r.manual).map(r=>[r.asset,r.orientation,r.variant??null]));eq(obs.roof,m.rows.filter(r=>r.asset.startsWith('pack3:')).map(r=>[r.asset,r.id,r.orientation]));eq(obs.road,m.stage.road.map(r=>r.state.id));const digest=raw=>{const bank=JSON.parse(raw),byAt=new Map(bank.cells.map(c=>[c.slice(0,3).join(),c]));eq(byAt.size,bank.cells.length);return sha(m.rows.filter(o=>o.asset.startsWith('pack2:')).map(o=>{const c=byAt.get(o.at.join());eq([c[3],c[4].id,c[4].rotation],[o.id,o.id,o.orientation]);return c;}));};const pack2=digest(obs.pack2);eq(pack2,digest(m.stage.staged.pack2[0]));return{...p,idsSha256:sha(obs.ids),manualSha256:sha(obs.manual),roofSha256:sha(obs.roof),roadSha256:sha(obs.road),pack2};}
export function stockRestAt(m,w,workerId,cycle){const station=m.route[0],p=w?.actor?.position;return !!(w?.id===workerId&&w.restored===true&&w.actor?.grounded&&w.actor.state==='idle'&&w.intent===m.role.intents.rest[1]&&w.completedCycles===cycle&&Array.isArray(p)&&p.every(Number.isFinite)&&Math.hypot(p[0]-station[0],p[2]-station[2])<.12&&Math.abs(p[1]-station[1])<.08);}
export function stationaryAccept(m,{frames,prior,firstRest,site,workerId,cycle,point,target}){
 eq(site,m.scope.site);eq(workerId,site+':'+m.role.key+':seed-sorter');assert(Number.isSafeInteger(cycle)&&cycle>=1);assert(Number.isSafeInteger(prior)&&Number.isSafeInteger(firstRest)&&frames.length>=5);assert(frames[0].frame.frame>=firstRest&&firstRest>prior);
 let previous,stationaryPosition,actorId;for(const s of frames){const w=s.worker,p=s.pose,mo=s.mob,f=s.frame;assert(stockRestAt(m,w,workerId,cycle));stationaryPosition??=w.actor.position;actorId??=w.actor.id;eq(w.actor.id,actorId);assert(w.actor.position.every((v,i)=>Math.abs(v-stationaryPosition[i])<1e-6),'Actor moved during stationary bracket');assert(p.seed===m.scope.seed&&p.onGround&&!p.creative&&Math.hypot(p.x-point[0]-.5,p.z-point[2]-.5)<.12&&Math.abs(p.feet-point[1])<.08);assert(s.offline&&s.resident&&s.bodyClear&&!s.flight&&s.live&&s.lease&&s.q.active&&!s.q.naturalBirthAllowed&&s.q.site===site&&!s.faults.length&&mo.health===100&&!mo.damaged&&mo.gpuSafe&&mo.enabled&&!mo.readonly);assert(s.acceptance.tradeAvailable===false&&s.acceptance.citizens.length===1&&s.acceptance.citizens[0]===workerId&&s.duty.handoff.cycle===cycle);assert(s.graphics.tracked.id===w.actor.id&&s.graphics.tracked.species===workerId&&s.graphics.tracked.grounded&&s.graphics.visible&&s.graphics.drawn>0&&s.graphics.drawCalls>0&&!s.graphics.glError&&!s.graphics.contextLost);if(previous!==undefined)eq(f.frame,previous+1);previous=f.frame;
 const dom=domain(m,f.camera),h=visualFrameHandoff(dom.rows,f,{target,priorFrame:prior});assert(h.ready&&dom.owners.every(k=>f.wanted.includes(k)&&f.resident.includes(k)&&!f.pending.includes(k)&&f.drawn.includes(k))&&!f.transparentDrawFaults?.length,JSON.stringify({reason:h.reason,absent:dom.owners.filter(k=>!f.drawn.includes(k))}));}
 return{stationary:true,frames:frames.length,firstRest,first:frames[0].frame.frame,last:frames.at(-1).frame.frame,actorId,stationaryPosition,arrivalHorizontal:Math.hypot(stationaryPosition[0]-m.route[0][0],stationaryPosition[2]-m.route[0][2]),arrivalVertical:Math.abs(stationaryPosition[1]-m.route[0][1]),owners:domain(m,frames[0].frame.camera).owners};
}



