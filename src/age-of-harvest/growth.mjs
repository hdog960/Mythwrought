// GH5: bounded pure growth projection from owner-observed intervals.
// Does not plant, consume, award, persist, or advance offline time by itself.
const id=v=>typeof v==='string'&&v.length>0&&v.length<=160&&/^[A-Za-z0-9:._/-]+$/.test(v);
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const scope=['world','profile','plot','crop'];
const fail=reason=>Object.freeze({ok:false,reason});
export function projectCropGrowth(state,interval){
 if(!state||!scope.every(k=>id(state[k]))||!nat(state.revision)||!nat(state.sequence)||!nat(state.lastTick)||
    !nat(state.grownMs)||!nat(state.requiredMs)||state.requiredMs<1000||state.requiredMs>2592000000||
    state.grownMs>state.requiredMs||!['growing','mature'].includes(state.stage)||
    (state.stage==='mature')!==(state.grownMs===state.requiredMs))return fail('invalid-state');
 if(!interval||!scope.every(k=>interval[k]===state[k])||interval.revision!==state.revision||
    state.sequence===Number.MAX_SAFE_INTEGER||interval.sequence!==state.sequence+1||
    interval.start!==state.lastTick||!nat(interval.end)||interval.end<=interval.start||
    interval.end-interval.start>1000)return fail('stale-or-invalid-interval');
 if(interval.authorized!==true||interval.resident!==true||interval.active!==true||interval.environmentKnown!==true||
    !['soilEligible','moistureEligible','lightEligible'].every(k=>typeof interval[k]==='boolean'))return fail('unknown-or-inactive');
 const canGrow=interval.soilEligible&&interval.moistureEligible&&interval.lightEligible;
 const grownMs=Math.min(state.requiredMs,state.grownMs+(canGrow?interval.end-interval.start:0));
 return Object.freeze({ok:true,reviewOnly:true,durable:false,expectedRevision:state.revision,
    sequence:interval.sequence,lastTick:interval.end,grownMs,stage:grownMs===state.requiredMs?'mature':'growing'});
}
