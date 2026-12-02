import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readCivilizationOffers} from '../src/age-of-discovery/adventure-interface.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const make=()=>({providerId:"fixture:p",scope:{...scope},sourceRevision:"r1",kind:"notice-board",active:true,resident:true,inReach:true,mode:"survival",offers:[{offerId:"q1",kind:"quest",ref:"discovery:quest:first-descent"}]});
 let p=make();const h={readProvider:()=>p,verifyProvider:()=>true,verifyOffer:()=>true};
 const run=(host=h)=>readCivilizationOffers(host,scope,p.providerId);
 const valid=run();assert(valid.ok,"unchanged");valid.offers[0].ref="other";assert(p.offers[0].ref==="discovery:quest:first-descent","no alias");
 let n=0;assert(!run({...h,readProvider:()=>{if(++n===2)p.sourceRevision="r2";return p;}}).ok,"in-place revision");p=make();
 assert(!run({...h,verifyOffer:()=>{p.offers[0].ref="other";return true;}}).ok,"in-place offer");p=make();
 assert(!run({...h,verifyProvider:()=>{p.scope.actorId="b";return true;}}).ok,"scope mutation");p=make();
 n=0;assert(!run({...h,readProvider:()=>{if(++n===2)p.inReach=false;return p;}}).ok,"reach mutation");p=make();
 assert(!run({...h,verifyOffer:()=>false}).ok,"owner denial");
}
test('provider lease in-place mutation fences',()=>tests((ok,msg)=>assert.ok(ok,msg)));
