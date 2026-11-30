// EN11 final two earlier commercial full-deck successors; originals and EN07 successors remain intact.
import {getEn07Buildings} from './en07-buildings.mjs';
export function getEn11DeckSuccessors(){
 return getEn07Buildings().map(b=>{
 const voxels=b.voxels.flatMap(v=>v.kind==='wall'?[{...v,material:'pack2:013'}]:v.kind==='roof'&&v.y===6?[{...v,material:'pack2:013',role:'full oak deck'},{...v,y:7,role:'deck-backed roof covering'}]:[v]).sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x);
 const refs=[...new Set([...voxels.map(v=>v.material),...b.openings.map(o=>o.doorSymbol).filter(Boolean)])].sort();
 return {...b,voxels,roof:{...b.roof,form:'full oak deck and deck-backed cover; interior span unqualified'},unresolvedDependencies:refs.map(ref=>({ref,issue:'Physical integration, span, mixed collision and acceptance pending'})),deckRepairProvenance:{sourceId:b.id,source:'EN07 original single-layer roof',preservedOriginal:true,finalAcceptance:false}};
 });
}
