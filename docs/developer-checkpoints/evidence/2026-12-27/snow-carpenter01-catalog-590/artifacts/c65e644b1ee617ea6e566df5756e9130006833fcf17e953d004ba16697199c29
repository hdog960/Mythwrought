import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';
import { biome130Block } from '../biome130-registry.mjs';

const sourceVersion='e5dc753821e305376db4fb1cee92207b6f7d4af57f2d9f875b60886b1ac040a0';
const canonicalId='r2:temple:desert:small:01';
const profiles=Object.freeze({
  'pack5:079':'chalk-lime-oak-backed',
  'pack5:080':'hearth-running-bond',
  'pack5:081':'moonwoven-glaze-sandstone-backed',
  'pack5:093':'runesworn-stone-altar',
});
const key=({x,y,z})=>[x,y,z].join(',');
const xyz=({x,y,z})=>[x,y,z];
const sha=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value))))].map(n=>n.toString(16).padStart(2,'0')).join('');

/** Exact source-bound material intake; does not place, register, or use an
 * unstaged floor as support. Consumers must still mount the real owners and
 * verify entrances, both stairs, supported service, photos and save/cold. */
export async function inspectSunveilSourceReceiving(original,version){
  if(original?.id!==canonicalId||version!==sourceVersion||await sha(original)!==sourceVersion)return null;
  const copy=structuredClone(original);if(await sha(copy)!==sourceVersion)return null;
  const columns=new Map(copy.voxels.map(row=>[key(row),row]));
  const parts=Object.fromEntries(Object.keys(profiles).map(asset=>[asset,copy.voxels.filter(row=>row.material===asset)]));
  const roofs=parts['pack5:080'];
  if(parts['pack5:079'].length!==274||!parts['pack5:079'].every(r=>r.kind==='wall')||
    parts['pack5:081'].length!==233||!parts['pack5:081'].every(r=>r.kind==='floor'&&r.y===1&&
      columns.get([r.x,0,r.z].join(','))?.material==='biome130:006')||
    roofs.length!==204||roofs.filter(r=>r.kind==='roof').length!==203||
    parts['pack5:093'].length!==1||key(parts['pack5:093'][0])!=='7,3,14')return null;
  const substrate=biome130Block('biome130:006');
  if(substrate.blockId!==261||!substrate.solid||!substrate.boxes.some(box=>box.join(',')==='0,0,0,1,1,1'))return null;
  const missingProfiles=[];
  for(const [asset,variant] of Object.entries(profiles)){
    try{
      if(!resolveManualFivePackAsset(asset,{variant,orientation:0}))missingProfiles.push(asset);
    }catch{missingProfiles.push(asset);}
  }
  const floorSupported=copy.voxels.filter(row=>row.material==='pack4:058').map(xyz);
  const floatingLanterns=copy.voxels.filter(row=>row.material==='pack4:037').map(xyz);
  const partsAt=Object.fromEntries(Object.entries(parts).map(([id,rows])=>[id,rows.map(xyz)]));
  return {canonicalId,sourceVersion,covenant:'divinity:covenant:astral-communion',workers:0,
    profiles,partsAt,floorSupported,floatingLanterns,originalFloorBearing:substrate.blockId,missingProfiles,
    materialProfilesAvailable:missingProfiles.length===0,sourceReady:false};
}

const receipts=new WeakMap();
const lanternMoves=[[2,6,3],[11,6,3],[2,6,14],[11,6,14]];
const passageCuts=[[3,2,12],[3,3,12],[10,2,12],[10,3,12]];
const paletteAndLanternVersion='fd6ce24d1645e69da18df81fb74c89aff3bf4550a47df6b8b48afbcfe5894673';
export const requiresSunveilStaging=blueprint=>blueprint?.id===canonicalId;
export async function prepareSunveilStructuralSource(original,version){
  const inspected=await inspectSunveilSourceReceiving(original,version);
  if(!inspected?.materialProfilesAvailable)return null;
  const b=structuredClone(original);if(await sha(b)!==sourceVersion)return null;
  const at=(x,y,z)=>b.voxels.find(v=>v.x===x&&v.y===y&&v.z===z);
  const floor=resolveManualFivePackAsset('pack5:081',{orientation:0,variant:profiles['pack5:081']});
  if(floor.supportPolicy!=='floor'||!floor.collisionBoxes.some(r=>r.join(',')==='0,0,0,1,1,1'))return null;
  for(const [x,y,z] of lanternMoves){
    const lantern=at(x,y,z),support=at(x,1,z),substrate=at(x,0,z);
    if(lantern?.material!=='pack4:037'||lantern.kind!=='decor'||support?.material!=='pack5:081'||
      substrate?.material!=='biome130:006'||at(x,2,z)||at(x,3,z)||at(x,5,z)||
      Math.abs(x-7)<4)return null;
    lantern.y=2;
  }
  const stairs=b.voxels.filter(row=>row.material==='pack1:008');
  if(stairs.map(key).sort().join(';')!=='5,2,13;9,2,13')return null;
  for(const row of stairs){
    const {x,y,z}=row;
    if(row.intendedFacing!=='+z'||key(row.lowerLanding)!==[x,y-1,z-1].join(',')||
      key(row.upperLanding)!==[x,y,z+1].join(','))return null;
    row.orientation=0;row.physicalVariant='lower';
  }
  for(const row of b.voxels)if(Object.hasOwn(profiles,row.material)){
    row.physicalVariant=profiles[row.material];row.orientation=0;
    if(row.material==='pack5:093')row.role='ceremonial-stone-altar';
  }
  b.routeTargets=[{name:'Ceremonial nave',x:7,y:2,z:6},{name:'Astral Communion altar approach',x:7,y:2,z:13}];
  b.legacySourceLineage={sourceVersion};
  if(await sha(b)!==paletteAndLanternVersion)return null;
  // Owner approved these four internal adobe wall cells only, on this
  // authenticated source after structural palette and floor-lantern review.
  for(const [x,y,z] of passageCuts){
    const row=at(x,y,z);
    if(row?.material!=='biome130:091'||row.kind!=='wall')return null;
  }
  for(const x of [3,10])if(at(x,1,12)?.physicalVariant!==profiles['pack5:081']||
    at(x,4,12)?.material!=='biome130:091'||b.openings.some(o=>o.x===x&&o.z===12))return null;
  const cuts=new Set(passageCuts.map(p=>p.join(',')));
  b.voxels=b.voxels.filter(row=>!cuts.has(key(row)));
  b.openings.push(...[3,10].map(x=>({type:'internal-doorway',x,y:2,z:12,clearHeightCells:2})));
  b.legacySourceLineage={sourceVersion,reviewedPaletteAndLanternVersion:paletteAndLanternVersion};
  if(await sha(b)!=='f2cf503f32f25d9e7856847f4809d81673aedf4b1504437f06dd76d83afb0484'||b.nativeMaterialOverrides!==undefined||
    at(7,2,14)?.material!=='biome130:091'||at(7,2,14)?.kind!=='fixture')return null;
  // The exact approved oak contact, not a general relaxation for regional masonry.
  b.nativeMaterialOverrides=[{at:[7,2,14],asset:'live:wood'}];
  const serialized=JSON.stringify(b), versionOfView=await sha(b);
  if(versionOfView!=='5ca9737558377becb8c85707abf2926ac3b97c8d7fb96636878d78052391cfa0'||JSON.stringify(b)!==serialized)return null;
  const structuralFloor=inspected.partsAt['pack5:081'].map(a=>a.join(','));
  receipts.set(b,{serialized,version:versionOfView,structuralFloor});
  return {blueprint:b,sourceVersion:versionOfView,originalVersion:sourceVersion,workers:0,covenant:inspected.covenant,
    structuralFloorCells:structuralFloor.length,passageCuts:passageCuts.map(p=>[...p]),siteAuthorized:false};
}

/** Only the same checked source object and unchanged exact successor can
 * authorize native placement order; persisted JSON is not a bearer token. */
export function readPreparedSunveilStructuralFloor(blueprint,version){
  const receipt=receipts.get(blueprint);
  return receipt?.version===version&&receipt.serialized===JSON.stringify(blueprint)?new Set(receipt.structuralFloor):null;
}

/** Rebind an exact approved catalog payload saved as plain JSON. The caller
 * has already opened the real bounded catalog for the exact scope/version. */
export async function bindSunveilCatalogStructuralSource(blueprint,version,entry) {
 if(entry?.sourceVersion!==version||!entry.settlements?.includes('village')||
    blueprint?.id!==canonicalId||version!=='5ca9737558377becb8c85707abf2926ac3b97c8d7fb96636878d78052391cfa0')return false;
 const serialized=JSON.stringify(blueprint);
 if(await sha(blueprint)!==version||JSON.stringify(blueprint)!==serialized)return false;
 const rows=new Map(blueprint.voxels.map(row=>[key(row),row]));
 const floor=blueprint.voxels.filter(r=>r.material==='pack5:081');
 if(floor.length!==233||floor.some(r=>r.physicalVariant!=='moonwoven-glaze-sandstone-backed'||r.y!==1||
   rows.get([r.x,0,r.z].join(','))?.material!=='biome130:006'))return false;
 receipts.set(blueprint,{serialized,version,structuralFloor:floor.map(key)});
 return true;
}
