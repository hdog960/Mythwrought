// S84 read-only candidate for a single authenticated shared camera-relative frame.
// No registration, physical movement, terrain writes, or world origin mutation.
const LIMIT=2**29,MAX_OFFSET=32;
const point=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const integer=v=>point(v)&&v.every(Number.isSafeInteger);
const bounded=p=>Math.abs(p[0])<=LIMIT&&Math.abs(p[2])<=LIMIT&&p[1]>=-210&&p[1]<=256;
const token=v=>typeof v==='string'&&v.length>0&&v.length<=512;
const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const relative=(p,o)=>p.map((v,i)=>v-o[i]);
const local=v=>v.every(x=>Math.abs(x)<=MAX_OFFSET);
const immutable=v=>Object.freeze([...v]);
export function createAWSharedOriginFrame({identity,canonicalRevision,stageRevision,anchor,eye,verifyFrame}={}){
 if(!identity||!['profileId','generationId','residencyId'].every(k=>token(identity[k]))||!Number.isSafeInteger(identity.terrainEpoch)||identity.terrainEpoch<0||
 !Number.isSafeInteger(canonicalRevision)||canonicalRevision<0||!Number.isSafeInteger(stageRevision)||stageRevision<1||
 !integer(anchor)||!bounded(anchor)||!point(eye)||!bounded(eye)||!local(relative(eye,anchor))||typeof verifyFrame!=='function')return null;
 const ticket=Object.freeze({identity:Object.freeze({profileId:identity.profileId,generationId:identity.generationId,residencyId:identity.residencyId,terrainEpoch:identity.terrainEpoch}),canonicalRevision,stageRevision,anchor:immutable(anchor),eye:immutable(eye)});
 let revoked=false;
 function current(){if(revoked)return false;try{if(verifyFrame(ticket)===true)return true;}catch{}revoked=true;return false;}
 if(!current())return null;
 function patch(p){
  if(!current()||!integer(p)||!bounded(p)||p[1]<-209||p[1]>251)return null;
  const offset=relative(p,ticket.anchor);
  if(!offset.every(v=>v>=-MAX_OFFSET&&v+5<=MAX_OFFSET)||!bounded(p.map(v=>v+5)))return null;
  const value=Object.freeze({origin:immutable(p),offset:immutable(offset),eye:immutable(relative(ticket.eye,ticket.anchor)),ticket});
  return current()?value:null;
 }
 function vertex(p,v){
  if(!integer(v)||v.some(x=>x<0||x>5))return null;
  const row=patch(p);if(!row)return null;
  const position=immutable(row.offset.map((x,i)=>x+v[i]));
  return current()?Object.freeze({position,eye:row.eye,ticket}):null;
 }
 function matches(other){return current()&&exact(other,ticket)&&current();}
 return Object.freeze({ticket,patch,vertex,matches,isCurrent:current,dispose(){revoked=true;}});
}
