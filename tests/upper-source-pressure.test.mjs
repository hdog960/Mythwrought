import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {profileUpperSource,inspectUpperSourcePressure} from '../tools/civilization/upper-source-pressure.mjs';
const blueprint={id:'r2:control:snow:small:01',extents:{x:2,y:2,z:2},voxels:[{x:0,y:0,z:0,material:'pack2:001'},{x:1,y:1,z:0,material:'pack3:001'}]},origin=[-1,20,0],pose={origin,turns:0};
test('actual stock transform and upper chunk keys count negative coordinates and quarter-turns',()=>{
  const rows=profileUpperSource(blueprint,pose);assert.equal(rows.length,2);assert.equal(rows.reduce((n,r)=>n+r.rows,0),2);
  assert.equal(rows.find(r=>r.section==='sky:-1,0,0').fittingRows,1);assert.equal(rows.find(r=>r.section==='sky:0,0,0').roofRows,1);
  assert.equal(profileUpperSource(blueprint,{...pose,turns:1}).reduce((n,r)=>n+r.rows,0),2);
  assert.deepEqual(profileUpperSource(blueprint,{origin:[0,0,0],turns:0}),[]);
});
test('malformed duplicates refuse before any mesh calculation',()=>{
  assert.throws(()=>profileUpperSource({...blueprint,voxels:[...blueprint.voxels,blueprint.voxels[0]]},pose),/Duplicate/);
});
test('synthetic historical log control: exact pin/pose only, explicit missing closure and owner provenance',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'upper-pressure-control-'));
  try{
    const sha=b=>createHash('sha256').update(b).digest('hex'),sourcePath=join(dir,'source.json'),raw=JSON.stringify(blueprint),sourceVersion=sha(raw);await writeFile(sourcePath,raw);
    const scope={site:'civ:surface-v1:7:0:0',generator:'test',seed:7};
    const summary={canonicalId:blueprint.id,sourceVersion,scope,installed:false,admitted:false,unchanged:true,observations:[{origin,reason:'Indexed upper terrain exceeds the staging budget'}]};
    const log='FROSTWARD_EXACT_RENDERER_BUDGET '+JSON.stringify({bytes:21,budget:20,detail:{cx:-1,cz:0,section:1}})+'\n'+JSON.stringify(summary);
    const path=join(dir,'control.log');await writeFile(path,log);const spec={canonicalId:blueprint.id,sourcePath,sourceVersion,scope,pose,witnesses:[{path,sha256:sha(log)}]};
    const observed=await inspectUpperSourcePressure(spec);assert.equal(observed.status,'advisory-only');assert.equal(observed.rendererAuthority,false);assert.equal(observed.prior[0].status,'historical-exact-pose-staging-refusal');assert.match(observed.prior[0].provenance,/no-exact-renderer-closure-or-saved-owner-pin/);
    assert.equal((await inspectUpperSourcePressure({...spec,pose:{origin:[0,20,0],turns:0}})).prior[0].status,'historical-witness-different-pose');
    await assert.rejects(inspectUpperSourcePressure({...spec,witnesses:[{path,sha256:'0'.repeat(64)}]}),/Artifact bytes differ/);
  }finally{await rm(dir,{recursive:true,force:true});}
});
