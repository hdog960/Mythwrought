import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {physicalRoute} from '../src/forgotten-depths/traversal.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {collides} from '../src/voxel.mjs';
import {meshDepthSection} from '../src/depth-mesh.mjs';
import {sectionBounds} from '../src/depth.mjs';
function* candidates(){for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(c)yield c;}}
test('v5 ceiling reliefs add physical attached themed cells without changing v4 or protected catalogs',()=>{
 const forms=new Set();let layouts=0,reliefs=0,cells=0,lowerChecks=0,gateChecks=0;
 for(const c of candidates()){
  const b=buildDungeonGeometry(c,buildGraph(c)),old=furnishDungeon(b),modern=furnishDungeon(b,{architectureVersion:5}),v=old.view(),n=modern.view(),open=modern.view(modern.gates.map(g=>g.id)),rooms=new Map(b.rooms.map(r=>[r.id,r])),seen=new Set();
  assert.equal(old.architectureVersion,4);assert.equal(old.reliefs.length,0);assert.equal(modern.architectureVersion,5);
  for(const field of ["gates","structures","templates","pits","walkways","falseFloors","ambushes"])assert.deepEqual(old[field],modern[field]);
  for(const relief of modern.reliefs){
   const q=rooms.get(relief.roomId);assert.ok(q&&!seen.has(q.id));seen.add(q.id);forms.add(relief.form);reliefs++;
   assert.equal(new Set(relief.cells.map(r=>r.cell.join(","))).size,relief.cells.length);
   for(const {cell:p,material} of relief.cells){
    assert.equal(v.cell(...p),2);assert.equal(n.cell(...p),1);assert.equal(n.materialAt(...p),material);assert.equal(n.edit(...p,"mine"),"delegate");
    assert.ok(p[1]>=q.y+6&&p[1]<=q.inner.y1&&Math.abs(p[0]-q.x)<=3&&Math.abs(p[2]-q.z)<=3);
    for(let y=p[1]+1;y<=q.inner.y1+1;y++)assert.equal(n.cell(p[0],y,p[2]),1);cells++;
   }
   for(let u=-4;u<=4;u++)for(let z=-4;z<=4;z++)for(let y=q.y+1;y<=q.y+5;y++){assert.equal(v.cell(q.x+u,y,q.z+z),n.cell(q.x+u,y,q.z+z));lowerChecks++;}
  }
  for(const gate of modern.gates)for(const p of gate.cells){assert.equal(n.cell(...p),1);assert.equal(open.cell(...p),2);gateChecks++;}
  layouts++;
 }
 assert.deepEqual({layouts,reliefs,cells,lowerChecks,gateChecks,forms:forms.size},{layouts:83,reliefs:1849,cells:40278,lowerChecks:748845,gateChecks:13521,forms:8});
});
test('original controller traverses each themed v5 layout continuously and original depth mesher emits affected sections',()=>{
 const seen=new Set();let layouts=0,legs=0,visited=0;
 for(const c of candidates()){
  const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b,{architectureVersion:5});if(seen.has(f.theme.id))continue;seen.add(f.theme.id);
  const open=f.gates.filter(g=>g.kind==="stair-hatch").map(g=>g.id),v=f.view(open),world={get:(...a)=>v.materialAt(...a)??8},q=b.rooms.find(q=>q.id===g.entrance),p={x:q.x+.5,z:q.z+.5,feet:q.y+1,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0},ids=new Set(f.reliefs.map(r=>r.roomId)),arrived=new Set();
  assert.equal(physicalRoute(g,b,f,g.entrance,g.boss,[]),null);
  function step(s,f){stepPlayer(world,p,{strafe:s,forward:f,jump:false},1/60);assert.equal(collides(world,p.x,p.feet,p.z),false);}
  function move(axis,target){for(let i=0;i<550&&Math.abs(p[axis]-target)>.06;i++){const d=Math.max(-1,Math.min(1,(target-p[axis])*3));step(axis==="x"?d:0,axis==="z"?d:0);}for(let i=0;i<8;i++)step(0,0);assert.ok(Math.abs(p[axis]-target)<=.12);}
  for(const [from,to] of [[g.entrance,g.boss],[g.boss,g.entrance]]){const route=physicalRoute(g,b,f,from,to,open);assert.ok(route);for(const l of route.legs){for(const [axis,target] of l.points)move(axis,target);assert.ok(Math.abs(p.feet-l.feet)<=.09&&p.onGround);legs++;if(ids.has(l.to))arrived.add(l.to);}}
  visited+=arrived.size;layouts++;
  const [x,y,z]=f.reliefs[0].cells[0].cell,sy=Math.floor((y+3)/16),cx=Math.floor(x/16),cz=Math.floor(z/16),mesh=meshDepthSection(world,cx,cz,sy);
  let faces=0;const {minY,maxY}=sectionBounds(sy);
  for(let xx=cx*16;xx<cx*16+16;xx++)for(let zz=cz*16;zz<cz*16+16;zz++)for(let yy=minY;yy<=maxY;yy++)if(world.get(xx,yy,zz)!==0)for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])if(world.get(xx+dx,yy+dy,zz+dz)===0)faces++;
  assert.equal(mesh.length,faces*54);assert.ok(mesh.byteLength<=884736);
 }
 assert.deepEqual({layouts,legs,visited},{layouts:8,legs:320,visited:21});
});