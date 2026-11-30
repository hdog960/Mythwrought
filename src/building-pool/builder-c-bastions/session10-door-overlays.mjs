// S10 source-only paired door proposals for the two S09 originals.
import {getBuilderCSession09Commerce,SPECS} from './session9-commerce.mjs';
import {planBuilderCExteriorDoorOverlay} from './session6-exterior-doors.mjs';
import {planInteriorPairs} from './session7-interior-doors.mjs';
export function getBuilderCSession10DoorOverlays(api){return getBuilderCSession09Commerce().map((bp,i)=>({id:bp.id,exterior:planBuilderCExteriorDoorOverlay(bp,api),interior:planInteriorPairs(bp,SPECS[i],api)}));}
