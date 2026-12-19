import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {traverseRetainedDescent} from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import {collides} from '../../src/voxel.mjs';
import { review } from '../../assets/civilization/seed180-brookmere/review.mjs';

const [output]=process.argv.slice(2);
assert.ok(output,'Pass a fresh original Pearvesper interior report path');
const t=performance.now();
const read=path=>JSON.parse(gunzipSync(readFileSync(new URL('../../'+path,import.meta.url))));
const {paved}=read('docs/developer-checkpoints/evidence/2026-12-10/v410-brookmere-after-larkhollow.stage.json.gz');
const bp=read('assets/civilization/seed180-brookmere/8ed1cf1ba89fe17bfbdbb3d881bebc6df0e2b13f78c50b3df3d8504bade3edf1.json.gz');
const pavedSha256=createHash('sha256').update(paved).digest('hex');
assert.equal(pavedSha256,review.pavedStageSha256);
assert.equal(createHash('sha256').update(JSON.stringify(bp)).digest('hex'),
  '8ed1cf1ba89fe17bfbdbb3d881bebc6df0e2b13f78c50b3df3d8504bade3edf1');
const at=tradePlacementTransform(bp,{origin:[3418,8,-1116],turns:2});
const result=await inspectSavedVillageStage(paved,world=>{
  const start={x:3441,feet:10,z:-1092};
  function routeBetween(from,to){
    const key=({x,z})=>[x,z].join(',');
    const visited=new Set([key(from)]), open=[[from]];
    while(open.length) {
      const path=open.shift(),last=path.at(-1);
      if(key(last)===key(to))return {path,reached:visited.size,forward:traverseRetainedDescent(world,path),reverse:traverseRetainedDescent(world,path.toReversed())};
      for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
        const next={x:last.x+dx,feet:10,z:last.z+dz};
        if(visited.has(key(next))||next.x<3418||next.x>=3458||next.z< -1116||next.z>= -1089)continue;
        const {x,feet,z}=next;
        if(collides(world,x+.5,feet,z+.5)||!collides(world,x+.5,feet-.002,z+.5))continue;
        if(!traverseRetainedDescent(world,[last,next]).ok||!traverseRetainedDescent(world,[next,last]).ok)continue;
        visited.add(key(next));open.push([...path,next]);
      }
    }
    return {reason:'no-native-connected-route',reached:visited.size};
  }
  return bp.routeTargets.filter(row=>row.name.includes('offering')||row.name.includes('altar')).map(({name,x,y,z})=>{
    const [wx,feet,wz]=at([x,y,z]),destination={x:wx,feet,z:wz};
    const fixture=at([x,y,z+1]);
    return {name,destination,fixture,fixtureRecord:world.manual14Layer?.get(fixture)??world.pack5Layer?.cell?.(fixture)??world.get(...fixture),
      ...routeBetween(start,destination)};
  });
});
assert.deepEqual(result.map(row=>[row.name,row.path?.length]),[
  ['West fruit offering room',25],['Southeast harvest altar',36],
]);
assert.ok(result.every(row=>row.forward.ok&&row.reverse.ok));
const report={evidence:'v410-brookmere',scope:'seed 180 v45',pavedSha256,
  elapsedMs:Math.round(performance.now()-t),result};
writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({pavedSha256,paths:result.map(row=>[row.name,row.path.length]),elapsedMs:report.elapsedMs}));
