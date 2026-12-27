import {rederiveOrdinaryInstitutionHill} from './ordinary-theater-hill.mjs';
import {BLOCK,collides,worldKey} from '../voxel.mjs';
import {isCandidateGeologyMaterial} from '../living-underworld/protected-entrance-envelope.mjs';
import {mountainV8Material} from '../manual-biomes/mountain-v8-materials.mjs';
import {createMobSourceRevision} from '../mobs/source-edit-epoch.mjs';
import {readVillagePlacementSave} from './placement-save-repair.mjs';
import {openVillagePlacementStage} from './placement-stage.mjs';
import {inspectTerrainPreparationCell} from './terrain-preparation-protection.mjs';
import {settlementCellProtected,readSettlementPlotBearing,discoverProceduralSettlementSite,proceduralSettlementSites} from './site-discovery.mjs';
import {inspectWalkableSettlementEntrance,verifyPavedVillageConnections} from './village-connection.mjs';
import {planPrestigeHillBrush} from './prestige-hill-brush.mjs';
import {reviewedHillFootingStamp,isReviewedHillFooting,readReviewedRaisedHill} from './reviewed-hill-footing.mjs';
import {planPrestigeHillRoute} from './prestige-hill-route.mjs';

const jointRoads=new WeakMap();
const bytes=JSON.stringify, pin=/^[a-f0-9]{64}$/;
async function sha(text){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}
const fail=state=>Object.freeze({ok:false,state});
const key=at=>at.join(',');
const same=(a,b)=>bytes(a)===bytes(b);
const scopeOf=(world,site)=>({site:site.id,seed:world.seed,generator:world.base.generationProfile.generator});
/** Only an already rederived, current branded route can join reviewed footing.
 * A serialized road or forged object cannot opt in. */
export function matchesComposedHillJointRoad(token,{scope,original,pose,footing,road,approach,raisedBeforeSha256}={}){
 const p=jointRoads.get(token);
 return Boolean(p&&p.current()&&isReviewedHillFooting(footing)&&
   p.stamp===reviewedHillFootingStamp(footing)&&same(p.scope,scope)&&same(p.original,original)&&same(p.pose,pose)&&
   p.raisedBeforeSha256===raisedBeforeSha256&&same(p.approach,approach)&&same(p.road,road));
}
/** Read only the exact new shoulder column in the current native draft.
 * Stock bearing checks retain every other source and protection predicate. */
export function readComposedHillJointRoadBearing(token,world,x,z,biome){
 try{
  const p=jointRoads.get(token), top=p?.pavers.get(key([x,z]));
  if(!top||!p.current()||world?.seed!==p.scope.seed||biome!==p.biome||
    world.base?.generationProfile?.generator!==p.scope.generator||!(world.base.edits instanceof Map))return null;
  const base=world.base, allowed=new Set();
  for(let y=top-2;y<=top+2;y++){
    const at=[x,y,z], k=worldKey(...at), placed=p.additions.get(key(at));
    if(world.get(...at)!==p.composed.get(...at)||!same(world.getPack2State(...at),p.composed.getPack2State(...at)))return null;
    if(placed!==undefined){
      if(p.originalWorld.get(...at)!==BLOCK.AIR||base.edits.get(k)!==placed||world.get(...at)!==placed)return null;
      allowed.add(k);
    }else if(base.edits.has(k)!==p.originalWorld.base.edits.has(k)||base.edits.get(k)!==p.originalWorld.base.edits.get(k))return null;
  }
  if(!allowed.has(worldKey(x,top,z)))return null;
  const edits=Object.freeze({has:k=>base.edits.has(k)&&!allowed.has(k)});
  const baseView=new Proxy({}, {get(_,k){const v=k==='edits'?edits:Reflect.get(base,k,base);return typeof v==='function'?v.bind(base):v;}});
  const view=new Proxy({}, {get(_,k){const v=k==='base'?baseView:Reflect.get(world,k,world);return typeof v==='function'?v.bind(world):v;}});
  const b=readSettlementPlotBearing(view,x,z,biome);
  return b?.topY===top&&b.id===p.additions.get(key([x,top,z]))&&p.current()?b:null;
 }catch{return null;}
}
// The first road ends at an untouched natural bearing, not a claimed retained street.
// Stock rebuilds paving in a separate native draft after the original has been mounted.
export async function openInitialHillJointRoad({originalWorld,originalStorage,raised,raisedStorage,site,original,pose,
  footing,approach,road,reservedAt}={}) {
  try {
    const scope=scopeOf(originalWorld,site), before=readVillagePlacementSave(originalStorage,scope.seed,{includePack3:true}),
      after=readVillagePlacementSave(raisedStorage,scope.seed,{includePack3:true});
    const proof=readReviewedRaisedHill(footing,{scope,original,pose,before,raised:after});
    const [rx,rz]=site.id.split(':').slice(-2).map(Number);
    const stockSite=site.classification==='village'?same(site,discoverProceduralSettlementSite(originalWorld,rx,rz)):site.classification==='town'&&[...proceduralSettlementSites(originalWorld,rx,rz)].slice(0,3).some(s=>same(site,s));
    if(!proof||!stockSite||
       originalWorld.base.edits.size||originalWorld.edits.size||originalWorld.pack2Snapshot().cells.length||
       !['pack2','manual14','pack5','pack3'].every(k=>before[k].every(v=>v===null))||
       before.base[0]!==bytes(originalWorld.save())||after.base[0]!==bytes(raised.save())||
       !Array.isArray(approach)||approach.length<3||approach.length>5||road?.retainedLanding!==undefined||
       !Array.isArray(road?.route)||road.route.length<3||road.route.length>9||
       !same(approach.at(-1),road.route[0])||!Array.isArray(road.cells)||!road.cells.length||
       !verifyPavedVillageConnections(raised,[road.route]).ok)return null;
    const [x,feet,z]=road.route.at(-1), natural=readSettlementPlotBearing(originalWorld,x,z,site.biome);
    if(!natural||natural.water||natural.topY!==feet-1||reservedAt(x,feet-1,z)!==false||
       [feet-2,feet-1,feet,feet+1].some(y=>raised.get(x,y,z)!==originalWorld.get(x,y,z)||
         originalWorld.getPack2State(x,y,z)!==null))return null;
    const additions=new Map(), pavers=new Map();
    for(const [i,cell] of road.cells.entries()){
      const point=road.route[i+1], at=[point[0],point[1]-1,point[2]];
      if(!same(cell.at,at)||!Number.isSafeInteger(cell.prior)||cell.state?.id!==71||
         reservedAt(...at)!==false||raised.get(...at)!==cell.prior||raised.getPack2State(...at)!==null)return null;
      for(let y=at[1]-2;y<=at[1]+2;y++){
        const local=[at[0],y,at[2]], id=proof.additions.get(worldKey(...local));
        if(id!==undefined)additions.set(key(local),id);
      }
      if(proof.additions.has(worldKey(...at)))pavers.set(key([at[0],at[2]]),at[1]);
    }
    if(road.cells.length!==road.route.length-2)return null;
    const epoch=createMobSourceRevision(originalWorld), tick=epoch();
    const port=()=>readVillagePlacementSave(originalStorage,scope.seed,{includePack3:true});
    const current=()=>epoch()===tick&&same(before,port())&&before.base[0]===bytes(originalWorld.save());
    const raisedBeforeSha256=await sha(bytes(after));
    if(!current())return null;
    const token=Object.freeze({});
    jointRoads.set(token,{stamp:proof.stamp,scope,original:structuredClone(original),pose:structuredClone(pose),
      approach:structuredClone(approach),road:structuredClone(road),raisedBeforeSha256,current,originalWorld,
      composed:raised,additions,biome:site.biome,pavers,initial:true});
    return token;
  }catch{return null;}
}
export const isInitialHillJointRoad = token=>jointRoads.get(token)?.initial===true;

const constructionReads=['manual14Layer','manual14Collision','pack3Runtime','pack5Layer','pack5Collision','stagedNonblockCollision'];

const protectedReasons=new Set(['reserved','generated-cave','authored-cave','underworld-route','district-feature',
 'legacy-landmark','settlement-protection','saved-edit','pack2-cell','pack2-state','authored-terrain','manual14-cell',
 'pack3-cell','pack5-cell','manual14-bearing','pack5-bearing','dungeon-construction']);
const pair=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=10_000_000);
const ordered=(a,b)=>a[0]-b[0]||a[1]-b[1];
/** The expected pin is from an independent custody/coverage review, not
 * calculated by the brush caller. A valid digest cannot certify completeness:
 * reviewers must derive rows from all retained footprints, owners and lanes. */
async function openReservations(manifestBytes,expectedSha256,scope,beforeSha256){
 if(typeof manifestBytes!=='string'||manifestBytes.length>2_000_000||!pin.test(expectedSha256??'')||
    await sha(manifestBytes)!==expectedSha256)return null;
 const {schema,scope:owner,beforeSha256:image,coverage,reservedColumns,evidence}=JSON.parse(manifestBytes);
 const {min,max}=coverage??{};
 if(schema!=='mythwrought.prestige-hill-retained-reservations.v1'||!same(owner,scope)||image!==beforeSha256||
    !pair(min)||!pair(max)||max[0]<=min[0]||max[1]<=min[1]||max[0]-min[0]>192||max[1]-min[1]>192||
    !Array.isArray(reservedColumns)||reservedColumns.length>36_864||!Array.isArray(evidence)||
    !evidence.length||evidence.length>8||!evidence.every(p=>pin.test(p))||new Set(evidence).size!==evidence.length)return null;
 const inside=(x,z)=>Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&x>=min[0]&&x<max[0]&&z>=min[1]&&z<max[1];
 if(reservedColumns.some((p,i)=>!pair(p)||!inside(...p)||(i>0&&ordered(reservedColumns[i-1],p)>=0)))return null;
 const closed=new Set(reservedColumns.map(key));
 return (x,_y,z)=>!inside(x,z)||closed.has(key([x,z]));
}

export async function openPrestigeHillComposed({before,storage,site,beforeSha256,specBytes,specSha256,brushPlan,
 reservationBytes,reservationSha256}={}){

 try{
  if(!pin.test(beforeSha256??'')||!pin.test(specSha256??'')||typeof specBytes!=='string'||
    typeof before?.get!=='function'||typeof before.getPack2State!=='function'||typeof storage?.getItem!=='function')
    return fail('unproved-composed-input');
  const scope=scopeOf(before,site), revision=createMobSourceRevision(before), epoch=revision();
  const read=()=>readVillagePlacementSave(storage,scope.seed,{includePack3:true});
  const banks=read(), image=bytes(banks), pack2=bytes(before.pack2Snapshot());
  const current=()=>revision()===epoch&&bytes(read())===image&&bytes(before.save())===banks.base[0]&&bytes(before.pack2Snapshot())===pack2;
  if(await sha(image)!==beforeSha256||await sha(specBytes)!==specSha256||!current()||
     banks.pack2[0]!==pack2&&!(banks.pack2[0]===null&&JSON.parse(pack2).cells?.length===0))
    return fail('wrong-or-stale-composed-before');
  const spec=JSON.parse(specBytes);
  if(!same(spec.scope,scope)||spec.beforeSha256!==beforeSha256||spec.biome!==site.biome||
     spec.classification!==site.classification||spec.reservationSha256!==reservationSha256)return fail('wrong-composed-scope');
  const reservedAt=await openReservations(reservationBytes,reservationSha256,scope,beforeSha256);
  if(!reservedAt||!current())return fail('unproved-or-stale-reservations');
  const knownEmptyOwners=['manual14','pack3','pack5'].filter(k=>banks[k].every(value=>value===null));
  const inspectFill=(x,y,z)=>{
    const verdict=inspectTerrainPreparationCell(before,[x,y,z],'fill',{reservedAt,knownEmptyOwners});
    return verdict.ok&&verdict.material===BLOCK.AIR?'clear':protectedReasons.has(verdict.reason)?'protected':'unverified';
  };
  const readCell=(x,y,z)=>{
    const id=before.get(x,y,z);
    if(id===76||before.getPack2State(x,y,z)?.id===76)return {id:76,kind:'water'};
    const kind=reservedAt(x,y,z)||settlementCellProtected(before,x,y,z)?'protected':id===BLOCK.AIR?'empty':
      (isCandidateGeologyMaterial(id)||mountainV8Material(id)?.terrain===true)&&collides(before,x+.5,y+.99,z+.5)?'solid':'protected';
    return {id,kind};
  };
  const plan=planPrestigeHillBrush({scope:{...scope,beforeSha256},biome:spec.biome,footprint:spec.footprint,
    padY:spec.padY,clearHeight:spec.clearHeight,shoulders:spec.shoulders,maxEdits:spec.maxEdits,readCell,inspectFill,
    current:()=>revision()===epoch});
  if(!plan.ok||!same(plan,brushPlan)||!current())return fail('brush-did-not-rederive');
  const additions=new Map();
  for(const {at,prior,state} of plan.edits){
    const k=key(at);
    if(additions.has(k)||prior!==BLOCK.AIR||before.get(...at)!==BLOCK.AIR||
      before.getPack2State(...at)||inspectFill(...at)!=='clear')return fail('not-additive');
    additions.set(k,state.id);
  }
  const assertRevision=()=>{if(revision()!==epoch)throw Error('stale-composed-world');};
  const reads=Object.fromEntries(constructionReads.map(k=>[k,{get:()=>before[k],enumerable:true}]));
  const world=Object.freeze(Object.defineProperties({
    base:before.base,seed:before.seed,
    get:(x,y,z)=>{assertRevision();return additions.get(key([x,y,z]))??before.get(x,y,z);},
    getPack2State:(...at)=>{assertRevision();return before.getPack2State(...at);},
  },reads));
  const top=new Map();
  for(const {xz:[x,z],topY:y,zone} of plan.columns){
    if(!['platform','shoulder'].includes(zone))continue;
    const at=Object.freeze([x,y,z]), id=additions.get(key(at));
    if(id!==undefined)top.set(key([x,z]),Object.freeze({at,id,ring:zone==='platform'?0:1}));
  }
  const readOwnedSupport=(x,z)=>revision()===epoch?top.get(key([x,z]))??null:null;
  async function checkRoad({reserved,retainedPavingBytes,reviewedExteriorDock}={},joint=false){
    if(typeof reserved!=='function'||!current())return fail('stale-or-unproved-road-context');
    const {door,outlet}=spec;
    if(!outlet||!door)return fail('unproved-road-endpoints');
    if(outlet.kind==='retained-road'){
      if(typeof retainedPavingBytes!=='string'||!pin.test(outlet.stageSha256??'')||
        await sha(retainedPavingBytes)!==outlet.stageSha256)return fail('wrong-retained-road-stage');
      const {stage}=openVillagePlacementStage(retainedPavingBytes,scope);
      const [x,feet,z]=outlet.at;
      // Earlier native witnesses omit the literal empty Pack3 bank, while the
      // live six-bank read includes it. Only the exact all-null bank can be
      // normalized; any populated Pack3 storage must be authenticated.
      const stageBanks=stage?.staged;
      const normalized=stageBanks&&!Object.hasOwn(stageBanks,'pack3')&&banks.pack3.every(v=>v===null)?
        {...stageBanks,pack3:banks.pack3}:stageBanks;
      if(!stage?.road?.some(r=>same(r.at,[x,feet-1,z]))||!same(normalized,banks)||!current())
        return fail('outlet-not-in-current-retained-stage');
    }else if(outlet.kind!=='natural-outlet'||retainedPavingBytes!==undefined)return fail('unproved-road-outlet');
    // Exact authorized geometry must be staged above this support view by the
    // caller for final gameplay proof; this only verifies the pinned entrance
    // track against composed physical support, not that a prefab is mounted.
        // DEV exterior-only route: the caller has already checked this dock
    // against the original authored pose; stock mounting later tests the
    // actual doorway. This branch never paves or attests interior access.
    if(reviewedExteriorDock!==undefined&&(outlet.kind!=='retained-road'||!same(reviewedExteriorDock,door.dock)))
      return fail('unproved-exterior-dock');
    const winner=reviewedExteriorDock===undefined&&inspectWalkableSettlementEntrance(world,door.candidate,door.entry);
    const start=reviewedExteriorDock??(winner&&door.candidate.approaches[winner.entrance.index].at(-1));
    if(!start||!same(start,door.dock)||!current())return fail('unwalkable-door-dock');
    const proof=planPrestigeHillRoute({world,before,site,start,outlet,reuseWalkableApproach:!joint&&outlet.kind==='retained-road',reserved:(x,z)=>reservedAt(x,0,z)||reserved(x,z)!==false,readOwnedSupport,isCurrent:()=>revision()===epoch,
      verifyEndpoint:(at,kind)=>kind==='door'?same(at,start):kind===outlet.kind&&same(at,outlet.at),...(joint&&spec.retainedLanding!==undefined&&{retainedLanding:spec.retainedLanding})});
    return current()?proof:fail('stale-composed-road');
  }
  if(!current())return fail('stale-composed-before');
  const planRoad=args=>checkRoad(args);
  // Local developer host opens its independently pinned spec and review. The
  // token is bound to that raw scope and is not a placement/owner lease.
  async function planJointRoad({reviewBytes,reviewSha256,retainedPavingBytes}={}){
    try{
      if(typeof reviewBytes!=='string'||!pin.test(reviewSha256??'')||await sha(reviewBytes)!==reviewSha256||
         !current()||spec.outlet?.kind!=='retained-road')return fail('unreviewed-joint-hill-road');
      const r=JSON.parse(reviewBytes);
      if(r.schema!=='mythwrought.dev-composed-hill-joint-road.v1'||r.specSha256!==specSha256||
         !pin.test(r.stamp??'')||!pin.test(r.raisedBeforeSha256??'')||!same(r.scope,scope)||
         !pin.test(r.original?.sourceVersion??'')||typeof r.original?.canonicalId!=='string'||
         !Array.isArray(r.approach)||r.approach.length<3||r.approach.length>5||
         !same(r.approach.at(-1),spec.door?.dock))return fail('unverified-joint-hill-road-scope');
      const p=await checkRoad({reserved:()=>false,retainedPavingBytes,reviewedExteriorDock:spec.door.dock},true);
      if(!p.ok||!p.paving?.length||p.route.length>9||p.route[0][1]===p.route.at(-1)[1]||!current())
        return fail('no-short-nonzero-uphill-joint-road');
      const road={route:p.route,cells:p.paving,...(p.retainedLanding&&{retainedLanding:p.retainedLanding})};
      if(await sha(bytes(road))!==r.roadSha256||!current())return fail('wrong-joint-hill-road-bytes');
      const token=Object.freeze({});
      jointRoads.set(token,{...r,road,current,originalWorld:before,composed:world,additions,biome:spec.biome,
        pavers:new Map(p.paving.map(({at:[x,y,z]})=>[key([x,z]),y]))});
      return Object.freeze({ok:true,token,road,grantsAuthority:false});
    }catch{return fail('unverified-joint-hill-road-scope');}
  }
  return Object.freeze({ok:true,world,readOwnedSupport,current,planRoad,planJointRoad,grantsAuthority:false});
 }catch{return fail('unproved-composed-input');}
}

// Separate institution issuer: never constructs or accepts a reviewed footing stamp.
// The common bearing reader sees only the exact newly filled exterior columns.
export function openInstitutionHillJointRoad({proof,originalWorld,originalStorage,mounted,mountedStorage,placementRecord,
  blueprint,contract,site,pose,current,reservedAt,pavingCourse}={}){
 try{
  if(current?.()!==true||typeof reservedAt!=='function'||originalWorld===mounted)return null;
  const scope=scopeOf(originalWorld,site),before=readVillagePlacementSave(originalStorage,scope.seed,{includePack3:true});
  const observed=readVillagePlacementSave(mountedStorage,scope.seed,{includePack3:true});
  const stage=openVillagePlacementStage(placementRecord,scope).stage;
  if(!stage||stage.road||stage.service||stage.extension||stage.plots.length!==1||!same(stage.before,before)||
     !same(stage.staged,observed)||stage.staged.base[0]!==bytes(mounted.save())||
     stage.before.base[0]!==bytes(originalWorld.save())||mounted.seed!==scope.seed||
     mounted.base?.generationProfile?.generator!==scope.generator)return null;
  const plot=stage.plots[0];
  if(plot.canonicalId!==contract.canonicalId||plot.sourceVersion!==contract.sourceVersion||
     !same(plot.origin,pose.origin)||plot.turns!==pose.turns)return null;
  const exact=rederiveOrdinaryInstitutionHill(proof,originalWorld,{before:bytes(before),site,pose,contract,blueprint});
  const course=exact?.roadCourse;
  if(!course||!verifyPavedVillageConnections(mounted,[course]).ok)return null;
  const end=course.at(-1),natural=readSettlementPlotBearing(originalWorld,end[0],end[2],site.biome);
  if(!natural||natural.water||natural.topY!==end[1]-1||reservedAt(end[0],end[1]-1,end[2])!==false||
     mounted.get(end[0],end[1]-1,end[2])!==natural.id)return null;
  const road=pavingCourse??course;if(!same(road,course)&&!same(road,course.slice(1)))return null;
  const additions=new Map(),pavers=new Map(),fills=new Map(exact.brush.edits.map(r=>[key(r.at),r.state.id]));
  for(const [x,feet,z] of road.slice(1,-1)){
   const top=feet-1;
   if(reservedAt(x,top,z)!==false||!fills.has(key([x,top,z])))return null;
   pavers.set(key([x,z]),top);
   for(let y=top-2;y<=top+2;y++){
     const at=[x,y,z],k=key(at);
     if(!fills.has(k))continue;
     const id=fills.get(k);
     if(originalWorld.get(...at)!==BLOCK.AIR||mounted.get(...at)!==id||
        mounted.base.edits.get(worldKey(...at))!==id||mounted.getPack2State(...at)!==null)return null;
     additions.set(k,id);
   }
  }
  const revision=createMobSourceRevision(mounted),stamp=revision(), token=Object.freeze({schema:'ordinary-institution-hill-joint-road-v1'});
  jointRoads.set(token,{scope,biome:site.biome,originalWorld,composed:mounted,additions,pavers,
    current:()=>current()&&revision()===stamp});
  return Object.freeze({token,course:Object.freeze(course.map(at=>Object.freeze([...at])))});
 }catch{return null;}
}