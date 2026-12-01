import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57} from '../src/aetherwilds/folded-primary-fiftyseven.mjs';
import {diagnoseFoldedBranch59} from '../src/aetherwilds/folded-branches-fiftynine.mjs';
import {diagnoseFoldedDescendant60} from '../src/aetherwilds/folded-descendants-sixty.mjs';
import {diagnoseFoldedExpansion61,expansionOverlay61} from '../src/aetherwilds/folded-expansion-sixtyone.mjs';
import {supportedStairRoute54} from '../src/aetherwilds/vertical-wing-fiftyfour.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan,bs=['crossing','reservoir'].map((kind,i)=>diagnoseFoldedBranch59(w,p,{experimental:true,kind,maxAttempts:i?1:22}).plan),a=diagnoseFoldedDescendant60(w,p,bs,{experimental:true,kind:'archive',maxAttempts:2}).plan;
const prior=[];
for(const expected of [{"kind":"workshop","mode":"side","reason":"admitted","attempts":15,"columns":735,"reasons":{"prior-volume":14},"doors":34,"id":"aw:folded-primary57:1569980486:558:-148:1472:1:1:branch59:crossing:1:-10:6:0:descendant60:archive:-1:11:6:0:expansion61:side:0:workshop:-1:6:6:0","anchor":{"x":496,"y":-148,"z":1521},"route":37,"changes":4681,"authored":1322},{"kind":"observatory","mode":"side","reason":"admitted","attempts":18,"columns":757,"reasons":{"prior-volume":17},"doors":34,"id":"aw:folded-primary57:1569980486:558:-148:1472:1:1:branch59:crossing:1:-10:6:0:descendant60:archive:-1:11:6:0:expansion61:side:0:workshop:-1:6:6:0:expansion61:side:0:observatory:1:-8:6:0","anchor":{"x":465,"y":-148,"z":1529},"route":40,"changes":8056,"authored":1512}]){
 const d=diagnoseFoldedExpansion61(w,p,bs,a,prior,{experimental:true,kind:expected.kind,mode:expected.mode,maxAttempts:expected.attempts}),q=d.plan;
 assert.ok(q);assert.equal(q.id,expected.id);
 const before=expansionOverlay61(w,p,bs,a,prior,{experimental:true,open:prior.map(v=>v.id)}),next=[...prior,q],after=expansionOverlay61(w,p,bs,a,next,{experimental:true,open:next.map(v=>v.id)}),closed=expansionOverlay61(w,p,bs,a,next,{experimental:true,open:prior.map(v=>v.id)});
 assert.ok(after&&closed);assert.ok(supportedStairRoute54(after.cell,q.route));assert.ok(supportedStairRoute54(after.cell,[...q.route].reverse()));assert.ok(!supportedStairRoute54(closed.cell,q.route));
 const doors=new Set(q.door.map(v=>[v.x,v.y,v.z].join(',')));for(const v of before.changes)if(!doors.has([v.x,v.y,v.z].join(',')))assert.equal(after.cell(v.x,v.y,v.z),v.material);
 for(const b of [p,...bs,a,...prior])assert.ok(supportedStairRoute54(after.cell,b.route));
 assert.ok(after.changes.length<=96000);assert.equal(expansionOverlay61(w,p,bs,a,[...prior,{...q}],{experimental:true}),null);prior.push(q);
}
console.log('Session61 expansion qualified',prior.length);
