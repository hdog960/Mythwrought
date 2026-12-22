import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';
import {mountainV8Storage} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {withVillagePlacementOwner} from '../src/civilization/placement-owner.mjs';
import {recoverReviewedVillagePlacement} from '../src/civilization/service-placement.mjs';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {villagePlacementSaveKeys,readVillagePlacementSave} from '../src/civilization/placement-save-repair.mjs';
import {openM2World,planM2WorldChoice,saveM2World} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {openReviewedSettlementUpperAllowance,inspectReviewedSettlementUpperArchive,markReviewedUpperDraw} from '../src/civilization/reviewed-settlement-upper-allowance.mjs';
import {validateUpperSectionGeometry,UPPER_SECTION_BYTES} from '../src/world-height-budget.mjs';
import {createHash} from 'node:crypto';
const [pairFile,sourceFile,measurementFile]=process.argv.slice(2);
const measurementBytes=measurementFile&&read(measurementFile);
const pairBytes=read(pairFile),sourceBytes=read(sourceFile),a=JSON.parse(pairBytes),hash=x=>createHash('sha256').update(x).digest('hex');
const archive=await inspectReviewedSettlementUpperArchive(pairBytes,sourceBytes,measurementBytes);assert(archive);
const {stage}=openVillagePlacementStage(a.placement,a.scope);
const map=new Map(), raw={get length(){return map.size},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
const storage=mountainV8Storage(raw), scope={...a.scope,isolated:true};
const {indexedDB}=nativeJournalDatabases();
const verifyWriteAuthority=x=>x.seed===scope.seed&&x.generator===scope.generator&&x.isolated===true;
const opts={storage:raw,indexedDB,verifyWriteAuthority};
for(const [bank,keys] of Object.entries(villagePlacementSaveKeys(scope.seed,{includePack3:true})))
 keys.forEach((key,i)=>{const b=stage.before[bank][i];if(b!==null)storage.setItem(key,b);});
const prepared=await withVillagePlacementOwner({...opts,scope,isolated:true},o=>o.prepare(a.placement,{pavingRecord:a.paving}));
assert.equal(prepared.state,'prior');
const recovered=await recoverReviewedVillagePlacement({...opts,...scope,verifyReview:x=>x.scope.site===scope.site&&x.record===a.placement});
assert(recovered.ok,recovered.state);
const {world}=openM2World(storage,planM2WorldChoice(String(scope.seed)));
mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
let current=true;
const args={pairBytes,sourceBytes,measurementBytes,indexedDB,storage,world,isCurrent:w=>current&&w===world,
 location:{scope:a.scope,placementSha256:hash(a.placement),pavedStageSha256:hash(a.paving),roads:archive.road}};
const grant=await openReviewedSettlementUpperAllowance(args);assert(grant,'exact stock reviewer refused actual journals');
assert.deepEqual(grant.sectionKeys,archive.sectionKeys);
assert.equal(await openReviewedSettlementUpperAllowance({...args,location:{...args.location,roads:[]}}),null);
assert.equal(await openReviewedSettlementUpperAllowance({...args,location:{...args.location,pavedStageSha256:'0'.repeat(64)}}),null);
assert.equal(await openReviewedSettlementUpperAllowance({...args,location:{...args.location,scope:{...a.scope,site:a.scope.site+':9'}}}),null);
if(measurementBytes){
  assert.equal(await openReviewedSettlementUpperAllowance({...args,measurementBytes:undefined}),null);
  assert.equal(await openReviewedSettlementUpperAllowance({...args,measurementBytes:Buffer.concat([measurementBytes,Buffer.from(' ')])}),null);
}
const mesh=new Float32Array((measurementBytes?24640:25000)*9), accepted=mesh.byteLength;
const draw=(key=grant.sectionKey,vertices=mesh,submitKey=key)=>
 validateUpperSectionGeometry(vertices,markReviewedUpperDraw(grant,key,vertices,undefined,new Float32Array(0)),
  undefined,undefined,undefined,false,undefined,undefined,submitKey);
assert.throws(()=>draw(grant.sectionKey,mesh,'sky:0,0,0'),/864 KiB/);
assert.throws(()=>draw('sky:0,0,0'),/864 KiB/);
if(measurementBytes)assert.throws(()=>draw(grant.sectionKeys.at(-1),new Float32Array(30000*9)),/864 KiB/);
for(const key of grant.sectionKeys)assert.equal(draw(key),accepted);
assert.equal(draw(),accepted);
const saved=saveM2World(storage,world,{includeReadback:true});assert(saved.ok,saved.reason);
assert.equal(draw(),accepted);
const far=[archive.bounds.x0-32,21,archive.bounds.z0+2];
assert(world.set(...far,world.get(...far)===3?4:3),'distant real edit must change voxel');
assert.equal(draw(),accepted,'distant unsaved base edit cannot revoke the unchanged owner');
const distantSave=saveM2World(storage,world,{includeReadback:true});
assert(distantSave.ok,distantSave.reason);
assert.equal(draw(),accepted,'distant saved edit cannot revoke the unchanged owner');
const coldWorld=distantSave.reopened.world;
mountSettlementConstruction(coldWorld,storage,{includePack3:true,allowCompactPack1:true});
assert(await openReviewedSettlementUpperAllowance({...args,world:coldWorld,isCurrent:w=>w===coldWorld}),
 'distant saved edit must preserve cold native grant');
const before=readVillagePlacementSave(storage,scope.seed,{includePack3:true});
const [x,y,k]=stage.plots[0].origin;
assert(world.set(x+1,y+1,k+1,world.get(x+1,y+1,k+1)===3?4:3));
for(const key of grant.sectionKeys)assert.throws(()=>draw(key),/864 KiB/);
assert.deepEqual(readVillagePlacementSave(storage,scope.seed,{includePack3:true}),before);
current=false;assert.equal(await openReviewedSettlementUpperAllowance(args),null);
console.log(JSON.stringify({stockOwnerRecovery:true,realNativeSave:true,distantUnsavedPreserved:true,distantSavedPreserved:true,distantColdPreserved:true,mutationRevoked:true,sections:grant.sectionKeys,rendered:false,controlledIDB:true}));
