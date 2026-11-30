// WH2 review-only tracking. Host readers require actual owner authorization; no global target lookup exposed to UI.
export function createTrackingSession({scope,readMovement,readTerrain,readPlayer,readLifetime,maxAge=90,maxGap=30}={}){
  const id=x=>typeof x==="string"&&x.length>0&&x.length<=128&&x.trim()===x;
  const n=x=>Number.isSafeInteger(x)&&x>=0;
  const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p[1]>=-210&&p[1]<=256;
  const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
  const fields=["worldId","profileId","generationId","playerId"];
  if(!scope||!fields.every(k=>id(scope[k]))||![readMovement,readTerrain,readPlayer,readLifetime].every(f=>typeof f==="function")||!n(maxAge)||maxAge<2||maxAge>600||!n(maxGap)||maxGap<1||maxGap>maxAge)throw new TypeError("Invalid tracking owner readers");
  const s=Object.freeze(Object.fromEntries(fields.map(k=>[k,scope[k]])));
  const same=o=>o&&o.version===1&&fields.every(k=>o[k]===s[k]);
  const read=(f,...a)=>{try{return f(...a)}catch{return null}};
  const no=()=>Object.freeze({ok:false,reason:"clue-unavailable"});
  const rows=new Map(),tails=new Map(),used=new Set(),attempts=new Set(),claimed=new Set();
  let tick=-1,closed=false,active=null;
  const clock=t=>{if(closed||!n(t)||t<tick)return false;tick=t;return true};
  const fresh=(t,at)=>n(at)&&at<=t&&t-at<=maxAge;
  function lifetime(row,t){
    const o=read(readLifetime,row.lifetimeId,t);
    return same(o)&&o.lifetimeId===row.lifetimeId&&o.speciesId===row.speciesId&&o.provenance==="natural"&&o.tick===t&&o.resident===true&&["active","idle"].includes(o.state);
  }
  function player(t){
    const p=read(readPlayer,t);
    return same(p)&&p.tick===t&&p.alive===true&&p.active===true&&p.creative===false&&p.resident===true&&point(p.position)?p:null;
  }
  function ground(row,t){
    const g=read(readTerrain,row.end,t);
    return same(g)&&g.tick===t&&g.revision===row.revision&&g.resident===true&&g.supported===true&&g.traceable===true&&g.reachable===true&&point(g.position)&&distance(g.position,row.end)<.00001?g:null;
  }
  function purge(t){
    for(const [k,v] of rows)if(!fresh(t,v.endTick))rows.delete(k);
    for(const [k,v] of tails)if(!fresh(t,v.endTick))tails.delete(k);
  }
  return Object.freeze({
    // Host-only ingestion, not a player-facing enumeration API.
    record({movementId,now}={}){
      if(!clock(now)||!id(movementId))return no();
      purge(now);
      if(rows.has(movementId)||used.has(movementId)||rows.size>=32||used.size>=128)return no();
      const m=read(readMovement,movementId);
      if(!same(m)||m.movementId!==movementId||!id(m.lifetimeId)||!id(m.speciesId)||m.provenance!=="natural"||m.resident!==true||m.continuous!==true||m.grounded!==true||!n(m.revision)||!n(m.startTick)||!fresh(now,m.endTick)||m.endTick<=m.startTick||m.endTick-m.startTick>maxGap||!point(m.start)||!point(m.end))return no();
      const length=distance(m.start,m.end);
      if(length<.25||length>8||!lifetime(m,now)||!ground(m,now))return no();
      const prior=tails.get(m.lifetimeId);
      if(prior&&(m.speciesId!==prior.speciesId||m.revision!==prior.revision||m.startTick!==prior.endTick||distance(m.start,prior.end)>.001))return no();
      const row=Object.freeze({movementId,lifetimeId:m.lifetimeId,speciesId:m.speciesId,revision:m.revision,startTick:m.startTick,endTick:m.endTick,start:Object.freeze([...m.start]),end:Object.freeze([...m.end]),previous:prior?.movementId??null});
      rows.set(movementId,row);tails.set(m.lifetimeId,row);used.add(movementId);
      return Object.freeze({ok:true});
    },
    discover({attemptId,movementId,now}={}){
      if(!clock(now)||!id(attemptId)||!id(movementId))return no();
      purge(now);
      const row=rows.get(movementId),p=player(now);
      if(!row||claimed.has(movementId)||!p||!lifetime(row,now)||distance(p.position,row.end)>2)return no();
      // One coherent terrain read includes the visible/reachable witness.
      if(ground(row,now)?.visibleToPlayer!==true)return no();
      if(active){
        if(active.attemptId!==attemptId||active.lifetimeId!==row.lifetimeId||row.previous!==active.lastId||row.endTick<=active.lastTick||active.refs.length>=8)return no();
        active.refs.push(movementId);active.lastId=movementId;active.lastTick=row.endTick;
      }else{
        if(attempts.has(attemptId)||attempts.size>=64)return no();
        attempts.add(attemptId);active={attemptId,lifetimeId:row.lifetimeId,speciesId:row.speciesId,lastId:movementId,lastTick:row.endTick,refs:[movementId]};
      }
      // Only reveal a direction at the discovered physical clue. No hidden creature coordinates or ID.
      const len=distance(row.start,row.end);
      return Object.freeze({ok:true,clue:Object.freeze({position:Object.freeze([...row.end]),direction:Object.freeze(row.end.map((x,i)=>(x-row.start[i])/len)),expiresAt:row.endTick+maxAge})});
    },
    finish({attemptId,now}={}){
      if(!clock(now)||!active||active.attemptId!==attemptId||active.refs.length<2)return no();
      purge(now);
      const row=rows.get(active.lastId);
      const p=player(now);
      if(!row||!p||distance(p.position,row.end)>2||!lifetime(row,now)||!active.refs.every(k=>rows.has(k)&&!claimed.has(k))||ground(row,now)?.visibleToPlayer!==true)return no();
      const refs=Object.freeze([...active.refs]);
      for(const ref of refs)claimed.add(ref);
      const result=Object.freeze({version:1,...s,kind:"trail-followed",attemptId,lifetimeId:active.lifetimeId,speciesId:active.speciesId,observationIds:refs,tick:now,reviewOnly:true,durable:false});
      active=null;
      // Producer review receipt, not a player-facing payload or an XP grant.
      return Object.freeze({ok:true,receipt:result});
    },
    cancel(){active=null;return Object.freeze({ok:true})},
    invalidate(){active=null;closed=true;rows.clear();tails.clear();used.clear();attempts.clear();claimed.clear()}
  });
}
