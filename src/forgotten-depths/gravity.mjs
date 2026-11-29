// FD8 gravity disturbance: bounded displacement proposal only. Existing Physics owns collision, sweep and actual movement.
export function gravityCatalog(base,furnished,binding){
 if(binding?.identity?.dungeonId!==base.dungeonId||binding.identity.layoutDigest!==base.layoutDigest)throw Error("gravity identity");
 const v=furnished.view(),out=[];
 for(const q of base.rooms){if(q.role!=="trap")continue;let n=2166136261;for(const c of base.dungeonId+"/"+q.id+"/gravity-v1")n=Math.imul(n^c.charCodeAt(0),16777619);if((n>>>0)%3!==0)continue;
 const trigger=[q.x,q.y+1,q.z],dir=(n>>>2)&1?1:-1,landing=[q.x+dir*3,q.y+1,q.z],lane=[];
 for(let i=0;i<=3;i++)for(let dy=0;dy<=1;dy++)lane.push(Object.freeze([q.x+dir*i,q.y+1+dy,q.z]));
 if(lane.some(p=>v.cell(...p)!==2)||v.cell(landing[0],landing[1]-1,landing[2])!==1)continue;
 out.push(Object.freeze({id:"gravity:"+q.id,identity:Object.freeze({...binding.identity}),trigger:Object.freeze(trigger),landing:Object.freeze(landing),lane:Object.freeze(lane),warning:48}));
 }return Object.freeze(out);
}

export function initialGravity(s){return Object.freeze({id:s.id,phase:"ready",tick:-1,until:0,serial:0});}

export function advanceGravity(s,state,event,read,revision,verify){
 const none=reason=>Object.freeze({state,reason,cue:null,intent:null});
 if(!s||state?.id!==s.id||!["ready","warning","spent"].includes(state.phase)||!Number.isSafeInteger(state.tick)||!Number.isSafeInteger(state.until)||!Number.isSafeInteger(state.serial)||state.serial<0||state.serial>=Number.MAX_SAFE_INTEGER)throw Error("gravity state");
 if(!event||event.id!==s.id||Object.keys(s.identity).some(k=>event[k]!==s.identity[k])||!Number.isSafeInteger(event.tick)||event.tick<=state.tick||event.tick<0||event.tick>Number.MAX_SAFE_INTEGER-100||typeof event.revision!=="string"||!event.revision||typeof read!=="function"||typeof revision!=="function"||revision()!==event.revision||typeof verify!=="function"||verify(event,s.identity)!==true)return none("unverified");
 if(state.phase==="spent")return none("spent");
 let {phase,until,serial}=state,cue=null,intent=null,reason="idle";
 const out=()=>revision()!==event.revision?none("stale"):Object.freeze({state:Object.freeze({id:s.id,phase,until,serial,tick:event.tick}),reason,cue,intent});
 const p=event.body,t=s.trigger,contact=Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&Math.abs(p[1]-t[1])<.08&&Math.abs(p[0]-t[0]-.5)<.20&&Math.abs(p[2]-t[2]-.5)<.20;
 const safe=s.lane.every(a=>read(...a)===0)&&[3,8].includes(read(s.landing[0],s.landing[1]-1,s.landing[2]));
 if(!safe||!contact){phase="ready";until=0;reason=safe?"escaped":"blocked";return out();}
 if(phase==="ready"){phase="warning";serial++;until=event.tick+s.warning;cue=Object.freeze({kind:"gravity-distortion",cells:s.lane,activateTick:until});reason="warning";return out();}
 if(event.tick<until)return out();
 if(event.tick!==until){phase="ready";until=0;reason="missed-window";return out();}
 phase="spent";until=0;reason="owner-review";
 intent=Object.freeze({id:JSON.stringify([s.identity,s.id,serial]),kind:"gravity-disturbance",from:Object.freeze([...p]),toward:Object.freeze([s.landing[0]+.5,s.landing[1],s.landing[2]+.5]),maxDistance:3,revision:event.revision,tick:event.tick});
 return out();
}
