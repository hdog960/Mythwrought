import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {architecture13} from '../src/aetherwilds/architecture-thirteen.mjs';
import {diagnoseFamily29,familyUnderground29} from '../src/aetherwilds/underground-family-twentynine.mjs';
const specs=[[5,2820,-3400,-46,-3800,0],[0,2820,-696,-65,-3752,1],[2,2820,-2232,-65,-2600,1],[1,2820,-1096,-51,40,0],[3,2821,824,-59,3112,3],[4,2823,-2248,-60,-2984,3],[5,2800,1224,-64,-3416,1],[0,2911,3912,-60,-680,1],[1,2900,3896,-63,856,2],[3,2903,56,-64,2008,3],[4,2900,-712,-63,424,3],[2,2803,3896,-60,3496,3]];
let checks=0,attempts=0,carved=0,lined=0,positions=0;const found=new Map(),reasons={},worlds=new Map();const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(const [b,seed,x,y,z,r] of specs){
 if(!worlds.has(seed))worlds.set(seed,createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}));const w=worlds.get(seed);
 for(const kind of ['family13a','family13b']){
 const id=architecture13(b,kind==='family13a'?2:3).id;if(found.has(id))continue;
 for(const rotation of [r,(r+1)%4,(r+3)%4,(r+2)%4]){
 attempts++;const {reason,plan:p}=diagnoseFamily29(w,x,y,z,{experimental:true,kind,rotation});reasons[reason]=(reasons[reason]??0)+1;if(!p)continue;
 const o=familyUnderground29(w,p,{experimental:true});eq(p.roomIds,[id]);eq(o.changes.length,p.changes);
 for(const v of o.changes){eq(w.cell(v.x,v.y,v.z),v.old);ok(v.old==='aw:air'||v.old===w.surface(v.x,v.z).stone);eq(o.cell(v.x,v.y,v.z),v.material);}
 for(const v of p.route){ok(o.cell(v.x,v.y-1,v.z)!=='aw:air');eq(o.cell(v.x,v.y,v.z),'aw:air');eq(o.cell(v.x,v.y+1,v.z),'aw:air');positions++;}
 found.set(id,{id,biome:BIOMES[b],seed,x,y,z,rotation,carved:p.carved,lined:p.lined});carved+=p.carved;lined+=p.lined;break;
 }
 }
}
ok(found.size>0);console.log(JSON.stringify({checks,attempts,reasons,carved,lined,positions,witnesses:[...found.values()],missing:BIOMES.flatMap((_,b)=>[2,3].map(k=>architecture13(b,k).id)).filter(id=>!found.has(id))}));
