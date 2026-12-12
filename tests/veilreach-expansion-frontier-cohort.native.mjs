import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,collides} from '../src/voxel.mjs';
import {stepPlayer,waterImmersion} from '../src/physics.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as generator} from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {openFrontierArchipelago,openFrontierLandform,readArchipelagoLift} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {openGleamstepLensSource} from '../src/veilreach-expansion/needlewatch-source.mjs';

const cohort=Object.freeze([
  [-1247,'windfold-chain','shore-needle'],[-757,'lattice-sound','wide-bell-bowl'],
  [27070,'cloudwell-ring','stone-sheets-above-the-bowl'],[27193,'terrace-pilgrimage','folded-cloudwall'],
  [28473,'lockwater-courts','wind-etched-plateau'],[29705,'storm-outworks','lightwell-stepped-bowl'],
  [30231,'oldstone-signal','nested-basin-gates'],[32050,'whiteglass-loom','ringed-lee-ramps'],
  [32231,'obsidian-steps','five-notched-teeth'],[38131,'keel-channel','three-stacked-overhangs']
]);

test('ten already admitted native seeds preserve earlier upper sources during expanded round trips',t=>{
  for(const [seed,layout,landform] of cohort){
    const natural=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
    const baseline=openGleamstepLensSource(seed,natural);
    for(const source of [openFrontierArchipelago(seed,natural,layout),openFrontierLandform(seed,natural,landform)]){
      assert.equal(source.profile.seed,seed);
      assert.ok(source.archipelago,`${seed} ${source.profile.sourceVersion}`);
      for(const key of ['gate','ravine','needlewalk']){
        assert.deepEqual(source[key],baseline[key],`${seed} ${key}`);
        const site=baseline[key];
        if(!site)continue;
        for(let dy=-3;dy<=3;dy++)
          assert.equal(source.get(site.x,site.floor+dy,site.z),baseline.get(site.x,site.floor+dy,site.z),`${seed} ${key}`);
      }
      const approach=source.archipelago.approach;
      const world={get:(x,y,z)=>source.get(x,y,z)||natural.get(x,y,z),getPack2State:(...cell)=>natural.getPack2State(...cell)};
      const pose={x:approach.x,z:approach.z,feet:approach.lower,yaw:Math.PI/2,onGround:true,vX:0,vY:0,vZ:0};
      const advance=(input={})=>stepPlayer(world,pose,input,1/60,p=>readArchipelagoLift(source,p));
      assert.equal(waterImmersion(world,pose),0);
      advance({jump:true});
      for(let i=0;i<1400&&Math.abs(pose.feet-approach.upper)>.003;i++)
        assert.equal(advance().ceiling,false);
      assert.ok(Math.abs(pose.feet-approach.upper)<.003,`${seed} upper ${source.profile.sourceVersion}`);
      const [first]=source.archipelago.islands;
      for(let i=0;i<1400&&pose.x<first.x+.45;i++)advance({forward:1});
      assert.ok(pose.onGround&&Math.abs(pose.x-first.x-.5)<.15);
      assert.equal(collides(world,pose.x,pose.feet,pose.z),false);
      assert.equal(source.get(first.x,first.floor,first.z)===BLOCK.AIR,false);
      pose.yaw=-Math.PI/2;
      for(let i=0;i<1400&&pose.x>approach.x-.024;i++)advance({forward:1});
      assert.ok(readArchipelagoLift(source,pose));
      advance({jump:true});
      for(let i=0;i<1400&&pose.feet>approach.lower+.003;i++)advance();
      assert.ok(pose.onGround&&Math.abs(pose.feet-approach.lower)<.003);
      assert.equal(waterImmersion(world,pose),0);
      t.diagnostic(JSON.stringify({seed,profile:source.profile.sourceVersion,dryY:approach.lower,
        position:[first.x,first.floor,first.z],historic:['gate','ravine','needlewalk'].filter(key=>Boolean(baseline[key]))}));
    }
  }
});
