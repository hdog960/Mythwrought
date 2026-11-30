// UNI S56 isolated encoding candidate; not a durable settlement or live writer.
const MAX=393216;
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const deny=()=>{throw new TypeError('Invalid scoped simulation envelope');};
const scopeKeys=['worldId','sourceCommit','sequence','worldRevision'];
const ecoKeys=['version','seed','species','spawnOnFirstVisit','worldRevision','engine','time','next','cursor','regions','away'];
const aiKeys=['version','worldRevision','engine','memory','navigation'];
function validScope(s){
  return exact(s,scopeKeys)&&typeof s.worldId==='string'&&/^[a-zA-Z0-9:_-]{1,96}$/.test(s.worldId)&&
    typeof s.sourceCommit==='string'&&/^[a-f0-9]{40}$/.test(s.sourceCommit)&&nat(s.sequence)&&nat(s.worldRevision);
}
function checkedJSON(v,max=MAX){
  let raw;try{raw=JSON.stringify(v);}catch{deny();}
  if(typeof raw!=='string'||raw.length>max||/[^\x20-\x7e]/.test(raw))deny();
  return raw;
}
export function encodeSimulationContinuity(scope,ecology,behavior){
  if(!validScope(scope)||!exact(ecology,ecoKeys)||!exact(behavior,aiKeys)||
    ecology.version!==1||behavior.version!==1||ecology.worldRevision!==scope.worldRevision||
    behavior.worldRevision!==scope.worldRevision||!ecology.engine||!behavior.engine||
    checkedJSON(ecology,131072).length>131072||checkedJSON(behavior,262144).length>262144||
    checkedJSON(ecology.engine)!==checkedJSON(behavior.engine))deny();
  return checkedJSON([1,[scope.worldId,scope.sourceCommit,scope.sequence,scope.worldRevision],
    ecology.engine,[ecology.seed,ecology.species,ecology.spawnOnFirstVisit,ecology.time,ecology.next,
      ecology.cursor,ecology.regions,ecology.away],[behavior.memory,behavior.navigation]]);
}
export function decodeSimulationContinuity(raw,expectedScope,verify){
  if(typeof raw!=='string'||raw.length>MAX||/[^\x20-\x7e]/.test(raw)||!validScope(expectedScope)||typeof verify!=='function')deny();
  const expected=checkedJSON(scopeKeys.map(k=>expectedScope[k]));
  let a;try{a=JSON.parse(raw);}catch{deny();}
  if(!Array.isArray(a)||a.length!==5||a[0]!==1||!Array.isArray(a[1])||checkedJSON(a[1])!==expected||
    !Array.isArray(a[3])||a[3].length!==8||!Array.isArray(a[4])||a[4].length!==2)deny();
  const [worldId,sourceCommit,sequence,worldRevision]=a[1];
  const scope={worldId,sourceCommit,sequence,worldRevision};
  const [seed,species,spawnOnFirstVisit,time,next,cursor,regions,away]=a[3];
  const [memory,navigation]=a[4];
  const ecology={version:1,seed,species,spawnOnFirstVisit,worldRevision,engine:a[2],time,next,cursor,regions,away};
  const behavior={version:1,worldRevision,engine:JSON.parse(checkedJSON(a[2])),memory,navigation};
  if(encodeSimulationContinuity(scope,ecology,behavior)!==raw||verify(raw,Object.freeze({...scope}))!==true||
    checkedJSON(scopeKeys.map(k=>expectedScope[k]))!==expected)deny();
  // The original engine/population/behavior validators must still approve a
  // detached restore. No mutation or persistence occurs in this codec.
  return {scope,ecology,behavior};
}
