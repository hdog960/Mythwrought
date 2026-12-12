import assert from 'node:assert/strict';
import test from 'node:test';
import {getSpecies} from '../src/mobs/species.mjs';
import {createFrontierWildlifeModels,frontierWildlife} from '../src/veilreach-expansion/frontier-wildlife.mjs';

test('Frontier wildlife has original scoped model geometry within the existing draw limits',()=>{
  const meshes=createFrontierWildlifeModels();
  assert.deepEqual([...meshes.keys()],frontierWildlife.map(row=>row.id));
  const silhouettes=new Set();
  for(const row of frontierWildlife){
    assert.equal(getSpecies(row.id),undefined);
    assert.ok(row.elevation[0]>=20&&row.elevation[1]<=256);
    assert.ok(row.habitat.length&&row.food.length&&row.behavior.length);
    const mesh=meshes.get(row.id);
    assert.ok(mesh instanceof Float32Array&&mesh.length>0&&mesh.length%7===0&&mesh.length<=7*4096);
    assert.ok(mesh.every(Number.isFinite));
    const geometry=[];
    const joints=new Set();
    for(let i=0;i<mesh.length;i+=7){
      assert.ok(mesh[i+1]>=-.00001&&mesh[i+1]<row.height+.00001);
      geometry.push(mesh[i],mesh[i+1],mesh[i+2]);
      joints.add(mesh[i+6]);
    }
    if(row.locomotion==='fly')assert.ok(joints.has(4)&&joints.has(-4));
    else assert.ok(joints.has(1)&&joints.has(-1));
    silhouettes.add(JSON.stringify(geometry));
  }
  assert.equal(silhouettes.size,3);
  assert.deepEqual(frontierWildlife.map(row=>row.temperament),['passive','territorial','hostile']);
});
