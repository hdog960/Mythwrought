import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registeredSchoolWindow} from '../tools/civilization/registered-school-window.mjs';
import {nativeOwnerGeometry,digest} from '../tools/civilization/prestige-owner-claims.mjs';
import {storageForVillageImage} from '../tools/civilization/village-plot-replay.mjs';
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {inspectPrimarySettlementSite} from '../src/civilization/site-discovery.mjs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';

const read=(dir,name)=>readFileSync('docs/developer-checkpoints/evidence/2026-12-'+dir+'/'+name+'.json');
const target='25/claude-schoolhouses/mountain-large-01',other='26/claude-remaining-schoolhouses/mountain-large-04';
const job=JSON.parse(read(target,'job-ready-receipt')),base=JSON.parse(read(other,'job-ready-receipt'));
const pair=JSON.parse(read(other,'pair')),report=JSON.parse(read(other,'native'));
const scope=villagePlacementStageScope(pair.placement),region=[0,-12];
const course=report.results[0].accepted.institutionRoad.course;
const g=nativeOwnerGeometry(pair,base.entry.placement,course);
const checkCurrent=()=>assert.equal(digest(read(other,'pair')),base.typedPins[1]);
const occupied=(x,z)=>x>=238&&x<334&&z>=-8767&&z<-8676||g.road.some(([a,,b])=>x===a&&z===b);
const opts=()=>({checkCurrent,occupied,reach:50,deadline:performance.now()+87500});

test('a changed school, contract or turn cannot borrow this registration',()=>{
  for(const edit of [{sourceVersion:base.entry.sourceVersion},{setbacks:0},{orientations:[1]}]){
    const copy=structuredClone(job);
    Object.assign(copy.entry.placement,edit);
    assert.throws(()=>registeredSchoolWindow(scope,region,copy,opts()),/Unregistered school/);
  }
});
test('reject original seed, undersized hill window, oversized reach and expired deadline before survey',()=>{
  const select=(world,change)=>registeredSchoolWindow(world,region,job,{...opts(),...change});
  assert.throws(()=>select(job.sites[0].scope,{}),/Original seed/);
  for(const reach of [35,193])assert.throws(()=>select(scope,{reach}),/Invalid hill survey reach/);
  assert.throws(()=>select(scope,{deadline:0}),/Invalid lot deadline/);
  assert.throws(()=>select(scope,{checkCurrent(){throw Error('stale archive');}}),/stale archive/);
});
test('actual same-region school has five road columns and missing paving fails closed',()=>{
  assert.deepEqual([g.origin,g.dimensions,g.turns],[[238,14,-8767],[96,23,91],0]);
  assert.equal(g.road.length,5);
  assert.throws(()=>nativeOwnerGeometry(pair,base.entry.placement,course.filter(([x])=>x!==252)),/missing a paved column/);
});
test('stock Mountain Town descriptor survives primary refusal and returns only a nomination',()=>{
  const options=opts();
  const {before}=openVillagePlacementStage(pair.placement,scope).stage;
  const storage=storageForVillageImage(scope.seed,before);
  const {world,source}=openM2World(storage,planM2WorldChoice(String(scope.seed)));
  assert.equal(source,'primary');
  assert.equal(inspectPrimarySettlementSite(world,...region).refusal.reason,'excess-relief');
  mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:true});
  const pick=registeredSchoolWindow(world,region,job,options);
  assert.deepEqual(pick.site,report.site);
  assert.deepEqual([pick.minimum,pick.reach,pick.center,pick.grantsPlacementAuthority],[36,50,[251,-8535],false]);
  assert.deepEqual(pick.args,['--town-institution-probe','--turn=0','--capture-public-approach-course',
    '--terrain-reach=50','--terrain-center=251,-8535']);
  assert.equal(JSON.stringify(world.save()),before.base[0]);
});
