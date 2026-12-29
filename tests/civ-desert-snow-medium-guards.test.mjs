import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {deriveGuardPost,createGuardRoutine,createGuardDutyCheck} from '../src/civilization/barracks-guard-post.mjs';
import {originalModuleStaticPlacements} from '../src/civilization/settlement-materializer.mjs';
import {smallBarracksSource,hasBarracksPaving} from '../src/civilization/small-barracks-sources.mjs';
import {VILLAGE_ROAD_PAVING_ID} from '../src/civilization/village-road.mjs';

const fixtures = [
  {biome:'desert',room:'sunward-command-balcony',origin:[-1141,10,1037],post:[-1101.5,11.5,1072.5],
    slabs:655,length:45,roads:['-1113,10,1100','-1114,10,1100','-1115,9,1100']},
  {biome:'snow',room:'windward-command-platform',origin:[1874,9,-1986],post:[1910.5,10.5,-1940.5],
    slabs:672,length:54,roads:['1900,9,-1921','1899,9,-1921','1898,8,-1921']},
];
for(const {biome,room,origin,post,slabs,length,roads} of fixtures) {
  const bytes=gunzipSync(readFileSync(new URL('./fixtures/barracks/'+biome+'-medium-1.json.gz',import.meta.url)));
  const source=JSON.parse(bytes),version=createHash('sha256').update(bytes).digest('hex');
  test(biome+' medium 1 binds only the authored equipment and loaded footings',()=>{
    assert.equal(source.id,'r3:barracks:'+biome+':medium:1');
    assert(smallBarracksSource(source.id,version,biome));
    assert(!smallBarracksSource(source.id,version,biome==='snow'?'desert':'snow'));
    const cells=originalModuleStaticPlacements(source,version);
    const trim=cells.filter(c=>c.asset.startsWith('pack5:'));
    assert.equal(trim.length,6);
    assert(trim.every(c=>c.role==='equipment-store' && c.asset==='pack5:079' &&
      c.variant==='chalk-lime-oak-backed' && c.orientation==='east'));
    const paired=cells.filter(c=>c.variant==='paired-stone-slab');
    assert.equal(paired.length,slabs);
    const loaded=new Set(source.modules.filter(m=>['wall','room-bulkhead','equipment-store','regional-eave-pier'].includes(m.role))
      .flatMap(m=>m.cells.filter(c=>c[1]===2).map(([x,,z])=>[x,1,z].join())));
    assert(paired.every(c=>c.role==='floor' && c.asset==='pack1:007' && loaded.has(c.at.join())));
    const edited=structuredClone(source);
    edited.modules.flatMap(m=>m.cells).find(c=>c[3]==='pack5:079')[0]++;
    assert.throws(()=>originalModuleStaticPlacements(edited,version),/Barracks source changed|Foreign barracks surface/);
  });
  test(biome+' medium 1 requires the registered guard grounded at the right post and every road cell',()=>{
    const route=deriveGuardPost(source);
    assert.deepEqual([route.musterSpace,route.postRoom,route.course.length],['main-muster',room,length]);
    const [ox,oy,oz]=origin;
    const guardId='guard',registrationRevision=1;
    const routine=createGuardRoutine(route,{playerAt:([x,y,z])=>[ox+x,oy+y-.5,oz+z]},{guardId,placementDigest:'fixture'});
    assert.equal(routine.assignment.occupation,'barracks-guard');
    assert.deepEqual(routine.station,post);
    const guard={registrationRevision,intent:'on-duty',actor:{position:post,state:'idle',grounded:true}};
    const onDuty=createGuardDutyCheck({guardId,registrationRevision,routine,readCitizen:id=>id===guardId?guard:null});
    assert(onDuty());
    guard.actor.position=routine.home;
    assert(!onDuty());
    guard.actor.position=post;
    guard.registrationRevision++;
    assert(!onDuty());
    const laid=new Set(roads);
    const world={get:(...p)=>laid.has(p.join())?VILLAGE_ROAD_PAVING_ID:0};
    assert(hasBarracksPaving(world,roads));
    for(const cell of roads){
      laid.delete(cell);
      assert(!hasBarracksPaving(world,roads));
      laid.add(cell);
    }
  });
}
