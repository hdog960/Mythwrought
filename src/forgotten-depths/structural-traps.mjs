// FD8 raised structural pit; ordinary editable interior, no live movement or damage authority.
export function pitFor(room,id){
 if(room.role!=="trap")return null;let hash=2166136261;for(const c of `${id}/${room.id}/pit-v1`)hash=Math.imul(hash^c.charCodeAt(0),16777619);if((hash>>>0)%3!==0)return null;
 const [x,y,z]=[room.x,room.y,room.z],bridge=[];
 for(let u=4;u<=7;u++)for(let v=5;v<=6;v++)bridge.push(Object.freeze([x+u,y+3,z+v]));
 return Object.freeze({id:`pit:${room.id}`,roomId:room.id,x,y,z,bridge:Object.freeze(bridge),drop:3});
}

export function pitCell(p,x,y,z){
 if(!p)return null;const u=x-p.x,v=z-p.z,w=y-p.y;
 if(u<1||u>8||v<3||v>8||w<1||w>8)return null;
 if(u<=2)return (v===5||v===6)&&w<=u;
 if(u===3||u===8||v===3||v===8)return w<=3;
 if(v===7)return w<=Math.min(3,u-3);
 return false;
}

export function breakawayFor(room,id){
 if(room.role!=="trap"||pitFor(room,id))return null;
 let n=2166136261;for(const c of id+"/"+room.id+"/walkway-v1")n=Math.imul(n^c.charCodeAt(0),16777619);
 if((n>>>0)%2!==0)return null;
 const {x,y,z}=room,deck=[];for(let u=4;u<=6;u++)for(let v=-6;v<=-5;v++)deck.push(Object.freeze([x+u,y+2,z+v]));
 return Object.freeze({id:`walkway:${room.id}`,dungeonId:id,roomId:room.id,x,y,z,deck:Object.freeze(deck)});
}

export function breakawayCell(p,x,y,z){
 if(!p)return null;const u=x-p.x,v=z-p.z,w=y-p.y;
 if(u<1||u>8||v< -7||v> -4||w<1||w>6)return null;
 if(v===-7||v===-4)return false;
 return u===1||u===8?w===1:u>=2&&u<=7?w<=2&&(u===2||u===3||u===7||w===2):false;
}

export function breakawayIntent(spec,obs,read,revision){
 if(!spec||!obs||obs.id!==spec.id||!Number.isSafeInteger(obs.tick)||obs.tick<0||typeof obs.revision!=="string"||!obs.revision||revision()!==obs.revision||!Array.isArray(obs.body)||obs.body.length!==6||!obs.body.every(Number.isFinite)||obs.body.slice(0,3).some((n,i)=>n>=obs.body[i+3]))return null;
 const feet=obs.body[1],touch=spec.deck.some(([x,y,z])=>Math.abs(feet-y-1)<.08&&obs.body[0]<x+1&&obs.body[3]>x&&obs.body[2]<z+1&&obs.body[5]>z);
 if(!touch||spec.deck.some(p=>read(...p)!=="generated-deck")||revision()!==obs.revision)return null;
 // Proposal for atomic removal of generated deck only; no player edits or forced movement.
 return Object.freeze({id:spec.id,revision:obs.revision,tick:obs.tick,remove:spec.deck});
}

export function initialWalkway(spec){return Object.freeze({id:spec.id,phase:"ready",tick:-1,until:0,serial:0,proposalId:null});}
function validateWalkway(spec,state){
 const fields=["id","phase","tick","until","serial","proposalId"];
 if(!spec||!state||Object.keys(state).length!==fields.length||fields.some(k=>!Object.hasOwn(state,k))||state.id!==spec.id||!["ready","warning","pending","collapsed"].includes(state.phase)||!Number.isSafeInteger(state.tick)||state.tick< -1||!Number.isSafeInteger(state.until)||state.until<0||!Number.isSafeInteger(state.serial)||state.serial<0||state.serial>=Number.MAX_SAFE_INTEGER)throw Error("invalid walkway state");
 const {phase,tick,until,serial,proposalId}=state;
 if(phase==="warning"?(serial<1||tick<0||until<=tick||until-tick>45):until!==0)throw Error("walkway clock");
 if(phase==="pending"?(serial<1||tick<0||proposalId!==`${spec.dungeonId}/${spec.id}:${serial}`):proposalId!==null)throw Error("walkway proposal");
 if(phase==="collapsed"&&(serial<1||tick<0)||tick===-1&&(phase!=="ready"||serial!==0))throw Error("walkway phase");
 return Object.freeze({...state});
}
const walkwayBinding=spec=>JSON.stringify([spec.dungeonId,spec.id,spec.deck]);
export function encodeWalkwayCheckpoint(spec,state){const bytes=JSON.stringify({binding:walkwayBinding(spec),state:validateWalkway(spec,state)});if(bytes.length>4096)throw Error("walkway checkpoint size");return bytes;}
export function restoreWalkway(spec,bytes){if(typeof bytes!=="string"||bytes.length>4096)throw Error("walkway checkpoint size");const raw=JSON.parse(bytes);if(!raw||Object.keys(raw).length!==2||raw.binding!==walkwayBinding(spec))throw Error("walkway checkpoint binding");return validateWalkway(spec,raw.state);}
export function advanceWalkway(spec,state,obs,read,revision,verifyReceipt){
 const none=reason=>Object.freeze({state,reason,cue:null,intent:null});
 validateWalkway(spec,state);
 if(!obs||obs.id!==spec.id||!Number.isSafeInteger(obs.tick)||obs.tick<=state.tick||obs.tick<0||obs.tick>Number.MAX_SAFE_INTEGER-100||typeof obs.revision!=="string"||!obs.revision||typeof read!=="function"||typeof revision!=="function"||revision()!==obs.revision)return none("stale");
 let {phase,until,serial,proposalId}=state,cue=null,intent=null,reason="idle";
 const out=()=>revision()!==obs.revision?none("stale"):Object.freeze({state:Object.freeze({id:spec.id,phase,until,serial,proposalId,tick:obs.tick}),reason,cue,intent});
 if(phase==="collapsed")return none("already-collapsed");
 if(phase==="pending"){
  const receipt=obs.receipt;
  if(!receipt||receipt.proposalId!==proposalId||receipt.id!==spec.id||!["committed","rejected"].includes(receipt.status)||typeof verifyReceipt!=="function"||verifyReceipt(receipt)!==true)return none("await-owner");
  if(spec.deck.some(p=>read(...p)!==(receipt.status==="committed"?"unmodified-air":"generated-deck")))return none("terrain-not-settled");
  phase=receipt.status==="committed"?"collapsed":"ready";until=0;proposalId=null;reason=receipt.status==="committed"?"collapsed":"rejected";return out();
 }
 // All six must remain generated. No removal of player-owned edits or partially replaced decks.
 if(spec.deck.some(p=>read(...p)!=="generated-deck")){phase="ready";until=0;proposalId=null;reason="deck-altered";return out();}
 if(phase==="warning"){
  if(obs.tick<until)return out();
  // A missed activation frame never silently collapses during reload. Re-arm on another contact.
  if(obs.tick!==until){phase="ready";until=0;reason="missed-window";return out();}
  proposalId=`${spec.dungeonId}/${spec.id}:${serial}`;phase="pending";until=0;
  intent=Object.freeze({id:spec.id,proposalId,revision:obs.revision,tick:obs.tick,remove:spec.deck});reason="owner-review";return out();
 }
 if(!breakawayIntent(spec,obs,read,revision))return out();
 serial++;phase="warning";until=obs.tick+45;reason="warning";
 cue=Object.freeze({id:spec.id,kind:"cracking-deck",cells:spec.deck,activateTick:until});return out();
}

export function falseFloorFor(room,id){
 if(room.role!=="trap"||pitFor(room,id)||breakawayFor(room,id))return null;
 const {x,y,z}=room,deck=[];for(let u=4;u<=7;u++)for(let v=4;v<=6;v++)deck.push(Object.freeze([x+u,y+3,z+v]));
 return Object.freeze({id:`false-floor:${room.id}`,dungeonId:id,roomId:room.id,x,y,z,deck:Object.freeze(deck),drop:3});
}
export function falseFloorCell(p,x,y,z){
 if(!p)return null;const u=x-p.x,v=z-p.z,w=y-p.y;
 if(u<1||u>8||v<3||v>8||w<1||w>8)return null;
 if(u<=2)return (v===5||v===6)&&w<=u;
 if(u===3||u===8||v===3||v===8)return w<=3;
 if(v===7)return w<=Math.min(3,u-3);
 return w===3;
}
