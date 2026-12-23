import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
const [output, fixturePath, ...extra] = process.argv.slice(2);
assert.ok(output && fixturePath && !extra.length, 'Pass OUTPUT and the signed Sunbarter fixture');
const began=performance.now();
const native = JSON.parse(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-sunbarter-v1276-city-two-worker-recovery-native.json',import.meta.url)));
const { placement,paved: paving }=JSON.parse(gunzipSync(await readFile(fixturePath)));
assert.ok(consecutiveVillageRoadStages(placement,paving,native.scope));
const { stage }=openVillagePlacementStage(paving,native.scope);
const storage=storageForVillageImage(native.scope.seed,stage.staged);
const { source,world }=openM2World(storage,planM2WorldChoice(String(native.scope.seed)));
assert.equal(source,'primary');
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const frontages=native.workers.map(({id,publicCell:[x,feet,z]})=>{
  for(const [dx,dz] of [[-1,0],[0,-1],[0,1],[1,0]]) {
    const route=[{x:x+dx,feet,z:z+dz},{x,feet,z}];
    const forward=traverseRetainedDescent(world,route), reverse=traverseRetainedDescent(world,route.toReversed());
    if(forward.ok&&reverse.ok) return {id,route,forward,reverse};
  }
  throw Error('No naturally supported original public frontage for '+id);
});
const report={scope:native.scope,placement:native.placementSha256,paving:native.pavementSha256,pavingCells:stage.road.length,frontages,elapsedMilliseconds:Math.round(performance.now()-began)};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
