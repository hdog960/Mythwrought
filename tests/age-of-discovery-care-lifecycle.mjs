import {test} from 'node:test';
import assert from 'node:assert/strict';
import {juvenileBody,planCancelBirth,planCareInput} from '../src/age-of-discovery/care-lifecycle.mjs';
function tests(assert){
 const p={speciesId:"cow",scale:.6,healthFraction:.5};
 const body=juvenileBody("cow",p,()=>true);
 assert(body.height===1.45*.6&&body.maximumHealth===15,"actual adult body derived");assert(juvenileBody("cow",{...p,scale:1},()=>true)===null,"adult scale denied");assert(juvenileBody("zombie",{...p,speciesId:"zombie"},()=>true)===null,"ineligible");assert(juvenileBody("cow",p,()=>false)===null,"owner denied");
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const r={scope,attemptId:"a1",reservationId:"fixture:r",expectedReservationRevision:"r1",confirmed:true};
 const reservation={scope,reservationId:r.reservationId,revision:"r1",committed:true,status:"pending",parentIds:["a1","a2"]};
 const f={scope,mode:"survival",active:true,reservationValid:true,populationRevision:"p1",reservedSlots:1,reason:"owner-cancelled"};
 const cancel=(req=r,v=reservation,frame=f)=>planCancelBirth(req,v,frame,()=>true);
 assert(cancel().plan.releaseReservedSlots===1,"slot release");assert(cancel().plan.refund===null,"no invented refund");assert(!cancel({...r,confirmed:false}).ok,"confirmation");assert(!cancel(r,{...reservation,status:"completed"}).ok,"completed");assert(!cancel(r,reservation,{...f,reservedSlots:0}).ok,"capacity");assert(cancel({...r,confirmed:false},reservation,{...f,reason:"parent-ineligible"}).ok,"owner verified invalid parent");
 const req={scope,attemptId:"c1",animalId:"cow1",expectedSourceRevision:"c1",kind:"feed",itemId:"fixture:feed"};
 const frame={scope,ownerId:"a",animalId:"cow1",sourceRevision:"c1",speciesId:"cow",mode:"survival",active:true,resident:true,alive:true,inReach:true,available:2,tick:10,satisfiedUntil:10};
 const policy={speciesId:"cow",revision:"cp1",kind:"feed",itemId:req.itemId,approved:true,quantity:2,duration:30};
 const care=(r=req,f=frame,p=policy)=>planCareInput(r,f,p,()=>true);
 assert(care().plan.satisfiedUntil===40,"timed care");assert(care().plan.cost.quantity===2,"cost");assert(!care(req,{...frame,satisfiedUntil:11}).ok,"no stacking");assert(!care(req,{...frame,available:1}).ok,"no resource");assert(!care(req,frame,{...policy,approved:false}).ok,"unapproved mapping");assert(!care({...req,kind:"water"},frame,policy).ok,"wrong kind");assert(!care(req,{...frame,ownerId:"other"}).ok,"ownership");
}
test('juvenile body, reservation cancellation and care cost proposals',()=>tests((ok,msg)=>assert.ok(ok,msg)));
