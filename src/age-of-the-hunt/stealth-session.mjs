// WH3 review-only evasion. No AI, movement or detection mutation; owner-sampled sensing only.
export function createStealthSession({scope,readSensing,minHiddenTicks=3,maxGap=3}={}){
  const id=x=>typeof x==="string"&&x.length>0&&x.length<=128&&x.trim()===x;
  const n=x=>Number.isSafeInteger(x)&&x>=0;
  const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p[1]>=-210&&p[1]<=256;
  const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
  const keys=["worldId","profileId","generationId","playerId"];
  if(!scope||!keys.every(k=>id(scope[k]))||typeof readSensing!=="function"||!n(minHiddenTicks)||minHiddenTicks<2||minHiddenTicks>120||!n(maxGap)||maxGap<1||maxGap>10)throw new TypeError("Invalid sensing owner reader");
  const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
  let active=null,closed=false,last=-1;
  const attempts=new Set(),used=new Set(),completed=new Set();
  const no=reason=>Object.freeze({ok:false,reason});
  function sample(ref,t){
    if(closed||!id(ref)||!n(t)||t<last||used.has(ref)||used.size>=128)return null;
    last=t;
    let o;try{o=readSensing(ref)}catch{return null}
    if(!o||o.version!==1||!keys.every(k=>o[k]===s[k])||o.observationId!==ref||o.tick!==t||!id(o.lifetimeId)||!id(o.speciesId)||!n(o.revision)||!n(o.sequence)||o.provenance!=="natural"||o.resident!==true||o.continuous!==true||o.playerAlive!==true||o.playerActive!==true||o.creative!==false||o.withinChallengeRange!==true||!["active","idle"].includes(o.state)||!point(o.playerPosition)||typeof o.visible!=="boolean"||typeof o.heardPlayer!=="boolean"||typeof o.coverVerified!=="boolean"||typeof o.noiseReducedVerified!=="boolean")return null;
    return Object.freeze({...o,playerPosition:Object.freeze([...o.playerPosition])});
  }
  return Object.freeze({
    begin({attemptId,observationId,tick}={}){
      if(active||!id(attemptId)||attempts.has(attemptId)||attempts.size>=64)return no("attempt-unavailable");
      const o=sample(observationId,tick);
      if(!o||(!o.visible&&!o.heardPlayer)||completed.has(o.lifetimeId))return no("no-authentic-detection");
      attempts.add(attemptId);used.add(observationId);
      active={attemptId,first:o,previous:o,refs:[observationId],hiddenStart:null,travel:0};
      return Object.freeze({ok:true});
    },
    observe({observationId,tick}={}){
      if(!active)return no("no-active-attempt");
      const o=sample(observationId,tick),a=active;
      if(!o||o.lifetimeId!==a.first.lifetimeId||o.speciesId!==a.first.speciesId||o.revision!==a.first.revision||o.sequence!==a.previous.sequence+1||o.tick<=a.previous.tick||o.tick-a.previous.tick>maxGap||a.refs.length>=32){
        active=null;return no("discontinuous-or-invalid");
      }
      used.add(observationId);a.refs.push(observationId);
      const moved=dist(o.playerPosition,a.previous.playerPosition);
      if(moved>4){active=null;return no("discontinuous-motion")}
      a.previous=o;
      if(o.visible||o.heardPlayer||(!o.coverVerified&&!o.noiseReducedVerified)){
        a.hiddenStart=null;a.travel=0;
        return Object.freeze({ok:true,complete:false});
      }
      if(a.hiddenStart===null){a.hiddenStart=o.tick;a.travel=0}
      else a.travel+=moved;
      if(o.tick-a.hiddenStart<minHiddenTicks||a.travel<.5)return Object.freeze({ok:true,complete:false});
      completed.add(o.lifetimeId);active=null;
      return Object.freeze({ok:true,complete:true,receipt:Object.freeze({version:1,...s,kind:"evaded-detection",attemptId:a.attemptId,lifetimeId:o.lifetimeId,speciesId:o.speciesId,observationIds:Object.freeze([...a.refs]),tick:o.tick,reviewOnly:true,durable:false})});
    },
    cancel(){active=null},
    invalidate(){active=null;closed=true}
  });
}
