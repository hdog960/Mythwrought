import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {originalModuleStaticPlacements} from './src/civilization/settlement-materializer.mjs';
const root=process.env.TMPDIR+'/frozen';
for(const name of readdirSync(root)){
 const data=readFileSync(root+'/'+name),ver=createHash('sha256').update(data).digest('hex'),b=JSON.parse(data);
 const byAt=new Map(b.modules.flatMap(m=>m.cells.map(c=>[c.slice(0,3).join(),c[3]])));
 let receiver='accepted';try{originalModuleStaticPlacements(b,ver);}catch(e){receiver=e.message;}
 const rows=b.modules.flatMap(m=>m.cells.filter(r=>r[3]==='pack5:081').map(([x,y,z])=>({role:m.role,below:byAt.get([x,y-1,z].join())??'air'})));
 const count=(role,a)=>rows.filter(c=>c.role===role&&c.below===a).length;
 console.log(JSON.stringify({id:b.id,ver,tiles:rows.length,floorOnStone:count('floor','builtin:stone'),roofAboveAir:count('roof','air'),roofAboveMasonry:count('roof','pack1:002'),receiver}));
}
