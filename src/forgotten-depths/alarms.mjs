// FD8 physical pressure sensor and bounded alarm attention request; Mob owner decides whether any existing actor responds. No spawn, damage, AI, or persistence.
export function alarmCatalog(base,furnished){
 const v=furnished.view(),rows=[];
 for(const q of base.rooms){if(q.role!=="trap")continue;
  let n=2166136261;for(const c of base.dungeonId+"/"+q.id+"/alarm-v1")n=Math.imul(n^c.charCodeAt(0),16777619);
  if((n>>>0)%3!==0)continue;
  const plates=[-1,0,1].map(dx=>Object.freeze([q.x+dx,q.y+1,q.z+3]));
  if(plates.some(p=>v.cell(...p)!==2||v.cell(p[0],p[1]+1,p[2])!==2||v.cell(p[0],p[1]-1,p[2])!==1))continue;
  rows.push(Object.freeze({id:"alarm:"+q.id,dungeonId:base.dungeonId,layoutDigest:base.layoutDigest,roomId:q.id,plates:Object.freeze(plates),warning:30,cooldown:240}));
 }return Object.freeze(rows);
}

export function initialAlarm(spec){return Object.freeze({id:spec.id,phase:"ready",tick:-1,until:0,serial:0});}

function validateAlarm(spec,state){
 const fields=["id","phase","tick","until","serial"];
 if(!spec||!state||Object.keys(state).length!==fields.length||fields.some(k=>!Object.hasOwn(state,k))||state.id!==spec.id||!["ready","warning","cooldown"].includes(state.phase)||!Number.isSafeInteger(state.tick)||state.tick< -1||!Number.isSafeInteger(state.until)||state.until<0||!Number.isSafeInteger(state.serial)||state.serial<0||state.serial>=Number.MAX_SAFE_INTEGER)throw Error("alarm state");
 const {phase,tick,until,serial}=state;
 if(phase==="ready"?until!==0:serial<1||tick<0||until<=tick||until-tick>(phase==="warning"?spec.warning:spec.cooldown))throw Error("alarm clock");
 if(tick===-1&&(phase!=="ready"||serial!==0))throw Error("alarm phase");
 return Object.freeze({...state});
}
const binding=spec=>JSON.stringify([spec.dungeonId,spec.layoutDigest,spec.id,spec.plates,spec.warning,spec.cooldown]);
export function encodeAlarmCheckpoint(spec,state){const bytes=JSON.stringify({binding:binding(spec),state:validateAlarm(spec,state)});if(bytes.length>4096)throw Error("alarm checkpoint size");return bytes;}
export function restoreAlarm(spec,bytes){if(typeof bytes!=="string"||bytes.length>4096)throw Error("alarm checkpoint size");const raw=JSON.parse(bytes);if(!raw||Object.keys(raw).length!==2||raw.binding!==binding(spec))throw Error("alarm checkpoint binding");return validateAlarm(spec,raw.state);}
export function advanceAlarm(spec,state,obs,read,revision,verify){
 const none=reason=>Object.freeze({state,reason,cue:null,alert:null});
 validateAlarm(spec,state);
 if(!obs||obs.id!==spec.id||obs.dungeonId!==spec.dungeonId||obs.layoutDigest!==spec.layoutDigest||!Number.isSafeInteger(obs.tick)||obs.tick<=state.tick||obs.tick<0||obs.tick>Number.MAX_SAFE_INTEGER-1000||typeof obs.revision!=="string"||!obs.revision||typeof read!=="function"||typeof revision!=="function"||revision()!==obs.revision||typeof verify!=="function"||verify(obs)!==true)return none("unverified");
 if(obs.body!==null&&(!Array.isArray(obs.body)||obs.body.length!==6||!obs.body.every(Number.isFinite)||obs.body.slice(0,3).some((n,i)=>n>=obs.body[i+3])))return none("invalid-body");
 let {phase,until,serial}=state,cue=null,alert=null,reason="idle";
 const out=()=>revision()!==obs.revision?none("stale"):Object.freeze({state:Object.freeze({id:spec.id,phase,until,serial,tick:obs.tick}),reason,cue,alert});
 const usable=spec.plates.every(p=>read(...p)===0&&[3,8].includes(read(p[0],p[1]-1,p[2])));
 // Cover cancels a warning, but cannot erase a previously emitted alert's cooldown.
 if(phase==="cooldown"&&obs.tick<until){reason="cooldown";return out();}
 if(!usable){phase="ready";until=0;reason="covered-or-unknown";return out();}
 if(phase==="warning"&&obs.tick>=until){
  if(obs.tick===until){alert=Object.freeze({id:`${spec.dungeonId}/${spec.layoutDigest}/${spec.id}:${serial}`,roomId:spec.roomId,sourceRevision:obs.revision,tick:obs.tick,kind:"attention-request"});reason="owner-review";}
  else reason="missed-window";
  phase="cooldown";until=obs.tick+spec.cooldown;return out();
 }
 if(phase==="cooldown"&&obs.tick>=until){phase="ready";until=0;}
 if(phase==="ready"&&obs.body&&spec.plates.some(p=>Math.abs(obs.body[1]-p[1])<.08&&p.every((n,i)=>obs.body[i]<n+1&&obs.body[i+3]>n))){
  serial++;phase="warning";until=obs.tick+spec.warning;cue=Object.freeze({kind:"alarm-rattle",cells:spec.plates,activateTick:until});reason="warning";
 }return out();
}
