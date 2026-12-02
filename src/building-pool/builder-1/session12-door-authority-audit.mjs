// S12 exact paired-door candidate authority contract; injected host only.
import {createPairedDoorHost} from './session07-door-host.mjs';
import {joineryShape} from '../../block-packs/pack-2/joinery.mjs';
export function auditNewDoorAuthority(evidence){
 const results=[];
 for(const row of evidence.rows)for(const [index,d] of row.doors.rows.entries()){
  const id=row.id+':S11-original:'+index,origin=[-311,64,1205],placementId=row.id+':candidate',candidate={...d,id,origin,placementId};
  const authority={complete:true,placementId,origin,epoch:12,actors:[]};let snapshot=authority,host,n=0,reenter=false,nested;
  const check=(test,label)=>{if(!test)throw Error(id+' '+label);n++;};
  const read=()=>{if(reenter){nested=host.toggle({id,expectedRevision:0,expectedEpoch:12});}if(snapshot==='throw')throw Error('test');return snapshot;};
  host=createPairedDoorHost([candidate],read);
  const req=(revision=0,epoch=12)=>({id,expectedRevision:revision,expectedEpoch:epoch});
  const state=(open,revision)=>host.read(id).open===open&&host.read(id).revision===revision;
  check(state(false,0),'initial');
  check(!host.toggle({...req(),extra:1}).ok,'unknown request key');
  check(!host.toggle({...req(),id:'unknown'}).ok,'unknown assembly');
  check(!host.toggle(req(1)).ok,'stale revision');
  for(const [name,s] of [['incomplete',{...authority,complete:false}],['wrong placement',{...authority,placementId:'other'}],['wrong origin',{...authority,origin:[0,0,0]}],['wrong epoch',{...authority,epoch:11}],['invalid epoch',{...authority,epoch:-1}],['bad actors',{...authority,actors:[{id:'a',boxes:[[0,0,0,0,1,1]]}]}],['duplicate actor',{...authority,actors:[{id:'a',boxes:[[0,0,0,1,1,1]]},{id:'a',boxes:[[2,2,2,3,3,3]]}]}],['unavailable','throw']]){
   snapshot=s;check(!host.toggle(req()).ok,name);check(state(false,0),name+' atomic');
  }
  const blocker=open=>{const leaf=d.states.find(s=>s.state.open===open),box=joineryShape(67,leaf.state).boxes[0].map((v,i)=>v+leaf.at[i%3]+origin[i%3]);return box.map((v,i)=>v+(i<3?.01:-.01));};
  const openBox=blocker(true);snapshot={...authority,actors:[{id:'blocker',boxes:[openBox]}]};check(!host.toggle(req()).ok,'actual open blocked');check(state(false,0),'open denial atomic');
  snapshot=authority;reenter=true;const opened=host.toggle(req());reenter=false;check(nested&&!nested.ok&&nested.reason==='reentrant authority','reentrancy fenced');check(opened.ok&&state(true,1),'open commits once');
  check(!host.toggle(req()).ok,'replay denied');
  const saved=JSON.parse(JSON.stringify(host.snapshot()));host=createPairedDoorHost([candidate],read,saved);check(state(true,1),'snapshot restored');
  const closeBox=blocker(false);snapshot={...authority,epoch:13,actors:[{id:'blocker',boxes:[closeBox]}]};check(!host.toggle(req(1,13)).ok,'actual close blocked');check(state(true,1),'close denial atomic');
  snapshot={...authority,epoch:13};check(host.toggle(req(1,13)).ok&&state(false,2),'close commits once');
  snapshot={...authority,epoch:12};check(!host.toggle(req(2,12)).ok,'regressed authority denied');check(state(false,2),'regression atomic');
  results.push({id,assertions:n,openBlocker:openBox,closeBlocker:closeBox,finalRevision:2});
 }
 return {assertions:results.reduce((n,r)=>n+r.assertions,0),results,scope:'Injected synchronous authority, actual discrete endpoints, no live lease or native controller.'};
}
