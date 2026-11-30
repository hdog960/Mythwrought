import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn12Buildings} from '../src/building-pool/builder-d-enlightenment/en12-buildings.mjs';
import {getEn12ReinforcedBuildings,getEn12DoorPlans,lintelContactPaths} from '../src/building-pool/builder-d-enlightenment/en12-physical-overlays.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
test('EN12 bounded reinforcement and static paired exterior geometry',()=>{
 const originals=getEn12Buildings(),effective=getEn12ReinforcedBuildings(),api={resolvePack2BuilderAsset};
 for(let i=0;i<2;i++){const a=originals[i],b=effective[i],m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));assert.equal(a.id,b.id);assert.equal(b.voxels.length,a.voxels.length+8);assert.equal(b.reinforcement.quotaDelta,0);for(const v of a.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);assert.deepEqual(b.openings,a.openings);assert.deepEqual(b.rooms,a.rooms);assert.deepEqual(b.routeTargets,a.routeTargets);assert.deepEqual(b.circulation,a.circulation);for(const [x,z] of b.reinforcement.sites)for(let y=1;y<=6;y++)assert.equal(m.get([x,y,z].join(',')).material,'pack2:013');const paths=lintelContactPaths(b,api);assert.equal(paths.length,b.openings.length);for(const p of paths)assert.ok(Array.isArray(p.paths));}
 for(const p of getEn12DoorPlans(api)){assert.equal(p.leaves.length,4);assert.equal(p.openClear,true);assert.equal(p.closedBlocks,true);assert.ok(p.largestClosedProjectedGap<.56);assert.equal(p.quotaDelta,0);assert.equal(p.livePlaced,false);}
});
