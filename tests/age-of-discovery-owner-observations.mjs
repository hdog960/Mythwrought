import {test} from 'node:test';
import assert from 'node:assert/strict';
import {speciesRegistry} from '../src/mobs/species.mjs';
import {speciesEligibility,proposeTamingAttempt} from '../src/age-of-discovery/owner-observations.mjs';
function testEligibility(assert){
 assert(speciesRegistry.length===40,"original roster");
 assert(speciesRegistry.filter(s=>speciesEligibility(s.id).taming).map(s=>s.id).join(",")==="cow,horse","only existing eligible species");
 assert(speciesEligibility("cow").existingPersistence==="transient","persistence not invented");
 assert(speciesEligibility("sheep").breeding&&!speciesEligibility("sheep").taming,"breeding not taming");
 assert(speciesEligibility("wolf").bonding&&!speciesEligibility("wolf").taming,"bonding separate");
 assert(!speciesEligibility("zombie").taming,"hostile denied");assert(speciesEligibility("fake")===null,"unknown denied");
 const req={actorId:"p",animalId:"a",attemptId:"t1",baitId:"fixture:bait"};
 const a={worldId:"w",profileId:"p",generation:"g",sourceRevision:"r1",speciesId:"cow",actorId:"p",animalId:"a",mode:"survival",active:true,resident:true,alive:true,inReach:true,ownerId:null};
 const policy={approved:true,speciesId:"cow",itemId:req.baitId,revision:"bp1",trustGain:10,quantity:1};
 const run=(frame=a,p=policy)=>proposeTamingAttempt({read:()=>frame,readBaitPolicy:()=>p},req);
 assert(run().ok,"controlled proposal");
 assert(run().proposal.quantity===1,"proposed cost");
 assert(!run(a,null).ok,"no bait mapping");
 assert(!run(a,{...policy,itemId:"other"}).ok,"wrong item");
 assert(!run({...a,speciesId:"sheep"}).ok,"ineligible species");
 assert(!run({...a,ownerId:"other"}).ok,"owned");
 assert(!run({...a,mode:"creative"}).ok,"creative");
 assert(!run({...a,inReach:false}).ok,"remote");
 assert(!run({...a,alive:false}).ok,"dead");
 let n=0;assert(!proposeTamingAttempt({read:()=>++n===1?a:{...a,sourceRevision:"r2"},readBaitPolicy:()=>policy},req).ok,"stale source");
}
test('actual registry and controlled taming proposal',()=>testEligibility((ok,msg)=>assert.ok(ok,msg)));
