import {readLivestockFeedIntent,reconcileLivestockFeed} from './livestock-feed-intent.mjs';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const livestockFeedPendingPrefix='mythwrought:livestock-feed:pending:';
/** True when any site's feed is pending (or the storage cannot be listed, which also refuses). */
export function hasLivestockFeedPending(storage){
  try{
    for(let i=0;i<storage.length;i++)if(storage.key(i)?.startsWith(livestockFeedPendingPrefix))return true;
    return false;
  }catch{return true;}
}

// The live owner must run *all* relevant roster/ownership writes under the
// same origin-wide lock while feed is pending. This port has no fallback to
// a process-local lock, and does not infer active authority from storage.
export function openLivestockFeedPending({scope,storage,locks,isCurrent,journal,roster}){
  if(!scope?.worldId||!scope?.profileId||!scope?.generation||!storage||typeof locks?.request!=='function'||
     typeof isCurrent!=='function'||typeof journal?.recover!=='function'||typeof journal?.commit!=='function'||
     typeof roster?.applyVerifiedFeed!=='function')return null;
  const key=livestockFeedPendingPrefix+JSON.stringify([scope.worldId,scope.profileId,scope.generation]);
  const read=()=>{
    const raw=storage.getItem(key);
    if(raw===null)return {raw,request:null};
    const request=raw.length<=4096?JSON.parse(raw):null;
    if(!readLivestockFeedIntent(request,scope))throw Error('damaged feed pending');
    return {raw,request};
  };
  const replace=(before,after)=>{
    if(!isCurrent()||storage.getItem(key)!==before)return false;
    if(after===null)storage.removeItem(key);else storage.setItem(key,after);
    return storage.getItem(key)===after;
  };
  const locked=(run)=>locks.request(key,{mode:'exclusive'},async lock=>{
    if(!lock||isCurrent()!==true)return 'stale-feed-owner';
    try{return await run();}
    catch{return 'feed-recovery-needed';}
  });
  const settle=async({raw,request},clearIfNotDebited)=>{
    const result=await reconcileLivestockFeed({request,scope,journal,
      roster:{applyVerifiedFeed:packet=>isCurrent()===true?roster.applyVerifiedFeed(packet):'stale'}});
    if(['applied','already-applied'].includes(result)||result==='not-debited'&&clearIfNotDebited)
      return replace(raw,null)?result:'feed-recovery-needed';
    return result;
  };
  return Object.freeze({
    hasPending:()=>storage.getItem(key)!==null,
    recover:()=>locked(async()=>{
      const p=read();
      return p.request?settle(p,true):'none';
    }),
    feed:request=>locked(async()=>{
      if(!readLivestockFeedIntent(request,scope))return 'foreign-intent';
      if(read().request)return 'feed-recovery-needed';
      const raw=JSON.stringify(request);
      if(raw.length>4096||!replace(null,raw))return 'feed-recovery-needed';
      // The journal's plan verifies this exact durable pending row and current
      // native target. Never clear based on a thrown or uncertain commit result.
      if(!isCurrent())return 'stale-feed-owner';
      await journal.commit(request);
      return settle({raw,request},true);
    }),
    verifiesPending:request=>{
      try{return isCurrent()===true&&same(read().request,request);}
      catch{return false;}
    }
  });
}
