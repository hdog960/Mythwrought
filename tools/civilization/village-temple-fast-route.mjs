import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
import {inspectPlacedSettlementTemple} from '../../src/civilization/settlement-temple.mjs';
import {inspectWalkableSettlementEntrance, verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';
import {pavedRoadPosition} from '../../src/civilization/village-road.mjs';
import {collides} from '../../src/voxel.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {replayStockGroundedStops} from './native-lighthouse-route-replay.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function representativeTempleSegments(door,route){const n=route.findIndex(p=>Math.floor(p[0])===door.at[0]&&Math.floor(p[2])===door.at[2]);assert(n>0&&n<route.length-1,'Missing traversable authored threshold');return {threshold:route.slice(Math.max(0,n-2),n+2),altar:route.slice(-Math.min(3,route.length))};}
export function compileFastTempleRoute(world,door,route){const native=replayStockGroundedStops(world,route,320);assert(native.ok,'Stock full route refused: '+JSON.stringify(native.inward?.blocked??native.outward?.blocked));return {schema:'mythwrought.temple-fast-route.v1',routeSha256:hash(route),native,segments:representativeTempleSegments(door,route),authority:false};}
export function verifyFastTempleRoute(door,route,proof){assert(proof.schema==='mythwrought.temple-fast-route.v1'&&proof.authority===false);assert.equal(proof.routeSha256,hash(route));assert.deepEqual(proof.segments,representativeTempleSegments(door,route));const n=proof.native;assert(n.ok&&n.dt===1/60&&n.routeSha256===hash(route)&&n.installed===false&&n.admitted===false);for(const [run,points] of [[n.inward,route],[n.outward,route.toReversed()]]){assert(run.ok&&!run.blocked&&run.completed.length===points.length);for(const [i,{point,reached,frames}] of run.completed.entries()){assert.deepEqual(point,points[i]);assert(Math.abs(reached[1]-point[1])<=.025&&Math.hypot(reached[0]-point[0],reached[2]-point[2])<=.12&&Number.isSafeInteger(frames)&&frames>=0);}}assert.equal(n.frames,[...n.inward.completed,...n.outward.completed].reduce((s,p)=>s+p.frames,0));return true;}
export async function compileVillageTempleRoutes({paving,native,plot,contract,blueprint,fast=false}){ const at=tradePlacementTransform(blueprint,plot); return inspectSavedVillageStage(paving, async world => {
  assert(verifyPavedVillageConnections(world, [native.route]).ok);
  assert.deepEqual(inspectPlacedSettlementTemple(world, [plot], contract), at(contract.altar), 'The mounted altar is not the authored one');
  const key = cell => cell.join(), floor = new Set(blueprint.voxels.filter(({ kind }) => kind === 'floor').map(({ x, y, z }) => key([x, y + 1, z])));
  const centre = ([x, y, z]) => at([x + .5, y, z + .5], 0);
  const clear = cell => { const [x, y, z] = centre(cell); return floor.has(key(cell)) && !collides(world, x, y, z) && collides(world, x, y - .002, z); };
  const feet = ([x, y, z]) => [x + .5, world.get(x, y - 1, z) === 71 ? pavedRoadPosition(world, x, y, z).feet : y, z + .5];
  return blueprint.openings.filter(({ type }) => type === 'entrance').map((opening, index) => {
    const door = native.entrances[index].door, threshold = { at: door.at, facing: door.facing, road: true };
    const walk = inspectWalkableSettlementEntrance(world, { plan: { entrances: [threshold] }, approaches: [native.approaches[index]] }, threshold);
    assert(walk?.forward.ok && walk.reverse.ok, 'Unwalkable authored door ' + index);
    const from = [opening.x, opening.y, opening.z + 1], seen = new Map([[key(from), null]]), queue = [from];
    assert(clear(from) && clear(contract.altar), 'The authored floor is not clear');
    for (const cell of queue) for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const next = [cell[0] + dx, cell[1], cell[2] + dz];
      if (seen.has(key(next)) || !clear(next)) continue;
      const a = centre(cell), b = centre(next);
      if (!Array.from({ length: 9 }, (_, i) => i / 8).every(t => !collides(world, ...a.map((v, i) => v + (b[i] - v) * t)))) continue;
      seen.set(key(next), cell);
      queue.push(next);
    }
    assert(seen.has(key(contract.altar)), 'No grounded route from door ' + index + ' to the altar');
    const inside = [];
    for (let cell = contract.altar; cell; cell = seen.get(key(cell))) inside.unshift(centre(cell));
    const course = walk.course.map(({ x, feet: y, z }) => [x + .5, y, z + .5]);
    const road = native.route.slice(0, index ? undefined : -1).map(feet);
    const route=[...road,...course,...inside.filter((p,i)=>i||!p.every((v,j)=>Math.abs(v-course.at(-1)[j])<.04))];return {door,route,...fast?{fast:compileFastTempleRoute(world,door,route)}:{}};
  });
}, { allowCompactPack1: true });}
