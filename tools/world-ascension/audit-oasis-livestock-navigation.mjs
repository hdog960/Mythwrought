import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { observeLivestockCareSource } from '../../src/civilization/livestock-care-source.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { resolveV6SkyBiome } from '../../src/sky-v6-adapter.mjs';
import { supportedPosition } from '../../src/mobs/movement.mjs';
import { findRoute } from '../../src/mobs/navigation.mjs';
import { getSpecies } from '../../src/mobs/species.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';

const { positionals, values } = parseArgs({ allowPositionals: true, options: {
  'quarter-block-positions': { type: 'boolean' }, radius: { type: 'string' }, budget: { type: 'string' },
} });
const [output, sourceFile, requestedSpecies] = positionals;
const quarterBlock = values['quarter-block-positions'];
const radius = Number(values.radius ?? 150), budget = Number(values.budget ?? 10000);
assert.ok(output && sourceFile && positionals.length <= 3, 'Pass a fresh output path and an original oasis stance report');
assert.ok([radius, budget].every(value => Number.isSafeInteger(value) && value > 0), 'Use positive integer search bounds');
const reference = JSON.parse(await readFile(sourceFile, 'utf8'));
const { seed, generator, center } = reference;
const sources = reference.sources ?? reference.originalDrinkingStances;
assert.ok(sources?.length, 'The original report must identify the observed drinking stances');
const speciesId = requestedSpecies ?? reference.species;
const species = getSpecies(speciesId);
assert.ok(species && ['cow','horse'].includes(speciesId), 'Choose the original cow or horse mover');
const profile = fourRegionProfile(seed, generator);
assert.equal(profile?.generator, generator);
const world = new Pack2LiveWorld(new FourRegionWorld(seed, profile));
const initial = JSON.stringify(world.save());
const storage = { getItem: () => null, setItem() { throw Error('The native route screen cannot write'); } };
const session = createLiveMobSession({ world, seed, storage, resident: () => true, physicalSections: true,
  allowWrites: () => false, playerAt: () => sources[0].point, playerGrounded: () => true,
  biomeAt: p => p[1] < -3.5 ? 'cave' : resolveV6SkyBiome(world,p[0],p[2])?.name ?? 'plains',
  skyAt: () => ({light:.96,dayPhase:'day'}), caveAt: p => ({underground:p[1] < -3.5}),
});
const {query} = session;
const {body, movement} = species;
const dry = ([x,y,z]) => query.medium([x,y+.18,z]) !== 'water';
const source = (position,action) => observeLivestockCareSource(world,query,{species,position},action);
const increment = quarterBlock ? .25 : 1;
const coordinate = value => quarterBlock ? Math.round(value/increment) : value;
const key = ([x,y,z]) => [coordinate(x),Math.round(y*16),coordinate(z)].join(',');
const start = sources.filter(({point,waterId})=>dry(point)&&source(point,'drink')===waterId);
assert.ok(start.length,'No original natural drinking stances for '+speciesId);
assert.ok(start.every(({point})=>!query.environment(point).hazard), 'Original world host returned a blocked stance');
const pending = start.map(({point,waterId})=>({point,waterId,prior:null}));
const visited = new Set(pending.map(({point})=>key(point)));
let result=null;
let inspected=0;
for (let index=0; index<pending.length && index<budget; index++) {
  inspected++;
  const row=pending[index],[x,y,z]=row.point;
  const grass=source(row.point,'graze');
  if (grass) {
    const route=[];
    for(let step=row;step;step=step.prior)route.push(step.point);
    result={water:row.waterId,grass,route:route.reverse()};
    break;
  }
  for (const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
    const nx=x+dx*increment,nz=z+dz*increment;
    if (Math.hypot(nx-center[0],nz-center[1])>radius) continue;
    const level=[nx,y,nz], high=y+movement.stepHeight;
    const next=query.grounded(level,body)?level:supportedPosition(query,nx,nz,
      query.volume([nx,high,nz],body)==='clear'?high:y,y-.72,body);
    if (!next || visited.has(key(next)) || !dry(next)) continue;
    const outward=findRoute(query,species,row.point,next,{quota:24,radius:2});
    if (outward.status!=='complete'||!outward.nodes.every(dry)) continue;
    const inward=findRoute(query,species,next,row.point,{quota:24,radius:2});
    if (inward.status!=='complete'||!inward.nodes.every(dry)) continue;
    visited.add(key(next));
    pending.push({point:next,waterId:row.waterId,prior:row});
  }
}
session.dispose();
assert.equal(JSON.stringify(world.save()),initial);
const scope=quarterBlock?'Native local animal navigator at quarter-block intervals over the original dry surface':
  'Dry original surface ground searched with the native local animal navigator and original live care queries';
const report={scope,...(quarterBlock?{increment}:{}),seed,generator,center,species:speciesId,radius,budget,
  inspected,queued:pending.length,originalDrinkingStances:start,result,terrainExact:true};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,center,species:speciesId,inspected,queued:pending.length,route:result?.route.length??0}));
