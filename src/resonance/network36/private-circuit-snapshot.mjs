// Private fixture snapshot only; no shared save keys or live authority.
// Checksum detects accidental corruption, not malicious authorship.
export const CIRCUIT_SNAPSHOT='resonance-private-circuit-v1';
const MAX=262144;
const nat=n=>Number.isSafeInteger(n)&&n>=0;
export function canonical(value){
 if(value===null||typeof value==='string'||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value))return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object'&&(Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null))return '{'+Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
 throw Error('invalid snapshot data');
}
function checksum(s){let n=2166136261;for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);return (n>>>0).toString(16).padStart(8,'0');}
export function encodeCircuitSnapshot(payload){
 const raw=canonical(payload);if(raw.length>MAX)throw Error('snapshot budget exceeded');
 return JSON.stringify({contract:CIRCUIT_SNAPSHOT,payload:raw,checksum:checksum(raw)});
}
export function decodeCircuitSnapshot(raw,{seed,identity,minNextTick}){
 if(typeof raw!=='string'||raw.length>MAX*2+256||!nat(minNextTick))throw Error('invalid snapshot or revision floor');
 const envelope=JSON.parse(raw);
 if(envelope?.contract!==CIRCUIT_SNAPSHOT||typeof envelope.payload!=='string'||envelope.payload.length>MAX||checksum(envelope.payload)!==envelope.checksum)throw Error('corrupt circuit snapshot');
 const p=JSON.parse(envelope.payload);
 if(canonical(p)!==envelope.payload||p.seed!==seed||p.identity!==identity||!nat(p.nextTick)||p.nextTick<minNextTick||p.nextTick>2147483000)throw Error('foreign, stale or incompatible circuit snapshot');
 return p;
}
export function restoreResourceLine(initial,saved){
 if(!saved||saved.id!==initial.id||!Array.isArray(saved.remaining)||!Array.isArray(saved.inputs)||saved.remaining.length>32||saved.inputs.length>32||!nat(saved.outputUnits)||saved.outputUnits>initial.outputCapacity||saved.outputUnits%initial.recipe.outputUnits!==0)throw Error('invalid saved resource balance');
 const remaining=new Set(saved.remaining),inputs=new Map(),original=new Map(initial.drops.map(d=>[d.id,d]));
 if(remaining.size!==saved.remaining.length||[...remaining].some(id=>!original.has(id)))throw Error('invalid remaining drops');
 for(const i of saved.inputs){
   const d=original.get(i?.id);
   if(!d||d.protected||remaining.has(i.id)||inputs.has(i.id)||!nat(i.units)||i.units<1||i.units>d.quantity)throw Error('invalid saved input');
   inputs.set(i.id,i.units);
 }
 let consumed=0,total=0;
 for(const d of initial.drops){
   if(d.protected&&!remaining.has(d.id))throw Error('protected drop removed');
   const units=inputs.get(d.id)??0;
   if(!remaining.has(d.id)){
     const used=d.quantity-units;if(d.kind!==initial.recipe.inputKind&&used!==0)throw Error('nonrecipe item consumed');consumed+=used;
   }
   total+=units;
 }
 if(total>initial.inputCapacity||consumed!==saved.outputUnits/initial.recipe.outputUnits*initial.recipe.inputUnits)throw Error('saved resource conservation failure');
 return Object.freeze({...initial,drops:Object.freeze(initial.drops.filter(d=>remaining.has(d.id))),inputs:Object.freeze(saved.inputs.map(i=>Object.freeze({id:i.id,kind:original.get(i.id).kind,units:i.units,worldId:initial.worldId,fixtureId:initial.id,ownerId:initial.ownerId,optIn:true,source:'fixture-drop',protected:false}))),outputUnits:saved.outputUnits});
}
