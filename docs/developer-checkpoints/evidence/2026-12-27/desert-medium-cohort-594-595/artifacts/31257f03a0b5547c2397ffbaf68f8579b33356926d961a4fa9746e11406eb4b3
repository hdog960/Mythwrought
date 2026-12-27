// Liquid-side read-only observation. The host supplies actual world identity,
// resident/permission state and source revision under one synchronous read lease.
// No inventory, activity timing, durable ledger or water mutation is owned here.
const token=(v,max=160)=>typeof v==='string'&&v.length>0&&v.length<=max&&/^[A-Za-z0-9:_./-]+$/.test(v);
const integer=v=>Number.isSafeInteger(v)&&v>=0;
const cellOK=c=>Array.isArray(c)&&c.length===3&&c.every(Number.isSafeInteger)&&c[1]>=-210&&c[1]<=256;
const sameCell=(a,b)=>cellOK(a)&&cellOK(b)&&a.every((v,i)=>v===b[i]);
const deny=reason=>Object.freeze({eligible:false,reason});
function readLease(readAuthority,cell){
  const o=readAuthority(cell);
  if(!o||!sameCell(o.cell,cell)||!token(o.world)||!token(o.profile)||!token(o.generation,64)||!integer(o.revision))return null;
  return Object.freeze({world:o.world,profile:o.profile,generation:o.generation,revision:o.revision,resident:o.resident,allowed:o.allowed,protected:o.protected});
}
const sameLease=(a,b)=>a&&b&&Object.keys(a).every(k=>Object.is(a[k],b[k]));
function permission(o){
  if(o.resident!==true)return 'unloaded';
  if(o.allowed!==true||o.protected!==false)return 'source-denied';
  return null;
}
export function createFishingWaterObservation({readAuthority,readNatural}={}){
  if(typeof readAuthority!=='function'||typeof readNatural!=='function')throw new TypeError('Actual host authority and natural water reader required');
  return function observe({world,profile,cell,source,expectedRevision}={}){
    if(!token(world)||!token(profile)||!cellOK(cell)||(source!==undefined&&!token(source))||(expectedRevision!==undefined&&!integer(expectedRevision)))return deny('invalid-request');
    const at=Object.freeze([...cell]);
    try{
      const first=readLease(readAuthority,at);
      if(!first||first.world!==world||first.profile!==profile)return deny('unknown-source');
      const denied=permission(first);if(denied)return deny(denied);
      if(expectedRevision!==undefined&&expectedRevision!==first.revision)return deny('stale-source');
      const n=readNatural(at);
      if(!n||n.natural!==true||n.placed!==false||n.liquid!=='water'||!token(n.generator,64)||!Number.isSafeInteger(n.seed)||!Number.isInteger(n.units)||n.units<1||n.units>8)return deny('not-natural-water');
      const id=`oasis:${first.generation}:${n.seed}:${at.join(':')}`;
      if(!token(id)||(source!==undefined&&source!==id))return deny('unknown-source');
      const last=readLease(readAuthority,at);
      if(!sameLease(first,last))return deny('stale-source');
      return Object.freeze({...first,cell:at,source:id,liquid:'water',generator:n.generator,seed:n.seed,units:n.units,natural:true,placed:false,water:true,available:true,eligible:true});
    }catch{return deny('unavailable');}
  };
}
