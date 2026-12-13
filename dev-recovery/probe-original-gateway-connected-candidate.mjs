import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const [checkout, screenFile, output] = process.argv.slice(2);
const root = pathToFileURL(`${checkout}/`), source = new URL('src/', root);
const [{ FourRegionWorld, fourRegionProfile }, { Pack2LiveWorld }, { gatewayBlueprint }, { initialAscensionEntrance },
  { collides, BLOCK }, { waterImmersion }, { auditGatewayConnectors }] = await Promise.all([
  import(new URL('manual-biomes/profile-world.mjs', source)), import(new URL('pack2-world.mjs', source)),
  import(new URL('aetherwilds/gateway.mjs', source)), import(new URL('world-ascension/underworld-entrance.mjs', source)),
  import(new URL('voxel.mjs', source)), import(new URL('physics.mjs', source)),
  import(new URL('dev-recovery/aetherwilds-gateway-connectors.mjs', root)),
]);
const screen = JSON.parse(await readFile(screenFile,'utf8'));
const { seed, generator, fits:[fit] } = screen.results.find(row => row.seed === 30248);
assert.equal(fit.id, 'aw:gateway:v2:30248:143:-28:114');
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const world = new Pack2LiveWorld(base);
const original = JSON.stringify({ terrain: world.save(), pack2: world.pack2Snapshot() });
const entrance = initialAscensionEntrance(base, base._snowSource.raw);
assert.ok(entrance);
const cutKeys = [...entrance.cutKeys()];
const blueprint = gatewayBlueprint();
const materials = [...new Set(blueprint.cells.map(cell => 'aw:' + cell.material))]
  .map(id => ({ id, solid: true, boxes: [[0, 0, 0, 1, 1, 1]] }));
const { origin: site } = fit;
const xy = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
const near = [...xy, [0,0]];
const bounds = [4, 251, 4, 251, -47, 33];
const dryCache = new Map();
function isDry({ x, feet, z }) {
  const key = [x, feet, z].join(',');
  if (!dryCache.has(key)) dryCache.set(key, !collides(world, x + .5, feet, z + .5) &&
    collides(world, x + .5, feet - .002, z + .5) && waterImmersion(world,{ x: x + .5, feet, z: z + .5 }) === 0);
  return dryCache.get(key);
}
function hasOriginalCut({x,feet,z}) {
  return near.some(([dx,dz]) => entrance.cutsAt(x+dx,feet,z+dz) || entrance.cutsAt(x+dx,feet+1,z+dz));
}
function hasSky({x,feet,z}) {
  if (feet < -3) return false;
  for (let y=feet+2; y<=128; y++) if (world.get(x,y,z)!==BLOCK.AIR) return false;
  return true;
}
const surface = [];
const surfaceChecked=new Set();
for (const key of cutKeys) {
  const [x,feet,z] = key.split(',').map(Number);
  if(feet< -5)continue;
  for(const [dx,dz] of near)for(const dy of [-1,0,1,2]){
    const point={x:x+dx,feet:feet+dy,z:z+dz};
    const id=[point.x,point.feet,point.z].join(',');
    if(surfaceChecked.has(id))continue;
    surfaceChecked.add(id);
    if(hasOriginalCut(point)&&hasSky(point)&&isDry(point))surface.push(point);
  }
}
const visited = new Set(surface.map(({x,feet,z})=>[x,feet,z].join(',')));
const search = surface.map(point=>({point,origin:point}));
const matches = [];
for (let index=0; index<search.length; index++) {
  const {point,origin}=search[index], {x,feet,z}=point;
  const ox=Math.abs(x-site.x), oz=Math.abs(z-site.z);
  if ((feet===site.y||feet===site.y+1)&&ox<=15&&oz<=12&&(ox>6||oz>7)) matches.push({point,origin});
  for (const [dx,dz] of xy) for (const dy of [0,-1,1]) {
    const next={x:x+dx,feet:feet+dy,z:z+dz}, id=[next.x,next.feet,next.z].join(',');
    if (visited.has(id)||next.x<bounds[0]||next.x>bounds[1]||next.z<bounds[2]||next.z>bounds[3]||
        next.feet<bounds[4]||next.feet>bounds[5]||!hasOriginalCut(next)||!isDry(next)) continue;
    visited.add(id);
    search.push({point:next,origin});
  }
}
const refusals=[];
let accepted;
for (const {point,origin} of matches) {
  try {
    const witness = auditGatewayConnectors(world, site, blueprint, materials, point, origin, bounds);
    assert.deepEqual(witness.treadCells, []);
    accepted = { surface: origin, anchor: point, witness };
    break;
  } catch (error) {
    if (error.code !== 'ERR_ASSERTION') throw error;
    refusals.push({anchor:point,message:error.message});
  }
}
assert.equal(JSON.stringify({ terrain: world.save(), pack2: world.pack2Snapshot() }), original);
const heightBand=cutKeys.map(key=>Number(key.split(',')[1]));
const report = { seed,generator,fit,initialEntranceCutCells:cutKeys.length,
  initialEntranceHeight:[Math.min(...heightBand),Math.max(...heightBand)],surfaceChecked:surfaceChecked.size,surface,
  searchPositions:search.length,
  anchorCandidates:matches.length,accepted,refusals,exactTerrainAndPack2:true,
  originalSha256:createHash('sha256').update(original).digest('hex') };
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,entrance:cutKeys.length,entranceHeight:report.initialEntranceHeight,
  surfaceChecked:surfaceChecked.size,surface:surface.length,searchPositions:search.length,
  anchorCandidates:matches.length,accepted:Boolean(accepted),firstRefusal:refusals[0],
  routes:accepted?.witness.surfaceAccess.complete,faces:accepted?.witness.positiveFaceGrowth}));
