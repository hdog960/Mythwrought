import assert from 'node:assert/strict';
import {OVERLAY_MARKERS16,hasOverlay16} from '../src/aetherwilds/experimental-boundary-sixteen.mjs';
import {expandDeepAnomalies10} from '../src/aetherwilds/deep-experiment-ten.mjs';
import {caveExperiment12} from '../src/aetherwilds/cave-experiment-twelve.mjs';
import {morphologyExperiment14} from '../src/aetherwilds/morphology-fourteen.mjs';
import {morphologyExperiment16} from '../src/aetherwilds/morphology-experiment-sixteen.mjs';
import {planStructure13} from '../src/aetherwilds/placement-thirteen.mjs';
import {planAdaptiveTree12} from '../src/aetherwilds/settlement-twelve.mjs';
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};const throws=f=>{assert.throws(f);checks++;};
eq(hasOverlay16({compositionRevision:11,expandedMorphology:true}),false);
for(const marker of OVERLAY_MARKERS16)for(const value of [1,0]){
 const metadata=Object.freeze({compositionRevision:11,expandedMorphology:true,[marker]:value}),world=Object.freeze({metadata,get cell(){throw Error('unexpected cell access');},get surface(){throw Error('unexpected surface access');}});
 eq(hasOverlay16(metadata),true);
 for(const f of [expandDeepAnomalies10,caveExperiment12,morphologyExperiment14,morphologyExperiment16])throws(()=>f(world,{experimental:true}));
 for(const f of [planStructure13,planAdaptiveTree12])eq(f(world,0,0,{experimental:true}),null);
}
console.log(JSON.stringify({checks,markers:OVERLAY_MARKERS16.length,readers:6}));
