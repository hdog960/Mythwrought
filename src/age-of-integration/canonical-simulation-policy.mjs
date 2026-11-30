// AU2: immutable, explicitly admitted simulation policy in the existing GI2 aggregate.
// No default values, no quota reset at restart/generation change, no second store.
import {composeSimulationCheckpointPorts} from './canonical-simulation-checkpoints.mjs';
const enroll='mob:simulation-policy',sim=new Set(['mob:motion-checkpoint','mob:residency-checkpoint']);
const fields=['maxCheckpoints','minRevisionGap','reserveReceipts','reserveBytes'];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const slot=s=>s.simulationPolicy??null;
function normalize(p){
 if(!p||Object.keys(p).length!==4||!fields.every(k=>Object.hasOwn(p,k)&&Number.isSafeInteger(p[k])))throw Error('Invalid policy shape');
 return Object.freeze(Object.fromEntries(fields.map(k=>[k,p[k]])));
}
export function composeDurableSimulationPolicy({ports,world,readResidency,verifyResidency,policy,authorizePolicy}={}){
 if(typeof authorizePolicy!=='function'||!ports?.base?.scope||!Array.isArray(ports.routes)||ports.routes.some(r=>r.source===enroll))throw Error('Missing policy owner');
 const limits=normalize(policy),record=Object.freeze({version:1,limits});
 const configured=composeSimulationCheckpointPorts({ports,world,readResidency,verifyResidency,policy:limits});
 const receipt=JSON.stringify({kind:'simulation-policy-admitted',policy:record});
 const validStored=p=>{try{return p?.version===1&&Object.keys(p).length===2&&same(p.limits,normalize(p.limits));}catch{return false;}};
 const route={source:enroll,plan(q,raw){try{
  const s=JSON.parse(raw);
  if(slot(s)!==null||q.evidence!==JSON.stringify(record)||authorizePolicy(q,record,raw)!==true)return null;
  return {claim:'mob:simulation-policy-admitted',state:JSON.stringify({...s,simulationPolicy:record}),outcome:receipt};
 }catch{return null;}}};
 return {...configured,base:{...configured.base,validateState(raw){try{const p=slot(JSON.parse(raw));return configured.base.validateState(raw)===true&&(p===null||validStored(p));}catch{return false;}},canInitialize(){try{return slot(JSON.parse(configured.base.initialState))===null&&configured.base.canInitialize()===true;}catch{return false;}}},routes:[...configured.routes,route],additionalCommitGuard(before,after,q){
 try{
  if(configured.additionalCommitGuard(before,after,q)!==true)return false;
  const a=JSON.parse(before),b=JSON.parse(after),s=JSON.parse(a.state),t=JSON.parse(b.state),p=slot(s),n=slot(t);
  const proof=a.receipts.filter(r=>r.claim==='mob:simulation-policy-admitted');
  if(q?.source===enroll){
   const row=b.receipts.at(-1);
   return p===null&&proof.length===0&&same(n,record)&&same(t,{...s,simulationPolicy:record})&&row.request.source===enroll&&row.claim==='mob:simulation-policy-admitted'&&row.outcome===receipt&&q.evidence===JSON.stringify(record)&&authorizePolicy(q,record,a.state)===true;
  }
  if(!same(p,n))return false;
  if(p===null)return proof.length===0&&!sim.has(q?.source);
  if(!validStored(p)||proof.length!==1||proof[0].request.source!==enroll||proof[0].request.evidence!==JSON.stringify(p)||proof[0].outcome!==JSON.stringify({kind:'simulation-policy-admitted',policy:p}))return false;
  // Different configuration may still read and settle unrelated gameplay, but
  // never spend simulation receipts until the admitted configuration is restored.
  return !sim.has(q?.source)||same(p,record);
 }catch{return false;}
 }};
}
export function simulationPolicyEvidence(policy){return JSON.stringify({version:1,limits:normalize(policy)});}
