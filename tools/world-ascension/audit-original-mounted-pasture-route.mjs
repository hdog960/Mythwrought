import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { observeLivestockCareSource } from '../../src/civilization/livestock-care-source.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { moveBody } from '../../src/mobs/movement.mjs';
import { getSpecies } from '../../src/mobs/species.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { resolveV6SkyBiome } from '../../src/sky-v6-adapter.mjs';

const [output, seedText, version, xText, yText, zText] = process.argv.slice(2);
const seed = Number(seedText), generator = `mythwrought-world-ascension-v${version}`;
const center = [Number(xText),Number(yText),Number(zText)];
assert.ok(output && center.every(Number.isInteger) && Number.isInteger(seed));
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const world = new Pack2LiveWorld(base);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const before = [digest(world.save()),digest(world.pack2Snapshot())];
assert.equal(base.environmentWaterState(...center)?.source,true);
const horse = getSpecies('horse');
assert.equal(horse.riding.eligible,true);
const session = createLiveMobSession({world,seed,resident:()=>true,physicalSections:true,allowWrites:()=>false,
  storage:{getItem:()=>null,setItem(){throw new Error('Read-only native mounted route screen');}},
  biomeAt:point=>point[1]<-3.5?'cave':resolveV6SkyBiome(world,point[0],point[2])?.name??'plains',
  skyAt:()=>({light:.96,dayPhase:'day'}),caveAt:point=>({underground:point[1]<-3.5}),
  playerAt:()=>[center[0],center[1]+1,center[2]],playerGrounded:()=>true});
const {query} = session;
const riderHeight = 1.72;
const pace = 1.55;
const radius = 195;
const budget = 45000;
const step = .5;
const shoreSpacing = .25;
const heights = [0,-1];
const directions = [[0,-1],[1,0],[0,1],[-1,0]];
const key = point => point.join(',');
const safe = point => !query.environment(point).hazard && query.medium([point[0],point[1]+.18,point[2]]) !== 'water' &&
  query.volume([point[0],point[1]+horse.body.height,point[2]], {radius:.24,height:riderHeight}) === 'clear';
const passes = new Map();
function canRide(point) {
  const id = key(point);
  if (!passes.has(id)) passes.set(id,query.grounded(point,horse.body) && safe(point));
  return passes.get(id);
}
const care = (position,action) => observeLivestockCareSource(world,query,{species:horse,position},action);
const starts = [];
for(let x=center[0]-6.5; x<=center[0]+6.5; x+=shoreSpacing) {
  for(let z=center[2]-6.5; z<=center[2]+6.5; z+=shoreSpacing) {
    const point = [x,center[1]+1,z];
    const water = canRide(point) && care(point,'drink');
    if (water) starts.push({point,water,prior:null});
  }
}
function advance(horseBody, target) {
  for (let frame=1; frame<=100; frame++) {
    const [x,y,z] = horseBody.position;
    const dx=target[0]-x, dz=target[2]-z;
    const range=Math.hypot(dx,dz);
    if (range<.025 && Math.abs(y-target[1])<.035 && horseBody.grounded) return frame-1;
    if(!safe(horseBody.position) || y<target[1]-.075)return null;
    moveBody(query,horseBody,range ? [dx/range,dz/range] : [0,0],1/60,
      {riderHeight,pace:Math.min(pace,range*8)});
  }
  return null;
}
const mounted = point => ({species:horse,position:[...point],velocity:[0,0,0],grounded:true,yaw:0});
function continuousRoute(route) {
  const body = mounted(route[0]);
  let frames = 0;
  for (const point of route.slice(1)) {
    const reached = advance(body,point);
    if (reached === null) return null;
    frames += reached;
  }
  return { frames, seconds:frames/60, final:body.position };
}
let result = null;
let measuredDrops = 0;
let inspected = 0;
const rejectedPastures = [];
const pending = [...starts];
const seen = new Set(starts.map(row=>key(row.point)));
for (let offset=0; offset<pending.length && offset<budget; offset++) {
  inspected++;
  const row=pending[offset], [x,y,z]=row.point;
  const grass=care(row.point,'graze');
  if (grass) {
    const route=[];
    for(let leg=row;leg;leg=leg.prior)route.push(leg.point);
    route.reverse();
    const routeOutcome = continuousRoute(route);
    if (routeOutcome && care(routeOutcome.final,'graze')===grass) {
      result={water:row.water,grass,route,finalHabitat:query.environment(routeOutcome.final).biome,...routeOutcome};
      break;
    }
    rejectedPastures.push({point:row.point,grass,positions:route.length});
  }
  for(const [dx,dz] of directions) {
    const nx=x+dx*step, nz=z+dz*step;
    if(Math.hypot(nx-center[0],nz-center[2])>radius)continue;
    for (const dy of heights) {
      const next=[nx,y+dy,nz];
      const id=key(next);
      if (seen.has(id) || !canRide(next)) continue;
      if (dy===0 && !canRide([x+dx*step/2,y,z+dz*step/2])) continue;
      if (dy!==0) {
        measuredDrops++;
        if (advance(mounted(row.point),next)===null) continue;
      }
      seen.add(id);
      pending.push({point:next,water:row.water,prior:row});
    }
  }
}
session.dispose();
assert.deepEqual([digest(world.save()),digest(world.pack2Snapshot())],before);
const report = { seed,generator,center,scope:'Original water-to-pasture terrain screening with stock mounted-horse body, rider clearance and one-block descents',
  radius,budget,step,shoreSpacing,starts:starts.map(({point,water})=>({point,water})),inspected,queued:pending.length,measuredDrops,rejectedPastures,result,terrainAndPack2:before };
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,generator,center,originalWaterStances:starts.length,inspected,queued:pending.length,measuredDrops,pastures:rejectedPastures.length,route:result?.route.length??0,seconds:result?.seconds??null}));
