import {getBuilderCSession17Commerce,SPECS} from './session17-commerce.mjs';
import {planBuilderCExteriorDoorOverlay} from './session6-exterior-doors.mjs';
import {planInteriorPairs} from './session7-interior-doors.mjs';
export function getBuilderCSession18DoorOverlays(api){return getBuilderCSession17Commerce().map((bp,i)=>({id:bp.id,exterior:planBuilderCExteriorDoorOverlay(bp,api),interior:planInteriorPairs(bp,SPECS[i],api)}))}
