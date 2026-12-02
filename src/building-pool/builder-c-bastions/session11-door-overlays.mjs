// S11 source-only static paired assemblies for the two S10 commerce originals.
import {getBuilderCSession10Commerce,SPECS} from './session10-commerce.mjs';
import {planBuilderCExteriorDoorOverlay} from './session6-exterior-doors.mjs';
import {planInteriorPairs} from './session7-interior-doors.mjs';
export function getBuilderCSession11DoorOverlays(api){
 return getBuilderCSession10Commerce().map((bp,i)=>({id:bp.id,exterior:planBuilderCExteriorDoorOverlay(bp,api),interior:planInteriorPairs(bp,SPECS[i],api)}));
}
