// Portable candidate projection, not a save key, migration, authority or effective modifier policy.
export function makePortableCodec(known,policy,limit=2048){
 if(!Number.isSafeInteger(limit)||limit<1||limit>2048)throw Error("record limit");
 const exact=(o,keys)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
 const token=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
 const recordKeys=["identity","revision","discovered","connected","powered","destroyed"];
 const freezeRecord=r=>Object.freeze(Object.fromEntries(recordKeys.map(k=>[k,r[k]])));
 function normalize(value,scope){
  if(!exact(value,["version","worldKey","actorId","records","blessings"])||value.version!==1||!token(value.worldKey)||!token(value.actorId)||value.worldKey!==scope?.worldKey||value.actorId!==scope?.actorId||!Array.isArray(value.records)||value.records.length>limit)throw Error("invalid portable scope");
  const map=new Map();
  for(const r of value.records){if(!exact(r,recordKeys)||!known.validRecord(r)||known.parseIdentity(r.identity).worldKey!==value.worldKey||map.has(r.identity)||r.revision<Number(r.discovered)+Number(r.destroyed)+Number(r.connected)||(!r.discovered&&!r.destroyed&&r.revision!==0))throw Error("invalid portable record");map.set(r.identity,freezeRecord(r))}
  const b=value.blessings;if(!exact(b,["worldKey","revision","slots"])||!policy.validate(b)||b.worldKey!==value.worldKey||b.revision<b.slots.filter(Boolean).length)throw Error("invalid portable slots");
  const slots=b.slots.map(s=>{if(s===null)return null;if(!exact(s,["shrineIdentity","blessingId"])||!map.get(s.shrineIdentity)?.discovered)throw Error("missing discovered origin");return Object.freeze({shrineIdentity:s.shrineIdentity,blessingId:s.blessingId})});
  return Object.freeze({version:1,worldKey:value.worldKey,actorId:value.actorId,records:Object.freeze([...map.values()].sort((a,b)=>a.identity<b.identity?-1:a.identity>b.identity?1:0)),blessings:Object.freeze({worldKey:b.worldKey,revision:b.revision,slots:Object.freeze(slots)})});
 }
 function encode(value,scope){return JSON.stringify(normalize(value,scope))}
 function decode(text,scope){if(typeof text!=="string"||text.length>1048576)throw Error("portable size");return normalize(JSON.parse(text),scope)}
 function advance(previous,next,scope){
  const a=normalize(previous,scope),b=normalize(next,scope),map=new Map(b.records.map(r=>[r.identity,r]));
  for(const r of a.records){const n=map.get(r.identity);if(!n||n.revision<r.revision||r.discovered&&!n.discovered||r.destroyed&&JSON.stringify(n)!==JSON.stringify(r)||n.revision===r.revision&&JSON.stringify(n)!==JSON.stringify(r))throw Error("record rollback or resurrection")}
  if(b.blessings.revision<a.blessings.revision||b.blessings.revision===a.blessings.revision&&JSON.stringify(b.blessings)!==JSON.stringify(a.blessings))throw Error("slot rollback");
  return b;
 }
 return Object.freeze({normalize,encode,decode,advance});
}
