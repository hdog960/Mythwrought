import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {auditWorldTree10} from '../src/aetherwilds/world-trees-ten.mjs';
import {guardedTree11,planTreeSite11,CULTURE_MODELS11} from '../src/aetherwilds/settlement-eleven.mjs';
let checks=0,treeCells=0,guardCells=0,homes=0,sites=0;const ok=(v,msg)=>{assert.ok(v,msg);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
for(let b=0;b<6;b++){const a=guardedTree11(b),v=auditWorldTree10(a);eq(v.cells,v.grounded);eq(v.clear,v.route);eq(v.steps,v.route-1);eq(v.homes,4);const set=new Set(a.cells.map(v=>[v.x,v.y,v.z].join(',')));for(const g of a.guards){ok(set.has([g.x,g.y,g.z].join(',')));ok(set.has([g.x,g.y-1,g.z].join(',')));}treeCells+=v.cells;guardCells+=a.guards.length;homes+=v.homes;}
const variants=new Set();for(let seed=1200;seed<1212&&variants.size<6;seed++){const base=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(base);
 for(let j=-12;j<=12&&variants.size<6;j++)for(let i=-12;i<=12&&variants.size<6;i++){const p=planTreeSite11(w,i,j,{experimental:true});if(!p)continue;sites++;variants.add(p.variant);ok(p.y+p.tree.height<=254);ok(p.high-p.low<=12);ok(p.foundationColumns>0);eq(planTreeSite11(w,i,j),null);}
}
ok(sites>0);eq(CULTURE_MODELS11.length,18);eq(new Set(CULTURE_MODELS11.map(v=>v.id)).size,18);for(const c of CULTURE_MODELS11)for(const p of c.body)ok(p.w>0&&p.h>0&&p.d>0);
console.log(JSON.stringify({checks,treeCells,guardCells,homes,sites,variants:[...variants]}));
