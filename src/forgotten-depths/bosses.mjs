// FD11 detached arena content and owner-observed phase orchestration. No attack, actor, health, clock, reward or save authority.
import {validateDungeonState} from './state.mjs';
import {compileEncounters} from './encounters.mjs';
export const FD_BOSSES=Object.freeze([["hollow-sovereign","Hollow Sovereign",0.8,3.4,[["royal-cleave","cross",50,64],["sovereign-ring","ring",45,56],["last-command","checker",36,46]],[[4,1,4,7,3,5],[-7,1,-7,-5,6,-6],[7,1,6,7,5,7]]],["bone-architect","Bone Architect",0.9,3.6,[["bone-rows","stripe",55,60],["ossuary-collapse","corners",45,55],["rib-cage","ring",40,44]],[[4,1,-7,4,7,-4],[7,1,-7,7,5,-4],[4,7,-7,6,7,-7],[-7,1,4,-5,2,6]]],["iron-colossus","Iron Colossus",1.1,4.2,[["forge-piston","line",60,70],["iron-quake","cross",50,60],["overheat","stripe",35,50]],[[4,1,4,8,2,6],[7,3,4,8,6,5],[-8,1,-7,-7,8,-4]]],["forbidden-archivist","Forbidden Archivist",0.65,2.9,[["sealed-page","checker",48,60],["glyph-lattice","cross",40,50],["forbidden-index","corners",32,42]],[[4,1,-8,8,5,-8],[4,1,-7,4,5,-4],[-8,1,4,-6,3,7],[-8,4,7,-8,7,7]]],["drowned-monarch","Drowned Monarch",0.85,3.5,[["tidal-lane","line",55,65],["undertow","ring",48,55],["royal-deluge","stripe",38,48]],[[4,1,4,8,1,8],[5,2,5,8,2,7],[7,3,6,8,4,7],[-8,1,-7,-6,5,-6]]],["shattered-oracle","Shattered Oracle",0.72,3.1,[["fracture-field","corners",52,60],["prophetic-grid","checker",42,50],["shattered-ray","line",34,44]],[[4,1,-8,5,7,-7],[7,1,-6,8,4,-4],[-8,1,4,-8,8,6],[-7,2,6,-5,3,6]]]].map(([id,name,radius,height,moves,boxes])=>Object.freeze({id,name,radius,height,moves:Object.freeze(moves.map(([name,pattern,warning,recovery])=>Object.freeze({name,pattern,warning,recovery}))),boxes:Object.freeze(boxes.map(b=>Object.freeze(b)))})));
export function bossArchetype(dungeonId){let hash=2166136261;for(const c of dungeonId+"/boss-v1")hash=Math.imul(hash^c.charCodeAt(0),16777619);return FD_BOSSES[(hash>>>0)%FD_BOSSES.length];}

function insideBossRoom(plan,p){const q=plan.room.inner;return p[0]>=q.x0&&p[0]<q.x1+1&&p[1]>=q.y0&&p[1]<q.y1+1&&p[2]>=q.z0&&p[2]<q.z1+1;}

export function bossArena(graph,base,furnished,binding){
 if(graph.dungeonId!==base.dungeonId||graph.digest!==base.layoutDigest||binding?.identity?.dungeonId!==graph.dungeonId||binding.identity.layoutDigest!==graph.digest)throw Error("boss identity");
 const q=base.rooms.find(r=>r.id===graph.boss),type=bossArchetype(graph.dungeonId),v=furnished.view(),id=`encounter:${q.id}`,actorId=`${graph.dungeonId}/${graph.digest}/${id}:boss`;
 if(q.role!=="boss"||!binding.catalog.defeatedBosses.has(id))throw Error("boss catalog");
 const center=Object.freeze([q.x+.5,q.y+1,q.z+.5]),body=Object.freeze([center[0]-type.radius,center[1],center[2]-type.radius,center[0]+type.radius,center[1]+type.height,center[2]+type.radius]),air=[],support=[];
 for(let x=Math.floor(body[0]);x<Math.ceil(body[3]);x++)for(let z=Math.floor(body[2]);z<Math.ceil(body[5]);z++){support.push(Object.freeze([x,q.y,z]));for(let y=q.y+1;y<Math.ceil(body[4]);y++)air.push(Object.freeze([x,y,z]));}
 if(air.some(p=>v.cell(...p)!==2)||support.some(p=>v.cell(...p)!==1))throw Error("boss footprint");
 const patterns=type.moves.map((move,phase)=>{
  const cells=[],safe=[];for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){
   const hit=move.pattern==="cross"?(x===0||z===0):move.pattern==="ring"?Math.max(Math.abs(x),Math.abs(z))===2:move.pattern==="checker"?(x+z+phase)%2===0:move.pattern==="stripe"?Math.abs(x)===1:move.pattern==="corners"?Math.abs(x)>=2&&Math.abs(z)>=2:Math.abs(z)<=1;
   const p=Object.freeze([q.x+x,q.y+1,q.z+z]);if(v.cell(...p)!==2||v.cell(p[0],p[1]+1,p[2])!==2||v.cell(p[0],p[1]-1,p[2])!==1)throw Error("arena socket");
   (hit?cells:safe).push(p);
  }
  if(!cells.length||!safe.length)throw Error("unsafe pattern");
  return Object.freeze({...move,cells:Object.freeze(cells),safe:Object.freeze(safe)});
 });
 const plan=Object.freeze({id,actorId,dungeonId:graph.dungeonId,layoutDigest:graph.digest,profile:binding.identity.profile,sourceVersion:binding.identity.sourceVersion,roomId:q.id,type,center,body,air:Object.freeze(air),support:Object.freeze(support),patterns:Object.freeze(patterns),room:q});
 // Read-only activation eligibility; shared owner still admits and allocates.
 function admission(state,o,read,revision){
  const none=reason=>Object.freeze({reason,request:null});
  const s=validateDungeonState(state,binding.identity,binding.catalog);
  if(s.defeatedBosses.includes(id))return none("defeated");
  if(!s.discovered.includes(q.id)||!o||o.dungeonId!==plan.dungeonId||o.layoutDigest!==plan.layoutDigest||o.profile!==plan.profile||o.sourceVersion!==plan.sourceVersion||!Array.isArray(o.player)||o.player.length!==3||!o.player.every(Number.isFinite)||!insideBossRoom(plan,o.player))return none("unreachable");
  const opened=new Set(s.openDoors),reach=new Set([graph.entrance]);for(const here of reach)for(const e of graph.edges){if(e.a!==here&&e.b!==here)continue;if(["stair","hidden"].includes(e.kind)&&!opened.has(e.id))continue;reach.add(e.a===here?e.b:e.a);}
  if(!reach.has(q.id))return none("unreachable");
  if(!Number.isInteger(o.live)||!Number.isInteger(o.awake)||o.live<0||o.live>=32||o.awake<0||o.awake>=8||o.awake>o.live||!Array.isArray(o.existingIds)||o.existingIds.length!==o.live||new Set(o.existingIds).size!==o.live||o.existingIds.some(x=>typeof x!=="string")||o.existingIds.includes(actorId)||!Array.isArray(o.occupied)||o.occupied.length!==o.live||o.occupied.some(a=>!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite)||a.slice(0,3).some((n,i)=>n>=a[i+3])))return none("owner-budget-or-identity");
  if(typeof o.revision!=="string"||!o.revision||revision()!==o.revision)return none("stale");
  if(Math.hypot(o.player[0]-center[0],o.player[2]-center[2])<4||o.occupied.some(a=>body.slice(0,3).every((n,i)=>n<a[i+3]&&body[i+3]>a[i]))||air.some(p=>read(...p)!==0)||support.some(p=>![3,8].includes(read(...p))))return none("obstructed");
  return revision()===o.revision?Object.freeze({reason:"owner-review",request:Object.freeze({id:actorId,encounterId:id,archetype:type.id,body,center,revision:o.revision})}):none("stale");
 }
 return Object.freeze({plan,admission});
}

export function bossPath(type,q,target){
 const [x,y,z]=target,dx=x-q.x,dz=z-q.z,path=[];
 // Different physical propagation paths: radial axes, ceiling drop, floor piston,
 // archive beams, dry surge lanes, diagonal oracle rays. Target is always included.
 const add=(a,b,c)=>path.push([a,b,c]);
 if(type==="hollow-sovereign"){for(let a=q.x;a!==x;a+=Math.sign(dx))add(a,y,z);}
 else if(type==="bone-architect"){for(let b=y+4;b>y;b--)add(x,b,z);}
 else if(type==="iron-colossus"){for(let a=q.x-4;a<x;a++)add(a,y,z);}
 else if(type==="forbidden-archivist"){for(let b=q.z-4;b<z;b++)add(x,y+1,b);}
 else if(type==="drowned-monarch"){for(let b=q.z+4;b>z;b--)add(x,y,b);}
 else{let a=q.x,b=q.z;while(a!==x||b!==z){add(a,y+1,b);a+=Math.sign(x-a);b+=Math.sign(z-b);}}
 return path;
}
export function environmentalCells(plan,move,read){
 const cells=[];for(const p of move.cells){
  const lower=read(...p),upper=read(p[0],p[1]+1,p[2]);
  if(![0,3,4,5,6,8].includes(lower)||![0,3,4,5,6,8].includes(upper))return null;
  let shield=false;for(const a of bossPath(plan.type.id,plan.room,p)){const id=read(...a);if(![0,3,4,5,6,8].includes(id))return null;if(id!==0)shield=true;}
  if(!shield&&lower===0){cells.push(p);if(upper===0)cells.push(Object.freeze([p[0],p[1]+1,p[2]]));}
 }return cells;
}
export function initialBossProgress(plan){return Object.freeze({actorId:plan.actorId,phase:0,mode:"ready",until:0,tick:-1,serial:0});}

function validateBossProgress(plan,progress){
 const fields=["actorId","phase","mode","until","tick","serial"];
 if(!plan||!progress||Object.keys(progress).length!==fields.length||fields.some(k=>!Object.hasOwn(progress,k))||progress.actorId!==plan.actorId||!Number.isInteger(progress.phase)||progress.phase<0||progress.phase>2||!["ready","warning","recovery","defeated"].includes(progress.mode)||!Number.isSafeInteger(progress.tick)||progress.tick< -1||!Number.isSafeInteger(progress.until)||progress.until<0||!Number.isSafeInteger(progress.serial)||progress.serial<0||progress.serial>=Number.MAX_SAFE_INTEGER)throw Error("invalid boss progress");
 const {phase,mode,until,tick,serial}=progress,move=plan.patterns[phase];
 if(["ready","defeated"].includes(mode)?until!==0:serial<1||tick<0||until<=tick||until-tick>(mode==="warning"?move.warning:move.recovery))throw Error("boss progress clock");
 if(tick===-1&&(phase!==0||mode!=="ready"||serial!==0)||mode==="defeated"&&(phase!==2||tick<0))throw Error("boss progress phase");
 return Object.freeze({...progress});
}
const bossBinding=plan=>JSON.stringify([plan.dungeonId,plan.layoutDigest,plan.profile,plan.sourceVersion,plan.actorId,plan.type.id,plan.patterns.map(p=>[p.name,p.warning,p.recovery,p.cells,p.safe])]);
export function encodeBossCheckpoint(plan,progress){
 const bytes=JSON.stringify({binding:bossBinding(plan),progress:validateBossProgress(plan,progress)});
 if(bytes.length>32768)throw Error("boss checkpoint size");return bytes;
}
export function restoreBoss(plan,bytes,receipt,verifyReceipt){
 if(typeof bytes!=="string"||bytes.length>32768)throw Error("boss checkpoint size");
 const raw=JSON.parse(bytes);if(!raw||Object.keys(raw).length!==2||raw.binding!==bossBinding(plan))throw Error("boss checkpoint binding");
 const p=validateBossProgress(plan,raw.progress);
 // A detached terminal snapshot is not proof of defeat.
 if(p.mode==="defeated"&&(!receipt||receipt.actorId!==plan.actorId||receipt.encounterId!==plan.id||receipt.tick!==p.tick||typeof receipt.receiptId!=="string"||!receipt.receiptId||typeof verifyReceipt!=="function"||verifyReceipt(receipt,plan)!==true))throw Error("unverified boss defeat");
 return p;
}
export function advanceBoss(plan,progress,obs,read,revision){
 const none=reason=>Object.freeze({progress,reason,cue:null,intent:null});
 validateBossProgress(plan,progress);
 if(typeof read!=="function"||typeof revision!=="function")throw Error("invalid boss observation");
 if(!obs||obs.actorId!==plan.actorId||obs.dungeonId!==plan.dungeonId||obs.layoutDigest!==plan.layoutDigest||obs.profile!==plan.profile||obs.sourceVersion!==plan.sourceVersion||!Number.isSafeInteger(obs.tick)||obs.tick<=progress.tick||obs.tick<0||obs.tick>Number.MAX_SAFE_INTEGER-1000||!Number.isFinite(obs.healthFraction)||obs.healthFraction<0||obs.healthFraction>1||typeof obs.revision!=="string"||!obs.revision||revision()!==obs.revision)return none("stale-or-invalid");
 if(progress.mode==="defeated")return none("already-defeated");
 let phase=Math.max(progress.phase,obs.healthFraction<=.33?2:obs.healthFraction<=.66?1:0),mode=progress.mode,until=progress.until,serial=progress.serial,cue=null,intent=null,reason="idle";
 const output=()=>revision()!==obs.revision?none("stale-source"):Object.freeze({progress:Object.freeze({actorId:plan.actorId,phase,mode,until,tick:obs.tick,serial}),reason,cue,intent});
 if(obs.healthFraction===0){
  // This is an observed, owner-committed defeat, not a damage calculation or reward grant.
  if(obs.defeat?.actorId!==plan.actorId||obs.defeat?.encounterId!==plan.id||obs.defeat?.tick!==obs.tick||typeof obs.defeat?.receiptId!=="string"||!obs.defeat.receiptId)return none("defeat-unconfirmed");
  mode="defeated";until=0;reason="owner-defeat-observed";return output();
 }
 if(!Array.isArray(obs.player)||obs.player.length!==3||!obs.player.every(Number.isFinite)||!insideBossRoom(plan,obs.player)){
  // Leaving the arena cancels a telegraph, not an already consumed attack's recovery.
  if(mode==="recovery"&&obs.tick<until){phase=progress.phase;reason="suspended-recovery";return output();}
  mode="ready";until=0;reason="suspended";return output();
 }
 if(phase!==progress.phase){mode="ready";until=0;} // fresh warning on phase changes
 const move=plan.patterns[phase],token=()=>`${plan.actorId}:${serial}`;
 if(mode==="warning"&&obs.tick>=until){
  // Missed activation ticks never replay an attack. Known constructed blocks block individual vertical cells.
  if(obs.tick===until){
   const resolved=environmentalCells(plan,move,read),unknown=resolved===null,cells=resolved??[];
   if(!unknown&&cells.length){intent=Object.freeze({id:token(),encounterId:plan.id,actorId:plan.actorId,phase,ability:move.name,cells:Object.freeze(cells),revision:obs.revision,tick:obs.tick});reason="owner-hazard-review";}else reason=unknown?"unknown-source":"shielded";
  }else reason="missed-window";
  mode="recovery";until=obs.tick+move.recovery;return output();
 }
 if(mode==="recovery"&&obs.tick>=until){mode="ready";until=0;}
 if(mode==="ready"){if(serial>=Number.MAX_SAFE_INTEGER-1)throw Error("boss serial exhausted");serial++;mode="warning";until=obs.tick+move.warning;cue=Object.freeze({id:token(),phase,ability:move.name,cells:move.cells,activateTick:until});reason="telegraph";}
 return output();
}

// Reflect only committed outcomes from the existing combat/actor owner.
// This is not a health calculation, XP grant, or a persistent store.
export function compileDefeatProgression(graph,base,furnished,binding){
 const identity=Object.freeze({...binding.identity}),boss=bossArena(graph,base,furnished,binding).plan;
 const rows=[{id:boss.id,roomId:boss.roomId,kind:"boss",actorIds:[boss.actorId]},...compileEncounters(graph,base,furnished,binding).rows.filter(e=>e.kind==="miniboss").map(e=>({id:e.id,roomId:e.roomId,kind:e.kind,actorIds:e.members.map(m=>`${graph.dungeonId}/${graph.digest}/${m.id}`)}))].map(e=>Object.freeze({...e,actorIds:Object.freeze(e.actorIds)}));
 const byId=new Map(rows.map(e=>[e.id,e])),scope=Object.freeze([identity.seed,identity.profile,identity.sourceVersion,identity.dungeonId,identity.layoutVersion,identity.layoutDigest]),adj=new Map(graph.rooms.map(q=>[q.id,[]]));
 for(const e of graph.edges){adj.get(e.a).push([e.b,e]);adj.get(e.b).push([e.a,e]);}
 const operationId=e=>JSON.stringify([...scope,"defeat",e.id]);
 const state=raw=>validateDungeonState(raw,identity,binding.catalog);
 function eligible(s,e){const open=new Set(s.openDoors),reach=new Set([graph.entrance]);for(const id of reach)for(const [next,edge] of adj.get(id))if(!["stair","hidden"].includes(edge.kind)||open.has(edge.id))reach.add(next);return s.discovered.includes(e.roomId)&&reach.has(e.roomId);}
 function valid(e,rec,verify){return !!rec&&rec.operationId===operationId(e)&&rec.encounterId===e.id&&rec.status==="committed"&&rec.outcome==="defeated"&&Array.isArray(rec.actorIds)&&rec.actorIds.length===e.actorIds.length&&e.actorIds.every((id,i)=>rec.actorIds[i]===id)&&Number.isSafeInteger(rec.tick)&&rec.tick>=0&&typeof rec.receiptId==="string"&&rec.receiptId.length>0&&rec.receiptId.length<=160&&typeof verify==="function"&&verify(rec,identity)===true;}
 function reflect(raw,id,rec,verify){
  const s=state(raw),e=byId.get(id),none=reason=>Object.freeze({state:s,changed:false,reason});
  if(!e||s.defeatedBosses.includes(id)||!eligible(s,e))return none("progression-locked");
  if(!valid(e,rec,verify))return none("unverified-defeat");
  return Object.freeze({state:state({...s,defeatedBosses:[...s.defeatedBosses,id]}),changed:true,reason:"reflected"});
 }
 function restore(raw,lookup,verify){const s=state(raw);if(typeof lookup!=="function"||typeof verify!=="function")throw Error("missing defeat recovery authority");
  for(const id of s.defeatedBosses){const e=byId.get(id);if(!e||!eligible(s,e)||!valid(e,lookup(operationId(e)),verify))throw Error("unverified restored defeat");}
  return s;
 }
 return Object.freeze({rows:Object.freeze(rows),scope,reflect,restore,operationId:id=>{const e=byId.get(id);if(!e)throw Error("unknown defeat");return operationId(e);}});
}
