// Dunewell optional candidate-only paired-door sidecar. Original source aperture geometry and walk graph remain immutable.
// The Pack 2 joinery producer's two endpoint states are exercised, not live engine animation or save compatibility.
import {getEn50Services} from '../builder-d-enlightenment/en50-services.mjs';
import {correctEn51ServiceFurniture} from '../builder-d-enlightenment/en51-service-furniture.mjs';
const ID='r1:bathhouse:desert:medium:002';
const PORTALS=Object.freeze([{"at":[26,1,3],"from":"outside","to":"arrival","axis":"z"},{"at":[26,1,15],"from":"arrival","to":"service-crossing","axis":"z"},{"at":[21,1,23],"from":"service-crossing","to":"west-dry-basin","axis":"x"},{"at":[33,1,25],"from":"service-crossing","to":"east-dry-basin","axis":"x"},{"at":[13,1,32],"from":"west-dry-basin","to":"changing","axis":"z"},{"at":[40,1,32],"from":"east-dry-basin","to":"towel-reserve","axis":"z"},{"at":[26,1,32],"from":"service-crossing","to":"warm-alcove","axis":"z"}]);
export function dunewellDoorSidecar(bp=correctEn51ServiceFurniture(getEn50Services().find(b=>b.id===ID))){
 if(bp.id!==ID||bp.portals.length!==PORTALS.length)throw Error('Dunewell source mismatch');
 const cells=new Map(bp.placements.map(p=>[p.at.join(','),p]));
 const pairs=PORTALS.map(p=>{const [x,y,z]=p.at;if(!bp.portals.some(q=>q.from===p.from&&q.to===p.to&&q.at.join(',')===p.at.join(',')))throw Error('portal predecessor drift');
 const panels=[];for(let leaf=0;leaf<2;leaf++)for(let dy=0;dy<2;dy++){const at=[x+(p.axis==='z'?leaf:0),y+dy,z+(p.axis==='x'?leaf:0)],rotation=p.axis==='z'?leaf*2:1+leaf*2;if(cells.has(at.join(',')))throw Error('occupied door aperture');panels.push({at,id:67,rotation,variant:'standard',open:false,leaf});}
 for(let leaf=0;leaf<2;leaf++){const u=[x+(p.axis==='z'?leaf:0),0,z+(p.axis==='x'?leaf:0)];if(cells.get(u.join(','))?.role!=='foundation'||cells.has([u[0],3,u[2]].join(',')))throw Error('foundation or three-high aperture drift');}
 return {...p,panels};});return {id:ID,sourceOnly:true,quotaDelta:0,liveIntegration:false,worldPlacement:false,pairs};
}
export function inspectDunewellDoorEndpoints(sidecar,producer){
 const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-8);
 let comparisons=0,states=0,meshes=0;const results=[];
 for(const p of sidecar.pairs){const [x,y,z]=p.at;const corridor=p.axis==='z'?[x+.70,y,z-.78,x+1.30,y+1.78,z+1.78]:[x-.78,y,z+.70,x+1.78,y+1.78,z+1.30];const closed=[],opened=[];
 for(const panel of p.panels){const {at,leaf,id,...fields}=panel;const state=producer.joineryCell(id,fields),next=producer.nextJoineryState(id,state),again=producer.nextJoineryState(id,next);
 if(!next.open||again.open||JSON.stringify(again)!==JSON.stringify(state))throw Error('state toggle drift');for(const s of [state,next]){if(JSON.stringify(producer.parseJoineryCell(s))!==JSON.stringify(s))throw Error('candidate state restore drift');states++;const m=producer.joineryPreviewMesh(id,s);if(!m.positions.length)throw Error('empty joinery mesh');meshes++;const b=producer.joineryShape(id,s).boxes.map(b=>b.map((n,i)=>n+at[i%3]));(s.open?opened:closed).push(...b);}
 }
 let blocked=0,openHits=0;for(const box of closed){comparisons++;if(overlap(box,corridor))blocked++;}for(const box of opened){comparisons++;if(overlap(box,corridor))openHits++;}
 if(!blocked||openHits)throw Error('paired endpoint route contract failed '+p.at.join(','));
 results.push({at:p.at,closedBoxes:closed.length,openBoxes:opened.length,closedHits:blocked,openHits});
 }return {results,comparisons,states,meshes,bodyEnvelope:{width:.60,height:1.78,scope:'centered straight swept AABB, endpoint states only'},native:false,continuousAnimation:false,productionPersistence:false};
}

