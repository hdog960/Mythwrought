import {getBuilderCSession16Commerce,SPECS} from './session16-commerce.mjs';
import {planBuilderCExteriorDoorOverlay} from './session6-exterior-doors.mjs';
import {planInteriorPairs} from './session7-interior-doors.mjs';
export function getBuilderCSession17DoorOverlays(api){return getBuilderCSession16Commerce().map((bp,i)=>({id:bp.id,exterior:planBuilderCExteriorDoorOverlay(bp,api),interior:planInteriorPairs(bp,SPECS[i],api)}))}
