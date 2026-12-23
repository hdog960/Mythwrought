import { BLOCK } from '../voxel.mjs';
import { describeCandidateObject } from '../nonblock/candidate-scene.mjs';
import { housePositions } from './hearth-materializer.mjs';
const id='r1:lighthouse:mountain:small:001';
import {highpassFunctionalSource} from './highpass-passage.mjs';
export {highpassFunctionalSource};
export const highpassFunctionalSpec=Object.freeze({canonicalId:id,sourceVersion:highpassFunctionalSource,turns:0,
  footprint:Object.freeze({width:15,depth:15}),stand:Object.freeze([7,12,8]),lens:Object.freeze([7,22,5])});
const anchors=[2,4,6,8,10,12,14,15];
const key=p=>p.join(',');

/** Called only after exact typed receipt and role binding. The deterministic
 * fixture follows the source plot; persistence is the existing sidecar's
 * tombstone and the ordinary placement receipt, never an unowned block. */
export function bindHighpassLadders({world,plot,mount,isCurrent}){
  if(!world||!plot||plot.canonicalId!==id||plot.sourceVersion!==highpassFunctionalSource||!mount||
     mount.entry!==id||mount.source!==plot.sourceVersion||mount.seed!==world.seed||
     plot.turns!==highpassFunctionalSpec.turns||typeof isCurrent!=='function'||!isCurrent())return null;
  const at=housePositions({original:{footprint:highpassFunctionalSpec.footprint}},
    {...plot,entrances:[{facing:'north'}]}).at;
  const layout=anchors.map(y=>Object.freeze({sceneId:'scene36:ladder-assembly',anchor:Object.freeze(at([7,y,7])),orientation:1,variant:3}));
  const objects=layout.map(p=>describeCandidateObject(world.seed,p));
  const expected=new Map(objects.map(o=>[o.instanceKey,o]));
  const current=()=>isCurrent()===true&&world.seed===mount.seed;
  return Object.freeze({current,layout:Object.freeze(layout),allowsEditedAttachment(object,cell,kind){
    if(!current())return false;
    const original=expected.get(object?.instanceKey);
    if(!original||object.sceneId!=='scene36:ladder-assembly'||object.orientation!==original.orientation||
       key(object.anchor)!==key(original.anchor))return false;
    if(kind==='support')return original.supports.some(p=>key(p)===key(cell))&&world.get(...cell)===BLOCK.WOOD;
    if(kind!=='volume'||world.get(...cell)!==BLOCK.AIR)return false;
    return cell.every((n,i)=>n>=Math.floor(original.min[i]+1e-6)&&n<=Math.max(Math.floor(original.min[i]+1e-6),Math.ceil(original.max[i]-1e-6)-1));
  }});
}
