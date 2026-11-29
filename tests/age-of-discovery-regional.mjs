import {test} from 'node:test';
import assert from 'node:assert/strict';
import {terrainHeight,baseBlock} from '../src/voxel.mjs';
import {voxelLandmarksForChunk} from '../src/voxel-landmarks.mjs';
import {observeBiome,observeLegacyLandmark} from '../src/age-of-discovery/regional-observations.mjs';
function tests(assert){
 const f={worldId:"w",profileId:"p",generation:"g",actorId:"a",sourceRevision:"r1",active:true,mode:"survival",resident:true,surfaceWitnessed:true,seed:179,x:0,z:0};
 const h={read:()=>f,verifyV6Profile:()=>true};
 assert(observeBiome(h).observation.biome==="plains","actual spawn plains");
 const seen=new Set();for(let x=-512;x<=512;x+=512)for(let z=-512;z<=512;z+=512){const b=observeBiome({...h,read:()=>({...f,x,z})});if(b.ok)seen.add(b.observation.biome);}
 assert(seen.size===5,"actual five biomes");assert(!observeBiome({...h,verifyV6Profile:()=>false}).ok,"legacy not assumed");
 assert(!observeBiome({...h,read:()=>({...f,surfaceWitnessed:false})}).ok,"surface witness");assert(!observeBiome({...h,read:()=>({...f,mode:"creative"})}).ok,"creative");
 let n=0;assert(!observeBiome({...h,read:()=>++n===1?f:{...f,sourceRevision:"r2"}}).ok,"stale");
 let sample=null;
 outer:for(let cx=-16;cx<=16;cx++)for(let cz=-16;cz<=16;cz++){const g=voxelLandmarksForChunk(cx,cz,179,{heightAt:terrainHeight,baseAt:baseBlock});if(g.sites.length===1&&g.sites[0].kind==="waystone"){sample={cx,cz,g,site:g.sites[0]};break outer;}}
 assert(sample!==null,"actual original landmark");
 const {cx,cz,g,site}=sample;
 const world={get:(x,y,z)=>g.blocks.get([x,y,z].join(","))??baseBlock(x,y,z,179)};
 const l={...f,cx,cz,kind:site.kind,x:site.x,feet:site.groundY+1,z:site.z,world};
 const lh={read:()=>l,verifyLegacyProfile:()=>true,verifyWitness:()=>true,residentCell:()=>true};
 assert(observeLegacyLandmark(lh).ok,"real generated template observed");
 assert(observeLegacyLandmark(lh).observation.landmarkKind==="waystone","kind");
 assert(!observeLegacyLandmark({...lh,read:()=>({...l,x:l.x+100})}).ok,"remote");
 assert(!observeLegacyLandmark({...lh,read:()=>({...l,world:{get:()=>0}})}).ok,"destroyed");
 assert(!observeLegacyLandmark({...lh,residentCell:()=>false}).ok,"unloaded");
 assert(!observeLegacyLandmark({...lh,verifyWitness:()=>false}).ok,"not witnessed");
 assert(!observeLegacyLandmark({...lh,read:()=>({...l,kind:"shrine"})}).ok,"fake site");
 return {site,biomes:[...seen]};
}
test('original biome and landmark generation',()=>tests((ok,msg)=>assert.ok(ok,msg)));
