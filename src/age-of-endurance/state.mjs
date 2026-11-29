// SE0/SE1: isolated survival transition; no host, inventory, health or save writes.
export const ENDURANCE_V1 = Object.freeze({capacity: 100000, maxStepMs: 1000});
// Candidate tuning only, units per active second. Higher value = better nourished.
export const CANDIDATE_RATES = Object.freeze({idle:Object.freeze([10,15]),walk:Object.freeze([20,30]),strenuous:Object.freeze([35,55])});
const integer = (x,min,max) => Number.isSafeInteger(x) && x>=min && x<=max;
const identity = x => typeof x==='string' && x.length>0 && x.length<=128;
export function createSurvivalState(sessionId) {
  if(!identity(sessionId)) throw new TypeError('invalid session');
  return Object.freeze({version:1,sessionId,revision:0,food:100000,water:100000,foodCarry:0,waterCarry:0,lastEndMs:null});
}
export function validSurvivalState(s) {
  return s?.version===1 && identity(s.sessionId) && integer(s.revision,0,Number.MAX_SAFE_INTEGER) &&
    integer(s.food,0,100000) && integer(s.water,0,100000) && integer(s.foodCarry,0,999) &&
    integer(s.waterCarry,0,999) && (s.food!==0 || s.foodCarry===0) && (s.water!==0 || s.waterCarry===0) &&
    (s.lastEndMs===null || integer(s.lastEndMs,0,Number.MAX_SAFE_INTEGER));
}
function deplete(value,carry,rate,ms) {
  const n=carry+rate*ms, next=Math.max(0,value-Math.floor(n/1000));
  return [next,next===0?0:n%1000];
}
// Only an owner-approved host may call this with trusted observations. Never use sky/wall time.
// The caller must invalidate intervals crossing pauses, visibility loss, unload or mode switches.
export function stepSurvival(state,observation,enabled=false) {
  if(!validSurvivalState(state)) throw new TypeError('invalid survival state');
  const denied=reason=>({ok:false,reason,state});
  if(enabled!==true) return denied('disabled');
  const o=observation;
  if(!o || o.sessionId!==state.sessionId || o.expectedRevision!==state.revision) return denied('identity-or-revision');
  if(o.active!==true || o.creative!==false || o.visible!==true || o.environmentKnown!==true) return denied('inactive-or-unknown');
  if(!Object.hasOwn(CANDIDATE_RATES,o.activity)) return denied('unknown-activity');
  if(!integer(o.startMs,0,Number.MAX_SAFE_INTEGER) || !integer(o.endMs,0,Number.MAX_SAFE_INTEGER) ||
      !integer(o.endMs-o.startMs,1,ENDURANCE_V1.maxStepMs) ||
      (state.lastEndMs!==null && o.startMs<state.lastEndMs)) return denied('invalid-interval');
  if(state.revision===Number.MAX_SAFE_INTEGER) return denied('revision-exhausted');
  const [f,w]=CANDIDATE_RATES[o.activity], ms=o.endMs-o.startMs;
  const [food,foodCarry]=deplete(state.food,state.foodCarry,f,ms);
  const [water,waterCarry]=deplete(state.water,state.waterCarry,w,ms);
  const next=Object.freeze({...state,revision:state.revision+1,food,water,foodCarry,waterCarry,lastEndMs:o.endMs});
  return {ok:true,state:next};
}
