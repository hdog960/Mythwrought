// S09 source-only paired door proposals for the two S08 originals.
import {getBuilderCSession08Commerce,SPECS} from './session8-commerce.mjs';
import {planBuilderCExteriorDoorOverlay} from './session6-exterior-doors.mjs';
import {planInteriorPairs} from './session7-interior-doors.mjs';
export function getBuilderCSession09DoorOverlays(api){return getBuilderCSession08Commerce().map((bp,i)=>({id:bp.id,exterior:planBuilderCExteriorDoorOverlay(bp,api),interior:planInteriorPairs(bp,SPECS[i],api)}));}
