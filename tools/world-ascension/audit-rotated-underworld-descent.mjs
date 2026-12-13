import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';

const root = new URL('../../', import.meta.url);
const args = process.argv.slice(2);
const mineScenery = args.includes('--mine-original-scenery');
const [output, fixture, spawnFixture] = args.filter(arg => arg !== '--mine-original-scenery');
assert.ok(output, 'Pass a fresh original route report path');
const defaultFixture = new URL('docs/developer-checkpoints/evidence/2026-12-13/v923-business-seed-181-native.json', root);
const lower = JSON.parse(await readFile(fixture ?? defaultFixture, 'utf8'));
const {seed,generator} = lower;
assert.ok(['mythwrought-world-ascension-v48','mythwrought-world-ascension-v120'].includes(generator));
const capture = Symbol.for('mythwrought-rotated-stair-audit');
let selection;
let hooked = false;
globalThis[capture] = row => {
  if (row.seed !== seed || row.generator !== generator) return;
  assert.equal(selection, undefined);
  selection = row;
};
const hook = registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (!new URL(url).pathname.endsWith('/src/world-ascension/underworld-entrance.mjs')) return result;
    const source = result.source.toString();
    const marker = '      entrance = indexedEntrance(gallery?.cuts ?? lowest?.cuts ?? deep?.cuts ?? candidate.cuts,';
    assert.equal(source.split(marker).length, 2);
    hooked = true;
    const observe = `      globalThis[Symbol.for('mythwrought-rotated-stair-audit')]({seed, generator: world.generationProfile.generator, rx, rz, middle:candidate.shape, deep:deep?.shape, lowest:lowest?.shape, galleryPair:gallery?.pair, galleryJoin:gallery?.join, deepestRoute:lowest?.route});\n`;
    return { ...result, source: source.replace(marker, observe + marker) };
  },
});
const [
  { FourRegionWorld, fourRegionProfile }, { Pack2LiveWorld }, { mountClosedV41Entrance }, { traverseRetainedDescent },
  { planEnvironmentalScenery }, { createCandidateScene }, { BLOCK, BODY_RADIUS, BODY_HEIGHT, collides, raycast, terrainHeight }, { newPlayer, stepPlayer }, { naturalCaveCorridor },
] = await Promise.all([
  'src/manual-biomes/profile-world.mjs', 'src/pack2-world.mjs', 'src/forgotten-depths/closed-v41-entrance.mjs',
  'src/living-underworld/retained-switchback-descent-route.mjs', 'src/nonblock/staged-habitats.mjs',
  'src/nonblock/candidate-scene.mjs', 'src/voxel.mjs', 'src/physics.mjs', 'src/exploration-cues.mjs',
].map(rel => import(new URL(rel, root))));
hook.deregister();
assert.ok(hooked);
const base = new FourRegionWorld(seed, fourRegionProfile(seed,generator));
delete globalThis[capture];
assert.ok(selection?.deepestRoute?.length);
const live = new Pack2LiveWorld(base);
const initialSave = JSON.stringify(live.save());
const refuse = () => { throw Error('Native traversal unexpectedly wrote save data'); };
const world = mountClosedV41Entrance(live, { getItem: () => null, setItem: refuse, removeItem: refuse });
assert.deepEqual(world.forgottenDepthsSource, lower.dungeon);
assert.deepEqual(base.generatedDungeonSite, lower.site);
const { deepestRoute, ...generated } = selection;
const surfaceToLowest = deepestRoute.toReversed().map(({ x, feet, z }) => [x, feet || 0, z]);
assert.deepEqual(surfaceToLowest.at(-1), base.lowestUnderworldLanding);
assert.deepEqual(surfaceToLowest.at(-1), lower.route[0]);
const approach = spawnFixture ? JSON.parse(await readFile(spawnFixture, 'utf8')) : null;
if (approach) {
  assert.deepEqual([approach.seed,approach.generator,approach.spawn], [seed,generator,newPlayer(world)]);
  assert.deepEqual(approach.fixtureCells[0], [Math.floor(approach.spawn.x),approach.spawn.feet,Math.floor(approach.spawn.z)]);
  assert.deepEqual(approach.fixtureCells.at(-1), surfaceToLowest[0]);
}
const prefix = approach?.fixtureCells.slice(0,-1) ?? [];
const route = [...prefix, ...surfaceToLowest, ...lower.route.slice(1)];
const landingIndex = prefix.length+surfaceToLowest.length-1;
const descentCells = new Set(base.generatedUnderworldDescentCells.map(cell => cell.join(',')));
const cuts = [...base.generatedUnderworldCutKeys()].sort();
assert.equal(cuts.length, lower.cuts);
assert.equal(createHash('sha256').update(cuts.join(';')).digest('hex'), lower.cutDigest);
const points = route.map(([x, feet, z]) => ({ x, feet, z }));
const forward = traverseRetainedDescent(world, points);
const reverse = traverseRetainedDescent(world, points.toReversed());
assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
const scenes = new Map();
const occupied = (x,y,z) => Boolean(world.getPack2State?.(x,y,z));
const sidecar = new Map();
const dependencies = {
  storage:{ getItem:key=>sidecar.get(key)??null, setItem:(key,value)=>sidecar.set(key,value), removeItem:key=>sidecar.delete(key) },
  voxelPick:(origin,heading,reach)=>raycast(world,origin,heading,reach),
  blockAt(x,y,z) { const id=world.get(x,y,z); return id!==BLOCK.AIR && id!==76; },
  editedAt:(x,y,z)=>world.edits.has([x,y,z].join(',')) || occupied(x,y,z),
};
function sceneAt({x,feet,z}) {
  const cx = Math.floor(x/16), cz = Math.floor(z/16);
  const caveSection = feet < terrainHeight(Math.floor(x), Math.floor(z), seed)-2 ? Math.floor(feet/8) : null;
  const key = [cx,cz,caveSection].join(',');
  if (!scenes.has(key)) {
    const layout = planEnvironmentalScenery(base,cx,cz,{occupied,caveSection});
    scenes.set(key, createCandidateScene(seed,generator,layout,dependencies));
  }
  return scenes.get(key);
}
let scene = sceneAt({x:points[0].x+.5, feet:points[0].feet, z:points[0].z+.5});
world.stagedNonblockCollision = body => scene.bodyIntersects(body);
world.stagedNonblockClimb = player => scene.climbableAt(player);
const scenicController = { collides, stepPlayer(world,player,input,dt) {
  scene = sceneAt(player);
  return stepPlayer(world,player,input,dt);
} };
function physicalPose([x,feet,z]) { return {x:x+.5,feet,z:z+.5}; }
function walk(rows) {
  scene=sceneAt(physicalPose(rows[0]));
  return traverseRetainedDescent(world,rows.map(([x,feet,z])=>({x,feet,z})),scenicController);
}
function collidingObjects(prior,next) {
  const points=[physicalPose(prior),physicalPose(next)];
  const [a,b]=points;
  const body=[Math.min(a.x,b.x)-BODY_RADIUS,Math.min(a.feet,b.feet),Math.min(a.z,b.z)-BODY_RADIUS,
    Math.max(a.x,b.x)+BODY_RADIUS,Math.max(a.feet,b.feet)+BODY_HEIGHT,Math.max(a.z,b.z)+BODY_RADIUS];
  const select=shape=>shape.colliders.some(box=>[0,1,2].every(axis=>body[axis]<box[axis+3]-1e-5&&body[axis+3]>box[axis]+1e-5));
  return new Map(points.flatMap(point=>sceneAt(point).visible().filter(select).map(shape=>[shape.instanceKey,shape])));
}
function removeBlockingShape(rows,traversal) {
  const next=rows[traversal.reached],prior=rows[traversal.reached-1];
  assert.ok(prior&&next);
  const objects=collidingObjects(prior,next);
  for(const stance of rows.slice(Math.max(0,traversal.reached-9),traversal.reached).toReversed()){
    const pose=physicalPose(stance);
    scene=sceneAt(pose);
    if(collides(world,pose.x,pose.feet,pose.z)||!collides(world,pose.x,pose.feet-.002,pose.z))continue;
    const eye=[pose.x,pose.feet+1.55,pose.z];
    for(const object of scene.visible().filter(shape=>objects.has(shape.instanceKey))){
      const mesh=object.positions;
      for(let i=0;i<mesh.length;i+=9){
        const target=[0,1,2].map(axis=>(mesh[i+axis]+mesh[i+3+axis]+mesh[i+6+axis])/3);
        const delta=target.map((coordinate,axis)=>coordinate-eye[axis]);
        const distance=Math.hypot(...delta);
        if(distance>6||distance<.001)continue;
        const direction=delta.map(value=>value/distance);
        const sourceStone=raycast(world,eye,direction,6)?.hit;
        if(sourceStone&&world.ownsForgottenDepthsCell(...sourceStone))continue;
        const hit=scene.pick(eye,direction);
        if(hit?.instanceKey!==object.instanceKey)continue;
        assert.ok(scene.breakHit(hit,eye,direction));
        scenes.clear();
        assert.ok(!sceneAt(pose).visible().some(shape=>shape.instanceKey===object.instanceKey));
        return {traversal,stance,target,hit,anchor:object.anchor};
      }
    }
  }
  return {traversal,objects:[...objects.values()].map(shape=>({id:shape.sceneId,key:shape.instanceKey,anchor:shape.anchor})),unreachable:true};
}
const directional=[route,route.toReversed()];
const removals=[];
const passes=[];
for(const [index,rows] of directional.entries()){
  let result=walk(rows);
  for(let attempt=0;mineScenery&&!result.ok&&attempt<8;attempt++){
    const removal=removeBlockingShape(rows,result);
    removals.push({direction:index?'reverse':'forward',...removal});
    if(removal.unreachable)break;
    result=walk(rows);
  }
  passes.push(result);
  if(mineScenery&&!result.ok)break;
}
const [scenicForward,scenicReverse]=passes;
const stored=[...sidecar];
assert.equal(stored.length,removals.some(r=>!r.unreachable)?2:0);
if(stored.length){
  assert.equal(stored[0][1],stored[1][1]);
  assert.deepEqual(JSON.parse(stored[0][1]).tombstones,removals.flatMap(row=>row.hit?.instanceKey??[]).sort());
}
function canObserveDescent(cell) {
  if (!descentCells.has(cell.join(','))) return false;
  const [x,feet,z] = cell;
  const pose = { x:x+.5, feet, z:z+.5 };
  scene = sceneAt(pose);
  return naturalCaveCorridor(world,pose);
}
const firstDescentIndex = route.findIndex(canObserveDescent);
assert.ok(firstDescentIndex > prefix.length && firstDescentIndex < landingIndex);
const passageCells = route.filter(canObserveDescent);
assert.equal(JSON.stringify(live.save()), initialSave);
assert.deepEqual(world.pack2Snapshot().cells, []);
const digest = createHash('sha256').update(JSON.stringify(route)).digest('hex');
const result = {seed,generator,generated,dungeon:lower.dungeon,site:lower.site,
  ...(approach?{spawn:approach.spawn,surfaceIndex:prefix.length}:{}),
  surface:surfaceToLowest[0],firstDescentIndex,passageCells,cutCount:lower.cuts,cutDigest:lower.cutDigest,
  route,routeSha256:digest,landingIndex,terrain:{forward,reverse},
  mountedScenery:{forward:scenicForward,reverse:scenicReverse,scenes:scenes.size},
  ...(mineScenery?{removals,scenerySidecar:stored}:{}),saveUnchanged:true};
await writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
assert.ok(scenicForward?.ok && scenicReverse?.ok,JSON.stringify({scenicForward,scenicReverse,removals}));
console.log(JSON.stringify({generated,count:route.length,first:route[0],landing:route[result.landingIndex],hub:route.at(-1),terrain:result.terrain,mountedScenery:result.mountedScenery}));
