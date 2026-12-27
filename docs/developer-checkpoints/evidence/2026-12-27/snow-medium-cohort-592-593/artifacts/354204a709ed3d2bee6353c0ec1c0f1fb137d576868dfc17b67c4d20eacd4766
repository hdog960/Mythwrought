import {draftLivestockFeedRoster} from './livestock-feed-roster-draft.mjs';

// Called only while the actual leased save key is held. Verification invokes
// the caller's stock restore against the current world; never take a
// pending packet's bytes as saved world authority.
export function openLeasedFeedRosterRecovery({storage,primaryKey,scope,ownerId,isCurrent,validateRoster}){
  if(typeof primaryKey!=='string'||typeof isCurrent!=='function'||typeof validateRoster!=='function')return null;
  return Object.freeze({
    applyVerifiedFeed(packet){
      try{
        if(isCurrent()!==true)return 'stale-roster';
        const before=storage.getItem(primaryKey), priorBackup=storage.getItem(primaryKey+'.backup');
        const next=draftLivestockFeedRoster(before,packet,scope,ownerId);
        if(!next||validateRoster(next.raw)!==true)return 'refused-roster';
        if(next.alreadyApplied)return 'already-applied';
        if(isCurrent()!==true||storage.getItem(primaryKey)!==before||storage.getItem(primaryKey+'.backup')!==priorBackup)
          return 'stale-roster';
        storage.setItem(primaryKey+'.backup',before);
        if(isCurrent()!==true||storage.getItem(primaryKey)!==before||
           storage.getItem(primaryKey+'.backup')!==before)return 'stale-roster';
        storage.setItem(primaryKey,next.raw);
        return storage.getItem(primaryKey)===next.raw?'applied':'unverified-roster';
      }catch{return 'unverified-roster';}
    }
  });
}
