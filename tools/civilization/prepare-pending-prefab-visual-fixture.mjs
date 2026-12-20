import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFile,readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {requireNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {FourRegionWorld,fourRegionProfile,M7_ENVIRONMENT_GENERATOR} from '../../src/manual-biomes/profile-world.mjs';
import {readFourRegionProfile} from '../../src/manual-biomes/profile-storage.mjs';
import {loadPack2LiveWorld} from '../../src/pack2-world.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave,villagePlacementSaveKeys} from '../../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {openOriginalServiceProduction} from './write-original-service-production.mjs';
import {openPinnedBuilderSources} from './pinned-builder-sources.mjs';
import {qualifyHearthBatch} from './qualify-residential-building-family.mjs';

const json=JSON.stringify, sha=x=>createHash('sha256').update(x).digest('hex');
const same=(a,b)=>assert.deepEqual(a,b);
const opts={includePack3:true}, seed=179;
const scopeKind='mythwrought.dev-prefab-visual-fixture.v1';
const pin=/^[a-f0-9]{64}$/;
const seal=banks=>Object.fromEntries(Object.entries(banks).map(([k,v])=>[k,sha(json(v))]));
const identity=row=>({canonicalId:row.canonicalId,sourceVersion:row.sourceVersion,origin:row.nativeOrigin,turns:row.turns});

/** Read and remount exactly one official intrinsic fixture in private memory.
 * This is NOT a normal v120 authoring/placement record or a visual pass. */
export function openPendingPrefabVisualFixture(bytes,{expectedSha256,intrinsic}={}) {
  assert.ok(Buffer.isBuffer(bytes)&&bytes.length<=2_000_000&&pin.test(expectedSha256??'')&&sha(bytes)===expectedSha256,
    'Prefab visual fixture pin mismatch');
  const f=JSON.parse(bytes);
  assert.ok(f.kind===scopeKind&&f.grantsPlacementAuthority===false&&f.grantsCatalogAuthority===false&&
    f.syntheticSupport===true&&!['site','plots','road','service','extension'].some(key=>Object.hasOwn(f,key)),
    'Not a controlled prefab visual fixture');
  assert.ok(intrinsic?.state==='native-compatible'&&intrinsic.fixtureOverrides?.length===0&&pin.test(intrinsic.nativeSnapshot));
  requireNewAlphaBuilding(f.plot);
  same(f.plot,identity(intrinsic));same(f.contract,intrinsic.placement);
  same(f.producer,intrinsic.producer);same(f.nativeSnapshot,intrinsic.nativeSnapshot);
  same([f.seed,f.generator],[seed,M7_ENVIRONMENT_GENERATOR]);
  const [ox,oy,oz]=f.plot.origin;
  const expected=f.contract.foundations.filter((_,i)=>i%4===0).map(([x,z])=>[ox+x,oz+z].join(','));
  same(f.support,{topY:oy-1,recessed:[...new Set(expected)]});
  const shape=villagePlacementSaveKeys(seed,opts);
  for(const phase of ['before','mounted']){
    const banks=f[phase];same(Object.keys(banks),Object.keys(shape));same(seal(banks),f.ownerPins[phase]);
    for(const [k,v] of Object.entries(banks))assert.ok(v.length===shape[k].length&&v.every(s=>s===null||typeof s==='string'));
  }
  for(const [k,v] of Object.entries(f.before))if(k!=='profile')assert.ok(v.every(x=>x===null));
  same(f.before.profile,f.mounted.profile);
  // Six raw banks stay pinned even when the original never mounted Pack 3.
  // A legacy fixture did not declare this bit and used the Pack 3 mount.
  const includePack3=Object.hasOwn(f,'includePack3') ? f.includePack3 : true;
  assert.equal(typeof includePack3,'boolean','Invalid prefab Pack 3 mount declaration');
  if(!includePack3) for(const phase of ['before','mounted'])
    assert.ok(f[phase].pack3.every(slot=>slot===null),'Absent prefab Pack 3 must have empty owner slots');
  const memory=draftVillagePlacementStorage(seed,f.mounted);
  const profile=readFourRegionProfile(memory,seed);
  assert.ok(profile?.source==='primary'&&profile.profile.generator===M7_ENVIRONMENT_GENERATOR);
  same(profile.profile,fourRegionProfile(seed,M7_ENVIRONMENT_GENERATOR));
  const base=new FourRegionWorld(seed,profile.profile), recessed=new Set(f.support.recessed);
  base.legacyBlockAt=(x,y,z)=>y<=f.support.topY-Number(recessed.has([x,z].join(',')))?BLOCK.STONE:BLOCK.AIR;
  base.naturalAndLandmarkBlock=base.legacyBlockAt;base.environmentWaterState=()=>null;
  const baseImage=JSON.parse(f.mounted.base[0]);same(baseImage.seed,seed);
  for(const [x,y,z,id,rotation] of baseImage.edits)assert.ok(base.set(x,y,z,id,rotation??0));
  const {world}=loadPack2LiveWorld(memory,base);
  const owners=mountSettlementConstruction(world,memory,{includePack3,allowCompactPack1:true});
  same(readVillagePlacementSave(memory,seed,opts),f.mounted);
  const native=[world.save(),world.pack2Snapshot(),owners.manual14.snapshot(),owners.pack5.snapshot(),
    owners.pack3?.runtime.serialize()??null];
  assert.equal(sha(json(native)),intrinsic.nativeSnapshot,'Prefab visual cold owner digest differs');
  return Object.freeze({kind:scopeKind,exactBytes:expectedSha256,source:f.plot,ownerPins:f.ownerPins,
    syntheticSupport:true,grantsPlacementAuthority:false,grantsCatalogAuthority:false,
    state:'native-controlled-owners-verified-not-rendered'});
}

export async function preparePendingPrefabVisualFixture({builder,canonicalId,sourceVersion,intrinsic}){
  requireNewAlphaBuilding({canonicalId,sourceVersion});
  assert.ok(intrinsic?.canonicalId===canonicalId&&intrinsic.sourceVersion===sourceVersion&&intrinsic.state==='native-compatible',
    'Supply the exact independently recorded official intrinsic result');
  const opened=await openPinnedBuilderSources(builder);
  const {packet}=await openOriginalServiceProduction(fileURLToPath(new URL(
    '../../assets/civilization/ordinary-desert-production/',import.meta.url)),opened);
  assert.ok(!packet.admissions.some(row=>row.canonicalId===canonicalId),'The source is already cataloged');
  let capture;
  const run=await qualifyHearthBatch({...opened,builder,allowCompactPack1:true,batch:[{canonicalId,sourceVersion}],
    prefabVisualCapture:value=>{capture=value;}});
  assert.equal(run.passed,1,run.results[0]?.reason);
  const { before,mounted }=capture;
  const bytes=Buffer.from(json({kind:scopeKind,...capture,syntheticSupport:true,
    grantsPlacementAuthority:false,grantsCatalogAuthority:false,ownerPins:{before:seal(before),mounted:seal(mounted)}})+'\n');
  const expectedSha256=sha(bytes);
  return {bytes,verification:openPendingPrefabVisualFixture(bytes,{expectedSha256,intrinsic})};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [builder,canonicalId,sourceVersion,intrinsicFile,output]=process.argv.slice(2);
  assert.ok(builder&&canonicalId&&sourceVersion&&intrinsicFile&&output,'Pass Builder, exact ID/version, official intrinsic and a new output file');
  const report=JSON.parse(await readFile(intrinsicFile));
  const intrinsic=report.results.find(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion);
  const {bytes,verification}=await preparePendingPrefabVisualFixture({builder,canonicalId,sourceVersion,intrinsic});
  await writeFile(output,bytes,{flag:'wx'});
  console.log(json(verification));
}
