// FD8 detached mechanical trap behavior. Observations only: no health, damage, projectile, physics, XP or save authority.
const FAMILIES=Object.freeze([Object.freeze({"id":"spike-floor","warning":30,"active":20,"cooldown":120}),Object.freeze({"id":"dart-launcher","warning":45,"active":1,"cooldown":150}),Object.freeze({"id":"swinging-blade","warning":60,"active":36,"cooldown":180}),Object.freeze({"id":"crushing-ceiling","warning":60,"active":40,"cooldown":180}),Object.freeze({"id":"rolling-stone","warning":45,"active":42,"cooldown":150})]);
export function trapCatalog(base,furnished){
 const view=furnished.view(furnished.gates.map(g=>g.id)),out=[];
 for(const q of base.rooms){if(q.role!=="trap")continue;
  let hash=2166136261;for(const c of `${base.dungeonId}/${q.id}/mechanical-v1`)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  const family=FAMILIES[(hash>>>0)%FAMILIES.length],axis=(hash&8)?"x":"z";
  // All mechanisms run across a central clear strip; avoid door sockets and stairs.
  const coord=(along,across,dy)=>Object.freeze([q.x+(axis==="x"?along:across),q.y+dy,q.z+(axis==="x"?across:along)]);
  const trigger=[];for(let a=-2;a<=2;a++)for(let c=-1;c<=1;c++)trigger.push(coord(a,c,1));
  const path=[];if(family.id==="spike-floor"){for(let a=-2;a<=2;a++)for(let c=-1;c<=1;c++)path.push(coord(a,c,1));}
  else if(family.id==="dart-launcher"){for(let a=-3;a<=3;a++)path.push(coord(a,0,2));}
  else if(family.id==="crushing-ceiling"){for(let dy=4;dy>=1;dy--)for(let a=-2;a<=2;a++)path.push(coord(a,0,dy));}
  else{for(let a=-3;a<=3;a++)for(let dy=1;dy<=2;dy++)path.push(coord(a,0,dy));}
  if([...trigger,...path].some(p=>view.cell(...p)!==2))throw Error("trap socket obstructed");
  out.push(Object.freeze({id:`trap:${q.id}`,roomId:q.id,axis,family:family.id,timing:family,trigger:Object.freeze(trigger),path:Object.freeze(path)}));
 }
 return Object.freeze(out);
}

export function initialTrapState(){return Object.freeze({phase:"ready",until:0,tick:-1,cycle:0});}

export function advanceTrap(spec,state,{tick,body,readCell,disarmed=false}={}){
 if(!spec||!FAMILIES.includes(spec.timing)||!state||!["ready","warning","active","cooldown","disarmed"].includes(state.phase)||!Number.isSafeInteger(state.tick)||!Number.isSafeInteger(state.until)||!Number.isSafeInteger(state.cycle)||state.cycle<0||!Number.isSafeInteger(tick)||tick<=state.tick||tick<0||tick>Number.MAX_SAFE_INTEGER-1000||typeof readCell!=="function"||typeof disarmed!=="boolean")throw Error("invalid trap observation");
 // Body is the already-committed actor AABB, not a second movement system.
 if(body!==null&&(!Array.isArray(body)||body.length!==6||!body.every(Number.isFinite)||body.slice(0,3).some((v,i)=>v>=body[i+3])))throw Error("invalid actor bounds");
 const intersects=p=>body!==null&&p.every((v,i)=>body[i]<v+1&&body[i+3]>v);
 const contacts=spec.trigger.some(p=>intersects(p)&&body[1]<p[1]+.18);
 const cues=[];let phase=state.phase,until=state.until,cycle=state.cycle;
 if(disarmed||phase==="disarmed"){phase="disarmed";until=0;return Object.freeze({state:Object.freeze({phase,until,tick,cycle}),cues:Object.freeze([]),exposure:Object.freeze([])});}
 // No replay of damage for missed ticks, no world mutation. Reset elapsed phases deterministically.
 if(phase==="warning"&&tick>=until){const end=until+spec.timing.active;phase=tick<end?"active":"cooldown";until=phase==="active"?end:end+spec.timing.cooldown;if(phase==="active")cues.push("activate");}
 if(phase==="active"&&tick>=until){phase="cooldown";until+=spec.timing.cooldown;}
 if(phase==="cooldown"&&tick>=until){phase="ready";until=0;}
 if(phase==="ready"&&contacts){phase="warning";until=tick+spec.timing.warning;cycle++;cues.push("warning");}
 const exposure=[];
 if(phase==="active"&&body!==null){
  // Only known clear cells qualify. Dart/blade paths stop at first obstruction.
  // Player-created shielding and bridging are legitimate counterplay.
  const rayBlocked=new Set(),elapsed=spec.timing.active-(until-tick);
  const crushing=spec.family==="crushing-ceiling",rolling=spec.family==="rolling-stone";
  const lead=crushing?Math.max(1,4-Math.floor(elapsed/8)):rolling?Math.min(6,Math.floor(elapsed/6)):null;
  for(const p of spec.path){const id=readCell(...p);const lane=crushing?`${p[0]},${p[2]}`:(rolling||spec.family==="swinging-blade")?p[1]:0;
   if(id!==0){if(spec.family!=="spike-floor")rayBlocked.add(lane);continue;}
   if(rayBlocked.has(lane))continue;
   if(crushing&&p[1]!==spec.trigger[0][1]+lead-1)continue;
   if(rolling&&Math.abs(p[spec.axis==="x"?0:2]-spec.path[0][spec.axis==="x"?0:2])!==lead)continue;
   if(intersects(p))exposure.push(p);
  }
 }
 return Object.freeze({state:Object.freeze({phase,until,tick,cycle}),cues:Object.freeze(cues),exposure:Object.freeze(exposure)});
}
