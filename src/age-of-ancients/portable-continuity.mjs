import {makePortableCodec} from './portable-state.mjs';
import {knownLifecycle,blessingPolicy} from './blessing-policy.mjs';
// Exact lifecycle reachability over the existing reducer; no new authority or storage.
export function makeContinuityCodec(known,policy,baseFactory,limit=2048){
 const base=baseFactory(known,policy,limit);
 const state=r=>[r.discovered,r.connected,r.powered,r.destroyed].reduce((n,v,i)=>n+(v?2**i:0),0);
 const flags=n=>({discovered:!!(n&1),connected:!!(n&2),powered:!!(n&4),destroyed:!!(n&8)});
 const identity=known.create("graph","warrior",[0,0,0]).identity;
 const commands=[{kind:"discover",naturalObservation:true,physicalVisit:true},{kind:"destroy",ownerValidated:true,naturalStatueDestroyed:true},...[ [false,false],[true,false],[true,true] ].map(([connected,powered])=>({kind:"observe-connection",ownerValidated:true,connected,powered}))];
 let edges=Array(16).fill(0);
 for(let n=0;n<16;n++){const r={identity,revision:10,...flags(n)};if(!known.validRecord(r))continue;for(const c of commands){const next=known.apply(r,{...c,identity,expectedRevision:10});if(next.ok)edges[n]|=1<<state(next.record)}}
 const step=(mask,matrix)=>{let result=0;for(let i=0;i<16;i++)if(mask&(1<<i))result|=matrix[i];return result};
 const powers=[edges];for(let i=1;i<53;i++)powers.push(powers[i-1].map(mask=>step(mask,powers[i-1])));
 function reachable(from,to,count){if(!Number.isSafeInteger(count)||count<0)return false;let mask=1<<from,i=0;while(count&&mask){if(count%2===1)mask=step(mask,powers[i]);count=Math.floor(count/2);i++}return !!(mask&(1<<to))}
 function check(v){for(const r of v.records)if(!reachable(0,state(r),r.revision))throw Error("unreachable lifecycle revision");return v}
 function normalize(value,scope){return check(base.normalize(value,scope))}
 function encode(value,scope){const raw=JSON.stringify(normalize(value,scope));if(raw.length>1048576)throw Error("portable size");return raw}
 function decode(raw,scope){return check(base.decode(raw,scope))}
 function advance(previous,next,scope){const a=normalize(previous,scope),b=check(base.advance(a,next,scope)),map=new Map(a.records.map(r=>[r.identity,r]));for(const r of b.records){const p=map.get(r.identity);if(p&&!reachable(state(p),state(r),r.revision-p.revision))throw Error("unreachable lifecycle continuation")}return b}
 return Object.freeze({normalize,encode,decode,advance})
}
export const createContinuityCodec=(limit)=>makeContinuityCodec(knownLifecycle,blessingPolicy,makePortableCodec,limit);
