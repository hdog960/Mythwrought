import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseSpine28} from '../src/aetherwilds/natural-spine-twentyeight.mjs';
import {issuedOverlay28} from '../src/aetherwilds/underground-staging-twentyeight.mjs';
import {elevatedFamily22,familyOverlay22} from '../src/aetherwilds/elevated-family-twentytwo.mjs';
import {diagnoseUnderground25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import {naturalBody27,observedNaturalDevice27,naturalRay27} from '../src/aetherwilds/natural-interaction-twentyseven.mjs';
import {puzzleStart22} from '../src/aetherwilds/puzzles-twentytwo.mjs';
import {replacementFaces28} from '../src/aetherwilds/replacement-faces-twentyeight.mjs';
let checks=0,actions=0,hits=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const make=seed=>createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],key=(x,y,z,f)=>[x,y,z,f].join(',');
function check(w,a,b,bounds,result){
 ok(result);const m=new Map(result.rows.map(v=>[key(v.x,v.y,v.z,v.face),v]));let count=0,natural=0,changed=0;const sections=new Set();
 for(let z=bounds.F-1;z<=bounds.B+1;z++)for(let y=bounds.minY-1;y<=bounds.maxY+1;y++)for(let x=bounds.L-1;x<=bounds.R+1;x++){
 const u=a.cell(x,y,z),v=b.cell(x,y,z);if(u!==v)changed++;
 for(let f=0;f<6;f++){const [dx,dy,dz]=dirs[f],before=u!=='aw:air'&&a.cell(x+dx,y+dy,z+dz)==='aw:air'?u:null,after=v!=='aw:air'&&b.cell(x+dx,y+dy,z+dz)==='aw:air'?v:null;if(before===after)continue;const row=m.get(key(x,y,z,f));ok(row);eq(row.before,before);eq(row.after,after);const naturalCell=u===v&&u===w.cell(x,y,z);eq(row.unchangedNatural,naturalCell);if(naturalCell)natural++;count++;sections.add([Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(','));}}
 eq(result.rows.length,count);eq(result.natural,natural);eq(result.changedCells,changed);eq(result.sections,[...sections].sort());return {faces:count,natural,changed,sections:sections.size};
}
const w=make(2800),p=diagnoseSpine28(w,1224,-64,-3416,{experimental:true,kind:'four',rotation:1}).plan,a={plan:p,variant:'spine',open:[]},b={plan:p,variant:'spine',open:[0,1,2]},forward=replacementFaces28(w,a,b,{experimental:true}),back=replacementFaces28(w,b,a,{experimental:true});
const gate=check(w,issuedOverlay28(w,a),issuedOverlay28(w,b),p.bounds,forward);eq(gate.changed,9);const inverse=new Map(back.rows.map(v=>[key(v.x,v.y,v.z,v.face),v]));for(const r of forward.rows){const v=inverse.get(key(r.x,r.y,r.z,r.face));ok(v);eq(v.before,r.after);eq(v.after,r.before);}
const s=make(1900),plan=elevatedFamily22(s,-1128,-5016,{experimental:true,family:'exchange'}),overlay=familyOverlay22(s,plan,{experimental:true}),request={plan,variant:'surface22'},cells=overlay.cells,bounds={L:Math.min(...cells.map(v=>v.x)),R:Math.max(...cells.map(v=>v.x)),F:Math.min(...cells.map(v=>v.z)),B:Math.max(...cells.map(v=>v.z)),minY:Math.min(...cells.map(v=>v.y)),maxY:Math.max(...cells.map(v=>v.y))};
const natural=check(s,s,overlay,bounds,replacementFaces28(s,null,request,{experimental:true}));ok(natural.natural>0,'actual positive natural-neighbor fixture');
const pair=diagnoseUnderground25(s,1952,-40,-3520,{experimental:true,kind:'entry-trial',rotation:1}).plan,q=naturalBody27(s,pair,{experimental:true,open:true}),closed=naturalBody27(s,pair,{experimental:true});
let state=puzzleStart22(5,28);for(const i of [0,0,1,1,2,2]){const d=q.view.devices[i],e={room:state.room,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision,device:d.id,position:d.approach,origin:{x:d.approach.x+.5,y:d.approach.y+1.5,z:d.approach.z+.5},target:{x:d.interaction.x+.5,y:d.interaction.y+.5,z:d.interaction.z+.5},action:d.action,weightObserved:true,weight:1};const hit=naturalRay27(q,e.origin,e.target);ok(hit);eq([hit.x,hit.y,hit.z],[d.interaction.x,d.interaction.y,d.interaction.z]);hits++;eq(observedNaturalDevice27(closed,state,e),null);const next=observedNaturalDevice27(q,state,e);ok(next);state=next;actions++;}ok(state.complete);
console.log(JSON.stringify({checks,gate,natural,actions,hits}));
