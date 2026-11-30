import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon,verifyGatePlanes} from '../src/forgotten-depths/interior.mjs';
import {VoxelWorld} from '../src/voxel.mjs';
import {meshDepthSection} from '../src/depth-mesh.mjs';
test('all eight themed dungeon forms use existing full-cube materials and preserve original world saves',()=>{const seen=new Set(),materials=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b);if(seen.has(f.theme.id))continue;seen.add(f.theme.id);const w=new VoxelWorld(c.seed),before=JSON.stringify(w.save()),v=f.view(f.gates.map(g=>g.id)),read={get(x,y,z){return v.materialAt(x,y,z)??w.get(x,y,z);}};for(const q of b.rooms.slice(0,10)){assert.equal(v.edit(q.x,q.y+1,q.z,'place'),'delegate');const mesh=meshDepthSection(read,Math.floor((q.x+5)/16),Math.floor((q.z+5)/16),Math.floor((q.y+3)/16));assert.ok(mesh.byteLength<=884736);assert.equal(mesh.length%54,0);for(let i=8;i<mesh.length;i+=9)materials.add(mesh[i]);}assert.ok(verifyGatePlanes(b,f).checked>0);assert.equal(JSON.stringify(w.save()),before);}assert.equal(seen.size,8);assert.ok(materials.size>=4);});
