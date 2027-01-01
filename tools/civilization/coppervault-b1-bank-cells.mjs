// Decode actual stored bank identities without opening a world. No dry stage may be supplied to the runner.
import assert from 'node:assert/strict';
import {verifyManual14ExpandedDocument} from '../../src/builder-assets/manual14-expanded-documents.mjs';
import {openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {eq,hash,sha} from './coppervault-b1-plan.mjs';
export async function readCells(c,pair,rows){
 eq(sha(pair.placement),c.placementSha256);eq(sha(pair.paving),c.pavingSha256);
 const collect=async record=>{
 const {staged:b,plots}=openVillagePlacementStage(record,c.scope).stage;eq(plots,[c.plot]);
 const read=k=>JSON.parse(b[k][0]),map=(entries,key=x=>x.at)=>new Map(entries.map(x=>[key(x).join(),x]));
 const p2=map(read('pack2').cells,x=>x.slice(0,3)),p3=map(read('pack3').entries),p5=map(read('pack5').entries,x=>x.slice(0,3));
 const expanded=b.constructionFence&&await verifyManual14ExpandedDocument(b.manual14[0],c.scope);
 const manual=expanded?null:map(read('manual14').entries);
 const records=[];
 for(const r of rows){
  const k=r.at.join();let observed;
  if(r.manual){const y=expanded?expanded.readRow(r.at):manual.get(k);
   observed=[y.asset,y.orientation,y.numericId];eq(observed,[r.asset,r.yaw,r.id]);if(r.pack===1)eq(y.variant,r.choice);
  }else if(r.pack===2){const y=p2.get(k);observed=[y[3],y[4].rotation];eq(observed,[r.id,r.yaw]);}
  else if(r.pack===3){const y=p3.get(k);observed=[y.asset,y.orientation];eq(observed,[r.asset,r.yaw]);}
  else if(r.pack===5){const y=p5.get(k);observed=y.slice(3,6);eq(observed,[r.asset,r.yaw,r.choice]);}
  else{assert(r.asset==='builtin:wood');const y=read('base').edits.find(v=>v.slice(0,3).join()===k);observed=y[3];eq(observed,r.id);}
  records.push([k,observed]);
 }
 return {cells:records.length,storedIdentitySha256:hash(records),expanded:Boolean(expanded)};
 };
 const placed=await collect(pair.placement),paved=await collect(pair.paving);eq(placed,paved);return paved;
}
