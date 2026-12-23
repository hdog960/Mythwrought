import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';
import { BLOCK } from '../voxel.mjs';
import { inspectPlacedSettlementTemple, openPlacedSettlementTemple } from './settlement-temple.mjs';
import { settlementClassForSite, settlementLandmarkId } from './settlement-identity.mjs';
import { orientedTradeShape, tradePlacementTransform } from './trade-materializer.mjs';

export const hearthSanctuaryOriginal = Object.freeze({
  canonicalId: 'r2:temple:temperate:small:01',
  sourceVersion: 'c81092bacaf0e51782abb633afda0eedaf1ab2daa36862e27b544ae94d9667dd',
});
const altarAt=[7,3,12], oakAt=[7,2,12], visitAt=[7,2,11];
const altarVariant='runesworn-stone-altar', altarMaterial='pack5:093';
const covenant='divinity:covenant:eternal-flame';
const stairs=[[5,2,11],[9,2,11]];
const lanternColumns=[[2,3],[11,3],[2,12],[11,12]];
const passageCuts=[[3,2,10],[3,3,10],[10,2,10],[10,3,10]];
const key=at=>at.join(',');
const cell=({x,y,z})=>[x,y,z];
const hash=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value))))].map(n=>n.toString(16).padStart(2,'0')).join('');

/** Convert only the exact frozen legacy original into stock materializer input.
 * This does not authorize a lot, a turn, either settlement class, or discovery. */
export async function prepareHearthSanctuarySource(original,version){
  if(version!==hearthSanctuaryOriginal.sourceVersion||original?.id!==hearthSanctuaryOriginal.canonicalId||
     await hash(original)!==version)return null;
  const view=structuredClone(original);
  if(await hash(view)!==version)return null;
  const at=point=>view.voxels.find(v=>key(cell(v))===key(point));
  const support=at(oakAt), altar=at(altarAt);
  if(support?.material!=='pack2:015'||altar?.material!==altarMaterial||
     altar.kind!=='fixture'||at(visitAt)||at([7,3,11])||
     at([7,1,11])?.material!=='pack2:013')return null;
  const entrance=view.openings.filter(x=>x.type==='entrance');
  if(entrance.length!==1||key(cell(entrance[0]))!=='7,2,0'||entrance[0].doorSymbol!=='pack2:020')return null;
  const stairShape=resolveManualFivePackAsset('pack1:008',{orientation:0,variant:'lower'});
  if(!stairShape.collisionBoxes.some(([x0,y0,z0,x1,y1,z1])=>
    x0===0&&x1===1&&y0===.5&&y1===1&&z0===.5&&z1===1))return null;
  for(const point of stairs){
    const [x,y,z]=point,row=at(point);
    if(row?.material!=='pack1:008'||row.intendedFacing!=='+z'||row.shapeRotationStatus!=='unresolved-symbolic'||
      key(cell(row.lowerLanding))!==key([x,y-1,z-1])||key(cell(row.upperLanding))!==key([x,y,z+1]))return null;
    row.physicalVariant='lower';row.orientation=0;
  }
  // One approved full oak substitution directly below the fixture, at its existing contact.
  // Native override leaves the coordinate/symbolic source attribution explicit.
  view.nativeMaterialOverrides=[{at:[...oakAt],asset:'live:wood'}];
  altar.physicalVariant=altarVariant;altar.orientation=0;altar.role='ceremonial-stone-altar';
  view.routeTargets=[{name:'Ceremonial nave',x:7,y:2,z:6},{name:'Eternal Flame altar approach',x:7,y:2,z:11}];
  // Legacy lanterns are floor-mounted; these four exact columns have a
  // certified full floor at y1 and clear y2/y3. Keep their horizontal layout.
  const lanternShape=resolveManualFivePackAsset('pack4:037',{orientation:0});
  if(!lanternShape.supportOffsets.some(offset=>key(offset)==='0,-1,0')||
    view.voxels.filter(row=>row.material==='pack4:037').length!==lanternColumns.length)return null;
  for(const [x,z] of lanternColumns){
    const lantern=at([x,6,z]),floor=at([x,1,z]);
    if(lantern?.material!=='pack4:037'||lantern.kind!=='decor'||floor?.material!=='pack2:013'||
       floor.kind!=='floor'||at([x,2,z])||at([x,3,z])||at([x,5,z]))return null;
    lantern.y=2;
  }
  // Owner approved exactly both mirrored two-high interior openings. Keep
  // all old openings and the original floor, header and neighboring jambs.
  const lanternVersion=await hash({...view,legacySourceLineage:{sourceVersion:version}});
  if(lanternVersion!=='5c078024d04945986e3ddf06efe35d2a73859181f634e8cf0bd89c9d8c1d5759')return null;
  for(const point of passageCuts){
    const row=at(point);
    if(row?.material!=='pack2:015'||row.kind!=='wall')return null;
  }
  for(const x of [3,10]){
    if(at([x,1,10])?.material!=='pack2:013'||at([x,4,10])?.material!=='pack2:015'||
      view.openings.some(o=>o.x===x&&o.z===10))return null;
  }
  const cuts=new Set(passageCuts.map(key));
  view.voxels=view.voxels.filter(row=>!cuts.has(key(cell(row))));
  view.openings.push(...[3,10].map(x=>({type:'internal-doorway',x,y:2,z:10,clearHeightCells:2})));
  view.legacySourceLineage={sourceVersion:version,reviewedLanternVersion:lanternVersion};

  const physicalFloor=resolveManualFivePackAsset('pack2:013',{orientation:0});
  if(!physicalFloor.collisionBoxes.some(box=>key(box)==='0,0,0,1,1,1')||
     !resolveManualFivePackAsset(altarMaterial,{variant:altarVariant,orientation:0}).supportOffsets.some(offset=>key(offset)==='0,-1,0'))return null;
  // Check all source symbols through the exact stock resolver; placement still
  // has to verify mounts, transformed doors, stair routes, and save readback.
  for(const row of view.voxels)orientedTradeShape(row.material,row.orientation??0,0,row.physicalVariant);
  const sourceVersion=await hash(view);if(sourceVersion!==receiverVersion)return null;
  return {blueprint:view,sourceVersion,originalVersion:version,
    contract:{entrance:[7,2,0],clearHeight:3,visit:[...visitAt],altar:[...altarAt],support:[...oakAt],
      stairs:stairs.map(point=>[...point]),lanterns:lanternColumns.map(([x,z])=>[x,2,z]),passageCuts:passageCuts.map(p=>[...p]),floor:physicalFloor.numericId,covenant}};
}

const receiverVersion='e33b2a9446b1cd6ba1d9ec0420c6680ad4263292f34f85a4dfe6efcaaf4054fa';
const floor=59; // Exact pack2:013 stock solid floor, independently checked in preparation.
const exact=Object.freeze({...hearthSanctuaryOriginal,sourceVersion:receiverVersion,turns:0,
  extents:{x:14,z:15},altar:visitAt,floor,fitting:{point:oakAt,block:BLOCK.WOOD},
  landmark:{id:'hearth-sanctuary-eternal-flame',label:'Hearth Sanctuary Eternal Flame Altar'},
  temple:{actorId:'player:divinity',claim:'civ:hearth-sanctuary-inscription',covenant,
    mappingRevision:'civ:hearth-sanctuary:1',discoveryKey:'hearth-sanctuary',hasCourt:false}});
export function inspectHearthSanctuaryFixture(world,plot){
  if(plot?.canonicalId!==exact.canonicalId||plot.sourceVersion!==exact.sourceVersion||plot.turns!==0||
    !Array.isArray(plot.origin)||plot.origin.length!==3||!plot.origin.every(Number.isSafeInteger))return null;
  const at=tradePlacementTransform(exact,plot)(altarAt);
  const f=world.pack5Layer?.cell(at);
  if(f?.symbolicId!==altarMaterial||f.variant!==altarVariant||f.rotation!==0||
     !Array.isArray(f.anchor)||key(f.anchor)!==key(at))return null;
  return inspectPlacedSettlementTemple(world,[plot],exact);
}
/** Candidate opener only: caller still requires exact admitted class/site
 * custody and unchanged current placement. Not registered by this patch. */
export function openHearthSanctuarySelfService(ports,receipts,plots,{acceptedScope}={}){
  const scope=receipts?.scope;
  if(!scope||!acceptedScope||scope.site!==acceptedScope.site||scope.seed!==acceptedScope.seed||
     scope.generator!==acceptedScope.generator||settlementClassForSite(scope.site)!=='village'||!ports.isCurrent())return null;
  const world=ports.getWorld(),plot=plots?.find(row=>inspectHearthSanctuaryFixture(world,row));
  if(!plot)return null;
  const landmark={...exact.landmark,id:settlementLandmarkId(scope.site,exact.landmark.id)};
  const temple=openPlacedSettlementTemple({...ports,
    isCurrent:()=>ports.isCurrent()&&ports.getWorld()===world&&Boolean(inspectHearthSanctuaryFixture(world,plot))
  },receipts,{...exact,landmark});
  return temple&&{temple,observe:temple.read};
}
