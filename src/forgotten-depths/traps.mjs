// FD8 detached mechanical trap behavior. Observations only: no health, damage, projectile, physics, XP or save authority.
const FAMILIES=Object.freeze([Object.freeze({"id":"spike-floor","warning":30,"active":20,"cooldown":120}),Object.freeze({"id":"dart-launcher","warning":45,"active":1,"cooldown":150}),Object.freeze({"id":"swinging-blade","warning":60,"active":36,"cooldown":180}),Object.freeze({"id":"crushing-ceiling","warning":60,"active":40,"cooldown":180}),Object.freeze({"id":"rolling-stone","warning":45,"active":42,"cooldown":150}),Object.freeze({"id":"toxic-mist","warning":60,"active":72,"cooldown":180}),Object.freeze({"id":"flame-vent","warning":45,"active":48,"cooldown":150}),Object.freeze({"id":"falling-rubble","warning":60,"active":48,"cooldown":180}),Object.freeze({"id":"crushing-wall","warning":65,"active":48,"cooldown":180}),Object.freeze({"id":"electric-arc","warning":48,"active":36,"cooldown":150}),Object.freeze({"id":"freezing-vent","warning":60,"active":60,"cooldown":180}),Object.freeze({"id":"cursed-tiles","warning":55,"active":48,"cooldown":150}),Object.freeze({"id":"magical-pulse","warning":65,"active":40,"cooldown":180}),Object.freeze({"id":"spectral-projectiles","warning":50,"active":42,"cooldown":150})]);
export function trapCatalog(base,furnished){
 const view=furnished.view(furnished.gates.map(g=>g.id)),out=[];
 for(const q of base.rooms){if(q.role!=="trap")continue;
  let hash=2166136261;for(const c of `${base.dungeonId}/${q.id}/mechanical-v1`)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  const family=FAMILIES[(hash>>>0)%FAMILIES.length],axis=(hash&8)?"x":"z";
  // All mechanisms run across a central clear strip; avoid door sockets and stairs.
  const coord=(along,across,dy)=>Object.freeze([q.x+(axis==="x"?along:across),q.y+dy,q.z+(axis==="x"?across:along)]);
  const trigger=[];for(let a=-2;a<=2;a++)for(let c=-1;c<=1;c++)trigger.push(coord(a,c,1));
  const path=[];if(family.id==="spike-floor"){for(let a=-2;a<=2;a++)for(let c=-1;c<=1;c++)path.push(coord(a,c,1));}
  else if(family.id==="spectral-projectiles"){for(let a=-3;a<=3;a++)for(let c=-1;c<=1;c++)path.push(coord(a,c,2));}
  else if(family.id==="dart-launcher"){for(let a=-3;a<=3;a++)path.push(coord(a,0,2));}
  else if(family.id==="toxic-mist"){for(let a=-3;a<=3;a++)for(let c=-2;c<=2;c++)for(let dy=1;dy<=3;dy++)path.push(coord(a,c,dy));}
  else if(family.id==="flame-vent"){for(let a=-2;a<=2;a++)for(let dy=1;dy<=3;dy++)path.push(coord(a,0,dy));}
  else if(family.id==="falling-rubble"){for(let a=-2;a<=2;a++)for(let dy=5;dy>=1;dy--)path.push(coord(a,0,dy));}
  else if(family.id==="crushing-wall"){for(let a=-3;a<=3;a++)for(let c=-1;c<=1;c++)for(let dy=1;dy<=2;dy++)path.push(coord(a,c,dy));}
  else if(family.id==="electric-arc"){for(let a=-3;a<=3;a++)path.push(coord(a,0,2));}
  else if(family.id==="freezing-vent"){for(let a=-3;a<=3;a++)for(let dy=1;dy<=3;dy++)path.push(coord(a,0,dy));}
  else if(family.id==="cursed-tiles"||family.id==="magical-pulse"){for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++)for(let dy=1;dy<=(family.id==="magical-pulse"?2:1);dy++)path.push(coord(a,c,dy));}
  else if(family.id==="crushing-ceiling"){for(let dy=4;dy>=1;dy--)for(let a=-2;a<=2;a++)path.push(coord(a,0,dy));}
  else{for(let a=-3;a<=3;a++)for(let dy=1;dy<=2;dy++)path.push(coord(a,0,dy));}
  if([...trigger,...path].some(p=>view.cell(...p)!==2))throw Error("trap socket obstructed");
  out.push(Object.freeze({id:`trap:${q.id}`,roomId:q.id,axis,family:family.id,timing:family,trigger:Object.freeze(trigger),path:Object.freeze(path)}));
 }
 return Object.freeze(out);
}

export function initialTrapState(){return Object.freeze({phase:"ready",until:0,tick:-1,cycle:0});}

function validateTrapState(spec,state){
 const fields=["phase","until","tick","cycle"];
 if(!spec||!FAMILIES.includes(spec.timing)||spec.family!==spec.timing.id||!state||Object.keys(state).length!==fields.length||fields.some(k=>!Object.hasOwn(state,k))||!["ready","warning","active","cooldown","disarmed"].includes(state.phase)||!Number.isSafeInteger(state.tick)||state.tick< -1||!Number.isSafeInteger(state.until)||state.until<0||!Number.isSafeInteger(state.cycle)||state.cycle<0||state.cycle>=Number.MAX_SAFE_INTEGER)throw Error("invalid trap state");
 const {phase,until,tick,cycle}=state;
 if(["ready","disarmed"].includes(phase)?until!==0:cycle<1||tick<0||until<=tick||until-tick>spec.timing[phase])throw Error("trap clock");
 if(tick===-1&&(phase!=="ready"||cycle!==0))throw Error("trap initial state");
 return Object.freeze({...state});
}
// Caller supplies the existing authenticated source identity; this detached
// envelope is not an authorization to apply damage or a new save store.
function checkpointBinding(spec,identity){
 const keys=["seed","profile","sourceVersion","dungeonId","layoutVersion","layoutDigest"],token=v=>typeof v==="string"&&v.length>0&&v.length<=160&&/^[a-zA-Z0-9:_./-]+$/.test(v);
 if(!identity||Object.keys(identity).length!==keys.length||keys.some(k=>!Object.hasOwn(identity,k))||!Number.isInteger(identity.seed)||identity.seed!==(identity.seed|0)||!Number.isSafeInteger(identity.layoutVersion)||identity.layoutVersion<1||!keys.filter(k=>!["seed","layoutVersion"].includes(k)).every(k=>token(identity[k]))||!spec||!token(spec.id)||!token(spec.roomId)||!["x","z"].includes(spec.axis)||!Array.isArray(spec.trigger)||!Array.isArray(spec.path)||spec.path.length>128||spec.trigger.length>15)throw Error("trap checkpoint binding");
 return JSON.stringify([keys.map(k=>identity[k]),spec.id,spec.roomId,spec.family,spec.axis,spec.trigger,spec.path,spec.timing]);
}
export function encodeTrapCheckpoint(spec,identity,state){
 const bytes=JSON.stringify({binding:checkpointBinding(spec,identity),state:validateTrapState(spec,state)});
 if(bytes.length>16384)throw Error("trap checkpoint bytes");return bytes;
}
export function restoreTrap(spec,identity,bytes){
 if(typeof bytes!=="string"||bytes.length>16384)throw Error("trap checkpoint bytes");
 const raw=JSON.parse(bytes);if(!raw||Object.keys(raw).length!==2||raw.binding!==checkpointBinding(spec,identity))throw Error("trap checkpoint binding");
 return validateTrapState(spec,raw.state);
}
export function advanceTrap(spec,state,{tick,body,readCell,disarmed=false}={}){
 validateTrapState(spec,state);
 if(!Number.isSafeInteger(tick)||tick<=state.tick||tick<0||tick>Number.MAX_SAFE_INTEGER-1000||typeof readCell!=="function"||typeof disarmed!=="boolean")throw Error("invalid trap observation");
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
 if(phase==="ready"&&contacts){if(cycle>=Number.MAX_SAFE_INTEGER-1)throw Error("trap cycle exhausted");phase="warning";until=tick+spec.timing.warning;cycle++;cues.push("warning");}
 const exposure=[];
 if(phase==="active"&&body!==null){
  // Only known clear cells qualify. Dart/blade paths stop at first obstruction.
  // Player-created shielding and bridging are legitimate counterplay.
  const rayBlocked=new Set(),elapsed=spec.timing.active-(until-tick);
  const crushing=spec.family==="crushing-ceiling",rolling=spec.family==="rolling-stone";
  const lead=crushing?Math.max(1,4-Math.floor(elapsed/8)):rolling?Math.min(6,Math.floor(elapsed/6)):null;
  if(spec.family==="toxic-mist"){
   // Bounded flood from a single vent, travels through known air only, no spread outside authored field.
   const allowed=new Map(spec.path.map(p=>[p.join(","),p])),source=spec.path.find(p=>p[1]===spec.trigger[0][1]+1&&p[0]===spec.path[0][0]+(spec.axis==="z"?2:0)&&p[2]===spec.path[0][2]+(spec.axis==="x"?2:0));
   const queue=source&&readCell(...source)===0?[[source,0]]:[],seen=new Set(queue.map(([p])=>p.join(","))),radius=Math.floor(elapsed/4);
   for(let i=0;i<queue.length;i++){const [p,d]=queue[i];if(intersects(p))exposure.push(p);if(d>=radius)continue;for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const k=[p[0]+dx,p[1]+dy,p[2]+dz].join(","),q=allowed.get(k);if(q&&!seen.has(k)&&readCell(...q)===0){seen.add(k);queue.push([q,d+1]);}}}
  }else if(spec.family==="spectral-projectiles"){
   const axis=spec.axis==="x"?0:2,cross=axis===0?2:0,origin=spec.path[0][axis],blocked=new Set();
   for(const p of spec.path){const lane=p[cross],offset=(lane-spec.path[0][cross])*4,travel=elapsed-offset;if(readCell(...p)!==0){blocked.add(lane);continue;}if(!blocked.has(lane)&&travel>=0&&Math.floor(travel/5)===p[axis]-origin&&intersects(p))exposure.push(p);}
  }else if(spec.family==="cursed-tiles"||spec.family==="magical-pulse"){
   const origin=spec.path[0],cx=origin[0]+2,cz=origin[2]+2;
   for(const p of spec.path){const dx=p[0]-cx,dz=p[2]-cz,active=spec.family==="cursed-tiles"?((dx+dz+Math.floor(elapsed/8))&1)===1:Math.max(Math.abs(dx),Math.abs(dz))===Math.min(2,Math.floor(elapsed/8));
    if(active&&readCell(...p)===0&&intersects(p))exposure.push(p);
   }
  }else if(["crushing-wall","electric-arc","freezing-vent"].includes(spec.family)){
   const axis=spec.axis==="x"?0:2,cross=axis===0?2:0,origin=spec.path[0][axis],blocked=new Set();
   for(const p of spec.path){const distance=p[axis]-origin,lane=`${p[cross]},${p[1]}`;if(readCell(...p)!==0){blocked.add(lane);continue;}if(blocked.has(lane))continue;
    const live=spec.family==="crushing-wall"?distance===Math.min(6,Math.floor(elapsed/6)):spec.family==="electric-arc"?elapsed%12<4:distance<=Math.floor(elapsed/6);
    if(live&&intersects(p))exposure.push(p);
   }
  }else for(const p of spec.path){const id=readCell(...p);const flame=spec.family==="flame-vent",rubble=spec.family==="falling-rubble";const lane=crushing||flame||rubble?`${p[0]},${p[2]}`:(rolling||spec.family==="swinging-blade")?p[1]:0;
   if(id!==0){if(spec.family!=="spike-floor")rayBlocked.add(lane);continue;}
   if(rayBlocked.has(lane))continue;
   if(flame&&elapsed%12>=6)continue;
   if(rubble){const axis=spec.axis==="x"?0:2,offset=(p[axis]-spec.path[0][axis])*4,fall=elapsed-offset;if(fall<0||fall>=24||p[1]!==spec.trigger[0][1]+Math.max(0,4-Math.floor(fall/4)))continue;}
   if(crushing&&p[1]!==spec.trigger[0][1]+lead-1)continue;
   if(rolling&&Math.abs(p[spec.axis==="x"?0:2]-spec.path[0][spec.axis==="x"?0:2])!==lead)continue;
   if(intersects(p))exposure.push(p);
  }
 }
 return Object.freeze({state:Object.freeze({phase,until,tick,cycle}),cues:Object.freeze(cues),exposure:Object.freeze(exposure)});
}
