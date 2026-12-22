import assert from 'node:assert/strict';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { collides } from '../../src/voxel.mjs';
import { deriveOriginalGatehouseGate } from '../../src/civilization/original-gatehouse-gate.mjs';
import { fitAuthoredWorkerDoorway } from '../../src/civilization/worker-doorway-course.mjs';

/** Construct the original default-facing footprint from a Builder module plan. */
export function originalModulePlacement(blueprint, sourceVersion, surfaceKind) {
  const { width, height, depth } = blueprint.envelope;
  const foundations = blueprint.modules.find(module => module.role === 'foundation').cells.map(([x, , z]) => [x, z]);
  const entrances = blueprint.openings.map(({ x, y, z, facing }) => ({ at: [x, y, z], facing, road: true }));
  return { canonicalId: blueprint.id, sourceVersion, dimensions: [width, height, depth], foundations, entrances,
    orientations: [0], surfaceKinds: [surfaceKind], setbacks: 1, maxFoundationDepth: 4, maxSurfaceRise: 4,
    maxFoundationCells: foundations.length * 4 };
}

export function verifyOriginalModuleNavigation(world, blueprint, plan) {
  const { width, depth } = blueprint.envelope;
  const at = tradePlacementTransform({ extents: { x: width, z: depth } }, plan);
  const { nodes, edges, entry } = blueprint.navigation;
  const byId = new Map(nodes.map(node => [node.id, node]));
  assert.ok(byId.has(entry) && edges.length > 0);
  const linked = new Map(nodes.map(node => [node.id, []]));
  const gate=plan.turns===0?deriveOriginalGatehouseGate(blueprint,plan.sourceVersion):null;
  const door=gate&&blueprint.openings.find(x=>x.id===gate.openingId);
  const doorway=door&&{at:[door.x,door.y,door.z],facing:door.facing,plannedClosure:gate.asset};
  const check=([x,y,z])=>!collides(world,x,y,z)&&collides(world,x,y-.002,z);
  const courses = edges.map(({ from, to, kind }) => {
    assert.ok(kind==='level'||gate&&kind==='stair','Original module link needs a separate stair contract');
    const a = byId.get(from), b = byId.get(to);
    assert.ok(a&&b&&(a.x===b.x||a.z===b.z),'Original module link needs an authored turn');
    const length=Math.abs(a.x-b.x)+Math.abs(a.z-b.z), dy=b.y-a.y;
    assert.ok(length>0&&(kind==='level'?dy===0:Math.abs(dy)===length),'Original module link needs an authored height transition');
    const local=Array.from({length:length+1},(_,i)=>
      [a.x+.5+Math.sign(b.x-a.x)*i,a.y+dy*i/length,a.z+.5+Math.sign(b.z-a.z)*i]);
    const atGate=doorway&&local.some(v=>v.map(Math.floor).join()===doorway.at.join());
    let route;
    if(atGate){
      // Original Gatehouse's public threshold and gateway floor are authored
      // half slabs. The open leaf stays in place; only a clear lane may count.
      const playerAt=([x,y,z])=>[plan.origin[0]+x,plan.origin[1]+y-.5,plan.origin[2]+z];
      const fitted=fitAuthoredWorkerDoorway(world,{local,doorway,turns:plan.turns,at,playerAt,check,certifiedEndpoint:true});
      assert.ok(fitted,'Original Gatehouse open leaf blocks its authored crossing');
      route=fitted.map(([x,feet,z])=>({x:x-.5,feet,z:z-.5}));
    }else route=local.map(([lx,ly,lz])=>{
      const [x,y,z]=at([Math.floor(lx),ly,Math.floor(lz)]);
      const feet=(gate?[y,y-.5,y+.5,y+1]:[y,y-.5]).find(h=>check([x+.5,h,z+.5]));
      assert.ok(feet!==undefined,'Original module circulation lacks grounding at '+[x,y,z]);
      return {x,feet,z};
    });
    const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ from, to, forward, reverse }));
    linked.get(from).push(to);
    linked.get(to).push(from);
    return { from, to, positions: route.length, movementTicks: [forward.frames, reverse.frames] };
  });
  const reachable = new Set([entry]);
  for (const node of reachable) for (const next of linked.get(node)) reachable.add(next);
  assert.ok(blueprint.spaces.every(({ accessNode }) => reachable.has(accessNode)), 'Original module room did not connect');
  return { rooms: blueprint.spaces.map(({ id, accessNode }) => ({ id, accessNode })), courses };
}
