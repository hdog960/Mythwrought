import assert from 'node:assert/strict';
import {reachableReturnPortals44,protectedReturnRoute44} from '../src/aetherwilds/protected-return-routing-fortyfour.mjs';
const AIR='aw:air',STONE='aw:stone',key=(x,y,z)=>[x,y,z].join(','),cells=[];
for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){cells.push({x,y:0,z,material:STONE});if(Math.abs(x)===3||Math.abs(z)===3)for(let y=1;y<=3;y++)cells.push({x,y,z,material:STONE});}
for(let y=1;y<=3;y++)cells.push({x:1,y,z:0,material:'fixture'});
const solid=new Map(cells.map(c=>[key(c.x,c.y,c.z),c.material]));
const base={cell:(x,y,z)=>y===0?STONE:solid.get(key(x,y,z))??(Math.abs(x)===4||Math.abs(z)===4?STONE:AIR)};
const room={cells},plan={anchor:{x:0,y:1,z:0},route:[{x:0,y:1,z:-1},{x:0,y:1,z:0}]},opts={shellAllows:(x,y,z,m)=>m===STONE};
const portals=reachableReturnPortals44(base,room,plan,opts);assert.ok(portals.length>0);
for(const p of portals){assert.ok(p.door.length>0);assert.ok(p.door.length<=12);assert.ok(Object.isFrozen(p));assert.ok(Object.isFrozen(p.path));for(const c of p.door)assert.ok(solid.get(key(c.x,c.y,c.z))!=='fixture');for(let i=1;i<p.path.length;i++)assert.equal(Math.abs(p.path[i].x-p.path[i-1].x)+Math.abs(p.path[i].z-p.path[i-1].z),1);}
const protectedKeys=new Set(portals.flatMap(p=>p.door.map(c=>key(c.x,c.y,c.z))));
assert.equal(reachableReturnPortals44(base,room,plan,{...opts,protectedKeys}).length,0);
assert.equal(reachableReturnPortals44(base,room,plan,{...opts,occupied:new Set(portals.map(p=>p.ext.x+','+p.ext.z))}).length,0);
assert.equal(reachableReturnPortals44(base,room,plan,{...opts,maxVisited:1}).length,0);
assert.equal(reachableReturnPortals44(base,room,{...plan,route:[plan.anchor,plan.anchor]},opts).length,0);
const port=(x,z,y=1)=>({ext:{x,y,z}}),b={L:-10,R:20,F:-10,B:20},s=[port(0,0)],e=[port(10,0)];
const path=protectedReturnRoute44(s,e,b,(x,z)=>!(x===5&&z>=-2&&z<=2));assert.equal(path.reason,'admitted');assert.ok(path.plan.route.length>11);
assert.ok(path.plan.route.every(v=>v.x!==5||Math.abs(v.z)>2));assert.equal(path.plan.route[0].x,0);assert.equal(path.plan.route.at(-1).x,10);assert.ok(Object.isFrozen(path.plan.route));
for(let i=1;i<path.plan.route.length;i++)assert.equal(Math.abs(path.plan.route[i].x-path.plan.route[i-1].x)+Math.abs(path.plan.route[i].z-path.plan.route[i-1].z),1);
assert.equal(protectedReturnRoute44(s,e,b,(x,z)=>x!==5).reason,'protected-route');
assert.equal(protectedReturnRoute44(s,e,b,()=>true,{maxVisited:1}).reason,'budget');
assert.equal(protectedReturnRoute44(s,e,b,()=>true,{maxLength:6,minLength:3}).reason,'protected-route');
assert.equal(protectedReturnRoute44(s,[port(10,0,2)],b,()=>true).reason,'protected-route');
assert.equal(protectedReturnRoute44(s,e,{L:3,R:1,F:0,B:5},()=>true).reason,'boundary');
assert.equal(protectedReturnRoute44(s,e,b,()=>true,{maxVisited:24001}).reason,'boundary');
assert.equal(protectedReturnRoute44(Array(129).fill(s[0]),e,b,()=>true).reason,'portal-cap');
assert.equal(protectedReturnRoute44([],e,b,()=>true).reason,'portal');
console.log(JSON.stringify({portals:portals.length,route:path.plan.route.length,visited:path.visited,columns:path.columns}));
