import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BLOCK} from '../src/voxel.mjs';
import {ENVIRONMENT_GROUND as G} from '../src/environment-ground.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave} from '../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {createGeneratedTreeBearingReader,planGeneratedTreeClearance} from '../src/civilization/prestige-generated-trees.mjs';

test('a real Mountain cold-fir bearing repair uses only both exact source trees and preserves all roots',()=>{
  const f=new URL('../docs/developer-checkpoints/evidence/2026-12-20/talusglass-catalog/site-1/request.json',import.meta.url);
  const {seed,before,site}=JSON.parse(readFileSync(f));
  assert.equal(site.id,'civ:surface-v1:167826651:8:18');
  const storage=draftVillagePlacementStorage(seed,before),{world,source}=openM2World(storage,planM2WorldChoice(String(seed)));
  assert.equal(source,'primary');
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const probes=[[6531,15,14157],[6507,12,14181]], roots=[[6531,10,14157],[6509,10,14181]];
  const opts={biome:'mountain',reservedAt:()=>false};
  const native=createGeneratedTreeBearingReader(world,opts);
  assert.equal(world.save().edits.length,0);
  for(const [i,at] of probes.entries()){
    assert.equal(world.get(...at),G.coldNeedles);
    const result=native.read(at[0],at[2]);
    assert.deepEqual(result.probe,at);
    assert.deepEqual(result.bearing,{topY:10,id:i?401:400});
    assert.deepEqual(result.plan.trees.map(t=>[t.owner,t.origin,t.cellCount]),[['mountain-m7-conifer',roots[i],41]]);
    assert.equal(result.plan.cells.length,41);
    assert(!result.plan.cells.some(c=>c.at.join()===roots[i].join()));
    const reserve=point=>(...p)=>p.join()===point.join();
    assert.equal(planGeneratedTreeClearance(world,{...opts,probes:[at],reservedAt:reserve(at)}).reason,'reserved-generated-tree');
    assert.equal(planGeneratedTreeClearance(world,{...opts,probes:[at],reservedAt:reserve(roots[i])}).reason,'protected-or-unverified-mountain-root');
  }
  assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}),before);
  assert.equal(world.save().edits.length,0);
  const imitation=[probes[0][0],Math.min(probes[0][1]+8,24),probes[0][2]];
  assert.equal(world.get(...imitation),BLOCK.AIR);
  assert(world.set(...imitation,G.coldNeedles));
  assert.equal(planGeneratedTreeClearance(world,{...opts,probes:[imitation]}).reason,'unknown-tree-provenance');
  assert.equal(native.read(probes[0][0],probes[0][2]).reason,'stale-tree-survey');
});
