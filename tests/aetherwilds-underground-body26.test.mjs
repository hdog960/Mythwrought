import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseUnderground25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import {undergroundBody26,undergroundSweep26} from '../src/aetherwilds/underground-body-twentysix.mjs';
let checks=0,closedSweeps=0,openSweeps=0,partitionSweeps=0;const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const w=createComposedWorld(createAetherwildsProvider({worldSeed:1900,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseUnderground25(w,1952,-40,-3520,{experimental:true,kind:'entry-trial',rotation:1}).plan;
const c=undergroundBody26(w,p,{experimental:true}),o=undergroundBody26(w,p,{experimental:true,open:true}),g=c.view.gate[0],pt=(dx,dz,dy=0)=>({x:g.x+.5+dx,y:g.y+dy,z:g.z+.5+dz});
for(const width of [.4,.6,.9])for(const height of [1.2,1.8])for(const dz of [-.04,0,.04])for(const dy of [0,.4,.8]){
 const a=pt(-1,dz,dy),b=pt(1,-dz,dy),shape={width,height};
 eq(undergroundSweep26(c,a,b,shape),false);eq(undergroundSweep26(c,b,a,shape),false);closedSweeps+=2;
 eq(undergroundSweep26(o,a,b,shape),true);eq(undergroundSweep26(o,b,a,shape),true);openSweeps+=2;
}
for(const v of c.view.partition.filter(v=>v.y===g.y))for(const y of [g.y,g.y+.5,g.y+1]){
 const a={x:v.x-.5,y,z:v.z+.5},b={x:v.x+1.5,y,z:v.z+.5};
 eq(undergroundSweep26(o,a,b),false);eq(undergroundSweep26(o,b,a),false);partitionSweeps+=2;
}
eq(undergroundSweep26(o,pt(0,0),pt(0,0,3)),false);eq(undergroundSweep26(o,pt(0,0),pt(0,0,-1)),false);
eq(undergroundSweep26({...o},pt(-1,0),pt(1,0)),false);
console.log(JSON.stringify({checks,closedSweeps,openSweeps,partitionSweeps}));
