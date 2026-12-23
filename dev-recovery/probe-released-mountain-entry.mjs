import { FourRegionWorld, fourRegionProfile } from './mythwrought-physics/src/manual-biomes/profile-world.mjs';
import { VEILREACH_GENERATOR } from './mythwrought-physics/src/environment-ground.mjs';
import { v6BiomeAt } from './mythwrought-physics/src/manual-biomes/v6-balanced-biomes.mjs';
import { BLOCK, VoxelWorld, baseBlock, collides } from './mythwrought-physics/src/voxel.mjs';
import { stepPlayer } from './mythwrought-physics/src/physics.mjs';
import { planUnderworldSurfaceEntrance } from './mythwrought-underworld/src/living-underworld/surface-entrance-proposal.mjs';
import { auditProtectedEntranceEnvelope } from './mythwrought-underworld/src/living-underworld/protected-entrance-envelope.mjs';
import { auditProposedSurfaceConnection } from './mythwrought-underworld/src/living-underworld/physical-connectivity-audit.mjs';
import { selectDistributedUnderworldRegions } from './mythwrought-underworld/src/living-underworld/distributed-biome-regions.mjs';
import { auditProtectedSubsurfaceStairs } from './mythwrought-underworld/src/living-underworld/protected-subsurface-stairs.mjs';
import { isCandidateGeologyMaterial } from './mythwrought-underworld/src/living-underworld/protected-entrance-envelope.mjs';
import { compileGalleryConstructionFootprint } from './mythwrought-underworld/src/living-underworld/combined-stair-footprints.mjs';
import { traverseRetainedDescent } from './mythwrought-underworld/src/living-underworld/retained-switchback-descent-route.mjs';

const biomeAt = (x, z, seed) => v6BiomeAt(x,z,seed)?.name ?? 'plains';
const solved = new Set(['plains','desert','snow','enchanted']);
for (const seed of [179,-743,10301,42,19777,33571]) {
  const world = new FourRegionWorld(seed,fourRegionProfile(seed,VEILREACH_GENERATOR)), legacy = new VoxelWorld(seed);
  const ground = new Map(), save = JSON.stringify(world.save());
  function heightAt(x,z) {
    const key = x+','+z;
    if (!ground.has(key)) {
      let y = 19;
      while (y >= -3) {
        const id = world.get(x,y,z);
        if (id !== BLOCK.AIR && isCandidateGeologyMaterial(id)) break;
        y--;
      }
      ground.set(key,y);
    }
    return ground.get(key);
  }
  const source={naturalAt:(...p)=>world.get(...p),authoredAt:(...p)=>world.environmentCaves.get(...p),
    editedAt:(...p)=>world.edits.has(p.join(',')),
    protectedAt:(x,y,z)=>legacy.naturalAndLandmarkBlock(x,y,z)!==baseBlock(x,y,z,seed)};
  const regions=selectDistributedUnderworldRegions(seed,biomeAt);
  for (const [biome,cohort] of Object.entries(regions)) {
    if (solved.has(biome)) continue;
    const tested=[];
    const nearby = [];
    for (let rx=-8;rx<=8;rx++)for(let rz=-8;rz<=8;rz++){
      if ([40,128,216].some(dx=>[40,128,216].some(dz=>biomeAt(rx*256+dx,rz*256+dz,seed)===biome)))nearby.push({rx,rz,tier:'near'});
    }
    nearby.sort((a,b)=>Math.max(Math.abs(a.rx),Math.abs(a.rz))-Math.max(Math.abs(b.rx),Math.abs(b.rz)));
    region: for(const {rx,rz,tier} of nearby) {
      const mouths = new Set();
      for (let lateralVariant=0;lateralVariant<4;lateralVariant++)for(let radialVariant=0;radialVariant<4;radialVariant++)for(let searchStart=0;searchStart<4;searchStart++){
      const proposal=planUnderworldSurfaceEntrance(seed,rx,rz,{surfaceHeightAt:heightAt,biomeAt,requiredBiome:biome,
        protectedAt:(x,y,z)=>{const id=world.get(x,y,z);return id!==BLOCK.AIR&&!isCandidateGeologyMaterial(id);},searchStart,radialVariant,lateralVariant});
      if(!proposal.ok)continue;
      const key=Object.values(proposal.mouth).join(); if(mouths.has(key))continue; mouths.add(key);
      const proof=auditProtectedSubsurfaceStairs(proposal,{...source,minY:-210,maxY:19,stopOnFirstUnsafe:true});
      if(!proof.ok){tested.push([rx,rz,proof.firstRefusal??proof.reason]);continue;}
      if(!auditProtectedEntranceEnvelope(proposal,source).ok || !auditProposedSurfaceConnection(seed,proposal).pass)continue;
      const f=compileGalleryConstructionFootprint(proposal);
      if(!f.ok)throw Error('Entrance footprint diverged');
      const cuts=new Set([...f.clearance].filter(k=>world.get(...k.split(',').map(Number))!==BLOCK.AIR));
      const route=[];
      for(const {a,b}of proposal.segments){const n=Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z));for(let i=0;i<=n;i++){
        const x=Math.round(a.x+(b.x-a.x)*i/n),z=Math.round(a.z+(b.z-a.z)*i/n),feet=Math.round(a.y+(b.y-a.y)*i/n);
        if(route.at(-1)?.x===x&&route.at(-1)?.z===z)continue;route.push({x,feet,z});
      }}
      const view={get:(x,y,z)=>cuts.has([x,y,z].join(','))?BLOCK.AIR:world.get(x,y,z),
        hasNaturalNonCubeShapes:world.hasNaturalNonCubeShapes,getPack2State:(...p)=>world.environmentWaterState(...p)};
      const forward=traverseRetainedDescent(view,route,{collides,stepPlayer}),reverse=traverseRetainedDescent(view,route.toReversed(),{collides,stepPlayer});
      if(!forward.ok||!reverse.ok){tested.push([rx,rz,forward.ok,reverse.ok,forward.blockedAt,reverse.blockedAt]);continue;}
      console.log(JSON.stringify({seed,biome,tier,rx,rz,search:proposal.searchStart,radialVariant:proposal.radialVariant,lateralVariant:proposal.lateralVariant,
        mouth:proposal.mouth,feet:route[0].feet,stations:route.length,support:f.support.size,cuts:cuts.size,forward:forward.frames,reverse:reverse.frames}));
      solved.add(biome);break region;
      }
    }
    if(!solved.has(biome))console.log(JSON.stringify({seed,biome,regions:nearby.length,refused:tested.length}));
  }
  if(JSON.stringify(world.save())!==save)throw Error('Original save changed');
  if(solved.size===5)break;
}
