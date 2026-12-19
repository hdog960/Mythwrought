import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { performance } from 'node:perf_hooks';


const [output] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh route report path');
const seed = 30248;
const generator = 'mythwrought-world-ascension-v48';
const start = performance.now();
const capture = Symbol.for('mythwrought-source-descent-audit-v48');
let selection = null;
let hookMatches = 0;
globalThis[capture] = row => {
  if (row.seed !== seed || row.generator !== generator) return;
  assert.equal(selection, null, 'The original owner selected multiple entrances');
  selection = structuredClone(row);
};

const hook = registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (!new URL(url).pathname.endsWith('/src/world-ascension/underworld-entrance.mjs')) return result;
    const source = result.source.toString();
    const marker = '      entrance = indexedEntrance(gallery?.cuts ?? lowest?.cuts ?? deep?.cuts ?? candidate.cuts,';
    assert.equal(source.split(marker).length, 2, 'The original selection owner changed');
    hookMatches++;
    const witness = '      globalThis[Symbol.for("mythwrought-source-descent-audit-v48")]({seed, generator: world.generationProfile.generator, rx, rz,\n' +
      '        middleShape:candidate.shape, deepShape:deep?.shape, lowestShape:lowest?.shape, galleryPair:gallery?.pair, galleryJoin:gallery?.join,\n' +
      '        deepestRoute:lowest?.route});\n';
    return { ...result, source: source.replace(marker, witness + marker) };
  },
});
const [
  { FourRegionWorld, fourRegionProfile }, { Pack2LiveWorld }, { mountClosedV41Entrance }, { traverseRetainedDescent },
  { planEnvironmentalScenery }, { createCandidateScene }, { BLOCK, collides, terrainHeight }, { newPlayer, stepPlayer },
] = await Promise.all([
  import('../../src/manual-biomes/profile-world.mjs'), import('../../src/pack2-world.mjs'),
  import('../../src/forgotten-depths/closed-v41-entrance.mjs'), import('../../src/living-underworld/retained-switchback-descent-route.mjs'),
  import('../../src/nonblock/staged-habitats.mjs'), import('../../src/nonblock/candidate-scene.mjs'),
  import('../../src/voxel.mjs'), import('../../src/physics.mjs'),
]);
hook.deregister();
assert.equal(hookMatches, 1);

const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-12/', import.meta.url);
const load = async file => JSON.parse(await readFile(new URL(file, evidence), 'utf8'));
const upper = await load('v902-original-underworld-surface-to-lowest.json');
const lower = await load('v898-native-lowest-to-dungeon-hub.json');
assert.deepEqual([upper.seed, upper.generator, upper.cutCount, upper.cutDigest],
  [seed, generator, lower.cuts, lower.cutDigest]);

const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
delete globalThis[capture];
const live = new Pack2LiveWorld(base);
const unchangedSave = JSON.stringify(live.save());
assert.ok(selection?.deepestRoute?.length);
assert.deepEqual([selection.rx, selection.rz], upper.region);
assert.deepEqual([
  selection.middleShape, selection.deepShape, selection.lowestShape, selection.galleryPair, selection.galleryJoin,
], [upper.shapes.middle,upper.shapes.deep,upper.shapes.lowest,upper.shapes.galleryPair,upper.shapes.galleryJoin]);
const upperRoute = selection.deepestRoute.toReversed().map(({ x, feet, z }) => [x, feet === 0 ? 0 : feet, z]);
assert.deepEqual(upperRoute, upper.route);
assert.deepEqual(upperRoute.at(-1), base.lowestUnderworldLanding);
assert.deepEqual(upperRoute.at(-1), lower.route[0]);
const cuts = [...base.generatedUnderworldCutKeys()].sort();
assert.equal(cuts.length, lower.cuts);
assert.equal(createHash('sha256').update(cuts.join(';')).digest('hex'), lower.cutDigest);

const refuse = () => { throw Error('Original course must not write a save or sidecar'); };
const world = mountClosedV41Entrance(live, { getItem: () => null, setItem: refuse, removeItem: refuse });
assert.deepEqual(world.forgottenDepthsSource, lower.dungeon);
assert.deepEqual(base.generatedDungeonSite, lower.site);
const route = [...upperRoute, ...lower.route.slice(1)];
const points = route.map(([x, feet, z]) => ({ x, feet, z }));
const forward = traverseRetainedDescent(world, points);
const reverse = traverseRetainedDescent(world, points.toReversed());
assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
assert.equal(JSON.stringify(live.save()), unchangedSave);
assert.deepEqual(world.pack2Snapshot().cells, []);
const firstDescentIndex = upper.firstDescent.originalEnteredAt;
assert.deepEqual(route[firstDescentIndex], upper.firstDescent.entered);
const passageCells = base.generatedUnderworldDescentCells.filter((cell) => route.slice(0, firstDescentIndex + 1)
  .some(point => point.every((value, axis) => value === cell[axis])));
assert.ok(passageCells.length);
const mounted = await load('v902-original-underworld-mounted-route.json');
assert.deepEqual([mounted.seed,mounted.generator,mounted.saveUnchanged],[seed,generator,true]);
const routeWithScenery = mounted.route.map(([x,feet,z]) => [x-.5,feet,z-.5]);
assert.deepEqual([routeWithScenery[0],routeWithScenery.at(-1)],[route[0],route.at(-1)]);
const detour={limestoneWest:mounted.wideLimestone};
if(process.argv.includes('--wide-stalagmite')){
  const wider=await load('v903-underworld-stalagmite-timing.json');
  const index=routeWithScenery.findIndex((point,i)=>
    i>0&&wider.enter.every((value,axis)=>value===routeWithScenery[i-1][axis])&&
    wider.remove[0].every((value,axis)=>value===point[axis]));
  assert.ok(index>0);
  assert.deepEqual(routeWithScenery.slice(index,index+wider.remove.length),wider.remove);
  assert.deepEqual(routeWithScenery[index+wider.remove.length],wider.rejoin);
  routeWithScenery.splice(index,wider.remove.length,...wider.insert);
  assert.equal(routeWithScenery.length,wider.installedRouteLength);
  detour.widerStalagmite=[wider.enter,...wider.insert,wider.rejoin];
}
const scenes = new Map();
const occupied = (x,y,z) => Boolean(world.getPack2State?.(x,y,z));
const dependencies = { storage:{getItem:()=>null}, voxelPick:()=>null,
  blockAt(x,y,z) { const id=world.get(x,y,z); return id!==BLOCK.AIR&&id!==76; },
  editedAt:(x,y,z)=>world.edits.has([x,y,z].join(','))||occupied(x,y,z),
};
function sceneAt({x,feet,z}) {
  const cx=Math.floor(x/16),cz=Math.floor(z/16);
  const caveSection=feet<terrainHeight(Math.floor(x),Math.floor(z),seed)-2 ? Math.floor(feet/8) : null;
  const key=[cx,cz,caveSection].join(',');
  let scene=scenes.get(key);
  if(!scene){
    const layout=planEnvironmentalScenery(base,cx,cz,{occupied,caveSection});
    scene=createCandidateScene(seed,generator,layout,dependencies);
    scenes.set(key,scene);
  }
  return scene;
}
let liveScene=sceneAt({x:route[0][0]+.5,feet:route[0][1],z:route[0][2]+.5});
world.stagedNonblockCollision=body=>liveScene.bodyIntersects(body);
world.stagedNonblockClimb=player=>liveScene.climbableAt(player);
const scenicController={collides,stepPlayer(world,player,input,dt){
  liveScene=sceneAt(player);
  return stepPlayer(world,player,input,dt);
}};
const blockedCourse=traverseRetainedDescent(world,points,scenicController);
assert.equal(blockedCourse.ok,false);
assert.equal(blockedCourse.reached,106);
const scenicPoints=routeWithScenery.map(([x,feet,z])=>({x,feet,z}));
liveScene=sceneAt({x:route[0][0]+.5,feet:route[0][1],z:route[0][2]+.5});
const mountedForward=traverseRetainedDescent(world,scenicPoints,scenicController);
const terminal=routeWithScenery.at(-1);
liveScene=sceneAt({x:terminal[0]+.5,feet:terminal[1],z:terminal[2]+.5});
const mountedReverse=traverseRetainedDescent(world,scenicPoints.toReversed(),scenicController);
assert.ok(mountedForward.ok&&mountedReverse.ok,JSON.stringify({mountedForward,mountedReverse}));
const surfaceSceneCount=scenes.size;
let stockSpawn;
if(process.argv.includes('--from-stock-spawn')){
  const approach=await load('v906-native-underworld-spawn-approach.json');
  assert.deepEqual([approach.seed,approach.generator,approach.spawn],[seed,generator,newPlayer(world)]);
  assert.deepEqual(approach.fixtureCells[0],[Math.floor(approach.spawn.x),approach.spawn.feet,Math.floor(approach.spawn.z)]);
  assert.deepEqual(approach.fixtureCells.at(-1),routeWithScenery[0]);
  const prefix=approach.fixtureCells.slice(0,-1);
  const course=[...prefix,...routeWithScenery];
  const coursePoints=course.map(([x,feet,z])=>({x,feet,z}));
  liveScene=sceneAt(approach.spawn);
  const outbound=traverseRetainedDescent(world,coursePoints,scenicController);
  liveScene=sceneAt({x:terminal[0]+.5,feet:terminal[1],z:terminal[2]+.5});
  const inbound=traverseRetainedDescent(world,coursePoints.toReversed(),scenicController);
  assert.ok(outbound.ok&&inbound.ok,JSON.stringify({outbound,inbound}));
  stockSpawn={spawn:approach.spawn,surfaceIndex:prefix.length,
    route:course,routeSha256:createHash('sha256').update(JSON.stringify(course)).digest('hex'),
    forward:outbound,reverse:inbound,scenes:scenes.size};
}
assert.equal(JSON.stringify(live.save()),unchangedSave);
assert.deepEqual(world.pack2Snapshot().cells,[]);
const landingIndex=routeWithScenery.findIndex(cell=>cell.every((value,axis)=>value===upper.landing[axis]));
assert.ok(landingIndex>=upper.route.length-2);
const report = {
  seed, generator, route:routeWithScenery, site:lower.site, dungeon:lower.dungeon, surface:route[0],
  firstDescentIndex,passageCells,landingIndex,detour,nativeTerrain:{positions:route.length,forward,reverse},
  mountedScenery:{positions:routeWithScenery.length,forward:mountedForward,reverse:mountedReverse,blockedCourse,scenes:surfaceSceneCount},
  ...(stockSpawn?{stockSpawn}:{}),
  saveUnchanged:true,
  cutCount:lower.cuts,cutDigest:lower.cutDigest,
  originalRouteSha256:createHash('sha256').update(JSON.stringify(route)).digest('hex'),
  mountedRouteSha256:createHash('sha256').update(JSON.stringify(routeWithScenery)).digest('hex'),
  elapsedMs: Math.round(performance.now() - start),
};
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ surface: report.surface, firstDescentIndex, passageCells:passageCells.length,
  landingIndex:report.landingIndex,hub:route.at(-1),native:report.nativeTerrain,mounted:report.mountedScenery }));
