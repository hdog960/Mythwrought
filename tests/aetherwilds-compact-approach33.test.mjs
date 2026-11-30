import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33,approachAllows33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
const make=seed=>createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
for(const [seed,x,y,z,rotation] of [[2900,3896,-63,856,2],[2803,3896,-60,3496,3]]){
 const w=make(seed),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan;
 const q=reserveCompactApproach33(w,p,{experimental:true});assert.ok(q);assert.equal(q.path.length,25);
 const closed=compactOverlay33(w,p,{experimental:true}),open=compactOverlay33(w,p,{experimental:true,open:[0,1,2]});
 assert.ok(approachAllows33(w,p,q,closed.changes,{experimental:true}));assert.ok(approachAllows33(w,p,q,open.changes,{experimental:true}));
 for(const c of q.cells){assert.equal(w.cell(c.x,c.y,c.z),c.material);assert.equal(open.cell(c.x,c.y,c.z),c.material);assert.equal(approachAllows33(w,p,q,[{...c,material:'aw:air'}],{experimental:true}),false);}
 for(let i=1;i<q.path.length;i++){const a=q.path[i-1],b=q.path[i];assert.equal(Math.abs(a.x-b.x)+Math.abs(a.z-b.z),1);assert.equal(a.y,b.y);}
 assert.equal(approachAllows33(w,p,{...q},[],{experimental:true}),false);assert.equal(approachAllows33(make(seed),p,q,[],{experimental:true}),false);
 assert.equal(approachAllows33(w,{...p},q,[],{experimental:true}),false);assert.equal(approachAllows33(w,p,q,[],{}),false);
 console.log(JSON.stringify({seed,path:q.path.length,reserved:q.cells.length}));
}
