import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {originalInstitutionPlacement} from '../../src/civilization/original-institution.mjs';
import {resolveManualFivePackAsset} from '../../src/builder-assets/manual-five-pack.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody-observed.mjs';
import {qualifyVisualViews,sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {checkBurst,finishWarm} from './large-palace-views.mjs';
import {fullSourceComposition,fullSourceEnvelope,projectSourceEnvelopeBounds} from './source-composition-screen.mjs';
const eq=assert.deepEqual,sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o)),center=p=>[p[0]+.5,p[1],p[2]+.5];
const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
export function verifyInstitutionCircuitV3({registered,source,rep,walk,circuit,circuitPin,walkPin,native,plot,scope,paved,ownerRoad,coldAudit}){
 assert(registered.fullCircuitV3===true&&rep.schema==='lane15.small-institution-access.v3');
 eq([circuit.id,circuit.version,circuit.scope,circuit.plot,circuit.contractSha256,circuit.pairSha256,circuit.pavedWalkSha256,circuit.authoredRooms,circuit.doorCount,circuit.roomCircuitStops],[registered.id,registered.version,rep.scope,plot,registered.contract,rep.pairSha256,walkPin,6,registered.doors,207]);
 eq(rep.publicCircuitSha256,circuitPin);assert(circuit.obs.ok&&circuit.obs.inward.ok&&circuit.obs.outward.ok&&!circuit.installed&&!circuit.authority);eq(circuit.obs.routeSha256,hash(circuit.route));eq(circuit.obs.inward.completed.map(v=>v.point),circuit.route);eq(circuit.obs.outward.completed.map(v=>v.point),circuit.route.toReversed());
 eq(rep.lead,circuit.lead);eq(rep.route,walk.route);eq(rep.lead.slice(-rep.route.length),rep.route);eq(rep.forward.map(x=>x.point),rep.lead);eq(rep.reverse.map(x=>x.point),rep.lead.toReversed());eq(walk.walk.inward.completed.map(x=>x.point),rep.route);eq(walk.walk.outward.completed.map(x=>x.point),rep.route.toReversed());
 assert(walk.walk.ok&&walk.walk.inward.ok&&walk.walk.outward.ok);eq(walk.walk.routeSha256,hash(rep.route));
 eq(walk.rooms,native.results[0].accepted.interiors);assert(walk.rooms.rooms.length===6&&walk.rooms.rooms.every(r=>r.forward>0&&r.forward===r.reverse&&r.forward===r.entranceToRoom));
 const signed=native.results[0].accepted.publicApproachCourse.winner.course.map(({x,feet,z})=>[x+.5,feet,z+.5]);eq(rep.route.slice(-signed.length),signed);eq(walk.pavers,paved.road);eq(walk.plot,plot);eq(walk.scope,rep.scope);
 const columns=r=>new Set(r.map(p=>[Math.floor(p[0]),Math.floor(p[2])].join(',')));
 eq(columns(rep.lead),columns(ownerRoad));
 const visit=rep.visit;assert(visit&&!visit.blocked&&visit.completed.length===207);assert(visit.batches.every((v,i)=>v.count>0&&v.count<=56&&v.from===i*56));eq(visit.batches.reduce((a,v)=>a+v.count,0),207);
 const all=[...rep.forward,...visit.completed.slice(1),...rep.reverse.slice(1)];eq(all.map(v=>v.point),circuit.route);eq(all[0].point,all.at(-1).point);eq(visit.completed[0].point,rep.lead.at(-1));eq(visit.completed.at(-1).point,rep.lead.at(-1));assert(rep.elapsed.interior<rep.elapsed.rooms&&rep.elapsed.rooms<rep.elapsed.returned&&rep.elapsed.returned<rep.elapsed.saved&&rep.elapsed.saved<rep.elapsed.cold);
 for(const {point:p,reached:t}of all)assert(finite3(p)&&t.onGround===true&&t.creative===false&&t.seed===scope.seed&&Math.hypot(p[0]-t.x,p[2]-t.z)<.14&&Math.abs(p[1]-t.feet)<.025,'Ungrounded or wrong installed circuit checkpoint');
 for(let i=1;i<all.length;i++){const a=all[i-1].point,b=all[i].point;assert(Math.hypot(a[0]-b[0],a[2]-b[2])<=1.02&&Math.abs(a[1]-b[1])<=1.001,'Nonadjacent installed circuit checkpoint');}
 const at=p=>p.map((v,i)=>v+plot.origin[i]),orig=originalInstitutionPlacement(source,registered.version),doors=orig.overlay.doors;eq(doors.length,registered.doors);
 const allowed=new Map(source.navigation.map(({at:p,mode})=>{assert(mode==='walk');return [p.join(),at(center(p))]}));
 for(const d of doors){const [x,y,z]=d.portalAt,[dx,dz]=d.axis;allowed.set(d.portalAt.join(),at([x+.5+Math.abs(dz)*d.openOffset,y,z+.5+Math.abs(dx)*d.openOffset]));}
 const middle=visit.completed.map(v=>v.point);for(const p of middle){const local=[Math.floor(p[0])-plot.origin[0],p[1]-plot.origin[1],Math.floor(p[2])-plot.origin[2]];eq(p,allowed.get(local.join()));}
 for(const d of doors.slice(1))assert(middle.some(p=>p.join()===allowed.get(d.portalAt.join()).join()),'Missing authored internal door crossing');
 eq(visit.stops.length,9);const offset=rep.lead.length-1,absolute=visit.stops.map(v=>({...v,index:v.index+offset})); if(!circuit.stops.every((v,i)=>v.index===absolute[i]?.index)){eq(circuit.stops,visit.stops);for(const v of circuit.stops)eq(circuit.route[v.index+offset],v.at);}else {eq(circuit.stops,absolute);for(const v of circuit.stops)eq(circuit.route[v.index],v.at);}let prev=-1;for(const s of visit.stops){assert(Number.isSafeInteger(s.index)&&s.index>prev&&s.index<middle.length);prev=s.index;eq(s.at,middle[s.index]);}
 for(const v of [...source.spaces,...source.features]){const hits=visit.stops.filter(s=>s.kind===v.kind);eq(hits.length,1);const [x,y,z]=at(v.access??v.at);eq(hits[0].at,[x+.5,y,z+(v.access? .5:-.5)]);}
 eq(visit.stops.at(-1),{kind:'inside',index:middle.length-1,at:rep.lead.at(-1)});
 eq(rep.authoredFeatures,source.features);eq([rep.role.kind,rep.role.worker,rep.role.priceCoins],['passive-public-access',false,null]);eq(rep.role.rooms,source.spaces.map(s=>s.kind));eq(rep.role.fixtures,source.cells.filter(c=>c.role==='fixture'));
 for(const phase of ['warm','cold'])if(rep[phase+'Passive']!==undefined)assert(rep[phase+'Passive'].citizens.length===0&&!rep[phase+'Passive'].tradeAvailable);
 const panels=doors.flatMap(d=>d.cells.map(p=>({at:at(p),state:{id:67,rotation:d.yaw,variant:'standard',open:true}})));
 const ids=source.cells.map(c=>c.asset.startsWith('live:')?BLOCK[c.asset.slice(5).toUpperCase()]:resolveManualFivePackAsset(c.asset).numericId);
 assert(ids.every(x=>Number.isInteger(x)&&x>0));eq(rep.sourceCells,{count:source.cells.length,roof:source.cells.filter(c=>c.role==='roof').length,failures:[],ok:true,idsSha256:hash(ids)});eq(rep.coldCells,rep.sourceCells);
 for(const m of [rep.before,rep.saved,rep.cold]){eq(m,rep.before);eq(m.panels,panels);eq(m.revisions,[1,2,2]);eq(m.banks,Object.fromEntries(Object.entries(paved.staged).map(([k,v])=>[k,hash(v)])));eq(m.features,source.cells.filter(c=>c.role==='fixture').map(c=>({at:at(c.at),role:'fixture',manual:true,id:resolveManualFivePackAsset(c.asset).numericId})));eq(m.features.map(f=>f.id).sort(),[171,172]);eq(m.roads,paved.road.map(v=>v.at.join(',')));eq(m.blocks,paved.road.map(()=>71));eq(m.faults,[]);eq(m.pack3,paved.staged.pack3?'staged':'absent-verified-empty');}
 eq([rep.verified,rep.admitted,rep.errors,rep.settingsSave,rep.originClosed],[true,false,[],'World edits verified and saved','ECONNREFUSED']);checkColdCustody(rep.browserCustody,coldAudit);return true;
}
export function verifyInstitutionV3Visuals({registered,rep,rows,camera,direct,receipt,reportPin,cameraPin,receiptPin}){
 assert(registered.fullCircuitV3===true&&direct.acceptedBy==='Dot root'&&direct.sourceVersion===registered.version);
 if(receipt){eq(direct.A.archivedBroad,{receiptPin,cameraPin});eq([receipt.id,receipt.version,receipt.role,receipt.workerFree,receipt.verifiedFunctional,receipt.admitted,receipt.ordinarySitesVerified,receipt.reportSha256,receipt.nativePairSha256,receipt.manifestSha256],[registered.id,registered.version,rep.role,true,true,false,1,reportPin,rep.pairSha256,rep.manifestSha256]);}
 eq(rep.seats,camera);eq(camera.viewport,rep.canvas);eq(camera.pavingSha256,rep.expected[1]);const u=rep.visualUnion,shots=u.captured;eq(u.owners,sourceOwnerKeys(rows));eq(u.uncovered,[]);assert(shots.length>=4&&shots.length<=6);
 const ex=shots.slice(0,-2);eq(shots.at(-2).imageName,'interior.png');eq(shots.at(-1).imageName,'cold-hall.png');assert(ex.length>=2&&ex[0].label.startsWith('north@')&&ex.some(s=>!s.label.startsWith('north@')));
 let last=0;for(const [i,s]of shots.entries()){assert(direct.visuals.some(v=>v.site===rep.scope.site&&v.file===s.imageName&&v.pin===s.imageSha256));if(receipt)eq(receipt.screenshots[s.imageName],s.imageSha256);if(i!==shots.length-1)assert(s.priorFrame>=last);eq(checkBurst(rows,{label:s.label,seat:s.seat,target:s.target},s,u.aspect),s.witness);last=s.witness.frame;if(i<ex.length){const seal=camera.views.find(v=>v.label===s.label);assert(seal);eq([seal.seat,seal.target],[s.seat,s.target]);assert(fullSourceComposition(s.sight));assert(s.foreground.clear===20&&s.foreground.total===20&&s.foreground.blocked===0&&s.foreground.rays.length===20&&s.foreground.rays.every(x=>x.blocker===null));assert(s.samples.every(f=>fullSourceEnvelope(projectSourceEnvelopeBounds(rows,f.camera))));eq(s.actualFraming.map(v=>v.compositionEnvelope),s.samples.map(f=>projectSourceEnvelopeBounds(rows,f.camera)));}}
 assert(ex.some(s=>Math.hypot(s.seat[0]-ex[0].seat[0],s.seat[2]-ex[0].seat[2])>=12));
 const verify=views=>qualifyVisualViews(rows,views.map(s=>({...s,frame:s.samples.at(-1),review:{accepted:true}})),{coverageMode:'complete-union'});
 for(const views of [ex,shots]){const v=verify(views);assert(v.ok,v.reason);eq(v.covered,u.owners);}
 eq(rep.exteriorUnion,finishWarm(u.owners,ex));eq(rep.visualUnion.covered,finishWarm(u.owners,shots.slice(0,-1)).covered);
 assert(direct.visuals.some(v=>v.site===rep.scope.site&&v.file==='settings-save.png'&&v.pin===rep.saveImage));if(receipt)eq(receipt.screenshots['settings-save.png'],rep.saveImage);return true;
}
