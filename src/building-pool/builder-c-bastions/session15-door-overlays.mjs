import {getBuilderCSession14Commerce,SPECS} from './session14-commerce.mjs';
import {planBuilderCExteriorDoorOverlay} from './session6-exterior-doors.mjs';
import {planInteriorPairs} from './session7-interior-doors.mjs';
export function getBuilderCSession15DoorOverlays(api){return getBuilderCSession14Commerce().map((bp,i)=>({id:bp.id,exterior:planBuilderCExteriorDoorOverlay(bp,api),interior:planInteriorPairs(bp,SPECS[i],api)}))}
