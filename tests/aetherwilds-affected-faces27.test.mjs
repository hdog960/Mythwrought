import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseUnderground25} from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import {undergroundPuzzle27} from '../src/aetherwilds/regional-underground-twentyseven.mjs';
import {undergroundStaging26} from '../src/aetherwilds/underground-staging-twentysix.mjs';
import {affectedFaces27} from '../src/aetherwilds/affected-faces-twentyseven.mjs';
let checks=0,faces=0,natural=0,sections=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const make=seed=>createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),w=make(2700),p=diagnoseUnderground25(w,-2616,-61,1624,{experimental:true,kind:'entry-trial',rotation:1}).plan;
const o=undergroundPuzzle27(w,p,{experimental:true,open:true}),r=affectedFaces27(w,p,{experimental:true,variant:'open'});ok(r,'issued face result');ok(r.rows.length>0,'visible differences');
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],key=(x,y,z,f)=>[x,y,z,f].join(','),m=new Map(r.rows.map(v=>[key(v.x,v.y,v.z,v.face),v])),changed=new Set(o.changes.map(v=>[v.x,v.y,v.z].join(','))),ss=new Set();let count=0,naturalExpected=0;
for(let z=p.bounds.F-1;z<=p.bounds.B+1;z++)for(let y=p.bounds.minY-1;y<=p.bounds.maxY+1;y++)for(let x=p.bounds.L-1;x<=p.bounds.R+1;x++){
 const a=w.cell(x,y,z),b=o.cell(x,y,z);
 for(let f=0;f<6;f++){const [dx,dy,dz]=dirs[f],before=a!=='aw:air'&&w.cell(x+dx,y+dy,z+dz)==='aw:air'?a:null,after=b!=='aw:air'&&o.cell(x+dx,y+dy,z+dz)==='aw:air'?b:null;if(before===after)continue;
 const v=m.get(key(x,y,z,f));ok(v,'missing face');eq(v.before,before);eq(v.after,after);const untouched=!changed.has([x,y,z].join(','));eq(v.untouched,untouched);if(untouched)naturalExpected++;ss.add([Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(','));count++;}}
eq(count,r.rows.length);eq([...ss].sort(),r.sections);eq(r.natural,naturalExpected);faces=count;natural=r.natural;sections=ss.size;
const other=make(1900),pair=diagnoseUnderground25(other,1952,-40,-3520,{experimental:true,kind:'entry-trial',rotation:1}).plan,entry=diagnoseUnderground25(other,1952,-40,-3520,{experimental:true,kind:'dungeon-entry',rotation:1}).plan;
ok(pair&&entry,'overlap witnesses');ok(pair.id!==entry.id);const stage=undergroundStaging26(other,{experimental:true});ok(stage.replace(0,[{plan:entry,variant:'base'}]).ok);const before=stage.snapshot();eq(stage.replace(1,[{plan:pair,variant:'base'},{plan:entry,variant:'base'}]).reason,'spatial-conflict');eq(stage.snapshot(),before);
eq(affectedFaces27(other,p,{experimental:true,variant:'open'}),null);
console.log(JSON.stringify({checks,faces,natural,sections,overlap:true}));
