// AU9 projection only: map already owner-admitted Dungeon actors into the original live renderer.
// Never treat a spawn proposal, boss cue, defeat observation or saved layout as a live actor.
import {FD_SPECIES} from './encounters.mjs';
import {FD_BOSSES} from './bosses.mjs';
const speciesIds=new Set(FD_SPECIES.map(s=>s.id)),bossIds=new Set(FD_BOSSES.map(s=>s.id));
const token=x=>typeof x==='string'&&x.length>0&&x.length<=512;
const point=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const scopeKeys=['dungeonId','layoutDigest','profile','sourceVersion','generation'];
const sameScope=(a,b)=>a&&b&&scopeKeys.every(k=>a[k]===b[k]);
const states=new Set(['active','idle','downed','dormant','removed']);
const visuals=new Set(['','attack','prepare-attack','graze','forage','peck','browse','sniff','scent','stalk']);
const empty=Object.freeze([]);
export function createDungeonDrawProjection({scope,encounters,bossPlan,readOwnerFrame,readRevision}={}){
  if(!scope||!scopeKeys.every(k=>token(scope[k]))||!Array.isArray(encounters?.rows)||
     typeof readOwnerFrame!=='function'||typeof readRevision!=='function')throw TypeError('Invalid Dungeon draw authority');
  const identity=Object.freeze({...scope}),prefix=identity.dungeonId+'/'+identity.layoutDigest+'/',allowed=new Map();
  for(const row of encounters.rows){
    if(!token(row.id)||!Array.isArray(row.members))throw Error('Invalid encounter roster');
    for(const member of row.members){
      const id=prefix+member.id;
      if(!token(member.id)||!member.id.startsWith(row.id+':member:')||
         !speciesIds.has(member.speciesId)||allowed.has(id))throw Error('Invalid encounter member');
      allowed.set(id,Object.freeze({encounterId:row.id,modelId:member.speciesId}));
    }
  }
  if(bossPlan){
    if(!['dungeonId','layoutDigest','profile','sourceVersion'].every(k=>bossPlan[k]===identity[k])||
       !token(bossPlan.id)||bossPlan.actorId!==prefix+bossPlan.id+':boss'||
       !bossIds.has(bossPlan.type?.id)||allowed.has(bossPlan.actorId))throw Error('Invalid boss plan');
    allowed.set(bossPlan.actorId,Object.freeze({encounterId:bossPlan.id,modelId:bossPlan.type.id}));
  }
  return function drawEntities(){
    try{
      const revision=readRevision();if(!token(revision))return empty;
      const frame=readOwnerFrame();
      if(!frame||frame.authorized!==true||frame.active!==true||!sameScope(frame,identity)||
         frame.revision!==revision||!Array.isArray(frame.actors)||frame.actors.length>32)return empty;
      const seen=new Set(),out=[];
      for(const a of frame.actors){
        const expected=allowed.get(a?.id);
        if(!expected||seen.has(a.id)||a.admitted!==true||a.encounterId!==expected.encounterId||
           a.modelId!==expected.modelId||a.revision!==revision||!states.has(a.state))return empty;
        seen.add(a.id);
        if(a.state==='dormant'||a.state==='removed')continue;
        if(a.resident!==true||!point(a.position)||a.position[1]<-210||a.position[1]>256||
           !point(a.velocity)||!Number.isFinite(a.yaw)||!visuals.has(a.visual))return empty;
        out.push(Object.freeze({id:a.id,species:Object.freeze({id:expected.modelId}),position:Object.freeze([...a.position]),
          velocity:Object.freeze([...a.velocity]),yaw:a.yaw,state:a.state,visual:a.visual,juvenile:false}));
      }
      return readRevision()===revision?Object.freeze(out):empty;
    }catch{return empty;}
  };
}
