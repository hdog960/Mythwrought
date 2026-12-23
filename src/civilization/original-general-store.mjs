import {BLOCK} from '../voxel.mjs';
import {resolveManualFivePackAsset} from '../builder-assets/manual-five-pack.mjs';
export const generalStoreSources=Object.freeze([
 Object.freeze({key:'hearthlane',canonicalId:'r2:general-store:temperate:small:01',sourceVersion:'e43bf5745d584cccf97221ee79e5e622b437ddd44d0e123ee41b8b33e851009e',biome:'temperate',placementSha256:'9bb6d3cce6c303ac7a5ab74809be46fa93eb34bcc777719c88f4e5462a3f1cd3',building:'Hearthlane Two-Room Provisioner',extents:{x:13,y:10,z:11},counterVariant:'ledger-service',
  stockPolicyRevision:'adventure:ad6:hearthlane-dried-produce-daily-v1',itemId:'artifice:material:dried-produce',floor:59, floorSymbol:'pack2:013',publicCell:[6,2,4],route:[[7,2,8],[8,2,8],[9,2,8],[9,2,7],[9,2,6],[8,2,6],[7,2,6],[6,2,6]],counters:3,stacks:6,mixedStacks:0,singleShelves:0,plaster:151,lanternAsset:'pack4:035',lanternMoves:[[4,5,3],[8,5,3],[6,5,8]],lanternSupports:[]}),
 Object.freeze({key:'highcrag-exchange',canonicalId:'r2:general-store:mountain:small:01',sourceVersion:'a966f81a4a9aec8321808e464f85a021b2ee846e269b807858c6cb7a67584ceb',biome:'mountain',placementSha256:'f692afd74c28b714dd628e06835ac3d0b172dfcc85ef9e5650abcb88daacca7a',building:'Highcrag Exchange — small',extents:{x:12,y:10,z:12},counterVariant:'festival-fascia',
  stockPolicyRevision:'adventure:ad6:highcrag-provisions-daily-v1',itemId:'artifice:material:mountain-provisions',floor:{asset:'pack1:005',variant:'lower'},floorSymbol:'pack1:005',publicCell:[8,2,2],route:[[7,2,9],[7,2,8],[8,2,8],[8,2,7],[8,2,6],[8,2,5],[8,2,4]],counters:2,stacks:3,mixedStacks:1,singleShelves:0,plaster:0,lanternAsset:'pack4:037',lanternMoves:[[2,5,9],[9,5,9]],lanternSupports:[[2,5,3],[9,5,3]]}),
 Object.freeze({"key":"cragberry-east-gate","canonicalId":"r2:general-store:mountain:small:02","sourceVersion":"65c5bbe3d8398bbaf9ae73b824d49e5129a2a00761d348ee5a62de64d303d559","biome":"mountain","placementSha256":"c1ac8b77d7dc5a9d88e9ba895d3f539c9814ce486bdf7309023424b561292479","originalPlacementSha256":"37bdb5f68ea1414b3bcac07f8ea5add9fe0941c1dad84df0cfdadf0e32cf76d2","building":"Cragberry East-Gate Mercantile","extents":{"x":44,"y":8,"z":45},"counterVariant":"festival-fascia","stockPolicyRevision":"adventure:ad6:cragberry-east-gate-daily-v1","itemId":"artifice:material:mountain-provisions","floor":59,"floorSymbol":"pack2:013","publicCell":[30,2,6],"route":[[29,2,32],[28,2,32],[27,2,32],[26,2,32],[26,2,31],[26,2,30],[26,2,29],[26,2,28],[26,2,27],[26,2,26],[26,2,25],[25,2,25],[25,2,24],[25,2,23],[25,2,22],[25,2,21],[25,2,20],[25,2,19],[25,2,18],[25,2,17],[25,2,16],[25,2,15],[25,2,14],[25,2,13],[25,2,12],[25,2,11],[26,2,11],[27,2,11],[28,2,11],[29,2,11],[30,2,11],[30,2,10],[30,2,9],[30,2,8]],"counters":1,"stacks":0,"mixedStacks":0,"singleShelves":2,"plaster":0,"lanternAsset":"pack4:035","lanternMoves":[],"lanternSupports":[],"lanternRetained":[[29,2,17]],"paired":{"entrances":[{"at":[32,2,20],"facing":"east","road":true},{"at":[32,2,21],"facing":"east","road":true}],"corridors":[{"entry":[32,2,20],"facing":"east","clearSourceColumns":[[33,20],[34,20],[35,20],[36,20],[37,20],[38,20],[39,20],[40,20],[41,20],[42,20],[43,20]],"boundaryExit":[44,20]},{"entry":[32,2,21],"facing":"east","clearSourceColumns":[[33,21],[34,21],[35,21],[36,21],[37,21],[38,21],[39,21],[40,21],[41,21],[42,21],[43,21]],"boundaryExit":[44,21]}],"publicCourses":[{"entry":[32,2,20],"facing":"east","route":[[32,2,20],[31,2,20],[30,2,20],[29,2,20],[28,2,20],[27,2,20],[26,2,20],[25,2,20],[25,2,19],[25,2,18],[25,2,17],[25,2,16],[25,2,15],[25,2,14],[25,2,13],[25,2,12],[25,2,11],[26,2,11],[27,2,11],[28,2,11],[29,2,11],[29,2,10],[29,2,9],[29,2,8],[29,2,7],[29,2,6],[30,2,6]]},{"entry":[32,2,21],"facing":"east","route":[[32,2,21],[31,2,21],[30,2,21],[29,2,21],[28,2,21],[27,2,21],[26,2,21],[25,2,21],[25,2,20],[25,2,19],[25,2,18],[25,2,17],[25,2,16],[25,2,15],[25,2,14],[25,2,13],[25,2,12],[25,2,11],[26,2,11],[27,2,11],[28,2,11],[29,2,11],[29,2,10],[29,2,9],[29,2,8],[29,2,7],[29,2,6],[30,2,6]]}],"choices":[{"at":[30,2,7],"asset":"pack5:086","variant":"festival-fascia","orientation":2,"authoredUse":"service-counter"},{"at":[24,2,19],"asset":"pack5:087","variant":"curio-arcade","orientation":3,"authoredUse":"display-shelves"},{"at":[8,2,25],"asset":"pack5:087","variant":"curio-arcade","orientation":3,"authoredUse":"display-shelves"}],"doors":[{"at":[32,2,20],"facing":"east","external":true},{"at":[32,2,21],"facing":"east","external":true},{"at":[24,2,12],"facing":"north","external":false},{"at":[25,2,12],"facing":"north","external":false},{"at":[16,2,22],"facing":"west","external":false},{"at":[16,2,23],"facing":"west","external":false},{"at":[26,2,26],"facing":"south","external":false},{"at":[27,2,26],"facing":"south","external":false}]},"contractDimensions":[44,8,45]}),
 Object.freeze({"key":"maplebrook-crossway","canonicalId":"r2:general-store:temperate:small:04","sourceVersion":"80bff41b9f454e59452976726005e455cf7c358dcdedb5fe9db4bf8afc845a08","biome":"temperate","placementSha256":"7201e19f8a3dfa0417a86d88256964139cf24e934cc48e41867d4b9e8a8e36fc","originalPlacementSha256":"7201e19f8a3dfa0417a86d88256964139cf24e934cc48e41867d4b9e8a8e36fc","building":"Maplebrook Crossway Mercantile","extents":{"x":49,"y":10,"z":45},"counterVariant":"ledger-service","stockPolicyRevision":"adventure:ad6:maplebrook-crossway-daily-v1","itemId":"artifice:material:dried-produce","floor":59,"floorSymbol":"pack2:013","publicCell":[18,2,6],"route":[[14,2,32],[14,2,31],[14,2,30],[14,2,29],[14,2,28],[15,2,28],[16,2,28],[17,2,28],[18,2,28],[19,2,28],[20,2,28],[21,2,28],[22,2,28],[22,2,27],[22,2,26],[22,2,25],[22,2,24],[22,2,23],[22,2,22],[22,2,21],[22,2,20],[22,2,19],[22,2,18],[22,2,17],[21,2,17],[20,2,17],[19,2,17],[18,2,17],[18,2,16],[18,2,15],[18,2,14],[18,2,13],[18,2,12],[18,2,11],[18,2,10],[18,2,9],[18,2,8]],"counters":1,"stacks":0,"mixedStacks":0,"singleShelves":3,"plaster":0,"lanternAsset":"pack4:035","lanternMoves":[],"lanternSupports":[],"lanternRetained":[[24,2,12],[14,2,23],[31,2,26],[16,2,33]],"paired":{"entrances":[{"at":[22,2,5],"facing":"north","road":true},{"at":[23,2,5],"facing":"north","road":true}],"corridors":[{"entry":[22,2,5],"facing":"north","clearSourceColumns":[[22,4],[22,3],[22,2],[22,1],[22,0]],"boundaryExit":[22,-1]},{"entry":[23,2,5],"facing":"north","clearSourceColumns":[[23,4],[23,3],[23,2],[23,1],[23,0]],"boundaryExit":[23,-1]}],"publicCourses":[{"entry":[22,2,5],"facing":"north","route":[[22,2,5],[22,2,6],[22,2,7],[21,2,7],[20,2,7],[19,2,7],[19,2,6],[18,2,6]]},{"entry":[23,2,5],"facing":"north","route":[[23,2,5],[23,2,6],[23,2,7],[22,2,7],[21,2,7],[20,2,7],[19,2,7],[19,2,6],[18,2,6]]}],"choices":[{"at":[18,2,7],"asset":"pack5:086","variant":"ledger-service","orientation":2,"authoredUse":"service-counter"},{"at":[28,2,7],"asset":"pack5:087","variant":"curio-arcade","orientation":3,"authoredUse":"display-shelves"},{"at":[7,2,20],"asset":"pack5:087","variant":"curio-arcade","orientation":3,"authoredUse":"display-shelves"},{"at":[37,2,20],"asset":"pack5:087","variant":"curio-arcade","orientation":3,"authoredUse":"display-shelves"}],"doors":[{"at":[22,2,5],"facing":"north","external":true},{"at":[23,2,5],"facing":"north","external":true}]},"contractDimensions":[49,10,45]})
]);
const atKey=a=>a.join(','),mapKey=v=>atKey([v.x,v.y,v.z]);
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('');
const prepared=new WeakMap();
/** Source-only exact fixture interpretation. The unchanged Builder bytes own
 * every anchor and the upper/lower shelf topology. This grants no placement,
 * worker, catalog or commerce authority. */
export async function prepareReviewedGeneralStore(blueprint,sourceVersion){
 const source=generalStoreSources.find(s=>s.canonicalId===blueprint?.id&&s.sourceVersion===sourceVersion);
 if(!source||blueprint.category!=='general-store'||blueprint.biome!==source.biome||blueprint.size!=='small')return null;
 const serialized=JSON.stringify(blueprint);if(await digest(serialized)!==sourceVersion||JSON.stringify(blueprint)!==serialized)return null;
 if(JSON.stringify(blueprint.extents)!==JSON.stringify(source.extents)||!Array.isArray(blueprint.voxels))return null;
 const cells=new Map(blueprint.voxels.map(v=>[mapKey(v),v]));
 if(cells.size!==blueprint.voxels.length)return null;
 const clear=p=>cells.get(atKey([p[0],p[1]-1,p[2]]))?.material===source.floorSymbol&&
  !cells.has(atKey(p))&&!cells.has(atKey([p[0],p[1]+1,p[2]]));
 if(!source.route.every(clear)||!clear(source.publicCell)||source.route.slice(1).some((p,i)=>p.reduce((a,n,j)=>a+Math.abs(n-source.route[i][j]),0)!==1))return null;
 const counter=blueprint.voxels.filter(v=>v.material==='pack5:086'),shelves=blueprint.voxels.filter(v=>v.material==='pack5:087'),plaster=blueprint.voxels.filter(v=>v.material==='pack5:079');
 if(counter.length!==source.counters||plaster.length!==source.plaster||shelves.length!==source.stacks*2+source.mixedStacks+source.singleShelves||
   blueprint.voxels.some(v=>v.material.startsWith('pack5:')&&!['pack5:079','pack5:086','pack5:087'].includes(v.material)))return null;
 const choices=[],skip=[],fixtures=[];
 if(source.paired){
  const pair=source.paired,declared=blueprint.openings.filter(o=>o.type==='entrance'||o.doorSymbol==='pack2:020').map(o=>({at:[o.x,o.y,o.z],facing:o.intendedFacing??'north',external:o.type==='entrance'}));
  if(JSON.stringify(declared)!==JSON.stringify(pair.doors)||pair.publicCourses.some(c=>!c.route.every(clear)||!c.route.every((p,i)=>!i||p.reduce((sum,v,j)=>sum+Math.abs(v-c.route[i-1][j]),0)===1)||atKey(c.route.at(-1))!==atKey(source.publicCell)))return null;
  if(pair.corridors.some(c=>c.clearSourceColumns.some(([x,z])=>[0,1,2,3].some(y=>cells.has(atKey([x,y,z]))))))return null;
  for(const c of pair.choices){const v=cells.get(atKey(c.at)),[x,y,z]=c.at,dir={0:[0,1],1:[-1,0],2:[0,-1],3:[1,0]}[c.orientation];if(v?.material!==c.asset||!dir||!clear([x+dir[0],y,z+dir[1]]))return null;choices.push(c);fixtures.push(c);}
  if(choices.length!==counter.length+shelves.length||plaster.length)return null;
  for(const at of source.lanternRetained){const v=cells.get(atKey(at));if(v?.material!==source.lanternAsset||v.kind!=='decor'||cells.get(atKey([at[0],at[1]-1,at[2]]))?.material!==source.floorSymbol)return null;fixtures.push({at,asset:source.lanternAsset,numericId:resolveManualFivePackAsset(source.lanternAsset,{orientation:0}).numericId,orientation:0});}
  if(blueprint.voxels.filter(v=>v.material===source.lanternAsset).length!==source.lanternRetained.length)return null;
  for(const d of pair.doors){const orientation=['north','east','south','west'].indexOf(d.facing);if(orientation<0||!clear(d.at))return null;for(const dy of [0,1])fixtures.push({at:d.at.map((v,i)=>v+(i===1?dy:0)),asset:'pack2:020',numericId:resolveManualFivePackAsset('pack2:020',{orientation,state:{rotation:orientation,open:true}}).numericId,orientation,pack2:true,open:true});}
  for(const c of choices)resolveManualFivePackAsset(c.asset,{orientation:c.orientation,variant:c.variant});
  const role={...source,turns:0,displayName:'Store Clerk',occupation:'shopkeeper',appearance:'aw:seed-trader',registryGeneration:'civ-'+source.key+'-clerk-v1',publicShift:0,fixtures,stockPolicyRevision:source.stockPolicyRevision,intents:{travel:['walk-to-sales-counter','return-to-stockroom'],rest:['staff-sales-counter','restock-original-shelves']}};
  const result={canonicalId:source.canonicalId,sourceVersion,choices,skip,moves:[],supports:[],doors:pair.doors,role,authority:false};
  prepared.set(blueprint,{sourceVersion,serialized,result:structuredClone(result)});return structuredClone(result);
 }
 for(const c of counter){const at=[c.x,c.y,c.z];if(c.kind!=='fixture'||c.y!==2||!clear([c.x,c.y,c.z-1]))return null;
  const upper=[c.x,c.y+1,c.z],u=cells.get(atKey(upper));if(u&&!(u.material==='pack5:087'&&u.kind==='fixture'&&source.counterVariant==='festival-fascia'))return null;
  const row={at,asset:c.material,variant:u?'festival-curio-stack':source.counterVariant,orientation:2,authoredUse:'service-counter'};choices.push(row);fixtures.push(row);if(u)skip.push(upper);}
 for(const c of shelves.filter(v=>v.y===2)){const at=[c.x,c.y,c.z],upper=[c.x,c.y+1,c.z],u=cells.get(atKey(upper)),stack=u?.material===c.material;
  const orientation=c.x<source.extents.x/2?3:1,dx=orientation===3?1:-1;
  if(c.kind!=='fixture'||u&&(!stack||u.kind!=='fixture')||!clear([c.x+dx,c.y,c.z]))return null;
  const row={at,asset:c.material,variant:stack?'curio-arcade-stack':'curio-arcade',orientation,authoredUse:'display-shelves'};
  choices.push(row);fixtures.push(row);if(stack)skip.push(upper);}
 if(skip.length!==source.stacks+source.mixedStacks||shelves.filter(v=>v.y===3).some(v=>!skip.some(a=>atKey(a)===mapKey(v))))return null;
 for(const c of plaster){const at=[c.x,c.y,c.z];if(c.kind!=='wall')return null;
  const orientation=c.z===0?2:c.z===source.extents.z-1?0:c.x===0?1:c.x===source.extents.x-1?3:null;
  if(orientation===null)return null;
  choices.push({at,asset:c.material,variant:'chalk-lime-oak-backed',orientation,authoredUse:'structural-wall'});}
 for(const c of choices)resolveManualFivePackAsset(c.asset,{orientation:c.orientation,variant:c.variant});
 // Creator's established unsupported-lantern resolution: only exact
 // original floor lanterns may lower to solid authored floor or receive
 // a real solid oak support immediately over a physically mounted stack.
 const lanterns=blueprint.voxels.filter(v=>v.material===source.lanternAsset),moves=[],supports=[];
 if(lanterns.length!==source.lanternMoves.length+source.lanternSupports.length)return null;
 const roleCourse=[...source.route,source.publicCell];
 for(const from of source.lanternMoves){const row=cells.get(atKey(from)),to=[from[0],2,from[2]];
  if(row?.material!==source.lanternAsset||row.kind!=='decor'||!clear(to)||roleCourse.some(p=>atKey(p)===atKey(to)))return null;
  moves.push({from,to,asset:source.lanternAsset,reason:'creator-approved-move-to-authored-solid-floor'});
  fixtures.push({at:to,asset:source.lanternAsset,numericId:resolveManualFivePackAsset(source.lanternAsset,{orientation:0}).numericId,orientation:0});}
 for(const lantern of source.lanternSupports){const actual=cells.get(atKey(lantern)),at=[lantern[0],lantern[1]-1,lantern[2]],below=[at[0],at[1]-1,at[2]];
  const fixture=choices.find(f=>f.at[0]===below[0]&&f.at[1]===below[1]-1&&f.at[2]===below[2]&&['curio-arcade-stack','festival-curio-stack'].includes(f.variant));
  if(actual?.material!==source.lanternAsset||actual.kind!=='decor'||cells.has(atKey(at))||!fixture||!skip.some(a=>atKey(a)===atKey(below)))return null;
  supports.push({at,lantern,lower:below,fixtureAnchor:fixture.at,variant:fixture.variant,asset:'live:wood',reason:'creator-approved-solid-wood-under-original-lantern'});
  fixtures.push({at,block:BLOCK.WOOD,orientation:0},{at:lantern,asset:source.lanternAsset,numericId:resolveManualFivePackAsset(source.lanternAsset,{orientation:0}).numericId,orientation:0});}
 const role={...source,turns:0,displayName:'Store Clerk',occupation:'shopkeeper',appearance:'aw:seed-trader',registryGeneration:'civ-'+source.key+'-clerk-v1',
  publicShift:0,fixtures,stockPolicyRevision:source.stockPolicyRevision,intents:{travel:['walk-to-sales-counter','return-to-stockroom'],rest:['staff-sales-counter','restock-original-shelves']}};
 const result={canonicalId:source.canonicalId,sourceVersion,choices,skip,moves,supports,role,authority:false};
 prepared.set(blueprint,{sourceVersion,serialized,result:structuredClone(result)});return structuredClone(result);
}
// The source digest and exact old contract must match before correcting only
// authored entrance facing. No arbitrary caller-selected rotation or dimensions.
export async function reviewedGeneralStorePlacement(blueprint,sourceVersion,stock,createPlacementContract){
 const source=generalStoreSources.find(s=>s.canonicalId===blueprint?.id&&s.sourceVersion===sourceVersion);
 if(!source||!readPreparedGeneralStore(blueprint,sourceVersion))return null;
 const sha=async x=>digest(JSON.stringify(x));
 if(!source.paired)return await sha(stock)===source.placementSha256?stock:null;
 if(await sha(stock)!==source.originalPlacementSha256||typeof createPlacementContract!=='function')return null;
 const fixed=createPlacementContract({...stock,entrances:source.paired.entrances});return await sha(fixed)===source.placementSha256?fixed:null;
}
export function reviewedGeneralStoreApproachLength(contract,baseLength=5){
 const source=generalStoreSources.find(s=>s.canonicalId===contract?.canonicalId&&s.sourceVersion===contract.sourceVersion);
 if(!source?.paired||JSON.stringify(contract.entrances)!==JSON.stringify(source.paired.entrances)||JSON.stringify(contract.dimensions)!==JSON.stringify(source.contractDimensions)||contract.setbacks!==1)return baseLength;
 return Math.max(baseLength,...source.paired.corridors.map(c=>c.clearSourceColumns.length+contract.setbacks+3));
}
export function readPreparedGeneralStore(blueprint,sourceVersion){
 const p=prepared.get(blueprint);return p?.sourceVersion===sourceVersion&&JSON.stringify(blueprint)===p.serialized?structuredClone(p.result):null;
}
