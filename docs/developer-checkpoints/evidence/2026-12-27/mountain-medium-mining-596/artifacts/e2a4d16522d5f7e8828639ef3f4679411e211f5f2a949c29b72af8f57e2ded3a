import {openGameplayTransactions} from './gameplay-transactions.mjs';
import {validPrivateCivilizationState} from './private-roster-adoption.mjs';
import {privateCivilizationActor} from './private-inventory-ports.mjs';
import {readLivestockFeedIntent,planLivestockFeedDebit,validRimecroftFeedBinding} from './livestock-feed-intent.mjs';

const refused=reason=>({ok:false,reason});

// A separate short-lived owner port, like settlement commerce. It never
// initializes a profile and cannot route trade, morph a player, or debit a
// different item. The live owner supplies current pending and exact target.
export async function openStockLivestockFeedJournal({indexedDB,scope,seed,isCurrent,verifyPending,verifyTarget,merchantSite,verifyMerchantSite,requireRimecroftOffer=false}){
  if(!Number.isSafeInteger(seed)||typeof isCurrent!=='function'||
     typeof verifyPending!=='function'||typeof verifyTarget!=='function'||isCurrent()!==true)return null;
  const merchantBound=merchantSite!==undefined;
  if(merchantBound){
    if(typeof merchantSite!=='string'||!new RegExp('^civ:surface-v1:'+seed+':-?[0-9]+:-?[0-9]+$').test(merchantSite)||
       scope?.worldId!=='world:'+seed+':'+merchantSite||scope.profileId!=='mythwrought-world-ascension-v120'||
       scope.generation!=='combined-civ-placement-v1'||typeof verifyMerchantSite!=='function')return null;
  }else if(scope?.worldId!=='world:'+seed)return null;
  const siteCurrent=()=>isCurrent()===true&&(!merchantBound||verifyMerchantSite(merchantSite)===true);
  if(!siteCurrent())return null;
  const actorId=privateCivilizationActor;
  const accepts=request=>request?.actorId===actorId&&Boolean(readLivestockFeedIntent(request,scope));
  const permits=(request,intent)=>siteCurrent()&&accepts(request)&&
    verifyPending(request)===true&&verifyTarget(intent)===true;
  const owner=await openGameplayTransactions({indexedDB,scope,existingOnly:true,initialState:'{}',canInitialize:()=>false,
    readContext:()=>({...scope,actorId,mode:'survival',active:siteCurrent(),writable:true}),
    validateState:validPrivateCivilizationState,
    plan(request,raw){
      const state=JSON.parse(raw);
      if((merchantBound?state.settlement!==merchantSite:state.settlement.split(':')[2]!==String(seed))||
         state.adventure?.pendingTrade||state.attackPending)return null;
      if(requireRimecroftOffer&&![state.merchantOffer,...(state.additionalMerchants??[]).map(row=>row.binding)]
        .some(offer=>validRimecroftFeedBinding(scope,state.settlement,offer?.terms)))return null;
      return planLivestockFeedDebit(request,raw,scope,intent=>permits(request,intent));
    }});
  if(!owner)return null;
  if(!siteCurrent()){owner.close();return null;}
  return Object.freeze({
    read:()=>owner.read(),
    commit:request=>accepts(request)?owner.commit(request):Promise.resolve(refused('foreign-feed-request')),
    recover:request=>accepts(request)?owner.recover(request):Promise.resolve(refused('foreign-feed-request')),
    close:()=>owner.close()
  });
}
