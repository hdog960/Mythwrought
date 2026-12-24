import assert from 'node:assert/strict';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { collides } from '../../src/voxel.mjs';
import { deriveOriginalGatehouseGate } from '../../src/civilization/original-gatehouse-gate.mjs';
import { fitAuthoredWorkerDoorway } from '../../src/civilization/worker-doorway-course.mjs';
import { forestLumberyardWorkday } from '../../src/civilization/original-forest-lumberyard.mjs';
import { desertSmallWatchtowerLookoutSource, snowSmallWatchtowerLookoutSource, inspectPlacedWatchtowerLookout } from '../../src/civilization/original-watchtower-lookout.mjs';

/** Construct the original default-facing footprint from a Builder module plan. */
export function originalModulePlacement(blueprint, sourceVersion, surfaceKind) {
  const { width, height, depth } = blueprint.envelope;
  const foundations = blueprint.modules.find(module => module.role === 'foundation').cells.map(([x, , z]) => [x, z]);
  const entrances = blueprint.openings.map(({ x, y, z, facing }) => ({ at: [x, y, z], facing, road: true }));
  return { canonicalId: blueprint.id, sourceVersion, dimensions: [width, height, depth], foundations, entrances,
    orientations: [0], surfaceKinds: [surfaceKind], setbacks: 1, maxFoundationDepth: 4, maxSurfaceRise: 4,
    maxFoundationCells: foundations.length * 4 };
}

// The Forest yard's side lanes leave its spine at a right angle. Its Builder clears each lane as a box, so a link may turn
// only where both of its legs stay inside those boxes. Every other original keeps straight links only.
function authoredCorner(blueprint, plan, a, b) {
  const { canonicalId, sourceVersion } = forestLumberyardWorkday;
  if (blueprint.id !== canonicalId || plan.sourceVersion !== sourceVersion || a.y !== b.y) return null;
  const cleared = (x, z) => blueprint.clearances.some(lane => a.y === lane.y && x >= lane.x && x < lane.x + lane.width &&
    z >= lane.z && z < lane.z + lane.depth);
  const open = (from, to) => Array.from({ length: Math.abs(to.x - from.x) + Math.abs(to.z - from.z) + 1 }, (_, i) =>
    [from.x + Math.sign(to.x - from.x) * i, from.z + Math.sign(to.z - from.z) * i]).every(cell => cleared(...cell));
  return [{ x: a.x, y: a.y, z: b.z }, { x: b.x, y: a.y, z: a.z }].find(corner => open(a, corner) && open(corner, b)) ?? null;
}

export function verifyOriginalModuleNavigation(world, blueprint, plan) {
  const lookoutSource=[desertSmallWatchtowerLookoutSource,snowSmallWatchtowerLookoutSource].find(s=>blueprint.id===s.canonicalId&&plan.sourceVersion===s.sourceVersion&&plan.turns===0);
  if(lookoutSource){
    const placed=inspectPlacedWatchtowerLookout(world,blueprint,plan);assert(placed,'Original Watchtower exact stair or lookout not grounded');
    const nodes=new Map(blueprint.navigation.nodes.map(n=>[n.id,n])),entry=nodes.get(blueprint.navigation.entry),base=nodes.get(placed.posts.post);
    assert(entry&&base&&entry.x===base.x&&entry.y===base.y&&blueprint.navigation.edges.some(e=>e.from===entry.id&&e.to===base.id&&e.kind==='level'));
    const [ox,oy,oz]=plan.origin,entryRoute=[];for(let z=entry.z;z!==base.z;z+=Math.sign(base.z-entry.z)){const x=ox+entry.x,y=oy+entry.y,wz=oz+z,feet=[y,y-.5].find(h=>!collides(world,x+.5,h,wz+.5)&&collides(world,x+.5,h-.002,wz+.5));assert(feet!==undefined,'Original Watchtower entrance access lacks footing');entryRoute.push({x,feet,z:wz});}
    const course=placed.course.map(([x,feet,z])=>({x:x-.5,feet,z:z-.5})),full=entryRoute.concat(course);
    const forward=traverseRetainedDescent(world,full),reverse=traverseRetainedDescent(world,full.toReversed());assert(forward.ok&&reverse.ok,'Exact Watchtower entrance/stair/lookout traversal');
    return {rooms:blueprint.spaces.map(({id,accessNode})=>({id,accessNode})),courses:[{from:entry.id,to:placed.posts.watch,positions:full.length,movementTicks:[forward.frames,reverse.frames]}],watchtowerLookout:{source:lookoutSource,posts:placed.posts,course:placed.course,playerCourse:full}};
  }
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
    const corner=a&&b&&a.x!==b.x&&a.z!==b.z&&kind==='level'?authoredCorner(blueprint,plan,a,b):null;
    assert.ok(a&&b&&(a.x===b.x||a.z===b.z||corner),'Original module link needs an authored turn');
    const length=Math.abs(a.x-b.x)+Math.abs(a.z-b.z), dy=b.y-a.y;
    assert.ok(length>0&&(kind==='level'?dy===0:Math.abs(dy)===length),'Original module link needs an authored height transition');
    const local=corner?[[a,corner],[corner,b]].flatMap(([p,q],leg)=>
      Array.from({length:Math.abs(q.x-p.x)+Math.abs(q.z-p.z)+1},(_,i)=>
        [p.x+.5+Math.sign(q.x-p.x)*i,p.y,p.z+.5+Math.sign(q.z-p.z)*i]).slice(leg)):
      Array.from({length:length+1},(_,i)=>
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
