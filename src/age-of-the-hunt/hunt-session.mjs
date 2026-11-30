// WH0/WH1 detached candidate; no runtime import, XP, storage or engine mutation.
// Only an approved owner binding may supply readers; passing fixture values is not gameplay evidence.
export function createHuntSession({scope,readObservation,readOutcome,maxAge=30}={}){
  const id=v=>typeof v==="string"&&v.length>0&&v.length<=128&&v.trim()===v;
  const integer=v=>Number.isSafeInteger(v)&&v>=0;
  const fields=["worldId","profileId","generationId","playerId"];
  if(!scope||!fields.every(k=>id(scope[k]))||typeof readObservation!=="function"||typeof readOutcome!=="function"||!integer(maxAge)||maxAge<1||maxAge>300)throw new TypeError("Invalid detached wildlife authority configuration");
  const s=Object.freeze(Object.fromEntries(fields.map(k=>[k,scope[k]])));
  const same=row=>row&&fields.every(k=>row[k]===s[k]);
  const reject=reason=>Object.freeze({ok:false,reason});
  const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p[1]>=-210&&p[1]<=256;
  const read=(fn,key)=>{try{return fn(key)}catch{return null}};
  let active=null,closed=false,lastTick=-1;
  const seen=new Set(),spent=new Set();
  function clock(tick){if(closed||!integer(tick)||tick<lastTick)return false;lastTick=tick;return true}
  function observation(ref,tick){
    if(!id(ref))return null;
    const o=read(readObservation,ref);
    if(!same(o)||o.version!==1||o.observationId!==ref||!id(o.lifetimeId)||!id(o.speciesId)||!integer(o.tick)||o.tick>tick||tick-o.tick>maxAge||
      o.provenance!=="natural"||o.resident!==true||o.reachable!==true||o.playerAlive!==true||!["active","idle"].includes(o.state)||!point(o.position))return null;
    return Object.freeze({lifetimeId:o.lifetimeId,speciesId:o.speciesId,observationId:ref,tick:o.tick});
  }
  return Object.freeze({
    begin({attemptId,observationId,tick}={}){
      if(!clock(tick))return reject("clock-or-session");
      if(active||!id(attemptId)||seen.has(attemptId)||seen.size>=128)return reject("attempt-unavailable");
      const o=observation(observationId,tick);
      if(!o||spent.has(o.lifetimeId))return reject("ineligible-observation");
      seen.add(attemptId);
      active=Object.freeze({...o,attemptId,startedAt:tick});
      return Object.freeze({ok:true,attemptId});
    },
    complete({outcomeId,tick}={}){
      if(!clock(tick)||!active||!id(outcomeId))return reject("no-active-attempt");
      const o=read(readOutcome,outcomeId),a=active;
      if(!same(o)||o.version!==1||o.outcomeId!==outcomeId||o.attemptId!==a.attemptId||o.lifetimeId!==a.lifetimeId||
        o.speciesId!==a.speciesId||o.provenance!=="natural"||o.playerParticipated!==true||o.authoritativeTerminal!==true||
        o.committed!==true||o.recoveryVerified!==true||!["defeated","captured"].includes(o.kind)||!integer(o.tick)||
        o.tick<a.startedAt||o.tick>tick||tick-o.tick>maxAge||spent.has(a.lifetimeId))return reject("unqualified-outcome");
      spent.add(a.lifetimeId);active=null;
      return Object.freeze({ok:true,receipt:Object.freeze({version:1,...s,attemptId:a.attemptId,lifetimeId:a.lifetimeId,speciesId:a.speciesId,observationId:a.observationId,outcomeId,kind:o.kind,tick:o.tick,durable:false,reviewOnly:true})});
    },
    cancel(){active=null;return Object.freeze({ok:true})},
    invalidate(){active=null;closed=true;return Object.freeze({ok:true})}
  });
}
