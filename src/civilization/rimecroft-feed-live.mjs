import {openStockLivestockFeedJournal} from '../age-of-integration/stock-livestock-feed-journal.mjs';
import {openLivestockFeedPending} from '../age-of-integration/livestock-feed-pending.mjs';
import {livestockFeedSource,readLivestockFeedIntent} from '../age-of-integration/livestock-feed-intent.mjs';
import {privateCivilizationActor} from '../age-of-integration/private-inventory-ports.mjs';
import {openLeasedFeedRosterRecovery} from '../mobs/leased-feed-roster-recovery.mjs';
import {draftLivestockFeedRoster} from '../mobs/livestock-feed-roster-draft.mjs';
import {settlementRegionAt} from './site-discovery.mjs';

const prefix='mythwrought:livestock-feed:pending:';
const scopeParts=s=>[s.worldId,s.profileId,s.generation];
export function rimecroftPendingSites(storage,seed){
  const worldPrefix='world:'+seed+':civ:surface-v1:'+seed+':';
  const sites=[];
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(!key?.startsWith(prefix))continue;
    try{
      const [worldId,profile,generation]=JSON.parse(key.slice(prefix.length));
      if(worldId?.startsWith(worldPrefix)&&profile==='mythwrought-world-ascension-v120'&&generation==='combined-civ-placement-v1')
        sites.push(worldId.slice(('world:'+seed+':').length));
    }catch{continue;}
  }
  return sites;
}

// Stock Rimecroft venue binds the immutable site and inventory DB. The main
// game supplies only the already-held actual creature lease and live target.
export async function openSiteLivestockFeed({scope,site,seed,siteCurrent,indexedDB,storage,locks,primaryKey,isCurrent,validateRoster}){
  if(typeof isCurrent!=='function'||typeof siteCurrent!=='function'||typeof validateRoster!=='function')return null;
  const current=()=>isCurrent()===true&&siteCurrent()===true;
  const parts=scopeParts(scope);
  const roster=openLeasedFeedRosterRecovery({storage,primaryKey,scope:parts,ownerId:'player',isCurrent:current,validateRoster});
  let pending,targetIntent=null;
  const journal=await openStockLivestockFeedJournal({indexedDB,scope,seed,merchantSite:site,isCurrent:current,requireRimecroftOffer:true,
    verifyMerchantSite:value=>value===site&&siteCurrent()===true,
    verifyPending:request=>pending?.verifiesPending(request)===true,
    verifyTarget:intent=>current()&&targetIntent?.animalId===intent.animalId&&targetIntent?.attemptId===intent.attemptId&&
      targetIntent?.sourceRevision===intent.sourceRevision});
  const noJournalYet=()=>!rimecroftPendingSites(storage,seed).includes(site);
  if(!journal)return Object.freeze({recover:()=>noJournalYet()?'none':'feed-recovery-needed',
    feed:()=> 'buy-feed-first',close(){}});
  pending=openLivestockFeedPending({scope,storage,locks,isCurrent:current,journal,roster});
  if(!pending){journal.close();return null;}
  return Object.freeze({
    recover:()=>pending.recover(),
    async feed(target,readCurrentTarget){
      if(!current()||targetIntent||target?.ownerId!=='player'||!Array.isArray(target.position)||
         typeof readCurrentTarget!=='function')return 'foreign-target';
      const region=settlementRegionAt(target.position[0],target.position[2]);
      if(!region||site!==['civ:surface-v1',seed,region.regionX,region.regionZ].join(':'))return 'foreign-target';
      const snapshot=await journal.read();
      const live=readCurrentTarget();
      if(!current()||!snapshot?.ok||!live||
         JSON.stringify(target)!==JSON.stringify(live))return 'stale-feed-target';
      const request={actorId:privateCivilizationActor,source:livestockFeedSource,sourceRevision:target.sourceRevision,
        attemptId:'feed-'+crypto.randomUUID(),expectedRevision:snapshot.revision,evidence:JSON.stringify([parts,target.animalId])};
      const intent=readLivestockFeedIntent(request,scope);
      if(!intent)return 'invalid-feed-target';
      const draft=draftLivestockFeedRoster(storage.getItem(primaryKey),{intent,receiptRevision:snapshot.revision+1},parts,'player');
      if(!draft||!validateRoster(draft.raw))return 'invalid-feed-roster';
      targetIntent=intent;
      try{return await pending.feed(request);}
      finally{targetIntent=null;}
    },
    close:()=>journal.close(),
  });
}
