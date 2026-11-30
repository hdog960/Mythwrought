// SE4 candidate policy: owner supplies temperature, wetness and shelter observations.
// Integer milli-units; no weather simulation, health mutation, or persistence.
export const EXPOSURE_LIMIT=100000;
const MAX=Number.MAX_SAFE_INTEGER;
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const id=v=>typeof v==='string'&&v.length>0&&v.length<=128;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const CANDIDATE_EXPOSURE=Object.freeze({coldBelow:100,hotAbove:320,recoverPerSecond:200,warning:25000,severe:75000});
export function newExposure(sessionId){
 if(!id(sessionId))throw new TypeError('session');
 return Object.freeze({version:1,sessionId,revision:0,heat:0,cold:0,heatCarry:0,coldCarry:0,lastEndMs:null});
}
function valid(s){return s?.version===1&&id(s.sessionId)&&int(s.revision,0,MAX)&&['heat','cold'].every(k=>int(s[k],0,EXPOSURE_LIMIT)&&int(s[k+'Carry'],0,999)&&!(s[k]===EXPOSURE_LIMIT&&s[k+'Carry']!==0))&&(s.lastEndMs===null||int(s.lastEndMs,0,MAX));}
function advance(value,carry,rate,ms){
 const total=value*1000+carry+rate*ms, bounded=clamp(total,0,EXPOSURE_LIMIT*1000);
 const next=Math.floor(bounded/1000);
 return [next,bounded-next*1000];
}
function warning(value){return value>=CANDIDATE_EXPOSURE.severe?'severe':value>=CANDIDATE_EXPOSURE.warning?'warning':'normal';}
// tempDeciC is an authenticated ambient observation, not inferred from biome name or sky colour.
// coverRays is a sample count (0..5), not a weatherproof-building guarantee.
export function stepExposure(state,o,enabled=false){
 if(!valid(state))throw new TypeError('exposure state');
 const deny=reason=>Object.freeze({ok:false,reason,state});
 if(enabled!==true)return deny('disabled');
 if(!o||o.sessionId!==state.sessionId||o.expectedRevision!==state.revision||state.revision===MAX)return deny('identity-or-revision');
 if(o.active!==true||o.visible!==true||o.creative!==false||o.environmentKnown!==true||!id(o.environmentRevision)||!id(o.geometryRevision)||!int(o.tempDeciC,-800,800)||!int(o.coverRays,0,5)||!int(o.immersionPermille,0,1000))return deny('unknown-or-inactive');
 if(!int(o.startMs,0,MAX)||!int(o.endMs,0,MAX)||!int(o.endMs-o.startMs,1,1000)||(state.lastEndMs!==null&&o.startMs<state.lastEndMs))return deny('interval');
 const {coldBelow,hotAbove,recoverPerSecond}=CANDIDATE_EXPOSURE;
 const coldStress=Math.max(0,coldBelow-o.tempDeciC),hotStress=Math.max(0,o.tempDeciC-hotAbove);
 // Provisional cover attenuates heat; cold wetness is meaningful only under cold conditions.
 const heatRate=hotStress?Math.max(1,Math.floor(hotStress*(10-o.coverRays)/10)):-recoverPerSecond;
 const coldRate=coldStress?Math.max(1,Math.floor(coldStress*(10-o.coverRays)/10)+Math.floor(coldStress*o.immersionPermille/1000)):-recoverPerSecond;
 const ms=o.endMs-o.startMs,[heat,heatCarry]=advance(state.heat,state.heatCarry,heatRate,ms),[cold,coldCarry]=advance(state.cold,state.coldCarry,coldRate,ms);
 const next=Object.freeze({...state,revision:state.revision+1,heat,cold,heatCarry,coldCarry,lastEndMs:o.endMs});
 return Object.freeze({ok:true,state:next,heatWarning:warning(heat),coldWarning:warning(cold),reviewOnly:true,committed:false});
}
