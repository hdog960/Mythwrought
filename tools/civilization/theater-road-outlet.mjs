import {rankLocalRoadOutlets} from './rank-local-road-outlets.mjs';
import {maxRoadPoints} from '../../src/civilization/prestige-road-detour.mjs';

// A local outlet proposal carries no approval. Keep the existing exact straight
// road when it passes; only local physical refusals permit a bounded alternate.
const localReasons=new Set(['protected-outlet','protected-endpoint','missing-road-bearing','planned-road-bearing-not-mounted','stock-road-no-paving','protected-paving','stock-road-unwalkable']);
export function chooseTheaterRoadOutlet({straight,straightReason,checkRoute,world,site,start,preferred,facing,column,reserved,blocked,isCurrent}){
 const first=straight?checkRoute(straight):{reason:straightReason??'protected-outlet'};
 if(first.road||!localReasons.has(first.reason)||!isCurrent())return first;
 let alternate;
 const ranked=rankLocalRoadOutlets({world,site,start,preferred,facing,column,reserved,blocked,isCurrent,
  acceptRoute(link){
   const route=link.route.toReversed();
   if(route.length>maxRoadPoints)return 'road-too-long';
   const result=checkRoute(route);
   if(result.road){alternate=result;return true;}
   return result.reason;
  }});
 return alternate?{...alternate,initialReason:first.reason,initialWalk:first.walk,initialProtection:first.protection,ranked}:{
  reason:ranked.state==='interrupted'?'stale-or-expired-road-search':first.reason,
  initialReason:first.reason,ranked};
}
