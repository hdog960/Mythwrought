import test from'node:test';import assert from'node:assert/strict';import{openPendingStable,verifiedStablePenColumns}from'../tools/civilization/prepare-initial-stable.mjs';import{ochreshadeSource}from'../tools/civilization/pending-ochreshade-stable-source.mjs';import{duneshadeFourBaySource}from'../tools/civilization/pending-duneshade-four-bay-source.mjs';const builder=process.env.BUILDER;
test('actual Ochreshade source exact stock turn1 pen-coordinate comparison covers both true pens and rejects wrong turn or omitted cell',{skip:!builder},async()=>{
 const s=await openPendingStable(builder,ochreshadeSource),plot={canonicalId:ochreshadeSource.canonicalId,sourceVersion:ochreshadeSource.sourceVersion,turns:1,origin:[1879,10,7273]},overlay=s.mount(s.blueprint);
 assert.deepEqual(s.policy.columnsByPen.map(p=>p.length),[33,38]);for(const[i,rows]of s.sourcePolicy.columnsByPen.entries()){
 const certified=rows.map(([x,z])=>({at:[x,1,z]})),expected=s.policy.columnsByPen[i];assert(verifiedStablePenColumns({overlay,plot,certified,expected}));
 assert.throws(()=>verifiedStablePenColumns({overlay,plot:{...plot,turns:0},certified,expected}));
 assert.throws(()=>verifiedStablePenColumns({overlay,plot,certified:certified.slice(1),expected}));
 }
 const d=await openPendingStable(builder,duneshadeFourBaySource),zero={origin:[100,10,100],turns:0};
 for(const rows of d.policy.columnsByPen)assert(verifiedStablePenColumns({overlay:d.mount(d.blueprint),plot:zero,certified:rows.map(([x,z])=>({at:[x,1,z]})),expected:rows}));
});
