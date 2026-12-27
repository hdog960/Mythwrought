import {settlementRegionAt} from './site-discovery.mjs';

// Normal-Alpha receiving for Rimecroft livestock feed. Pure orchestration: every debit, roster write and receipt
// check stays in the stock site journal (openSiteLivestockFeed); this module only picks which site's journal a
// request or a recovery belongs to.
export const rimecroftFeedRecovered=Object.freeze(['none','not-debited','applied','already-applied']);

/** The ordinary settlement site that owns a world position, or null. */
export function rimecroftFeedSiteAt(seed,position){
  if(!Number.isSafeInteger(seed)||!Array.isArray(position)||position.length!==3)return null;
  const region=settlementRegionAt(position[0],position[2]);
  return region?['civ:surface-v1',seed,region.regionX,region.regionZ].join(':'):null;
}

/**
 * Settle every pending site feed, one site at a time, while the caller holds the creature writer.
 * Each site has its own journal and pending row; a site that does not settle stops the walk and is reported,
 * so no later roster write can run ahead of an unapplied debit.
 */
export async function recoverRimecroftSiteFeeds({sites,open,isCurrent}){
  if(!Array.isArray(sites)||typeof open!=='function'||typeof isCurrent!=='function')
    return {ok:false,reason:'invalid-recovery-host',results:[]};
  const results=[];
  for(const site of [...new Set(sites)].sort()){
    if(isCurrent()!==true)return {ok:false,reason:'stale-feed-owner',site,results};
    let feed=null,result;
    try{
      feed=await open(site);
      if(!feed)return {ok:false,reason:'site-feed-unavailable',site,results};
      result=await feed.recover();
    }catch{return {ok:false,reason:'feed-recovery-needed',site,results};}
    finally{try{feed?.close?.();}catch{/* closing never decides recovery */}}
    results.push({site,result});
    if(!rimecroftFeedRecovered.includes(result))return {ok:false,reason:result,site,results};
  }
  return isCurrent()===true?{ok:true,results}:{ok:false,reason:'stale-feed-owner',results};
}

/** Pick the loaded merchant venue that owns the target's region; never another site's journal. */
export function rimecroftVenueFor(venues,seed,position){
  const site=rimecroftFeedSiteAt(seed,position);
  const matches=site?venues.filter(venue=>venue?.site===site):[];
  return matches.length===1?matches[0]:null;
}
