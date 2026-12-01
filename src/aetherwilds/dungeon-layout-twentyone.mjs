import {roomCatalog19} from './functionality-nineteen.mjs';
import {markedTrial20} from './dungeon-function-twenty.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
// One unique room instance each. Linear spine + exterior bypass lanes for graph edges.
// Each edge is walkable; junctions are shared, so canonical gate enforcement remains mandatory.
export function regionalDungeon21(b){
 const rooms=roomCatalog19(b);rooms[1]=markedTrial20(b);
 const graph=dungeonGraph15(b),mat=allocation17()[b].ids.at(-1),cells=new Map(),ports=new Map(),edges=[];
 const put=(x,y,z,material)=>{const k=key(x,y,z),old=cells.get(k);if(old&&old.material!==material)return false;cells.set(k,Object.freeze({x,y,z,material}));return true;};
 for(let i=0;i<rooms.length;i++){const r=rooms[i],offset=i*80;
 for(const v of r.cells)if(!put(v.x,v.y,v.z+offset,v.material))return null;
 ports.set(r.id,Object.freeze({offset,entry:Object.freeze({...r.entrances[0],z:r.entrances[0].z+offset}),exit:Object.freeze({...r.entrances[1],z:r.entrances[1].z+offset})}));}
 const floor=new Set(),path=(a,c)=>{const result=[a];let x=a.x,z=a.z;while(x!==c.x){x+=Math.sign(c.x-x);result.push({x,y:1,z});}while(z!==c.z){z+=Math.sign(c.z-z);result.push({x,y:1,z});}return result;};
 for(let i=0;i<graph.edges.length;i++){const e=graph.edges[i],from=ports.get(e.from).exit,to=ports.get(e.to).entry,lane=40+i*5;
 const points=[from,{x:0,y:1,z:from.z+6},{x:lane,y:1,z:from.z+6},{x:lane,y:1,z:to.z-6},{x:0,y:1,z:to.z-6},to];
 const route=[points[0]];for(let n=1;n<points.length;n++)route.push(...path(points[n-1],points[n]).slice(1));
 for(const v of route)floor.add(key(v.x,0,v.z));edges.push(Object.freeze({...e,route:Object.freeze(route.map(Object.freeze))}));}
 // No room cells removed. Add floor only if there is no existing floor; no roof or wall at crossings.
 for(const k of floor){const [x,y,z]=k.split(',').map(Number);if(cells.has(key(x,1,z))||cells.has(key(x,2,z)))return null;if(!cells.has(k))put(x,y,z,mat);}
 // Add side rails only outside the union of traversable floor, and never modify rooms.
 for(const k of floor){const [x,,z]=k.split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz;if(floor.has(key(xx,0,zz))||cells.has(key(xx,0,zz)))continue;put(xx,0,zz,mat);put(xx,1,zz,mat);}}
 return Object.freeze({rooms:Object.freeze([...ports].map(([id,p])=>Object.freeze({id,...p}))),edges:Object.freeze(edges),cells:Object.freeze([...cells.values()]),requiresGateAuthority:true});
}
