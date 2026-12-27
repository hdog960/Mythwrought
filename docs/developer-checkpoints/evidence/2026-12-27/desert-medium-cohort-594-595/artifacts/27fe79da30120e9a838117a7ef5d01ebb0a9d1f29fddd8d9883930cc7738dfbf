import { collides } from '../voxel.mjs';
import { settlementClassForSite, settlementLandmarkId } from './settlement-identity.mjs';
import { inspectPlacedSettlementTemple, openPlacedSettlementTemple } from './settlement-temple.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';

export const frostwardTempleSource = Object.freeze({
  canonicalId: 'r2:temple:snow:large:01',
  predecessor: '174181f7d988ff97f83a8a7b60bb25f474b36eaa0a97f72dc59fc1f3b91809e0',
  relocated: 'a8a191599cae19ccf7a787394097530a3977c6f7ebca0f652ac261d3abc4b479',
  sourceVersion: '5104d3749e45968a911e8b803e0f43b76f0eef42f0ebfb30f6657cbbf6913949',
});
const dimensions=Object.freeze([23,27,24]);
const pose=[11,2,20], altarFixture=[11,3,21], oak=[11,2,21];
const altarCells=[[2,2,8],[20,2,8],altarFixture];
const stockContract=Object.freeze({
  ...frostwardTempleSource, turns:0, extents:{x:23,z:24}, altar:pose, floor:59,
  fitting:{point:oak,block:59},
  landmark:{id:'frostward-iron-oath-altar',label:'Frostward Iron Oath Altar'},
  temple:{actorId:'player:divinity',claim:'civ:frostward-inscription',covenant:'divinity:covenant:iron-oath',
    mappingRevision:'civ:frostward:1',discoveryKey:'frostward',hasCourt:false},
});
const matches = plot => plot?.canonicalId===frostwardTempleSource.canonicalId &&
  plot.sourceVersion===frostwardTempleSource.sourceVersion && plot.turns===0 &&
  plot.origin?.length===3 && plot.origin.every(Number.isSafeInteger);

/** The generic hill receipt still authenticates before-image, thresholds,
 * orientation and reservations. This narrow branch supplies only geometry
 * dimensions for the one owner-approved temple repair (never authority). */
export function frostwardExactCityHillDimensions(blueprint,plan,exactSource) {
  return matches(plan) && exactSource===frostwardTempleSource.sourceVersion &&
    blueprint?.id===plan.canonicalId && blueprint.category==='temple' && blueprint.biome==='snow' &&
    blueprint.size==='large' && [blueprint.extents?.x,blueprint.extents?.y,blueprint.extents?.z]
      .every((n,i)=>n===dimensions[i]) ? dimensions : null;
}
export function inspectFrostwardTempleFixtures(world,plot) {
  if(!matches(plot))return null;
  const at=tradePlacementTransform(stockContract,plot);
  const point=inspectPlacedSettlementTemple(world,[plot],stockContract);
  if(!point)return null;
  for(const p of altarCells){
    const xyz=at(p), fitting=world.pack5Layer?.cell(xyz);
    if(fitting?.symbolicId!=='pack5:093'||fitting.variant!=='runesworn-stone-altar'||
      fitting.rotation!==0||fitting.anchor?.length!==3||!fitting.anchor.every((n,i)=>n===xyz[i]))return null;
  }
  const [x,y,z]=point;
  if(collides(world,x+.5,y,z+.5)||!collides(world,x+.5,y-.002,z+.5))return null;
  return point;
}
export async function inspectPlacedFrostwardTemple(world,blueprint,plot) {
  if(!matches(plot))return null;
  const exact=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',
    new TextEncoder().encode(JSON.stringify(blueprint)))),v=>v.toString(16).padStart(2,'0')).join('');
  return frostwardExactCityHillDimensions(blueprint,plot,exact)&&inspectFrostwardTempleFixtures(world,plot);
}
export function openFrostwardSelfService(ports,receipts,plots) {
  if(!ports.isCurrent()||settlementClassForSite(receipts?.scope?.site)!=='city')return null;
  const actual=plots?.find(matches),world=ports.getWorld();
  if(!actual||!inspectFrostwardTempleFixtures(world,actual))return null;
  const landmark={...stockContract.landmark,id:settlementLandmarkId(receipts.scope.site,stockContract.landmark.id)};
  const temple=openPlacedSettlementTemple({...ports,
    isCurrent:()=>ports.isCurrent()&&ports.getWorld()===world&&Boolean(inspectFrostwardTempleFixtures(world,actual))
  },receipts,{...stockContract,landmark});
  return temple&&{temple,observe:temple.read};
}
