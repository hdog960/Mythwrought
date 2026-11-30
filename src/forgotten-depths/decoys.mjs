// FD8 deceptive treasure interaction, not a reward source. Owner verification/Combat outcome/persistence required.
export function decoyCatalog(base,furnished,binding){
 if(binding?.identity?.dungeonId!==base.dungeonId||binding.identity.layoutDigest!==base.layoutDigest)throw Error("decoy identity");
 const v=furnished.view(),out=[];
 for(const q of base.rooms){if(q.role!=="trap")continue;let hash=2166136261;for(const c of base.dungeonId+"/"+q.id+"/decoy-v1")hash=Math.imul(hash^c.charCodeAt(0),16777619);if((hash>>>0)%3!==0)continue;
  const site=[q.x-2,q.y+1,q.z+2],lanes=[];
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const ray=[];for(let i=1;i<=2;i++)ray.push(Object.freeze([site[0]+dx*i,site[1]+1,site[2]+dz*i]));lanes.push(Object.freeze(ray));}
  if(v.cell(...site)!==2||v.cell(site[0],site[1]+1,site[2])!==2||v.cell(site[0],site[1]-1,site[2])!==1||lanes.flat().some(p=>v.cell(...p)!==2))continue;
  out.push(Object.freeze({id:`decoy:${q.id}`,identity:Object.freeze({...binding.identity}),roomId:q.id,site:Object.freeze(site),lanes:Object.freeze(lanes),warning:36}));
 }return Object.freeze(out);
}

export function initialDecoy(spec){return Object.freeze({id:spec.id,phase:"ready",tick:-1,until:0,serial:0});}

export function advanceDecoy(spec,state,event,read,revision,verify){
 const none=reason=>Object.freeze({state,reason,cue:null,intent:null});
 if(!spec||state?.id!==spec.id||!["ready","warning","spent"].includes(state.phase)||!Number.isSafeInteger(state.tick)||!Number.isSafeInteger(state.until)||!Number.isSafeInteger(state.serial)||state.serial<0||state.serial>=Number.MAX_SAFE_INTEGER)throw Error("decoy state");
 if(!event||event.id!==spec.id||Object.keys(spec.identity).some(k=>event[k]!==spec.identity[k])||!Number.isSafeInteger(event.tick)||event.tick<=state.tick||event.tick<0||event.tick>Number.MAX_SAFE_INTEGER-100||typeof event.revision!=="string"||!event.revision||typeof read!=="function"||typeof revision!=="function"||revision()!==event.revision||typeof verify!=="function"||verify(event,spec.identity)!==true)return none("unverified");
 if(state.phase==="spent")return none("already-spent");
 let {phase,until,serial}=state,cue=null,intent=null,reason="idle";
 const out=()=>revision()!==event.revision?none("stale"):Object.freeze({state:Object.freeze({id:spec.id,phase,until,serial,tick:event.tick}),reason,cue,intent});
 const [x,y,z]=spec.site;
 if(read(x,y,z)!==0||read(x,y+1,z)!==0||![3,8].includes(read(x,y-1,z))){phase="ready";until=0;reason="obstructed";return out();}
 if(phase==="ready"){
  const p=event.body;
  if(event.type!=="inspect-decoy"||!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||Math.abs(p[1]-y)>.15||Math.hypot(p[0]-x-.5,p[2]-z-.5)>1.25||read(Math.floor(p[0]),Math.floor(p[1]),Math.floor(p[2]))!==0||read(Math.floor(p[0]),Math.floor(p[1])+1,Math.floor(p[2]))!==0)return none("out-of-reach");
  serial++;phase="warning";until=event.tick+spec.warning;reason="warning";cue=Object.freeze({kind:"hollow-chime",site:spec.site,activateTick:until});return out();
 }
 if(event.tick<until)return out();
 if(event.tick!==until){phase="ready";until=0;reason="missed-window";return out();}
 const cells=[];for(const lane of spec.lanes)for(const p of lane){if(read(...p)!==0)break;cells.push(p);}
 phase="spent";until=0;reason=cells.length?"owner-review":"shielded";
 if(cells.length)intent=Object.freeze({id:JSON.stringify([spec.identity,spec.id,serial]),kind:"decoy-burst",sourceRevision:event.revision,tick:event.tick,cells:Object.freeze(cells)});
 return out();
}
