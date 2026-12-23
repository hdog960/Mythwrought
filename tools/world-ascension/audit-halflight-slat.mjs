import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {FourRegionWorld,fourRegionProfile} from '../../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {observeFrontierHarvest} from '../../src/veilreach-expansion/gleamstep-harvest.mjs';
import {frontierNativeMaterial} from '../../src/veilreach-expansion/frontier-material-sources.mjs';
import {worldGeneratorForStructure} from '../../src/veilreach-expansion/frontier-structure-catalog.mjs';
assert.ok(process.argv[2],'Pass a fresh Halflight slat source report path');
const output=process.argv[2],seed=27206,generator=worldGeneratorForStructure('halflight-cairns');
const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const saved=JSON.stringify(world.save()),records=[];
for(const x of [38,40,42]){
 const cell=[x,9,94],stance=[x-.5,8,93.5],aim=cell.map(n=>n+.5);
 const eye=[stance[0],9.55,stance[2]],ray=aim.map((n,i)=>n-eye[i]),length=Math.hypot(...ray);
 const player={x:stance[0],feet:stance[1],z:stance[2],onGround:true};
 const request={world,player,eye,direction:ray.map(n=>n/length),residentAt:()=>true,creative:false,revision:0};
 const source=frontierNativeMaterial(world,cell),observed=observeFrontierHarvest(request);
 assert.deepEqual(observed?.cell,cell);
 assert.equal(source.item.id,'artifice:material:dry-twig');
 assert.equal(source.source,'harvest:woodcutting:fallen-giant-bough');
 assert.equal(observeFrontierHarvest({...request,residentAt:(...row)=>row.join()!==cell.join()}),null);
 assert.equal(observeFrontierHarvest({...request,creative:true}),null);
 records.push({cell,stance,eye,aim,distance:observed.distance,supports:source.witness,source:source.source,itemId:source.item.id});
}
assert.equal(JSON.stringify(world.save()),saved);
const [wedgeTwig,...twigs]=records;
await writeFile(output,JSON.stringify({seed,generator,wedgeTwig,twigs,saveUnchanged:true},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,generator,exact:records.map(r=>r.cell),unchanged:true}));
