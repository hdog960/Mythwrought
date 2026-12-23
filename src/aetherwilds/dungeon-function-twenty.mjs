import {roomCatalog19,trialObjectives19,trialPreview19} from './functionality-nineteen.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
const cache=new Map();
function catalog(b){if(!cache.has(b))cache.set(b,roomCatalog19(b));return cache.get(b);}
// Each edge is an independent two-room assembly, not a global dungeon embedding.
export function corridor20(b,index){
 const e=dungeonGraph15(b).edges[index];if(!e)return null;
 const rooms=catalog(b),a=rooms.find(r=>r.id===e.from),c=rooms.find(r=>r.id===e.to),from=a.entrances[1],to=c.entrances[0];
 const length=7+(b+index)%5,shift=from.z+length-to.z,mat=allocation17()[b].ids.at(-1),cells=new Map();
 for(const v of a.cells)cells.set(key(v.x,v.y,v.z),v);
 for(const v of c.cells){const z=v.z+shift,k=key(v.x,v.y,z);if(cells.has(k))return null;cells.set(k,Object.freeze({...v,z}));}
 const route=[];
 for(let z=from.z;z<=from.z+length;z++){route.push(Object.freeze({x:0,y:1,z}));if(z===from.z||z===from.z+length)continue;
 for(let x=-2;x<=2;x++){for(const y of [0,4])cells.set(key(x,y,z),Object.freeze({x,y,z,material:mat}));if(Math.abs(x)===2)for(let y=1;y<=3;y++)cells.set(key(x,y,z),Object.freeze({x,y,z,material:mat}));}}
 for(const v of route)if(!cells.has(key(v.x,0,v.z))||cells.has(key(v.x,1,v.z))||cells.has(key(v.x,2,v.z)))return null;
 return Object.freeze({edge:e,shift,length,cells:Object.freeze([...cells.values()]),route:Object.freeze(route)});
}
// Same-ID trial successor: markers in the existing floor, no obstruction or new room credit.
export function markedTrial20(b){
 const room=catalog(b)[1],objectives=trialObjectives19(b),mat=allocation17()[b].ids.at(-2),markers=new Map(objectives.map(o=>[key(o.position.x,0,o.position.z),o.id]));
 const cells=room.cells.map(v=>markers.has(key(v.x,v.y,v.z))?Object.freeze({...v,material:mat}):v);
 return Object.freeze({...room,cells:Object.freeze(cells),objectives,markerMaterial:mat});
}
export function markedTrialPreview20(b,state,event){
 const room=markedTrial20(b),o=room.objectives[state?.index];if(!o||event?.observedMaterial!==room.markerMaterial||event?.observedMarker!==o.id)return null;
 return trialPreview19(b,state,event);
}
