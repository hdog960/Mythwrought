import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn13Buildings} from '../src/building-pool/builder-d-enlightenment/en13-buildings.mjs';
import {getEn13ReinforcedBuildings,getEn13DoorAudit} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
test('EN13 additive bearing piers and real Pack2 paired leaf audit',()=>{
 const originals=getEn13Buildings(),effective=getEn13ReinforcedBuildings();
 for(let i=0;i<originals.length;i++){const a=originals[i],b=effective[i],m=new Map(b.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));assert.equal(a.id,b.id);assert.equal(b.voxels.length,a.voxels.length+8);assert.equal(b.reinforcement.quotaDelta,0);for(const v of a.voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);for(const k of ['openings','rooms','routeTargets','circulation'])assert.deepEqual(a[k],b[k]);for(const [x,z] of b.reinforcement.sites)for(let y=1;y<=6;y++)assert.equal(m.get([x,y,z].join(',')).material,'pack2:013');assert.ok(b.reinforcement.afterMaxBearingDistance<=b.reinforcement.beforeMaxBearingDistance);}
 const audit=getEn13DoorAudit({resolvePack2BuilderAsset}),pass=audit.filter(p=>p.qualified),fail=audit.filter(p=>!p.qualified);assert.equal(audit.length,14);assert.equal(pass.length,13);assert.equal(pass.filter(p=>p.type==='entrance').length,2);for(const p of pass){assert.equal(p.leaves.length,4);assert.equal(p.openClear,true);assert.equal(p.closedBlocks,true);assert.ok(p.largestClosedProjectedGap<.56);assert.equal(p.otherCollision,false);}for(const p of fail){assert.equal(p.leaves,undefined);assert.equal(p.livePlaced,false);}
});
