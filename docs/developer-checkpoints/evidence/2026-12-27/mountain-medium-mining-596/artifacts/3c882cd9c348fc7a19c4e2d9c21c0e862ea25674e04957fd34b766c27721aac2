import {trapCatalog,advanceTrap} from './traps.mjs';
import {FD_SPECIES,footprint} from './encounters.mjs';
import {advanceDeception} from './deceptions.mjs';
import {WATER_CANDIDATE_ID,waterCell,parseWaterCell} from '../block-packs/pack-2/water.mjs';
// FD8 remaining original mechanisms. Plate replaces the trigger of its existing spike scheduler. Flood and statue are owner proposals; no live water simulation, actor, damage or storage authority.
export function pressurePlateCatalog(base,furnished,binding){
 if(binding?.identity?.dungeonId!==base.dungeonId||binding.identity.layoutDigest!==base.layoutDigest)throw Error("plate identity");
 const v=furnished.view(),out=[];
 for(const trap of trapCatalog(base,furnished)){if(trap.family!=="spike-floor")continue;const q=base.rooms.find(q=>q.id===trap.roomId),plate=[[-3,3],[-3,-3],[3,-3],[3,3]].map(([x,z])=>[q.x+x,q.y+1,q.z+z]).find(a=>v.cell(...a)===2&&v.cell(a[0],a[1]+1,a[2])===2&&v.cell(a[0],a[1]-1,a[2])===1&&!trap.path.some(p=>p.every((n,i)=>n===a[i])));if(!plate)continue;Object.freeze(plate);
 out.push(Object.freeze({id:"pressure-plate:"+q.id,identity:binding.identity,roomId:q.id,plate,linkedTrap:Object.freeze({...trap,trigger:Object.freeze([plate])})}));}
 return Object.freeze(out);
}

export function advancePressurePlate(s,state,event,read,revision,verify){
 if(!s||!state||!event||Object.keys(s.identity).some(k=>event[k]!==s.identity[k])||event.id!==s.id||typeof event.revision!=="string"||!event.revision||typeof read!=="function"||typeof revision!=="function"||revision()!==event.revision||typeof verify!=="function"||verify(event,s.identity)!==true||!Number.isSafeInteger(event.tick)||event.tick<=state.tick||event.tick<0||event.tick>Number.MAX_SAFE_INTEGER-1000||typeof event.disarmed!=="boolean"||event.body!==null&&(!Array.isArray(event.body)||event.body.length!==6||!event.body.every(Number.isFinite)||event.body.slice(0,3).some((n,i)=>n>=event.body[i+3])))return null;
 const p=s.plate,usable=read(...p)===0&&read(p[0],p[1]+1,p[2])===0&&[3,4,5,6,8].includes(read(p[0],p[1]-1,p[2]));
 const linked=usable?s.linkedTrap:{...s.linkedTrap,trigger:[]};
 const result=advanceTrap(linked,state,{tick:event.tick,body:event.body,readCell:read,disarmed:event.disarmed});
 if(revision()!==event.revision)return null;
 return Object.freeze({...result,platePressed:usable&&event.body!==null&&event.body[1]<p[1]+.18&&p.every((n,i)=>event.body[i]<n+1&&event.body[i+3]>n)});
}

export function floodCatalog(base,furnished,binding){
 if(binding?.identity?.dungeonId!==base.dungeonId||binding.identity.layoutDigest!==base.layoutDigest)throw Error("flood identity");
 const v=furnished.view(),out=[];
 for(const p of furnished.pits){
 const cells=[],rim=new Map(),depth=["drowned-kingdom","sunken-treasury"].includes(furnished.theme.id)?3:2;
 for(let u=4;u<=7;u++)for(let z=4;z<=7;z++)for(let y=1;y<=depth;y++){const a=[p.x+u,p.y+y,p.z+z];if(v.cell(...a)===2)cells.push(Object.freeze(a));}
 const allowed=new Set(cells.map(a=>a.join(",")));let valid=cells.length>=16;
 for(const [x,y,z] of cells)for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,-1,0]]){const a=[x+dx,y+dy,z+dz],key=a.join(",");if(!allowed.has(key)){if(v.cell(...a)!==1){valid=false;break;}rim.set(key,Object.freeze(a));}}
 if(!valid)continue;
 const trigger=Object.freeze([p.x+1,p.y+1,p.z+2]);if(v.cell(...trigger)!==2||v.cell(trigger[0],trigger[1]+1,trigger[2])!==2||v.cell(trigger[0],trigger[1]-1,trigger[2])!==1)continue;
 // Separate the deeper, unreleased footprint from prior detached checkpoint identities.
 const escape=Object.freeze({approach:Object.freeze([p.x+4.5,p.y+1,p.z+5.5]),stair:Object.freeze([p.x+4.5,p.y+2,p.z+7.5]),exit:Object.freeze([p.x+8.5,p.y+4,p.z+7.5]),wetControl:"descend-while-moving"});
 const stations=[escape.approach,...[4,5,6,7,8].map(u=>[p.x+u+.5,p.y+Math.min(4,u-2),p.z+7.5])];
 if(stations.some(a=>{const [x,y,z]=a.map(Math.floor);return v.cell(x,y-1,z)!==1||v.cell(x,y,z)!==2||v.cell(x,y+1,z)!==2;}))continue;
 out.push(Object.freeze({id:"flood:"+p.roomId+(depth===3?":deep-v1":""),identity:binding.identity,roomId:p.roomId,trigger,cells:Object.freeze(cells),rim:Object.freeze([...rim.values()]),warning:60,hold:180,depth,escape,swimStart:Object.freeze([p.x+5.5,p.y+1,p.z+5.5])}));}
 return Object.freeze(out);
}

export function initialFlood(s){return Object.freeze({id:s.id,phase:"ready",tick:-1,until:0,serial:0,pending:null});}

// Owner-persisted checkpoint payload only. No new world save field or storage writer.
function floodTransaction(s,serial,kind){return JSON.stringify([s.identity,s.id,serial,kind]);}
function validateFloodState(s,state){
 const fields=["id","phase","tick","until","serial","pending"];
 if(!s||!state||typeof state!=="object"||Array.isArray(state)||Object.keys(state).length!==fields.length||fields.some(k=>!Object.hasOwn(state,k))||state.id!==s.id||!["ready","warning","pending-fill","wet","pending-drain","spent"].includes(state.phase)||!Number.isSafeInteger(state.tick)||state.tick< -1||!Number.isSafeInteger(state.until)||state.until<0||!Number.isSafeInteger(state.serial)||state.serial<0||state.serial>=Number.MAX_SAFE_INTEGER)throw Error("flood state");
 const {phase,tick,until,serial,pending}=state;
 if(tick===-1&&(phase!=="ready"||serial!==0)||phase!=="ready"&&(tick<0||serial===0)||phase==="warning"&&until<=tick||!["warning","wet"].includes(phase)&&until!==0)throw Error("flood phase");
 const kind=phase==="pending-fill"?"fill":phase==="pending-drain"?"drain":null;
 if(pending!==(kind?floodTransaction(s,serial,kind):null))throw Error("flood transaction identity");
 return Object.freeze({...state});
}
export function encodeFloodCheckpoint(s,state){
 const payload=JSON.stringify({identity:s.identity,state:validateFloodState(s,state)});
 if(payload.length>4096)throw Error("flood checkpoint bytes");
 return payload;
}
export function restoreFlood(s,bytes){
 if(typeof bytes!=="string"||bytes.length>4096)throw Error("flood checkpoint bytes");
 const envelope=JSON.parse(bytes),identity=envelope?.identity;
 if(!envelope||Object.keys(envelope).length!==2||!Object.hasOwn(envelope,"state")||!identity||typeof identity!=="object"||Array.isArray(identity)||Object.keys(identity).length!==Object.keys(s.identity).length||Object.keys(s.identity).some(k=>!Object.hasOwn(identity,k)||identity[k]!==s.identity[k]))throw Error("flood checkpoint identity");
 return validateFloodState(s,envelope.state);
}

export function advanceFlood(s,state,event,read,ownership,waterAt,revision,verify,verifyReceipt){
 const no=reason=>Object.freeze({state,reason,cue:null,intent:null});
 validateFloodState(s,state);
 if(!event||event.id!==s.id||Object.keys(s.identity).some(k=>event[k]!==s.identity[k])||!Number.isSafeInteger(event.tick)||event.tick<=state.tick||event.tick<0||event.tick>Number.MAX_SAFE_INTEGER-1000||typeof event.revision!=="string"||!event.revision||typeof read!=="function"||typeof ownership!=="function"||typeof waterAt!=="function"||typeof revision!=="function"||revision()!==event.revision||typeof verify!=="function"||verify(event,s.identity)!==true)return no("unverified");
 let {phase,until,serial,pending}=state,cue=null,intent=null,reason="idle";
 const out=()=>revision()!==event.revision?no("stale"):Object.freeze({state:Object.freeze({id:s.id,phase,until,serial,pending,tick:event.tick}),reason,cue,intent});
 const vacant=p=>read(...p)===0&&ownership(...p)==="unmodified-air"&&waterAt(...p)==null;
 const ownWater=p=>{if(read(...p)!==WATER_CANDIDATE_ID||ownership(...p)!=="generated-flood")return false;try{const w=parseWaterCell(waterAt(...p));return w.level===0&&w.source&&w.flow==="still";}catch{return false;}};
 const sealed=()=>s.rim.every(p=>[3,4,5,6,8].includes(read(...p)));
 if(phase==="spent")return no("spent");
 if(phase==="pending-fill"||phase==="pending-drain"){
 const rec=event.receipt;if(!pending||rec?.id!==pending||!["committed","rejected"].includes(rec.status)||typeof verifyReceipt!=="function"||verifyReceipt(rec,s.identity)!==true)return no("await-owner");
 const expectWet=(phase==="pending-fill")===(rec.status==="committed");
 if(!(expectWet?s.cells.every(ownWater):s.cells.every(vacant)))return no("terrain-not-settled");
 phase=rec.status==="committed"?(phase==="pending-fill"?"wet":"spent"):(phase==="pending-fill"?"ready":"wet");until=phase==="wet"&&rec.status==="committed"?event.tick+s.hold:0;pending=null;reason=rec.status;return out();
 }
 if(phase==="wet"){
 if(event.tick<until&&sealed())return out();if(!s.cells.every(ownWater))return no("water-altered");
 if(serial>=Number.MAX_SAFE_INTEGER-1)return no("serial-exhausted");
 serial++;pending=floodTransaction(s,serial,"drain");phase="pending-drain";until=0;intent=Object.freeze({id:pending,kind:"drain-generated-water",remove:s.cells,revision:event.revision,tick:event.tick,requiresAtomicTerrain:true});reason="owner-review";return out();}
 if(!sealed()||!s.cells.every(vacant)){phase="ready";until=0;reason="breached-or-altered";return out();}
 if(phase==="ready"){
 const b=event.body,p=s.trigger;if(!Array.isArray(b)||b.length!==3||!b.every(Number.isFinite)||Math.abs(b[1]-p[1])>.08||Math.abs(b[0]-p[0]-.5)>.49||Math.abs(b[2]-p[2]-.5)>.49||read(...p)!==0||read(p[0],p[1]+1,p[2])!==0||![3,4,5,6,8].includes(read(p[0],p[1]-1,p[2])))return no("no-contact");
 if(serial>=Number.MAX_SAFE_INTEGER-1)return no("serial-exhausted");
 serial++;phase="warning";until=event.tick+s.warning;cue=Object.freeze({kind:"flood-rumble",cells:s.cells,escape:s.escape??null,activateTick:until});reason="warning";return out();}
 if(event.tick<until)return out();if(event.tick!==until){phase="ready";until=0;reason="missed-window";return out();}
 pending=floodTransaction(s,serial,"fill");phase="pending-fill";until=0;intent=Object.freeze({id:pending,kind:"fill-contained-basin",place:Object.freeze(s.cells.map(cell=>Object.freeze({cell,state:waterCell()}))),revision:event.revision,tick:event.tick,requiresAtomicTerrain:true});reason="owner-review";return out();
}

export function statueCatalog(base,furnished,binding){
 if(binding?.identity?.dungeonId!==base.dungeonId||binding.identity.layoutDigest!==base.layoutDigest)throw Error("statue identity");
 const v=furnished.view(),out=[],species=FD_SPECIES.find(c=>c.id==="fd-species:hollow-sentinel");
 for(const q of base.rooms){if(q.role!=="trap")continue;let n=2166136261;for(const c of base.dungeonId+"/"+q.id+"/statue-v1")n=Math.imul(n^c.charCodeAt(0),16777619);if((n>>>8)%3!==0)continue;
 const socket=footprint([q.x+2.5,q.y+1,q.z-2.5],species),approach=Object.freeze([q.x+2,q.y+1,q.z+1]);if(socket.air.some(a=>v.cell(...a)!==2)||socket.support.some(a=>v.cell(...a)!==1)||v.cell(...approach)!==2||v.cell(approach[0],approach[1]+1,approach[2])!==2)continue;
 out.push(Object.freeze({id:"animated-statue:"+q.id,kind:"animated-statue",identity:binding.identity,roomId:q.id,socket,approach,speciesId:species.id,warning:54,appearance:"existing-sentinel-static-pose"}));}
 return Object.freeze(out);
}

export function advanceStatue(s,state,event,read,ownership,revision,verify,verifyReceipt){
 const result=advanceDeception(s,state,event,read,ownership,revision,verify,verifyReceipt);
 return Object.freeze({...result,cue:result.cue?Object.freeze({...result.cue,kind:"statue-awakening",position:s.socket.center}):null});
}
