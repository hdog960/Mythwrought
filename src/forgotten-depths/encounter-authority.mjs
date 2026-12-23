// AU9 bind original compiled plans to the existing MobEngine, never invent combat values.
import {FD_SPECIES} from './encounters.mjs';
import {FD_BOSSES} from './bosses.mjs';
const roster=new Map([...FD_SPECIES,...FD_BOSSES].map(s=>[s.id,s]));
const keys=['dungeonId','layoutDigest','profile','sourceVersion','generation'];
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&a.every((x,i)=>Number.isFinite(x)&&Object.is(x,b[i]));
const box=(p,b)=>[p[0]-b.radius,p[1],p[2]-b.radius,p[0]+b.radius,p[1]+b.height,p[2]+b.radius];
const overlaps=(a,b)=>a.slice(0,3).every((x,i)=>x<b[i+3]&&a[i+3]>b[i]);
export function createDungeonEncounterAuthority({scope,encounters,arena,readLease,readState,readCell,readRevision,readEngine,readApprovedProfile,readTerminal,verifyRestore,readAdmittedDeception=()=>null,readVisual=()=>''}={}){
 if(!scope||!keys.every(k=>typeof scope[k]==='string'&&scope[k].length>0)||!Array.isArray(encounters?.rows)||typeof encounters.propose!=='function'||!arena?.plan||typeof arena.admission!=='function'||![readLease,readState,readCell,readRevision,readEngine,readApprovedProfile,readTerminal,verifyRestore,readVisual].every(f=>typeof f==='function'))throw Error('Missing encounter owner ports');
 const identity=Object.freeze({...scope}),prefix=scope.dungeonId+'/'+scope.layoutDigest+'/',allowed=new Map();
 for(const row of encounters.rows)for(const m of row.members){
  const id=prefix+m.id;
  if(!roster.has(m.speciesId)||allowed.has(id)||!m.id.startsWith(row.id+':member:'))throw Error('Invalid compiled member');
  allowed.set(id,{row,modelId:m.speciesId,sockets:m.sockets.map(s=>s.center)});
 }
 const p=arena.plan;
 if(!keys.slice(0,4).every(k=>p[k]===scope[k])||p.actorId!==prefix+p.id+':boss'||!FD_BOSSES.some(b=>b.id===p.type.id)||allowed.has(p.actorId))throw Error('Invalid compiled boss');
 allowed.set(p.actorId,{row:{id:p.id,roomId:p.roomId},modelId:p.type.id,sockets:[p.center],boss:true});
 const lease=()=>{const l=readLease();return l?.authorized===true&&l.active===true&&keys.every(k=>l[k]===identity[k])&&l.revision===readRevision()&&Array.isArray(l.player)&&l.player.length===3?Object.freeze({...l,player:Object.freeze([...l.player])}):null;};
 const sameLease=(l,n)=>!!l&&!!n&&l.revision===n.revision&&l.roomId===n.roomId&&same(l.player,n.player);
 const profile=(id,modelId)=>{
  const a=allowed.get(id),d=roster.get(modelId);
  if(!a||a.modelId!==modelId||!d)return null;
  const s=readApprovedProfile(id,modelId);
  if(!s||s.id!==modelId||s.body?.radius!==d.radius||s.body?.height!==d.height||
     (d.medium==='hover'&&!s.movement?.capabilities?.includes('fly'))||
     (d.medium!=='hover'&&s.movement?.capabilities?.includes('fly')))return null;
  return s;
 };
 const authorize=q=>{
  try{
   const l=lease(),a=allowed.get(q.id),s=profile(q.id,q.modelId),engine=readEngine();
   if(!l||!a||!s||q.revision!==l.revision||l.roomId!==a.row.roomId||readTerminal(q.id,a.row.id)!==false||
      !a.sockets.some(p=>same(p,q.center))||!engine||typeof engine.all!=='function')return false;
   const all=engine.all(),counts=engine.counts(),occupied=all.map(m=>box(m.position,m.species.body));
   if(all.some(m=>m.id===q.id)||occupied.some(b=>overlaps(box(q.center,s.body),b)))return false;
   if(a.row.deceptionId){
    const proposal=readAdmittedDeception(a.row.deceptionId);
    return proposal?.sourceRevision===identity.layoutDigest&&proposal.roomId===a.row.roomId&&
      proposal.speciesId===q.modelId&&same(proposal.center,q.center)&&
      sameLease(l,lease())&&readTerminal(q.id,a.row.id)===false&&sameLease(l,lease());
   }
   const obs={...identity,revision:l.revision,roomId:l.roomId,player:l.player,live:counts.total,awake:counts.awake,existingIds:all.map(m=>m.id),occupied};
   const state=readState(),result=a.boss?arena.admission(state,obs,readCell,readRevision):encounters.propose(state,obs,readCell,readRevision);
   const requests=a.boss?[result.request]:result.requests;
   return Array.isArray(requests)&&requests.some(r=>r?.id===q.id&&(r.speciesId??r.archetype)===q.modelId&&same(r.center,q.center)&&(r.sourceRevision??r.revision)===q.revision)&&sameLease(l,lease())&&readTerminal(q.id,a.row.id)===false&&sameLease(l,lease());
  }catch{return false;}
 };
 const restore=row=>{try{const l=lease(),a=allowed.get(row.id);return !!l&&!!a&&!!profile(row.id,row.species)&&readTerminal(row.id,a.row.id)===false&&a.sockets.some(p=>same(p,row.origin))&&verifyRestore(row,identity)===true&&sameLease(l,lease())&&readTerminal(row.id,a.row.id)===false&&sameLease(l,lease());}catch{return false;}};
 // Terminal truth comes from the owner's committed receipt reader, not the
 // creature's health or a local defeat flag. No receipt store is created here.
 const lifecycle=(mob,next)=>{
  try{
   const l=lease(),a=allowed.get(mob.id);
   if(!l||!a||mob.encounter!==true||mob.species.id!==a.modelId)return false;
   if(next==='removed')return mob.state==='downed'&&mob.health===0&&readTerminal(mob.id,a.row.id)===true&&sameLease(l,lease());
   if(next!=='idle'||mob.state!=='dormant'||l.roomId!==a.row.roomId||readTerminal(mob.id,a.row.id)!==false||l.residentAt?.(mob.position)!==true)return false;
   return sameLease(l,lease());
  }catch{return false;}
 };
 const reconcile=()=>{
  const engine=readEngine();if(!engine)return 0;let changed=0;
  for(const mob of engine.all()){
   if(mob.encounter!==true||!allowed.has(mob.id))continue;
   if(mob.state==='downed'){if(lifecycle(mob,'removed')&&engine.transition(mob.id,'removed'))changed++;continue;}
   if(mob.state==='dormant'){if(lifecycle(mob,'idle')&&engine.transition(mob.id,'idle'))changed++;continue;}
   const l=lease(),a=allowed.get(mob.id);
   if(!l||l.roomId!==a.row.roomId||l.residentAt?.(mob.position)!==true||readTerminal(mob.id,a.row.id)!==false||!sameLease(l,lease())){
    if(engine.transition(mob.id,'dormant'))changed++;
   }
  }
  return changed;
 };
 const readOwnerFrame=()=>{
  const l=lease();if(!l)return null;
  const engine=readEngine();if(!engine)return null;
  const actors=[];
  for(const m of engine.all()){
   const a=allowed.get(m.id);if(!a||m.encounter!==true)continue;
   if(readTerminal(m.id,a.row.id)!==false||m.species.id!==a.modelId)continue;
   const resident=l.residentAt?.(m.position)===true;
   if(m.state!=='dormant'&&!resident)continue;
   actors.push({id:m.id,encounterId:a.row.id,modelId:a.modelId,revision:l.revision,admitted:true,resident,position:m.position,velocity:m.velocity,yaw:m.yaw,state:m.state,visual:readVisual(m.id)});
  }
  return sameLease(l,lease())?{...identity,authorized:true,active:true,revision:l.revision,actors}:null;
 };
 return Object.freeze({profile,authorize,restore,readOwnerFrame,lifecycle,reconcile});
}
