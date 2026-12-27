import {BLOCK} from '../voxel.mjs';
import {hasWalkableSettlementEntrance} from './village-connection.mjs';
const id='r1:lighthouse:mountain:small:001';
export const highpassFunctionalSource='8f00650c46b278845b78dcc31ec3783ac91c23f877d2bb4b77170baf689347c5';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/** Only the exact approved successor's current original geometry, never a generic
 * recessed passage exception. The ordinary ground contacts remain mandatory. */
export function highpassAuthoredPassage(blueprint,contract,turns){
  if(blueprint?.id!==id||contract?.canonicalId!==id||contract.sourceVersion!==highpassFunctionalSource||
     turns!==0||!same(contract.dimensions,[15,24,15])||!same(contract.entrances,[{at:[7,1,2],facing:'north',road:true}])||
     !same(blueprint.footprint,{width:15,height:24,depth:15})||!Array.isArray(blueprint.placements)||!Array.isArray(blueprint.walkable))return null;
  const portal=blueprint.portals?.filter(p=>p.from==='outside');
  if(portal?.length!==1||portal[0].opening!=='passage'||!portal[0].passable||!same(portal[0].at,[7,1,2]))return null;
  const floors=[[7,0,1],[7,0,2],[7,0,3]],clear=[0,1,2,3].flatMap(z=>[[7,1,z],[7,2,z]]);
  if(!floors.every(at=>blueprint.placements.filter(c=>same(c.at,at)&&c.role==='foundation'&&c.asset==='live:stone'&&c.occupancy?.kind==='full-cell').length===1&&
     contract.foundations.some(p=>same(p,[at[0],at[2]])))||
     !blueprint.walkable.some(p=>same(p,[7,1,3]))||
     clear.some(at=>blueprint.placements.some(c=>same(c.at,at)))||
     blueprint.placements.some(c=>c.at[0]===7&&c.at[2]===0)||
     blueprint.footprintReservations?.some(r=>r.extraCells?.some(at=>clear.some(p=>same(p,at))||at[0]===7&&at[2]===0)))return null;
  return Object.freeze({floors,clear});
}

export function previewHighpassPassage({world,reservedAt,authoredFloorCells,lane,threshold,facing}){
  if(authoredFloorCells.length!==3||!authoredFloorCells.every(([x,y,z])=>[0,1,2].every(d=>reservedAt(x,y+d,z)===false&&world.get(x,y+d,z)===BLOCK.AIR)))return null;
  const projected={...world,get:(a,b,c)=>authoredFloorCells.some(at=>same(at,[a,b,c]))?BLOCK.STONE:world.get(a,b,c)};
  const anchor={at:threshold,facing};
  return hasWalkableSettlementEntrance(projected,{plan:{entrances:[anchor]},approaches:[lane]},anchor)?projected:null;
}
// For this proved passage, only actual traversed feet/head cells are blocking.
// The ordinary generic all-column rule remains for unproved sources.
export function highpassRecessCellBlocks(proof,at){
  return !proof||proof.clear.some(cell=>same(cell,at));
}