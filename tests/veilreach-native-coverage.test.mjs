import assert from 'node:assert/strict';
import test from 'node:test';
import {coverageViews,coverageWorld,sampleUpperCoverage} from './helpers/veilreach-native-coverage.mjs';

test('ordinary upper terrain requires more than eight independently visible sections',()=>{
  const world=coverageWorld(),aspect=532/306;
  const position={x:57.5,feet:126.01,z:39.5};
  const results=new Map(coverageViews.map(view=>[
    view.name,sampleUpperCoverage(world,{...position,...view,
      x:view.x===undefined?position.x:view.x+.5,z:view.z===undefined?position.z:view.z+.5},aspect),
  ]));
  const down=results.get('downward-west');
  assert.ok(down.near.length>8,'The reproduced frame must exceed the physical eight-owner GPU budget');
  const close=down.near.find(owner=>owner.key==='sky:3,2,5');
  assert.ok(close?.rays>=50&&close.distance<14,'The previous fix omitted a large patch of nearby original rock');
  assert.ok(down.wide.some(owner=>owner.distance>60));
  assert.ok(down.upperHits<down.rays,'The source also has genuine openings in the same frame');
  assert.ok(results.get('sideways-below-horizon').near.length>8,'Near coverage cannot depend on only a steep downward view');
  for(const [name,result] of results)assert.ok(result.near.length>0,`No actual terrain witnessed for ${name}`);
});
