import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createPairedDoorHost} from '../src/building-pool/builder-1/session07-door-host.mjs';
import {joineryShape} from '../src/block-packs/pack-2/joinery.mjs';
export function runHostChecks(createPairedDoorHost,joineryShape,evidence){
 const candidates=evidence.doors.flatMap(g=>g.rows.map((r,i)=>({...r,id:g.id+":"+i,placementId:g.id+":placement",origin:[101,-37,211]})));
 let assertions=0;const check=(v,m)=>{if(!v)throw Error(m);assertions++;};const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const results=[];
 for(const p of candidates){
  let epoch=10,mode="clear",actors=[],calls=0,reentry=null,h;
  const authority=placementId=>{calls++;if(mode==="throw")throw Error("unavailable");if(mode==="reenter")reentry=h.toggle({id:p.id,expectedEpoch:epoch,expectedRevision:0});return {complete:mode!=="incomplete",epoch:mode==="old"?9:epoch,placementId:mode==="wrong"?"wrong":placementId,origin:mode==="moved"?[0,0,0]:p.origin,actors};};
  h=createPairedDoorHost([p],authority);const request=(rev=0,e=epoch)=>({id:p.id,expectedEpoch:e,expectedRevision:rev});const init=h.snapshot();
  for(const bad of ["throw","incomplete","old","wrong","moved"]){mode=bad;check(!h.toggle(request()).ok,bad);check(same(init,h.snapshot()),"mutated on "+bad);}
  mode="clear";check(!h.toggle({...request(),actorBoxes:[]}).ok,"caller boxes");check(!h.toggle(request(1)).ok,"stale door");check(!h.toggle(request(0,11)).ok,"stale authority epoch");
  const leaf=p.states.find(x=>x.state.open);const b=joineryShape(67,leaf.state).boxes[0].map((v,i)=>v+leaf.at[i%3]+p.origin[i%3]);
  actors=[{id:"actor",boxes:[b]}];check(!h.toggle(request()).ok,"blocked translated target");check(same(init,h.snapshot()),"blocked mutation");
  actors=[{id:"dup",boxes:[b]},{id:"dup",boxes:[b]}];check(!h.toggle(request()).ok,"duplicate actor");actors=[{id:"bad",boxes:[[0,0,0,0,1,1]]}];check(!h.toggle(request()).ok,"invalid box");actors=[];
  mode="reenter";check(h.toggle(request()).ok,"open");check(reentry?.reason==="reentrant authority","reentrant not rejected");check(h.read(p.id).leaves.length===4,"atomic leaves");check(h.read(p.id).revision===1&&h.read(p.id).open,"open revision");
  mode="clear";epoch=11;const snapshot=h.snapshot();const restored=createPairedDoorHost([p],authority,JSON.parse(JSON.stringify(snapshot)));check(same(restored.snapshot(),snapshot),"restart snapshot");
  check(restored.toggle(request(1)).ok,"close");check(restored.read(p.id).revision===2&&!restored.read(p.id).open,"close revision");epoch=12;check(!restored.toggle(request(1)).ok,"replayed revision");
  epoch=10;check(!restored.toggle(request(2)).ok,"epoch regression");check(restored.read(p.id).revision===2,"no regression mutation");results.push({id:p.id,authorityCalls:calls});
 }
 return {assertions,assemblies:candidates.length,results};
}

test('S07 authority, world frame, fail-closed and restart checks',()=>runHostChecks(createPairedDoorHost,joineryShape,JSON.parse(readFileSync(new URL('../docs/building-pool/builder-1/session06-physical.json',import.meta.url),'utf8'))));
