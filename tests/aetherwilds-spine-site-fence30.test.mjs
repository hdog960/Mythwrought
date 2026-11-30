import assert from 'node:assert/strict';
import {createSpineSiteFence30} from '../src/aetherwilds/spine-site-fence-thirty.mjs';
let checks=0;const eq=(a,b)=>{assert.equal(a,b);checks++;};
const f=createSpineSiteFence30({maxSites:2}),w={},other={},p=(x,y=-60,z=8,kind='three',rotation=0)=>({kind,rotation,route:[{x,y,z}]}),ctl={close:()=>true};
eq(f.claim(w,p(1),()=>null),null);
eq(f.claim(w,p(1),()=>{eq(f.claim(w,p(1),()=>ctl),null);return ctl;}),ctl);
eq(f.claim(w,p(1),()=>ctl),null);
eq(f.claim(w,p(1,-60,8,'four',3),()=>ctl),null);
eq(ctl.close(),true);eq(f.claim(w,p(1),()=>ctl),null);
eq(f.claim(w,p(1,-59),()=>ctl),ctl);
eq(f.claim(w,p(2),()=>ctl),null);
eq(f.claim(other,p(1),()=>ctl),ctl);
eq(f.claim(other,p(1,-60,8,'four',1),()=>ctl),null);
eq(f.claim(null,p(1),()=>ctl),null);
eq(f.claim({},p(NaN),()=>ctl),null);
eq(f.claim({},null,()=>ctl),null);
eq(f.claim({},p(1),null),null);
const third={};try{f.claim(third,p(1),()=>{throw Error('fixture');});}catch(e){eq(e.message,'fixture');}
eq(f.claim(third,p(1),()=>ctl),ctl);
for(const cap of [0,129,1.5]){let denied=false;try{createSpineSiteFence30({maxSites:cap});}catch(e){denied=e instanceof RangeError;}eq(denied,true);}
console.log(JSON.stringify({checks}));
