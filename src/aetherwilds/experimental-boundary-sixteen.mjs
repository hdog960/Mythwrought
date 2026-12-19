// Isolated experimental readers are mutually exclusive until composition is qualified.
export const OVERLAY_MARKERS16=Object.freeze(['deepAnomalyExperiment','caveExperiment12','morphologyExperiment14','morphologyExperiment16','structureExperiment','treeExperiment']);
export function hasOverlay16(metadata){return !!metadata&&OVERLAY_MARKERS16.some(key=>Object.hasOwn(metadata,key));}
