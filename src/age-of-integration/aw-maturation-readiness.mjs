// Read-only AW maturation projection fence. No new registry, store, clock, or award.
import {projectCropGrowth} from '../age-of-harvest/growth.mjs';
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:._/-]{1,160}$/.test(v);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const deny=reason=>Object.freeze({ok:false,reason});
export function projectAWMaturation({world,sourceCommit,source,point,scope,revision,readOwner,verifyOwner,readMaterial,interval}={}){
 try{
 if(world?.metadata?.dimension!=='aetherwilds_v1'||world.metadata.compositionRevision!==11||!/^aw:[a-z0-9-]+$/.test(source??'')||!/^[a-f0-9]{40}$/.test(sourceCommit??'')||!point||![point.x,point.y,point.z].every(Number.isSafeInteger)||point.y<-209||point.y>250||!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||!Number.isSafeInteger(revision)||revision<0||![readOwner,verifyOwner,readMaterial].every(f=>typeof f==='function'))return deny('invalid-scope');
 const identity=Object.freeze({sourceCommit,source,seed:world.metadata.seed,point:Object.freeze({...point}),scope:Object.freeze({...scope}),revision});
 if(world.cell(point.x,point.y,point.z)!==source||readMaterial(identity)!==source)return deny('source-changed');
 const owner=readOwner(identity);
 if(!owner||owner.durable!==true||owner.descriptorApproved!==true||owner.natural!==true||owner.edited!==false||!same(owner.identity,identity)||!owner.growth||verifyOwner(owner,identity)!==true)return deny('maturation-owner-unverified');
 const key='aw:'+world.metadata.seed+':'+[point.x,point.y,point.z].join(':');
 const state=owner.growth;
 if(state.world!==scope.worldId||state.profile!==scope.profileId||state.plot!==key||state.crop!==source||state.revision!==revision)return deny('growth-identity');
 const witness=JSON.stringify(owner),projection=projectCropGrowth(state,interval);
 if(!projection.ok)return projection;
 if(JSON.stringify(owner)!==witness||!same(readOwner(identity),owner)||verifyOwner(owner,identity)!==true||world.cell(point.x,point.y,point.z)!==source||readMaterial(identity)!==source)return deny('maturation-authority-changed');
 return Object.freeze({ok:true,identity,projection,reviewOnly:true,durable:false,harvestAuthorized:false});
 }catch{return deny('unavailable');}
}
