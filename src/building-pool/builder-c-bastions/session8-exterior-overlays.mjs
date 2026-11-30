// S08 source-only exterior overlays for the two S07 originals.
import {getBuilderCSession07Commerce} from './session7-commerce.mjs';
import {planBuilderCExteriorDoorOverlay} from './session6-exterior-doors.mjs';
export function getBuilderCSession08ExteriorOverlays(api){return getBuilderCSession07Commerce().map(b=>planBuilderCExteriorDoorOverlay(b,api));}
