// Final evidence observer; never grants an admission. Reuse the exact shared
// natural cave planner rather than recreating a weaker definition of cave.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {planPrestigeBearingGap} from '../../src/civilization/prestige-bearing-gap.mjs';
import {maxPrestigeBrushEdits} from '../../src/civilization/prestige-hill-brush.mjs';
import {settlementFootingContacts} from '../../src/civilization/settlement-footing-fills.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {discoverProceduralSettlementSite,settlementRegionContains,settlementBiomeAt,settlementCellProtected} from '../../src/civilization/site-discovery.mjs';
import {BLOCK,worldKey} from '../../src/voxel.mjs';
import {draftVillagePlacementStorage} from '../../src/civilization/placement-save-repair.mjs';
import {claimedColumns} from './plan-initial-prestige-frontage.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const only=(value,keys)=>assert.deepEqual(Object.keys(value??{}).sort(),[...keys].sort(),'unknown cave-bearing layout');
const edits=image=>new Map(JSON.parse(image.base[0]).edits.map(([x,y,z,id])=>[worldKey(x,y,z),id]));
const pointKey=(x,z)=>x+','+z;
const tuple=(at,n)=>Array.isArray(at)&&at.length===n&&at.every(Number.isSafeInteger);
function declaredGround(plan,extra){
 const result=new Map(extra);
 for(const r of [...(plan.foundation??[]),...(plan.approachFill??[]),...(plan.derivedApproachFill??[]),...(plan.recessLanding?.rows??[])])for(let y=r.fromY;y<r.toYExclusive;y++)result.set(worldKey(r.x,y,r.z),BLOCK.STONE);
 for(const cut of plan.cuts??[])result.set(worldKey(...cut.at),BLOCK.AIR);
 for(const tree of [plan.temperateTree,plan.forestTrees,plan.snowTrees])for(const at of tree?.cells??[])if(!result.has(worldKey(...at.slice(0,3))))result.set(worldKey(...at.slice(0,3)),BLOCK.AIR);
 return result;
}
export function checkCaveBearing(plan,placed,paved,contract,expectedBiome){
 const record=plan.caveBearing;
 if(record===undefined)return {ok:true,absent:true};
 only(record,['kind','columns']);assert.equal(record.kind,'cave-bearing-gap-v1');assert(record.columns?.length&&Array.isArray(record.columns));
 assert(tuple(plan.pose?.origin,3)&&[0,1,2,3].includes(plan.pose.turns)&&Array.isArray(contract?.foundations));
 assert.equal(hash(placed.before),plan.beforeSha256);assert.deepEqual(paved.before,placed.staged);
 const {seed,generator,site:siteId}=plan.scope,parts=siteId.split(':');assert.equal(parts.length,5);
 const [scopeSeed,rx,rz]=parts.slice(2).map(Number);assert.equal(scopeSeed,seed);assert([rx,rz].every(Number.isSafeInteger));
 const storage=draftVillagePlacementStorage(seed,placed.before);
 const {world,source}=openM2World(storage,planM2WorldChoice(String(seed)));
 assert(source==='primary'&&world.seed===seed&&world.base.generationProfile?.generator===generator,'different original world');
 mountSettlementConstruction(world,storage,{includePack3:Object.hasOwn(placed.before,'pack3'),allowCompactPack1:true});
 const site=discoverProceduralSettlementSite(world,rx,rz);assert(site?.id===siteId&&site.biome===expectedBiome,'different stock site');
 const accepted=new Set([...settlementFootingContacts(contract,plan.pose),...(plan.approaches??[]).flat().map(([x,,z])=>[x,z]),...(plan.road?.route??[]).map(([x,,z])=>[x,z])].map(([x,z])=>pointKey(x,z)));
 const before=edits(placed.before),staged=edits(placed.staged),final=edits(paved.staged),columnKeys=new Set(),fills=new Map(),ownerCache=new Map();
 const reservedAt=(x,y,z)=>{
   if(!settlementRegionContains(rx,rz,x,z)||settlementBiomeAt(x,z,seed)!==site.biome||world.edits.has(worldKey(x,y,z))||world.getPack2State(x,y,z)!==null||settlementCellProtected(world,x,y,z))return true;
   const k=pointKey(x,z);if(!ownerCache.has(k)){const claim=claimedColumns(world.base,x,z,x,z,world,undefined,undefined,site.biome==='enchanted-forest');ownerCache.set(k,claim===null||claim.has(k));}
   return ownerCache.get(k);
 };
 for(const row of record.columns){
   only(row,['x','z','topY','cells']);const {x,z,topY,cells}=row,k=pointKey(x,z);
   assert(Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&Number.isSafeInteger(topY)&&accepted.has(k)&&!columnKeys.has(k),'unrelated or repeated cave column');
   columnKeys.add(k);const result=planPrestigeBearingGap(world,site,x,z,{reservedAt});
   assert(result.ok&&result.cap===topY&&result.fills.length,'unverified genuine cave bearing');
   assert.deepEqual(cells,result.fills.map(({at,material,fill})=>[...at,material,fill]),'regenerated cave gap differs');
   const cap=worldKey(x,result.cap,z),ground=worldKey(x,result.ground,z);
   assert(!staged.has(cap)&&!staged.has(ground),'cap or underlying support changed');
   for(const [a,y,b,material,fill] of cells){
     const id=worldKey(a,y,b);assert(material===BLOCK.AIR&&fill===BLOCK.STONE&&!before.has(id)&&!fills.has(id)&&staged.get(id)===fill&&final.get(id)===fill,'missing, repeated or changed cave fill');fills.set(id,fill);
   }
 }
 const expected=declaredGround(plan,fills);
 const count=rows=>(rows??[]).reduce((n,r)=>n+r.toYExclusive-r.fromY,0);
 assert(fills.size+(plan.cuts?.length??0)+count(plan.foundation)+count(plan.approachFill)+count(plan.derivedApproachFill)+(plan.forestTrees?.cells.length??0)+(plan.snowTrees?.cells.length??0)<=maxPrestigeBrushEdits,'terrain edit budget');
 for(const [k,id] of staged)if(before.get(k)!==id&&Number(k.split(',')[1])<plan.pose.origin[1])assert.equal(id,expected.get(k),'undeclared below-floor edit '+k);
 return {ok:true,columns:columnKeys.size,fills:fills.size};
}
