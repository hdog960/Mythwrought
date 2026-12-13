import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const [checkout, output] = process.argv.slice(2);
const source = pathToFileURL(`${checkout}/src/`);
const [{createAetherwildsProvider},{createComposedWorld,composedVerdantArrivalAt},{physicalRegionAt}] = await Promise.all([
  import(new URL('aetherwilds/provider.mjs',source)),import(new URL('aetherwilds/composed-world.mjs',source)),
  import(new URL('world-height.mjs',source)),
]);
const seed=30248,generator='mythwrought-world-ascension-v56';
const provider=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true});
const composed=createComposedWorld(provider,{expandedMorphology:true});
const ordinary=composed.arrival();
const base=provider.arrival(),origin=[Math.floor(base.x),Math.floor(base.z)];
const module=new URL('world-ascension/aetherwilds-arrival.mjs?native-site-witness',source);
const marker='  const arrival = alternateVerdant ? composedVerdantArrivalAt(composed, 492, -438) : composed.arrival();';
const witness=Symbol.for('mythwrought-original-aetherwilds-30248-arrival');
const hook=registerHooks({load(url,context,nextLoad){
  const result=nextLoad(url,context);
  if(url!==module.href)return result;
  const code=Buffer.from(result.source).toString();
  assert.equal(code.split(marker).length,2);
  return {...result,source:code.replace(marker,
    '  const arrival = composedVerdantArrivalAt(composed,...globalThis[Symbol.for("mythwrought-original-aetherwilds-30248-arrival")]);')};
}});
const {createAetherwildsArrival}=await import(module);
hook.deregister();
let accepted, surveyed=0, physicallyUpper=0;
const refusals=[];
for(let distance=0;distance<=96&&!accepted;distance++){
  for(let z=-distance;z<=distance&&!accepted;z++)for(let x=-distance;x<=distance&&!accepted;x++){
    if(Math.max(Math.abs(x),Math.abs(z))!==distance)continue;
    surveyed++;
    const coordinate=[origin[0]+x,origin[1]+z];
    const proposal=composedVerdantArrivalAt(composed,...coordinate);
    if(!proposal||physicalRegionAt(proposal.x,proposal.feet,proposal.z)?.kind!=='upper')continue;
    physicallyUpper++;
    globalThis[witness]=coordinate;
    try{
      const arrival=createAetherwildsArrival(seed,{generator});
      assert.deepEqual(arrival.arrival,proposal);
      const stage=arrival.stageArrival();
      accepted={coordinate,distance,arrival:arrival.arrival,budget:stage.budget,
        owners:stage.batch.map(mesh=>({key:mesh.key,bytes:mesh.vertices.byteLength}))};
    }catch(error){
      if(error.code==='ERR_ASSERTION')throw error;
      refusals.push({coordinate,reason:error.message});
    }
  }
}
delete globalThis[witness];
const report={seed,generator,origin,ordinary,ordinaryRegion:physicalRegionAt(ordinary.x,ordinary.feet,ordinary.z),
  surveyed,physicallyUpper,refusals,accepted,scope:'Native generated position and exact existing body, rod and renderer owners'};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
