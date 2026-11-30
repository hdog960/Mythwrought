// AD2 read-only observations from existing terrain authorities. Owner profile, visibility and residency callbacks mandatory; not a durable discovery receipt.
import {v6BiomeAt} from '../manual-biomes/v6-balanced-biomes.mjs';
import {voxelLandmarksForChunk,VOXEL_LANDMARK_KINDS} from '../voxel-landmarks.mjs';
import {terrainHeight,baseBlock} from '../voxel.mjs';
export function observeBiome(host){
 const fail=reason=>({ok:false,reason});
 try{
 const f=host.read();const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 if(!f||!["worldId","profileId","generation","actorId","sourceRevision"].every(k=>token(f[k]))||f.active!==true||f.mode!=="survival"||f.resident!==true||f.surfaceWitnessed!==true||!Number.isInteger(f.seed)||f.seed!==(f.seed|0)||![f.x,f.z].every(Number.isFinite)||host.verifyV6Profile(f)!==true)return fail("unverified-surface");
 const biome=v6BiomeAt(f.x,f.z,f.seed)?.name??"plains";
 const b=host.read();
 if(!b||!["worldId","profileId","generation","actorId","sourceRevision","seed","x","z","active","mode","resident","surfaceWitnessed"].every(k=>b[k]===f[k])||host.verifyV6Profile(b)!==true)return fail("changed-context");
 return {ok:true,observation:{kind:"biome-observed",sourceType:"v6-surface-biome",locationId:"biome:"+biome,sourceRevision:f.sourceRevision,scope:{worldId:f.worldId,profileId:f.profileId,generation:f.generation,actorId:f.actorId},biome}};
 }catch{return fail("unavailable");}
}

export function observeLegacyLandmark(host){
 const fail=reason=>({ok:false,reason});
 try{
 const f=host.read();const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 if(!f||!["worldId","profileId","generation","actorId","sourceRevision"].every(k=>token(f[k]))||f.mode!=="survival"||f.active!==true||f.resident!==true||!Number.isSafeInteger(f.cx)||!Number.isSafeInteger(f.cz)||!Number.isInteger(f.seed)||f.seed!==(f.seed|0)||!VOXEL_LANDMARK_KINDS.includes(f.kind)||![f.x,f.feet,f.z].every(Number.isFinite)||!f.world||typeof f.world.get!=="function"||host.verifyLegacyProfile(f)!==true)return fail("unverified-location");
 const generated=voxelLandmarksForChunk(f.cx,f.cz,f.seed,{heightAt:terrainHeight,baseAt:baseBlock});
 const site=generated.sites.find(s=>s.kind===f.kind);
 if(!site||Math.hypot(f.x-site.x,f.feet-site.groundY-1,f.z-site.z)>12)return fail("no-nearby-site");
 // Conservative initial gate: require at least half of the real generated template intact and visible through owner witness.
 let intact=0,total=0;
 for(const [key,id] of generated.blocks){const cell=key.split(",").map(Number);if(!host.residentCell(...cell))return fail("unloaded-template");total++;if(f.world.get(...cell)===id)intact++;}
 if(total===0||intact*2<total||host.verifyWitness(f,site)!==true)return fail("unwitnessed-or-destroyed");
 const b=host.read();
 if(!b||!["worldId","profileId","generation","actorId","sourceRevision","seed","cx","cz","kind","x","feet","z","mode","active","resident","world"].every(k=>b[k]===f[k])||host.verifyLegacyProfile(b)!==true||host.verifyWitness(b,site)!==true)return fail("changed-context");
 return {ok:true,observation:{kind:"landmark-observed",sourceType:"legacy-voxel-landmark",locationId:"landmark:"+site.kind+":"+site.x+":"+site.z,sourceRevision:f.sourceRevision,scope:{worldId:f.worldId,profileId:f.profileId,generation:f.generation,actorId:f.actorId},landmarkKind:site.kind}};
 }catch{return fail("unavailable");}
}
