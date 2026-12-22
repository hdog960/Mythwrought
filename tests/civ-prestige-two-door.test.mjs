// Two authored outside doors, from the source to the installed review. The real checks need the pinned Builder in BUILDER: the
// exact Alderwisp source, its native proof, a recorded pristine Village and the launcher's read-only preflight. No browser.
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {draftVillagePlacementStorage} from '../src/civilization/placement-save-repair.mjs';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {settlementCellProtected} from '../src/civilization/site-discovery.mjs';
import {BLOCK} from '../src/voxel.mjs';
import {openPendingPrestigeSources} from '../tools/civilization/pending-prestige-source.mjs';
import {inspectInstalledPrestigeEvidence} from '../tools/civilization/prepublish-prestige.mjs';
import {createPrestigeLotBudget} from '../tools/civilization/prestige-lot-budget.mjs';
import {assessOriginalProductionIntake,openProductionQualificationReceipt} from '../tools/civilization/production-qualification-receipts.mjs';
import {intrinsicHearthContract} from '../tools/civilization/qualify-residential-building-family.mjs';
import {planTwoDoorFrontage} from '../tools/civilization/two-door-frontage.mjs';
import {checkTwoDoorGround,circuitCovers,isTwoDoorOriginal,readTwoDoorPlan,throughRoute,twoDoorPlanKind,twoDoorSiteReceipt,
  walkTwoDoors} from '../tools/civilization/two-door-plan.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'), hash=value=>sha(JSON.stringify(value));
const builder=process.env.BUILDER, assets=new URL('../assets/civilization/',import.meta.url);
const alderwisp={canonicalId:'r1:greenhouse:temperate:small:003',sourceVersion:'eb1d72f75ea3b01e1c9b001578227787e0416c18f164182a15933d3b5c881e69'};
const contractSha256='8ea874e9d70d48bdac0ab67110b5714183d4304761bd1ad298a5f554c5837e2d';

/** A small authored room: a north doorway behind its own one-cell porch, and a south doorway on the last floor row. */
function sample(change=()=>{}) {
  const cell=(x,y,z,role,extra)=>({at:[x,y,z],role,asset:'live:stone',occupancy:{kind:'full-cell'},...extra}), placements=[], walkable=[];
  for(let z=2;z<=6;z++)for(let x=1;x<=5;x++){
    placements.push(cell(x,0,z,'foundation'));
    const wall=z>=3&&(x===1||x===5||z===3&&x!==3);
    if(wall)for(const y of [1,2,3])placements.push(cell(x,y,z,'wall'));else walkable.push([x,1,z]);
  }
  const original={id:'sample',category:'greenhouse',biome:'temperate',footprint:{width:7,height:5,depth:9},placements,walkable,
    rooms:[{id:'room',min:[1,1,3],max:[6,4,6]}],portals:[[3,1,3],[3,1,6]].map(at=>({from:'outside',to:'room',at,passable:true,opening:'two-high-physical-opening'}))};
  change(original);
  return original;
}
const contractOf=original=>intrinsicHearthContract(original,'v',0,()=>assert.fail('one north door expected'),value=>value);

test('a doorway faces out across its own grounded porch, and any break in that porch refuses',()=>{
  assert.deepEqual(contractOf(sample()).entrances,[{at:[3,1,3],facing:'north',road:true},{at:[3,1,6],facing:'south',road:true}]);
  assert.ok(isTwoDoorOriginal(sample())&&[o=>{o.portals.pop();},o=>{o.category='house';},o=>{o.placements[0].operational=true;}].every(change=>!isTwoDoorOriginal(sample(change))));
  const porch=([x,y,z])=>x===3&&z===2&&y===0;
  for(const change of [
    o=>{o.placements=o.placements.filter(p=>!porch(p.at));},                                      // no floor under the porch
    o=>{o.placements.find(p=>porch(p.at)).occupancy={kind:'partial'};},                            // not a whole floor
    o=>{o.placements.push({at:[3,2,2],role:'wall'});},                                             // blocked at head height
    o=>{o.placements.push({at:[3,1,1],role:'wall'});},                                             // blocked beyond the porch
    o=>{o.placements.push({at:[3,0,0],role:'foundation',occupancy:{kind:'full-cell'}});},          // authored ground again after a gap
    o=>{o.rooms.push({id:'other',min:[2,1,2],max:[5,4,3]});},                                      // an inner doorway, not an outside one
    o=>{o.portals[0].passable=false;},
    o=>{o.portals[1].at=[3,1,4];},                                                                 // an opening in the middle of its own room
  ])assert.throws(()=>contractOf(sample(change)),/Cannot uniquely face|Expected a passable/);
  const {openings,cells}=throughRoute(sample(),contractOf(sample()));
  assert.deepEqual([openings,cells],[[[3,1,3],[3,1,6]],[[3,1,3],[3,1,4],[3,1,5],[3,1,6]]]);
  assert.throws(()=>throughRoute(sample(o=>{o.portals[1].to='yard';}),contractOf(sample())),/do not connect inside/);
});

/** Every way to lose, add, move or mix up a door, lane or road in an otherwise real typed plan. */
const brokenPlans={
  'missing door':p=>{p.entrances.pop();},
  'invented door':p=>{p.entrances.push({...p.entrances[0],facing:'east'});},
  'moved door':p=>{p.entrances[1].at[0]++;},
  'turned door':p=>{p.entrances[1].facing='north';},
  'swapped doors':p=>{p.entrances.reverse();},
  'door without a lane':p=>{p.approaches.pop();},
  'lane at the wrong door':p=>{p.approaches[1]=p.approaches[0];},
  'short lane':p=>{p.approaches[1].pop();},
  'second door without a road':p=>{p.road.routes.pop();},
  'road that stops early':p=>{p.road.routes[1].pop();},
  'broken road':p=>{p.road.routes[1].splice(3,1);},
  'paving off the road':p=>{p.road.cells[0].at[1]--;},
  'unproven turn':p=>{p.pose.turns=1;},
  'changed source':p=>{p.original.sourceVersion='0'.repeat(64);},
  'changed contract':p=>{p.placementContractSha256='0'.repeat(64);},
  'one-door plan':p=>{p.kind='mythwrought.settlement-prestige.v1';},
};

test('Alderwisp keeps both authored doors from its pinned source to one real vacant Village',{skip:!builder&&'set BUILDER'},async t=>{
  const out=mkdtempSync(join(tmpdir(),'two-door-')), root=fileURLToPath(new URL('../',import.meta.url));
  t.after(()=>rmSync(out,{recursive:true,force:true}));
  const node=(...args)=>spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',maxBuffer:64*1024**2});
  const report=join(out,'native.json');
  const native=node('tools/civilization/qualify-original-building-families.mjs',builder,report,'--selected-hearth-services','--sources='+alderwisp.canonicalId,'--pending');
  assert.equal(native.status,0,native.stderr);
  const reportBytes=readFileSync(report), reportPin=sha(reportBytes), [row]=JSON.parse(reportBytes).results;
  assert.deepEqual([row.state,row.sourceVersion,row.nativeAccess.walkableCellsChecked,row.nativeAccess.exteriorWalks.map(w=>w.stepUps)],
    ['native-compatible',alderwisp.sourceVersion,689,[1,1]]);

  const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(readFileSync(new URL(new URL(path).pathname.slice(1),assets)))});
  const {report:pending,forScreen}=await (await openPendingPrestigeSources(builder,stock)).inspect(alderwisp.canonicalId);
  assert.deepEqual([pending.state,pending.basis,pending.contractSha256,pending.admitted,pending.grantsPlacementAuthority],
    ['pending-source-derived','two-door-intrinsic',contractSha256,false,false]);
  assert.deepEqual([row.placement.entrances,hash(row.placement)],[pending.entrances,contractSha256]);
  assert.deepEqual(pending.entrances,[{at:[15,1,3],facing:'north',road:true},{at:[15,1,32],facing:'south',road:true}]);

  // The recorded Rainwold request supplies only its pristine Village and six empty banks.
  const recorded=JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-20/rainwold-catalog/site-1/request.json',import.meta.url)));
  const request={...recorded,producer:'frozen-builder',source:{...alderwisp,placementContractSha256:contractSha256},
    bounds:{radius:48,maxColumns:20000,maxChecks:4,targetScores:4,exactOrigin:[-2744,11,2666]}};
  const requestBytes=JSON.stringify(request), requestFile=join(out,'request.json');
  writeFileSync(requestFile,requestBytes);
  const planned=node('tools/civilization/prepare-initial-prestige.mjs',requestFile,sha(requestBytes),join(out,'plan'),'--pending-intrinsic',builder,report,reportPin);
  assert.equal(planned.status,0,planned.stderr+planned.stdout);
  const summary=JSON.parse(readFileSync(join(out,'plan/summary.json')));
  assert.deepEqual([summary.state,summary.admitted,summary.authority,summary.doors.map(d=>[d.facing,d.forward,d.reverse])],
    ['detached-two-door-village',false,'detached-only',[['north',true,true],['south',true,true]]]);
  const pairFile=join(out,'plan/pair.json'), pairBytes=readFileSync(pairFile), pair=JSON.parse(pairBytes), plan=JSON.parse(pair.planBytes);
  const placed=openVillagePlacementStage(pair.placement,pair.scope).stage, paved=openVillagePlacementStage(pair.paving,pair.scope).stage;
  assert.deepEqual(readTwoDoorPlan(plan,row.placement).doors.map(d=>d.at),[[-2729,12,2669],[-2729,12,2698]]);

  await t.test('every changed door, lane, road, turn or source refuses',()=>{
    for(const [name,change] of Object.entries(brokenPlans)){
      const broken=structuredClone(plan);change(broken);
      assert.throws(()=>readTwoDoorPlan(broken,row.placement),undefined,name);
    }
    checkTwoDoorGround(plan,placed.staged);
    for(const change of [p=>{p.terrain.approachFill.pop();},p=>{p.terrain.approachFill.push({x:plan.approaches[1][2][0],z:plan.approaches[1][2][2],fromY:8,toYExclusive:9});}]){
      const broken=structuredClone(plan);change(broken);
      assert.throws(()=>checkTwoDoorGround(broken,placed.staged),/unrecorded ground change/);
    }
  });

  const original=JSON.parse(gunzipSync(readFileSync(report+'.geometry/'+alderwisp.sourceVersion+'.json.gz')));
  await t.test('a blocked doorway, lane, road or room refuses on the finished village',()=>{
    const reopen=()=>{
      const storage=draftVillagePlacementStorage(pair.scope.seed,paved.staged),{world}=openM2World(storage,planM2WorldChoice(String(pair.scope.seed)));
      mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
      return world;
    };
    const {walks,through}=walkTwoDoors(reopen(),plan,original,row.placement);
    assert.deepEqual([walks.length,through.cells.length,through.forward.ok&&through.reverse.ok],[2,38,true]);
    const [x,y,z]=plan.entrances[1].at, [a,b,c]=plan.approaches[1][1], [u,v,w]=plan.road.routes[1][30], [i,j,k]=through.cells[20];
    for(const [why,cells] of [[/stands in the doorway/,[[x,y,z],[x,y+1,z]]],[/door 2 .* not walkable/,[[a-1,b,c],[a,b,c],[a+1,b,c]].flatMap(([p,q,r])=>[[p,q,r],[p,q+1,r]])],
      [/road is not walkable/,[[u,v,w],[u,v+1,w]]],[/rooms do not connect/,[[i,j,k],[i,j+1,k]]]]){
      const world=reopen();
      for(const at of cells)world.set(...at,BLOCK.STONE);
      assert.throws(()=>walkTwoDoors(world,plan,original,row.placement),why);
    }
  });

  await t.test('an owner across the only way round refuses the lot',async()=>{
    const storage=draftVillagePlacementStorage(request.seed,request.before),{world}=openM2World(storage,planM2WorldChoice(String(request.seed)));
    mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
    const site=request.site, catalog=forScreen(pending.candidate,site), entry=catalog.get(alderwisp.canonicalId), [x,,z]=plan.pose.origin;
    const blueprint=await catalog.loadBlueprint(alderwisp.canonicalId,{version:alderwisp.sourceVersion,settlement:'village'});
    const run=wall=>{
      const metrics={columns:0,bearingRequests:0,checks:0,refusals:{}};
      return planTwoDoorFrontage({ground:world,world,storage,site,source:request.source,contract:entry.placement,blueprint,catalog,before:request.before,
        beforeSha256:request.beforeSha256,buildHearthsDoorSuccessor:stock.buildHearthsDoorSuccessor,current:()=>true,blockedXZ:()=>false,metrics,
        reservedAt:(a,b,c)=>settlementCellProtected(world,a,b,c)||wall(a,c),bounds:request.bounds,lotBudget:createPrestigeLotBudget()});
    };
    const refused=await run((a,c)=>c===z+15&&(a<x-1||a>x+31));
    assert.deepEqual([refused.ok,refused.state,refused.metrics.refusals['no-road-to-second-door']],[false,'no-two-door-lot-within-bounds',1]);
  });

  const manifest=readFileSync(new URL('../nonblock-stage-assets.json',import.meta.url)), payload=report+'.geometry/'+alderwisp.sourceVersion+'.json.gz';
  const launch=(changes={})=>{
    const a={pair:pairFile,pairPin:sha(pairBytes),original:payload,stops:'[]',mode:['--pending-two-doors',builder,report,reportPin],...changes};
    return node('tests/civ-prestige-initial-road-browser.mjs',a.pair,a.pairPin,a.original,sha(manifest),'-',a.stops,...a.mode);
  };
  const ready=launch();
  assert.equal(ready.status,0,ready.stderr);
  const preflight=JSON.parse(ready.stdout);
  await t.test('the launcher preflight walks both doors and the whole road, and refuses anything else',()=>{
    assert.deepEqual([preflight.readOnly,preflight.installed,preflight.mounted.doors.length],[true,false,2]);
    assert.ok([...plan.road.routes.flat(),...plan.approaches.flat(),...preflight.mounted.through.cells].every(at=>circuitCovers(preflight.route,at)));
    assert.ok(!circuitCovers(preflight.route,[plan.pose.origin[0],plan.pose.origin[1]+1,plan.pose.origin[2]]));
    const {inside,second}=preflight.mounted.circuit;
    assert.ok(0<inside&&inside<second&&second<preflight.route.length-1);
    const edited=(name,change)=>{const copy=structuredClone(pair),p=JSON.parse(copy.planBytes);change(p);copy.planBytes=JSON.stringify(p);
      const bytes=JSON.stringify(copy),file=join(out,name+'.json');writeFileSync(file,bytes);return {pair:file,pairPin:sha(bytes)};};
    const other=structuredClone(original);other.portals.pop();
    const otherFile=join(out,'other.json');writeFileSync(otherFile,JSON.stringify(other));
    for(const [name,changes] of [['one-door mode',{mode:[]}],['turned-house mode',{mode:['--pending-turned-house',builder,report,reportPin]}],
      ['unpinned report',{mode:['--pending-two-doors',builder,report,'0'.repeat(64)]}],['changed original',{original:otherFile}],
      ['own interior stops',{stops:'[[15.5,1,8.5]]'}],['one lane',edited('one-lane',p=>{p.approaches.pop();})],
      ['moved door',edited('moved-door',p=>{p.entrances[1].at[2]--;})]])assert.notEqual(launch(changes).status,0,name);
  });

  await t.test('the review reads both doors from an installed run, and one site is never enough',async()=>{
    // Labelled synthetic: the trip, Save and cold fields below stand in for a browser run that this test does not make.
    const files=new Map(), put=bytes=>{const h=sha(bytes);files.set(h,bytes);return h;}, artifact=h=>files.get(h)??assert.fail('missing '+h);
    const entry={...alderwisp,role:'passive-public-access',biome:'temperate',classes:['village'],placement:row.placement,prefabDependenciesSha256:'1'.repeat(64)};
    const subject={...alderwisp,role:entry.role,placementContractSha256:contractSha256,prefabDependenciesSha256:entry.prefabDependenciesSha256};
    const trip=points=>({completed:points.map(point=>({point,reached:{x:point[0],feet:point[1],z:point[2],onGround:true,creative:false,seed:pair.scope.seed}}))});
    const view={before:{ok:true,consecutive:4,last:{ready:true,missing:[],pending:[],faults:[]}},after:{ok:true,consecutive:1,last:{ready:true,missing:[],pending:[],faults:[]}}};
    const saved={revisions:[1,2,2],expected:preflight.expected,name:preflight.identity.name,roads:paved.road.map(c=>c.at.join(',')),
      blocks:paved.road.map(()=>71),features:[],faults:[],banks:preflight.expectedBanks};
    const installed={...preflight,readOnly:undefined,installed:undefined,ok:true,settingsSave:'World edits verified and saved',originClosed:'ECONNREFUSED',
      before:saved,saved,cold:saved,inward:trip(preflight.route),outward:trip(preflight.route.toReversed()),
      front:put('front'),inside:put('inside'),returnView:put('returned'),secondView:put('second'),frontResidency:view,returnResidency:view,secondResidency:view,
      ownerCoverage:{keys:['a'],hits:[{key:'a',count:4}]}};
    const mounted={original,doors:[],staticPlacements:original.placements}, pairPin=put(pairBytes);
    const inspect=(change=()=>{},adjust=()=>{})=>{
      const r=structuredClone(installed);change(r);
      const reportSha256=put(JSON.stringify(r)), url='http://127.0.0.1:9/', page=url+'?alpha-preview';
      const audit={reportSha256,launcherSha256:'synthetic',launcherModifiedMs:0,frontMs:2,returnMs:3,reportMs:9,
        sessions:[{name:'a',sha256:sha('warm'+reportSha256),bytes:1,createdMs:1,modifiedMs:4,visits:[url+'preboot',page]},{name:'b',sha256:sha('cold'+reportSha256),bytes:1,createdMs:5,modifiedMs:6,visits:[page]}]};
      const receipt=twoDoorSiteReceipt({subject,pair,pairSha256:pairPin,report:r,reportSha256});adjust(receipt);
      inspectInstalledPrestigeEvidence(receipt,artifact,entry,mounted,put(JSON.stringify(audit)),new Set(),'stock',true);
      return receipt;
    };
    const receipt=inspect();
    assert.deepEqual([receipt.scope.placementAuthority,receipt.scope.prestigePlanSha256],['ordinary',undefined]);
    for(const [name,change,adjust] of [
      ['one door walked',r=>{r.mounted.doors.pop();}],['the same door twice',r=>{r.mounted.doors[1]=r.mounted.doors[0];}],
      ['second door not walkable back',r=>{r.mounted.doors[1].reverse.ok=false;}],['other rooms',r=>{r.mounted.through.cells.splice(5,1);}],
      ['road skipped',r=>{r.route.splice(-6);r.inward=trip(r.route);r.outward=trip(r.route.toReversed());}],['one-door record',r=>{delete r.orientation.doors;}],
      ['no view of the second door',r=>{delete r.secondView;}],['Prestige label',undefined,r=>{r.scope.placementAuthority='prestige';}]])
      assert.throws(()=>inspect(change,adjust),undefined,name);

    const open=body=>{const bytes=JSON.stringify(body);return openProductionQualificationReceipt({bytes,expectedSha256:sha(bytes),readArtifact:h=>artifact(h),verifyAssertion:()=>true});};
    const refs=names=>Object.fromEntries(names.map(assertion=>[assertion,{assertion,artifactSha256:pairPin}]));
    const prefab=await open({schema:receipt.schema,kind:'prefab',subject,evidence:refs(['structure','collision','entrance','foundationContract','renderBudget','visual','authoredRole'])});
    const first=await open(receipt), second=await open({...receipt,scope:{...receipt.scope,site:'civ:surface-v1:7:1:1',seed:7}});
    const assess=(sites,extra)=>assessOriginalProductionIntake({entry,prefab,sites,expectedScopes:sites.map(s=>s.scope),...extra});
    assert.equal(assess([first]).state,'needs-site-evidence');
    assert.equal(assess([first,second]).state,'ready-for-owner-write');
    assert.throws(()=>assess([first],{alphaSingleSitePolicy:{siteReceiptSha256:first.sha256,siteScope:first.scope}}),/single-site policy/);
  });
  assert.equal(plan.kind,twoDoorPlanKind);
});
