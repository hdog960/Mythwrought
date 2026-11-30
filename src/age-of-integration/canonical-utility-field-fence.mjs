// AU2: fence existing aggregate utility fields even from unrelated authorized routes.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
function unchangedExcept(a,b,key){
 if(same(a,b))return true;
 if(!key||!object(a)||!object(b)||!Object.hasOwn(a,key)||!Object.hasOwn(b,key))return false;
 const strip=x=>Object.fromEntries(Object.entries(x).filter(([k])=>k!==key));
 return same(strip(a),strip(b));
}
export function fenceCanonicalUtilityPorts({ports,waterSource,circuitId,generatorId,standaloneIds=[]}={}){
 if(!ports?.base||!Array.isArray(ports.routes)||typeof waterSource!=='string'||!id(circuitId)||!id(generatorId)||!Array.isArray(standaloneIds)||!standaloneIds.every(id)||new Set(standaloneIds).size!==standaloneIds.length||standaloneIds.includes(generatorId))throw Error('Invalid utility ownership');
 const network='resonance:network:'+circuitId,fuels=new Map(standaloneIds.map(x=>['resonance:fuel:'+x,x])),sources=[waterSource,network,...fuels.keys()];
 if(new Set(sources).size!==sources.length||sources.some(s=>ports.routes.filter(r=>r.source===s).length!==1)||ports.routes.some(r=>r.source.startsWith('resonance:network:')&&r.source!==network||r.source.startsWith('resonance:fuel:')&&!fuels.has(r.source)))throw Error('Unregistered utility route');
 return {...ports,additionalCommitGuard(before,after,q){
  try{
   const a=JSON.parse(JSON.parse(before).state),b=JSON.parse(JSON.parse(after).state),s=q?.source;
   if(s!==waterSource&&!same(a.liquidEncoded,b.liquidEncoded))return false;
   if(!unchangedExcept(a.resonanceCircuits,b.resonanceCircuits,s===network?circuitId:null))return false;
   if(!unchangedExcept(a.resonanceGenerators,b.resonanceGenerators,s===network?generatorId:fuels.get(s)))return false;
   return ports.additionalCommitGuard===undefined||ports.additionalCommitGuard(before,after,q)===true;
  }catch{return false;}
 }};
}
