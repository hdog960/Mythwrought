// Builder 1 S01: conservative positive-area contact topology; not load capacity.
import {wallMaterialSidecar,resolveRegionalWall} from '../builder-a/session49-wall-material-sidecar.mjs';
export function roofContactTopology(rows, resolve, groundY=0){
 const EPS=1e-8,K=(x,y,z)=>`${x},${y},${z}`,X=(x,z)=>`${x},${z}`;
 const isRoof=r=>r.role!=="roof"&&(/roof|crest|ridge/.test(r.role));
 const columns=new Set(),roofKeys=new Set(),map=new Map(),shapes=new Map(),contactCache=new Map();
 for(const r of rows()){if(isRoof(r)){const [x,y,z]=r.at,k=K(x,y,z);if(roofKeys.has(k))throw Error("duplicate roof target");roofKeys.add(k);columns.add(X(x,z));}}
 for(const r of rows()){const [x,y,z]=r.at;if(!columns.has(X(x,z)))continue;const k=K(x,y,z);if(map.has(k))throw Error("duplicate source coordinate");map.set(k,r);}
 const overlap=(a,b,axis)=>Math.min(a[axis+3],b[axis+3])-Math.max(a[axis],b[axis]);
 function positiveContact(a,b){const o=[0,1,2].map(i=>overlap(a,b,i));return o.every(v=>v>=-EPS)&&o.filter(v=>v>EPS).length>=2;}
 function shape(r){const key=r.alternateRef+"|"+r.alternateYaw;if(!shapes.has(key)){const a=resolve(r);if(!Array.isArray(a)||!a.length||a.some(b=>!Array.isArray(b)||b.length!==6||b.some(v=>!Number.isFinite(v))||[0,1,2].some(i=>b[i]<-EPS||b[i+3]>1+EPS||b[i+3]-b[i]<=EPS)))throw Error("invalid or unresolved box "+key);const reached=new Set([0]),q=[0];for(let i=0;i<q.length;i++)for(let j=0;j<a.length;j++)if(!reached.has(j)&&positiveContact(a[q[i]],a[j])){reached.add(j);q.push(j);}shapes.set(key,{key,boxes:a,connected:reached.size===a.length});}return shapes.get(key);}
 function touches(a,b,delta){const A=shape(a),B=shape(b);if(!A.connected||!B.connected)return false;const key=A.key+"|"+B.key+"|"+delta.join(",");if(!contactCache.has(key))contactCache.set(key,A.boxes.some(x=>B.boxes.some(y=>positiveContact(x,y.map((v,i)=>v+delta[i%3])))));return contactCache.get(key);}
 const vertical=new Map();function grounded(r){const [x,y,z]=r.at,k=K(x,y,z);if(vertical.has(k))return vertical.get(k);let ok=false;if(shape(r).connected){if(y===groundY)ok=r.role==="foundation";else if(y>groundY){const below=map.get(K(x,y-1,z));ok=!!below&&touches(r,below,[0,-1,0])&&grounded(below);}}vertical.set(k,ok);return ok;}
 const distances=new Map(),queue=[],missingBelow=[],disconnected=[],unanchored=[],roles={};let directGrounded=0,edges=0,roofWithoutBelow=0;
 for(const k of roofKeys){const r=map.get(k);if(!r)throw Error("missing roof row");const [x,y,z]=r.at;roles[r.role]=(roles[r.role]??0)+1;if(!map.has(K(x,y-1,z))){missingBelow.push(r.at);if(r.role.includes("roof"))roofWithoutBelow++;}if(!shape(r).connected)disconnected.push(r.at);if(grounded(r)){directGrounded++;distances.set(k,0);queue.push(k);}}
 const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 for(let i=0;i<queue.length;i++){const k=queue[i],r=map.get(k);for(const d of dirs){const n=K(...r.at.map((v,j)=>v+d[j]));if(!roofKeys.has(n)||!touches(r,map.get(n),d))continue;edges++;if(!distances.has(n)){distances.set(n,distances.get(k)+1);queue.push(n);}}}
 let maxHops=0;for(const k of roofKeys){if(!distances.has(k))unanchored.push(map.get(k).at);else maxHops=Math.max(maxHops,distances.get(k));}
 return {roofTargets:roofKeys.size,roles,directGrounded,missingBelow:missingBelow.length,roofWithoutBelow,geometricallyConnected:distances.size,unanchored:unanchored.length,disconnectedShapes:disconnected.length,maxHops,directedReachableEdges:edges,columns:columns.size,contactKinds:contactCache.size,unanchoredCoordinates:unanchored,disconnectedCoordinates:disconnected,physicalLoadQualified:false,sourceUnchanged:true};
}
export const OWNED_WALL_IDS=Object.freeze(['r3:city-wall:temperate:large:3','r3:city-wall:desert:large:2']);
export function auditOwnedRoof(bp,plan){if(!OWNED_WALL_IDS.includes(bp.id)||bp.type!=='city-wall'||bp.biome!==plan.biome||bp.variant!==plan.variant||bp.size!==plan.size)throw Error('ownership/source mismatch');return {id:bp.id,...roofContactTopology(()=>wallMaterialSidecar(bp,plan),r=>{const a=resolveRegionalWall(r.alternateRef,r.alternateYaw);if(!a)throw Error('unresolved structural family '+r.alternateRef);return a.boxes;},bp.envelope.y),materialAlternativeOnly:true,livePlaced:false};}
