// FD8 retracting approach stairs, never protected floor or player-owned cells. No movement or terrain authority.
export function retractCatalog(base,furnished,binding){
 if(binding?.identity?.dungeonId!==base.dungeonId||binding.identity.layoutDigest!==base.layoutDigest)throw Error("stair identity");
 const v=furnished.view(),out=[];
 for(const p of furnished.falseFloors){const cells=[];for(let u=1;u<=2;u++)for(let z=5;z<=6;z++)for(let y=1;y<=u;y++)cells.push(Object.freeze([p.x+u,p.y+y,p.z+z]));
 const top=[p.x+2,p.y+2,p.z+5];if(cells.some(a=>v.classify(...a)!=="ordinary-interior")||v.cell(top[0],top[1]+1,top[2])!==2||v.cell(top[0],top[1]+2,top[2])!==2)continue;
 out.push(Object.freeze({id:"retract:"+p.roomId,identity:Object.freeze({...binding.identity}),roomId:p.roomId,cells:Object.freeze(cells),top:Object.freeze(top),warning:60}));}
 return Object.freeze(out);
}

export function initialRetract(s){return Object.freeze({id:s.id,phase:"ready",tick:-1,until:0,serial:0,proposal:null});}

export function advanceRetract(s,state,event,read,revision,verify,verifyReceipt){
 const none=reason=>Object.freeze({state,reason,cue:null,intent:null});
 if(!s||state?.id!==s.id||!["ready","warning","pending","retracted"].includes(state.phase)||!Number.isSafeInteger(state.tick)||!Number.isSafeInteger(state.until)||!Number.isSafeInteger(state.serial)||state.serial<0||state.serial>=Number.MAX_SAFE_INTEGER)throw Error("retract state");
 if(!event||event.id!==s.id||Object.keys(s.identity).some(k=>event[k]!==s.identity[k])||!Number.isSafeInteger(event.tick)||event.tick<=state.tick||event.tick<0||event.tick>Number.MAX_SAFE_INTEGER-100||typeof event.revision!=="string"||!event.revision||typeof read!=="function"||typeof revision!=="function"||revision()!==event.revision||typeof verify!=="function"||verify(event,s.identity)!==true)return none("unverified");
 let {phase,until,serial,proposal}=state,cue=null,intent=null,reason="idle";
 const out=()=>revision()!==event.revision?none("stale"):Object.freeze({state:Object.freeze({id:s.id,phase,until,serial,proposal,tick:event.tick}),reason,cue,intent});
 if(phase==="retracted")return none("already-retracted");
 if(phase==="pending"){const rec=event.receipt;if(!rec||rec.id!==proposal||!["committed","rejected"].includes(rec.status)||typeof verifyReceipt!=="function"||verifyReceipt(rec,s.identity)!==true)return none("await-owner");phase=rec.status==="committed"?"retracted":"ready";proposal=null;until=0;reason=phase;return out();}
 if(s.cells.some(p=>read(...p)!=="generated-step")){phase="ready";until=0;reason="altered";return out();}
 if(phase==="ready"){const b=event.body,p=s.top;if(!Array.isArray(b)||b.length!==3||!b.every(Number.isFinite)||Math.abs(b[1]-p[1]-1)>.08||Math.abs(b[0]-p[0]-.5)>.49||Math.abs(b[2]-p[2]-.5)>.49)return none("no-contact");phase="warning";serial++;until=event.tick+s.warning;cue=Object.freeze({kind:"retracting-stairs",cells:s.cells,activateTick:until});reason="warning";return out();}
 if(event.tick<until)return out();
 if(event.tick!==until){phase="ready";until=0;reason="missed-window";return out();}
 proposal=JSON.stringify([s.identity,s.id,serial]);phase="pending";until=0;reason="owner-review";intent=Object.freeze({id:proposal,kind:"retract-generated-stairs",remove:s.cells,revision:event.revision,tick:event.tick});return out();
}
