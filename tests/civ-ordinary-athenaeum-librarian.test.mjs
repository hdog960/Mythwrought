import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import { BLOCK } from '../src/voxel.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import {ordinaryAthenaeumSource as s,ordinaryAthenaeumWorkday as w,readOrdinaryAthenaeumCustody,inspectOrdinaryAthenaeumRoute,openOrdinaryAthenaeum} from '../src/civilization/ordinary-athenaeum-librarian.mjs';
import {villagePlacementReceiptReference} from '../src/civilization/placement-stage.mjs';

const directory=new URL('../assets/civilization/seed27193-v55-temperate-town/',import.meta.url);
const sha=b=>createHash('sha256').update(b).digest('hex');
const bytes=gunzipSync(await readFile(new URL(s.sourceVersion+'.json.gz',directory)));
assert.equal(sha(bytes),s.sourceVersion);
const blueprint=JSON.parse(bytes);
const settlement='civ:surface-v1:27193:-3:-1';
const scope={site:settlement,seed:27193,generator:'mythwrought-world-ascension-v120'};
const origin=[-1920,9,-384], plot={canonicalId:s.canonicalId,sourceVersion:s.sourceVersion,origin,turns:0};
const digest='a'.repeat(64),pave='b'.repeat(64),road=[-1907,10,-386],roadKey=road.join(',');
const reference=villagePlacementReceiptReference(scope,digest),roadRef=villagePlacementReceiptReference(scope,pave,'road');
const placement={revision:1,claim:scope.site,request:{source:'civ:placement',evidence:reference},
  outcome:JSON.stringify({reference,placements:[plot]})};
const paving={revision:2,claim:scope.site+':road',request:{source:'civ:road',evidence:roadRef},outcome:roadRef};
const receipts={scope,placement,paving,placementSha256:digest,pavedStageSha256:pave};
const row=JSON.parse(gunzipSync(await readFile(new URL('approvals.json.gz',directory)))).admissions.find(a=>a.canonicalId===s.canonicalId);
assert.equal(sha(JSON.stringify(row.placement)),s.placementContractSha256);
const entry={...row,biome:'temperate',size:'medium',category:'library',settlements:['town']};
const quote=world=>({world,receipts,roads:[roadKey],catalog:{get:id=>id===s.canonicalId?entry:null},isCurrent:()=>true});
function worldFixture({closed=false,missingTable=false,brokenFloor=false,roadMissing=false}={}){
  const byPoint=new Map(blueprint.cells.filter(c=>c.asset.startsWith('live:')).map(c=>[c.at.join(','),c.asset]));
  const local=(x,y,z)=>[x-origin[0],y-origin[1],z-origin[2]];
  const equal=(a,b)=>a.every((x,i)=>x===b[i]);
  return { seed:scope.seed,base:{generationProfile:{generator:scope.generator}},
    get(x,y,z) {
      if(equal([x,y,z],road))return roadMissing?0:71;
      const at=local(x,y,z),key=at.join(',');
      if(['15,2,6','15,3,6'].includes(key))return 67;
      if(brokenFloor&&key==='20,1,6')return 0;
      return ({'live:stone':BLOCK.STONE,'live:wood':BLOCK.WOOD})[byPoint.get(key)]??0;
    },
    getPack2State(x,y,z) {
      if(equal([x,y,z],road))return roadMissing?null:{id:71,rotation:0};
      const key=local(x,y,z).join(',');
      return ['15,2,6','15,3,6'].includes(key)?{id:67,rotation:1,variant:'standard',open:!closed}:null;
    },
    manual14Layer:{size:()=>0,get(at) {
      const key=local(...at).join(',');
      if(key==='3,3,1')return {numericId:159,orientation:0};
      if(key==='14,2,2'&&!missingTable)return {numericId:172,orientation:0};
      return null;
    }},
  };
}
test('exact frozen source has nine authored route stops and both historical fixture anchors',()=>{
 const cells=new Map(blueprint.cells.map(r=>[r.at.join(','),r]));
 assert.deepEqual(blueprint.bounds,[26,10,24]);
 assert.equal(cells.get('3,3,1').asset,'pack4:030');
 assert.equal(cells.get('14,2,2').asset,'pack4:059');
 assert.deepEqual(blueprint.openings.find(o=>o.at.join(',')==='15,2,6'),
   {kind:'door',at:[15,2,6],facing:'east',plannedClosure:'pack2:020'});
 assert.deepEqual(w.routeOffset[3],[15.5,2,6.6]);
 assert.equal(w.routeOffset.length,9);
 assert(w.routeOffset.every(p=>cells.get([Math.floor(p[0]),p[1]-1,Math.floor(p[2])].join(',')).asset==='live:wood'));
});
test('new Town adapter reads exact controlled current placement+paving and stock mounted route without gaining authority',async()=>{
 const world=worldFixture();
 const read=await readOrdinaryAthenaeumCustody(quote(world));
 assert.deepEqual(read,{plot,placementSha256:digest,pavedStageSha256:pave});
 const adjusted=inspectOrdinaryAthenaeumRoute(world,plot);
 assert(adjusted);assert.deepEqual(adjusted.routeOffset[0],w.routeOffset[0]);assert.deepEqual(adjusted.routeOffset.at(-1),w.routeOffset.at(-1));
 assert(adjusted.routeOffset[2][2]>.55&&adjusted.routeOffset[4][2]>.55);
 const fitted=inspectVillageWorkplaces(world,[plot],[adjusted]);
 assert.equal(fitted.length,1);
 assert.equal(fitted[0].route.length,9);
 assert.deepEqual(fitted[0].publicCell,[-1900,11,-378]);
});
test('foreign source/class/ledger, historic signed scope, change of contract and absent physical paving refuse',async()=>{
 const base=quote(worldFixture()), wrongScope={...scope,site:'civ:surface-v1:27193:-2:-4'};
 for(const change of [
    {catalog:{get:()=>({...entry,sourceVersion:'c'.repeat(64)})}},
    {catalog:{get:()=>({...entry,placement:{...entry.placement,setbacks:3}})}},
    {catalog:{get:()=>({...entry,settlements:['city']})}},
    {receipts:{...receipts,scope:wrongScope}},
    {receipts:{...receipts,paving:{...paving,revision:4}}},
    {receipts:{...receipts,paving:{...paving,outcome:'borrowed'}}},
    {receipts:{...receipts,placement:{...placement,request:{...placement.request,evidence:'other-site'}}}},
    {receipts:{...receipts,scope:{...scope,site:'civ:surface-v1:27193:-3:-2'}}},
    {world:worldFixture({roadMissing:true})},{isCurrent:()=>false},
    {roads:['-1800,10,-350']},
 ])assert.equal(await readOrdinaryAthenaeumCustody({...base,...change}),null);
});
test('closed original leaf, missing reception or broken floor does not register a librarian',async()=>{
 for(const options of [{closed:true},{missingTable:true},{brokenFloor:true}]){
   const world=worldFixture(options);
   assert.equal(inspectOrdinaryAthenaeumRoute(world,plot),null);
   const {roads,catalog}=quote(world);
   assert.equal(await openOrdinaryAthenaeum({getWorld:()=>world,isCurrent:()=>true,indexedDB:{open(){throw Error('unexpected registration');}}},receipts,{roads,catalog}),null);
 }
});


import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';
test('stock ordinary owner registers one visitor librarian; same ground alone, wrong or dormant worker are not a visit',async()=>{
 const world=worldFixture(),{roads,catalog}=quote(world),{indexedDB}=nativeJournalDatabases();
 const values=new Map();const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const visitor={x:-1899.5,feet:11,z:-377.5,onGround:true};let status,roleActive=true;
 const ports={getWorld:()=>world,isCurrent:()=>true,readPlayer:()=>visitor,readCitizen:()=>status,canTrade:()=>roleActive,indexedDB,storage};
 const visit=await openOrdinaryAthenaeum(ports,receipts,{roads,catalog});
 assert(visit);assert.equal(visit.citizen.registrationRevision,1);assert.equal(visit.citizen.placementRevision,1);
 assert.equal(visit.citizen.id,scope.site+':twin-wing-athenaeum:librarian');
 assert.equal(visit.observe(),null);
 status={registrationRevision:1,placementRevision:1,intent:'tend-reading-room',actor:{id:'controlled-observer',position:[-1899.5,11,-377.5],grounded:true,state:'dormant'}};
 assert.equal(visit.observe(),null);
 status.actor.state='idle';assert.equal(visit.observe()?.service,'library-visit');
 status.intent='tend-catalogue';assert.equal(visit.observe(),null);
 status.intent='tend-reading-room';visitor.x-=1;assert.equal(visit.observe(),null);visitor.x+=1;
 roleActive=false;assert.equal(visit.observe(),null);
 assert.equal(visit.commerce,undefined);
});
