import {getBuilderCSession13Commerce,SPECS} from './session13-commerce.mjs';
import {planBuilderCExteriorDoorOverlay} from './session6-exterior-doors.mjs';
import {planInteriorPairs} from './session7-interior-doors.mjs';
export function getBuilderCSession14DoorOverlays(api){return getBuilderCSession13Commerce().map((bp,i)=>({id:bp.id,exterior:planBuilderCExteriorDoorOverlay(bp,api),interior:planInteriorPairs(bp,SPECS[i],api)}))}
