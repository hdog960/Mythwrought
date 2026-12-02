import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {getHearthsSession16Houses} from '../src/building-pool/builder-b-hearths/session16-houses.mjs';
const key=p=>p.join(',');
test('HB1 S16 original forest cottages preserve actual void, walk and roof geometry',()=>{
 const bs=getHearthsSession16Houses();assert.deepEqual(bs.map(b=>b.id),['r1:house:enchanted-forest:small:011','r1:house:enchanted-forest:small:019']);
 for(const b of bs){assert.ok(validateBlueprint(b));const v=new Map(b.placements.map(p=>[key(p.at),p])),walk=new Set(b.walkable.map(key)),seen=new Set(),queue=[b.walkable[0]];for(let i=0;i<queue.length;i++){const p=queue[i],k=key(p);if(seen.has(k)||!walk.has(k))continue;seen.add(k);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])queue.push([p[0]+dx,p[1],p[2]+dz]);}assert.equal(seen.size,walk.size);
 for(const p of b.placements){assert.ok(!b.architecturalIdentity.exteriorNotches.some(([x,z,X,Z])=>p.at[0]>=x&&p.at[0]<=X&&p.at[2]>=z&&p.at[2]<=Z));if(p.role==='roof'){const [x,y,z]=p.at;assert.ok(v.has(key([x,y-1,z])));}}
 for(const p of b.walkable)assert.ok(!v.has(key(p))&&!v.has(key([p[0],p[1]+1,p[2]])));for(const p of b.portals)assert.ok(walk.has(key(p.at)));for(const room of b.rooms)assert.ok(b.walkable.some(p=>p.every((x,i)=>x>=room.min[i]&&x<room.max[i])));}
 assert.deepEqual(bs.map(b=>[b.placements.length,b.walkable.length,b.rooms.length,b.portals.length,b.placements.filter(p=>p.role==='window').length,b.placements.filter(p=>p.role==='roof').length]),[[4445,570,5,7,13,853],[5733,700,6,7,18,1052]]);
});
