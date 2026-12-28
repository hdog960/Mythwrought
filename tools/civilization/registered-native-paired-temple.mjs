import {createHash} from 'node:crypto';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const frostbloomTempleSource=Object.freeze({canonicalId:'r2:temple:snow:small:03',sourceVersion:'ad537f55370b499a05939c7f667ed8849d2a21f74d2f0758e5fbe337b6d28d1b',placementContractSha256:'b2ff4bfa3d1e5f286f11fdab65d6186056516daadbad22372e612484b439e83c',dimensions:Object.freeze([34,13,36]),entrances:Object.freeze([{at:[13,2,1],facing:'north',road:true},{at:[14,2,1],facing:'north',road:true}]),overrideCount:3797});
/** Exact reviewed temple: both adjacent leaves and existing authenticated timber overrides. No generic override admission. */
export function hasRegisteredNativePairedTemple(blueprint,original){
 const s=frostbloomTempleSource;if(blueprint?.id!==s.canonicalId||original?.canonicalId!==s.canonicalId||original.version!==s.sourceVersion||blueprint.category!=='temple'||blueprint.biome!=='snow'||blueprint.size!=='small'||sha(blueprint)!==s.sourceVersion||JSON.stringify(original.dimensions)!==JSON.stringify(s.dimensions)||blueprint.voxels.length!==original.placements||blueprint.nativeMaterialOverrides?.length!==s.overrideCount)return false;
 const doors=blueprint.openings.filter(o=>o.type==='entrance');if(doors.length!==2||!doors.every((d,i)=>d.doorSymbol==='pack2:020'&&d.clearHeightCells>=2&&JSON.stringify([d.x,d.y,d.z])===JSON.stringify(s.entrances[i].at)))return false;
 const cells=new Map(blueprint.voxels.map(v=>[[v.x,v.y,v.z].join(),v])),overrides=new Map();for(const {at,asset} of blueprint.nativeMaterialOverrides){if(!cells.has(at.join())||overrides.has(at.join())||!['live:wood','live:stone'].includes(asset))return false;overrides.set(at.join(),asset);}
 return overrides.get('17,1,28')==='live:wood'&&overrides.get('16,2,30')==='live:stone'&&doors.every(d=>cells.get([d.x,1,d.z].join())?.kind==='floor'&&!cells.has([d.x,2,d.z].join())&&!cells.has([d.x,3,d.z].join()));
}
