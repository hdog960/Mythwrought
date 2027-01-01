import {exactFittedFixtureRestoreOwner,requireExactFittedFixtureSnapshot,exactFittedFixtureRendererBytes} from './authenticated-fitted-pack5-restore.mjs';
import {hollowglowPins,exactHollowglow,exactHollowglowPageOwner} from './scout-hollowglow-q1877-pins.mjs';
import {snowTemplePins} from './scout-snow-temple-q1876-pins.mjs';
const exactElderbranch=p=>p.canonicalId==='r2:temple:enchanted-forest:medium:05'&&p.sourceVersion==='20d2cc6aed51dabcf02c02dbfd949bec172a85d7550d9380b623d66d98c873c7'&&
 p.previous==='359c7f2bac8d266690e3c3eff1ee9953a7cab931d8a010f42348a4b918d6d338'&&p.profileSha256==='06c50b542d00a5258b2782dd7fb0808f51bb6b790594ab02c777001922f447c4'&&p.sitesSha256==='1c472460b82ace8119ad4543df669e8d132c1a1d46632b8cd62edc02b7d8fbec';
import {mossboundPin} from './mossbound-pin.mjs';
import {hearthscript19Pin,hearthscript19PageBilling} from './hearthscript19-pin.mjs';
import {goldenleafPin} from './goldenleaf-pin.mjs';
import {scoutMountainSnowBookshopProfiles} from './scout-mountainsnow-bookshop-q1832-pins.mjs';
const desertBakeryExact=Object.freeze([{"id":"r2:bakery:desert:medium:01","version":"d56e1a91aafc7c92ed38059e7152b6d07107261d7292880b7f418fd1ac2fc380","contract":"a49483de72d979f0554f3e39e7a8220577ccfc70d2fabd277cae936e1569e413","profile":"cba6486fc436e2143acad9c87f5cb33485d228fb87c3eab8a959df7bbcead4b5","sites":"9675ca10d4f41c358e42ef893bdd8830bb6438ac0b6a4e061287c6b58597c6d4","previous":"36efd778b44b823544660716238998355fe70b1d775e30a7ae7352f40976a0cd","seatY":9},{"id":"r2:bakery:desert:large:03","version":"a9f5d0441ba8ff46d677b8eed3dd426fc06dea0ac35b2b66601a0f4803b872d2","contract":"313d4853dddb662b2fe8d647642687f202662081a888ae5b83b2c104b49de469","profile":"19f78dd3d9e53aa6159bb03baf1a0b1b30c4e33879504363c2b4084823d7cda0","sites":"bc8e40f9fc9af3af05cda7b1eaddbf3262962f84350887c5b08856eac5f18d37","previous":"d3ce45c77db2b29552fb3eb9bf00f0c88bc32e95739d13ac8eb7645e9d8f1177","seatY":11}]);
const exactDesertBakery=p=>desertBakeryExact.find(r=>p.canonicalId===r.id&&p.sourceVersion===r.version&&p.placementContractSha256===r.contract&&p.profileSha256===r.profile&&p.sitesSha256===r.sites&&p.previous===r.previous);
import {desertBakeryPins} from './desert-bakery-source-pins.mjs';
import {academyPrivatePins} from './scout1-academy-private-pins.mjs';
import {hall} from './scout2-hall.mjs';
import {snow} from './scout2-snow.mjs';
import {sourcePins,notices} from './scout3-private-sources.mjs';
import {scout4SourcePins} from './scout4-private-sources.mjs';
import {scout2Q1691StockProfiles} from './scout2-q1691-stock-only-pins.mjs';
import {scout3Q1687Profiles} from './scout3-q1687-pins.mjs';
import {scout3Profiles} from './scout3-q1684-pins.mjs';
import {scout4Profiles} from './scout4-bearing-pins.mjs';
import {scout1PalaceBathProfiles} from './scout1-palace-bath-bearing-pins.mjs';
import {scout2FishingHarborProfiles} from './scout2-fishing-harbor-bearing-pins.mjs';
import {watchtower165Profile} from './watchtower165-bearing-pins.mjs';
import {UPPER_MIN_Y} from '../world-height.mjs';
import {watchtower418Profile} from './watchtower418-bearing-pins.mjs';
import {practicalForgeProfiles} from './practical-forge-bearing-pins.mjs';
// Leaf runtime: only immutable profile data. No imports from materializer, persistence, renderer, voxel or Pack2.
import {yardLocalProfiles} from './yard-local-bearing-pins-v2.mjs';
import {greenhouseLocalProfiles} from './greenhouse-fitted-bearing-pins-q1666.mjs';
import {tradeLocalProfiles} from './trade-two-fitted-bearing-pins-q1666.mjs';
const key=a=>a?.join(','),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),coord=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger),bytes=x=>new TextEncoder().encode(JSON.stringify(x)),sha=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(x))),v=>v.toString(16).padStart(2,'0')).join(''),local=(s,a)=>a.map((v,i)=>v-s.origin[i]),global=(s,a)=>a.map((v,i)=>v+s.origin[i]),plain=x=>JSON.parse(JSON.stringify(x)),freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x},orient=o=>typeof o==='number'?o:({north:0,east:1,south:2,west:3,none:0}[o??'north']),palette=freeze({clearGlass:[.66,.92,.95],stone:[.57,.54,.49],oak:[.53,.35,.18],blackiron:[.28,.32,.36]});
const hinges=p=>p.profile.hingePair??(p.profile.doorHinge?[p.profile.doorHinge]:[])
async function scout4CompiledDigest(p,old){const payload=await sha(old);if(!p.compiled)return payload;const exact=[{"canonicalId":"r2:temple:snow:medium:05","sourceVersion":"f4280c614b2d46aee4c4cb944ab3d37d1cb84f454f3e7f2b86948ec3dfd342a7","previous":"ce6abbf20669575d5a40a531a510da7926568c81681a07b4eb98db66b0a6d19f","compiled":{"payload":"2f795f88dd260c7cbe8a8dbe13188cc156d61a78cb6f6fd20aa5acf84e322137","signature":"bc9e5e6a913abc1a2b747d8e51fd052c0d99a554d4ced4050dc8f6c35f6c357b","sourceBlob":"fbfd5d86537ecea36c76682972b05f7901de6c9e"}}].find(q=>q.canonicalId===p.canonicalId&&q.sourceVersion===p.sourceVersion&&q.previous===p.previous);if(!exact||!same(p.compiled,exact.compiled)||payload!==p.compiled.payload||await sha(old.voxels)!==p.compiled.signature)throw Error('Changed exact compiled predecessor');const raw=new TextEncoder().encode(p.compiled.sourceBlob+'\n'+p.compiled.signature);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),v=>v.toString(16).padStart(2,'0')).join('');}
async function originalDigest(p,old){
 if(p.canonicalId==="r4:arcane-academy:desert:large:02"&&p.sourceVersion==="3290a159aa455ac715aa10a8781870c640556791ea8ee13c0aaa787bb278f002"){if(p.previous!=="15fcac9cfd2ecaf59e122aa4f08a91096789fde80069a2cd9e55344f2eebe192"||p.placementContractSha256!=="34f784ee9784e329e11ecf71080e4cf63fc2ee715c388b28191ad0932a635440"||p.profileSha256!=="a0e38ed8edf01bb35bccf8240ce5ddbe85c501d55e6fcca9ec3b564782d32b49"||p.sitesSha256!=="8ff64a14dece1aec31e8f73a89388212b968d18d730560d6a76a9bfc8927fbb9"||!same(p.basis,{"i":108,"id":"r4:arcane-academy:desert:large:02","version":"15fcac9cfd2ecaf59e122aa4f08a91096789fde80069a2cd9e55344f2eebe192","payload":"b5c939cfa11f1ca3538c9e00317a4d9b5986e1a29822cfc0f5bc102e07507b76","basis":"compiled-cells-and-source","blob":"e9147808fa5c1ece8859f4cbd309ef9cd8f4edd4","ref":"a3ed511def857f612393b3bd2a7d32e91280ed44","path":"src/building-pool/roadmap-d/d1-original-institutions-wave9.mjs"})||await sha(old)!=="b5c939cfa11f1ca3538c9e00317a4d9b5986e1a29822cfc0f5bc102e07507b76"||await sha(old.cells)!=="82355131bba4ad9c205df53bab4036bdeb6fc12d247c54ab974d14e8e236cf1c")throw Error('Wrong exact compiled academy predecessor');const bytes=new TextEncoder().encode("e9147808fa5c1ece8859f4cbd309ef9cd8f4edd4\n82355131bba4ad9c205df53bab4036bdeb6fc12d247c54ab974d14e8e236cf1c");return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');}

 if(p.canonicalId==="r4:arcane-academy:enchanted-forest:small:02"&&p.sourceVersion==="695c1b94caac5abb506f7e916e261d28a44797ad1f342d9f5755b671b911dedd"){if(p.previous!=="df68d6daf73e943841e6e39fc66e20655d8c4b6eadacc4287783f663185f49fa"||p.placementContractSha256!=="990eb6d7b01a0553530a4612584888df31882d4fd82f0636a4b8788bff839679"||p.profileSha256!=="42ab3c1aee778accc08d29243ed7df8866b42c1e10d8aaccaa30101110509c24"||p.sitesSha256!=="c034c155ba88e74dd4cc3c9dcb1835f607225a26921c5a8ed17ff46768ab6e0e"||!same(p.basis,{"i":53,"id":"r4:arcane-academy:enchanted-forest:small:02","version":"df68d6daf73e943841e6e39fc66e20655d8c4b6eadacc4287783f663185f49fa","payload":"e1de45582b052e03f22498dede5b4aad5cf95363f035abf2b29e499a992b83cb","basis":"compiled-cells-and-source","blob":"7d3af45a5cb201d9d4d3106390fd520417e184d9","ref":"a3ed511def857f612393b3bd2a7d32e91280ed44","path":"src/building-pool/roadmap-d/d1-original-institutions-wave14.mjs"})||await sha(old)!=="e1de45582b052e03f22498dede5b4aad5cf95363f035abf2b29e499a992b83cb"||await sha(old.cells)!=="a37a3e665a670719800feb122e1484f88591d2bb34f6e7493cf416b57ed25a95")throw Error('Wrong exact compiled academy predecessor');const bytes=new TextEncoder().encode("7d3af45a5cb201d9d4d3106390fd520417e184d9\na37a3e665a670719800feb122e1484f88591d2bb34f6e7493cf416b57ed25a95");return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');}

 if(p.compiled)return scout4CompiledDigest(p,old);
 const d=p.profile.compiled
 if(!d||!p.profile.hingePair)return sha(old)
 if(!((p.canonicalId==='r2:market-square:desert:medium:03'&&d.blob==='1d465941377302f25f9d8149db0f6da0360bc6eb')||(p.canonicalId==="r2:market-square:mountain:large:03"&&p.sourceVersion==="1f7304b5df596182d835be2966681c4316d7e6a250081e170c35c2ea252c7f9a"&&same(d,{"full":"e8086ab6a818d5f655c42cc345ce772d2afee01527e24eadde85ddfdf1ce27e5","cells":"b780cb94b0f2a7c0f83a89406db8e12b922423156a26b099123fd3a4502b4983","blob":"379dcc3a445f2a20b42e55dbaaf134cbab8c8eb7"})))||await sha(old)!==d.full||await sha(old.voxels)!==d.cells)throw Error('Wrong compiled predecessor')
 const bytes=new TextEncoder().encode(d.blob+'\n'+d.cells)
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
}
export function createFittedBearingRuntime(profiles,sourceOnly=[]){
 const oldList=freeze(plain(profiles)),stockById=new Map(),bySource=new Map(),profilesByCell=new Map(),protectedCells=new Map(),worlds=new WeakMap(),states=new WeakMap(),verifiedViews=new WeakSet();
 const lazy=new Map(),hydrated=new Map(),pendingLoads=new Map();
 const pinKeys=["canonicalId","producerId","previous","sourceVersion","oldContract","placementContractSha256","biome","classification","profile","profileSha256","sourceRows","manualRows","stockRowsSha256","sites","sitesSha256"],metadataKeys=pinKeys.filter(k=>k!=='profile'&&k!=='sites');
 const maxPack5=p=>p.sites.filter(x=>x.stock.asset.startsWith('pack5:')).reduce((m,x)=>m===null?x.at[1]:Math.max(m,x.at[1]),null);
 function register(p){if(stockById.has(p.canonicalId)||bySource.has(p.sourceVersion))throw Error('Duplicate fitted source');stockById.set(p.canonicalId,p);bySource.set(p.sourceVersion,p);}
 function requireLoaded(p){if(lazy.has(p)&&!hydrated.has(p))throw Error('Exact fitted source detail must be hydrated before use');return p;}
 const courtyards = {
  "r2:potion-shop:desert:small:01": {
    "previous": "985e283774d3a9896b529fdec4d320689d1c75c615a5717083fbc1e67e0f58c6",
    "sourceVersion": "4fd75b85e1a394425dc1c17df37498afe569366025da4ecf012a513666084f4e",
    "sitesSha256": "706aed33811f7173ce6b16ec1c6e26e0db93e2102191e96f4283769c8085a62f",
    "profileSha256": "04db72b3b1caa395bba929409f17a302433e61e3a9827470e81490f8b0964ea1",
    "width": 17,
    "depth": 16
  }
};
 const bases = new WeakMap();
 function courtyard(p){
  const m=courtyards[p?.canonicalId];
  return m&&p.sourceVersion===m.sourceVersion&&p.previous===m.previous&&
   p.profileSha256===m.profileSha256&&p.sitesSha256===m.sitesSha256?m:null;
 }
 const glazed=at=>({at,asset:'pack5:081',role:'floor',orientation:0,variant:'moonwoven-glaze-sandstone-backed'});
 function courtyardCells(p){
  const m=courtyard(p);
  return m?Array.from({length:m.width*m.depth},(_,i)=>[i%m.width,1,Math.floor(i/m.width)]):null;
 }
 function courtyardFloor(plan){return courtyardCells(candidate(plan))?.map(key);}
 // During coupled restore the approved Manual 1/4 source directory is the physical
 // substrate projection. After publication require the mounted layer as well.
 function stageCourtyard(world,view,stone){
  const s=view?.sources?.find(t=>courtyard(candidate(t)));
  if(!s)return;
  const p=candidate(s),cube=[[0,0,0,1,1,1]];
  if(!verifiedViews.has(view)||view.sources.length!==1||!source(s)||
     stone.symbol!=='pack1:005'||stone.orientation!==0||!same(stone.visibleBoxes,cube)||!same(stone.collisionBoxes,cube))
     throw Error('Unverified stone courtyard');
  const stones=new Set();
  for(const [x,,z] of courtyardCells(p)){
   const a=global(s,[x,0,z]),r=view.readSourceRow(a);
   if(!r||r!==view.readRow(a)||r.asset!==stone.symbol||r.numericId!==stone.numericId||
      r.orientation!==stone.orientation||r.variant!==stone.variant||!same(a,r.at))
      throw Error('Missing original polished stone '+key(a));
   stones.add(key(a));
  }
  bases.set(world,{view,stones,stone,live:false});
 }
 function sundriedPartition(world,layer){
  const b=bases.get(world),owner=worlds.get(world);
  if(!b?.live||!owner||owner.profile.canonicalId!=='r2:potion-shop:desert:small:01'||!courtyard(owner.profile)||
     b.view.sources[0].sourceVersion!==owner.profile.sourceVersion||!source(owner.source))return null;
  if(layer===b.layer&&world.pack5Layer===layer)return b.select;
  // The ordinary renderer restores a separate layer before publication. Bind
  // only the byte-identical, authenticated mounted source; never expand budgets.
  if(!layer||layer.seed!==world.seed||(world.pack5Layer!==b.layer&&world.pack5Layer!==layer)||layer.count()!==846)return null;
  if(b.renderer?.layer===layer&&b.renderer.revision===layer.desertRevision&&b.renderer.originalRevision===b.layer.desertRevision)return b.renderer.select;
  if(!same(layer.snapshot(),b.layer.snapshot())||layer.list().some(r=>!b.selectRow(layer,r)))return null;
  const select=r=>b.renderer?.layer===layer&&b.renderer.revision===layer.desertRevision&&b.renderer.originalRevision===b.layer.desertRevision&&b.selectRow(layer,r);
  b.renderer={layer,revision:layer.desertRevision,originalRevision:b.layer.desertRevision,select};return select;
 }
 function courtyardKiln(world,a){
  const b=bases.get(world);
  return b?.live&&worlds.get(world)?.rows.get(key(a))?.site.seat==='brick';
 }
 function stoneAt(world,a){
  const b=bases.get(world);
  if(!b?.stones.has(key(a))||world.get(...a)!==0||world.pack3Runtime?.get(a)||world.pack5Layer?.cell(a))return false;
  if(!b.live)return true;
  const t=world.manual14Layer?.get(a);
  return t?.asset===b.stone.symbol&&t.numericId===b.stone.numericId&&
     same(t.shape.visibleBoxes,b.stone.visibleBoxes)&&same(t.shape.collisionBoxes,b.stone.collisionBoxes);
 }
 function indexProfile(p,detail=p){const sites=new Map(),protect=new Set();if(courtyard(p))for(const c of detail.profile.scout4Choices)if(c.asset.startsWith("pack5:"))protect.add(key(c.at));for(const [x,,z] of courtyardCells(p)??[]){protect.add(key([x,1,z]));protect.add(key([x,0,z]));}for(const x of detail.sites){if(!coord(x.at)||sites.has(key(x.at))||!same(x.at,x.stock.at)||x.material.length!==x.parts.length||(!x.parts.length&&x.seat!=='brick'))throw Error('Malformed exact fitted site');if(x.seat){const exactDesk=p.canonicalId==='r2:bank:enchanted-forest:small:02'&&p.sourceVersion==='a84d4523105e7c213de7b376805ff592cf3aac3962d51638889c259b7e430bcf'&&x.seat==='desk'&&x.stock.asset==='pack5:091'&&x.stock.variant==='cartographers-oak-desk'&&key(x.at)==='7,2,25'&&x.parts.length===4;const exactBrick=p.canonicalId==='r3:lumberyard:mountain:large:4'&&p.sourceVersion==='51d8280bdb147ac8aff7b08600b994ac59e8df406285ca59aca3a25bf9dfeba8'&&x.seat==='brick'&&x.stock.asset==='pack5:080'&&x.stock.variant==='hearth-running-bond'&&x.at[0]===12&&x.at[1]>=2&&x.at[1]<=7&&x.at[2]>=49&&x.at[2]<=52&&x.parts.length===0;const exactDesert=p.canonicalId==='r3:lumberyard:desert:large:4'&&p.sourceVersion==='608ae53e00c1d71587e7441e7e2ea9919d911070cfcb9bb0894d78187aa55520'&&p.profileSha256==='76b1c7b1ef0407e3e1968197d9cf992ba15648fa2d9ce592bfa80ba8620dab31'&&p.sitesSha256==='9ee699b03164276777068380b4a55e8497c0a3bc44c3ba45df5bd30120e6f3d2'&&x.seat==='brick'&&x.stock.asset==='pack5:080'&&x.stock.variant==='hearth-running-bond'&&x.at[1]>=2&&x.at[1]<=12&&x.parts.length===0;const snowDesk=p.sourceVersion===snow.sourceVersion&&p.canonicalId===snow.canonicalId&&x.seat==='desk'&&x.stock.asset==='pack5:091'&&x.stock.variant==='cartographers-oak-desk'&&key(x.at)==='12,2,30'&&x.parts.length===4;const kiln=courtyard(p)&&x.seat==='brick'&&x.stock.asset==='pack5:080'&&x.stock.role==='roof'&&x.stock.variant==='hearth-running-bond'&&!x.parts.length;const exactQuarry=p.canonicalId==="r3:mill:mountain:small:4"&&p.sourceVersion==="eabe8e320d515a917aa47dbd732c85ae53526f5a347abf63ffd5d126c685f93c"&&p.profileSha256==="0631c6f072f15844f04ae6c24e463f9f9abe6b9ef31c638982fa93f80f441771"&&p.sitesSha256==="9d7e4fe5071b60be7a2fbd2f0bfb7eebcea048ba7bc4eafd1d5f318e34f27b1a"&&p.placementContractSha256==="062f72e833486ed5da9e50640c044c82f32046a0aa2d3a8132fc17381066ceb2"&&x.seat==='brick'&&x.stock.asset==='pack5:080'&&x.stock.variant==='hearth-running-bond'&&x.stock.orientation==='north'&&x.stock.role==='interior-quarry fired brick screen'&&x.parts.length===0&&[[6,2,26],[6,2,27],[6,3,26],[6,3,27],[6,4,26],[6,4,27],[6,5,23],[6,5,24],[6,5,25],[6,5,26],[6,5,27],[6,6,23],[6,6,24],[6,6,25],[6,6,26],[6,6,27]].some(a=>same(a,x.at));const bakery=exactDesertBakery(p),bread=bakery&&x.seat==='brick'&&x.stock.asset==='pack5:080'&&x.stock.variant==='hearth-running-bond'&&x.parts.length===(x.at[1]===bakery.seatY?1:0);if(!(snowDesk||exactDesk||exactBrick||exactDesert||kiln||exactQuarry||bread)||orient(x.stock.orientation)!==0)throw Error('Wrong exact seated fitting owner');}for(let i=0;i<x.parts.length;i++){const b=x.parts[i];if(!Array.isArray(b)||b.length!==6||!b.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||!b.slice(0,3).every((v,j)=>b[j+3]>v)||!palette[x.material[i]])throw Error('Unsupported fitted physical material/box');}sites.set(key(x.at),x);protect.add(key(x.at));for(const n of x.neighbors)if(n.row)protect.add(key(n.at));}for(const h of hinges(detail))protect.add(key(h.sill.at));profilesByCell.set(p,sites);protectedCells.set(p,protect);}
 for(const p of oldList){register(p);indexProfile(p);}
 const descriptors=sourceOnly.map(meta=>{
  const scout4=scout4SourcePins.includes(meta),exactAcademyCompiled=meta.canonicalId==="r4:arcane-academy:enchanted-forest:small:02"&&meta.sourceVersion==="695c1b94caac5abb506f7e916e261d28a44797ad1f342d9f5755b671b911dedd"&&meta.previous==="df68d6daf73e943841e6e39fc66e20655d8c4b6eadacc4287783f663185f49fa"&&meta.placementContractSha256==="990eb6d7b01a0553530a4612584888df31882d4fd82f0636a4b8788bff839679"&&meta.profileSha256==="42ab3c1aee778accc08d29243ed7df8866b42c1e10d8aaccaa30101110509c24"&&meta.sitesSha256==="c034c155ba88e74dd4cc3c9dcb1835f607225a26921c5a8ed17ff46768ab6e0e"&&same(meta.basis,{"i":53,"id":"r4:arcane-academy:enchanted-forest:small:02","version":"df68d6daf73e943841e6e39fc66e20655d8c4b6eadacc4287783f663185f49fa","payload":"e1de45582b052e03f22498dede5b4aad5cf95363f035abf2b29e499a992b83cb","basis":"compiled-cells-and-source","blob":"7d3af45a5cb201d9d4d3106390fd520417e184d9","ref":"a3ed511def857f612393b3bd2a7d32e91280ed44","path":"src/building-pool/roadmap-d/d1-original-institutions-wave14.mjs"})||(meta.canonicalId==="r4:arcane-academy:desert:large:02"&&meta.sourceVersion==="3290a159aa455ac715aa10a8781870c640556791ea8ee13c0aaa787bb278f002"&&meta.previous==="15fcac9cfd2ecaf59e122aa4f08a91096789fde80069a2cd9e55344f2eebe192"&&meta.placementContractSha256==="34f784ee9784e329e11ecf71080e4cf63fc2ee715c388b28191ad0932a635440"&&meta.profileSha256==="a0e38ed8edf01bb35bccf8240ce5ddbe85c501d55e6fcca9ec3b564782d32b49"&&meta.sitesSha256==="8ff64a14dece1aec31e8f73a89388212b968d18d730560d6a76a9bfc8927fbb9"&&same(meta.basis,{"i":108,"id":"r4:arcane-academy:desert:large:02","version":"15fcac9cfd2ecaf59e122aa4f08a91096789fde80069a2cd9e55344f2eebe192","payload":"b5c939cfa11f1ca3538c9e00317a4d9b5986e1a29822cfc0f5bc102e07507b76","basis":"compiled-cells-and-source","blob":"e9147808fa5c1ece8859f4cbd309ef9cd8f4edd4","ref":"a3ed511def857f612393b3bd2a7d32e91280ed44","path":"src/building-pool/roadmap-d/d1-original-institutions-wave9.mjs"})),extra=scout4?[...meta.pinOrder].filter(k=>k==='roofHosts'||k==='compiled'):exactAcademyCompiled?['basis']:[],expectedKeys=[...pinKeys,...extra],detailKeys=['profile','sites',...extra];
  if(typeof meta.load!=='function'||!/^[a-f0-9]{64}$/.test(meta.pinSha256??'')||!metadataKeys.every(k=>Object.hasOwn(meta,k))||!([null].includes(meta.maxPack5LocalY)||Number.isSafeInteger(meta.maxPack5LocalY)))throw Error('Invalid lazy fitted source descriptor');
  const p={};
  if(!Array.isArray(meta.pinOrder)||!same([...meta.pinOrder].sort(),[...expectedKeys].sort()))throw Error('Wrong lazy pin key order');for(const key of meta.pinOrder){if(detailKeys.includes(key))Object.defineProperty(p,key,{enumerable:true,get(){requireLoaded(p);return hydrated.get(p)[key]}});else Object.defineProperty(p,key,{enumerable:true,value:meta[key]});}
  Object.freeze(p);lazy.set(p,Object.freeze({...meta}));register(p);return p;
 });
 const list=Object.freeze([...oldList,...descriptors]);
 function maxPack5LocalY(p){if(stockById.get(p?.canonicalId)!==p)throw Error('Unknown fitted source descriptor');return lazy.has(p)?lazy.get(p).maxPack5LocalY:maxPack5(p);}
 async function ensureSource(p){
  if(stockById.get(p?.canonicalId)!==p)throw Error('Unknown fitted source descriptor');
  if(!lazy.has(p)||hydrated.has(p))return p;
  if(pendingLoads.has(p))return pendingLoads.get(p);
  const meta=lazy.get(p),promise=(async()=>{const {default:detail}=await meta.load();if(!detail||await sha(detail)!==meta.pinSha256||!same(meta.pinOrder,Object.keys(detail))||!metadataKeys.every(k=>same(meta[k],detail[k]))||maxPack5(detail)!==meta.maxPack5LocalY||await sha(detail.profile)!==meta.profileSha256||await sha(detail.sites)!==meta.sitesSha256)throw Error('Exact lazy fitted source detail pin mismatch');freeze(detail);indexProfile(p,detail);hydrated.set(p,detail);return p;})();
  pendingLoads.set(p,promise);
  try{return await promise;}finally{if(pendingLoads.get(p)===promise)pendingLoads.delete(p);}
 }
 const candidate=s=>{const p=stockById.get(s?.canonicalId);return p?.sourceVersion===s?.sourceVersion?p:undefined},plan=s=>Boolean(candidate(s)&&s.turns===0&&coord(s.origin)),source=s=>{const p=candidate(s);return Boolean(p&&plan(s)&&s.recipeSha256===p.profileSha256&&s.count===p.manualRows&&/^[a-f0-9]{64}$/.test(s.rowsSha256??''))},sourceDraft=s=>{const p=candidate(s);return Boolean(p&&plan(s)&&s.recipeSha256===p.profileSha256&&s.count===p.manualRows)};
 function bindRole(prior,p){if(stockById.get(p.canonicalId)!==p||!list.slice(0,profiles.length).includes(p))throw Error('Unregistered fitted role');if(prior.canonicalId!==p.canonicalId||prior.sourceVersion!==p.previous||prior.placementContractSha256!==p.oldContract||prior.biome!==p.biome||prior.classification!==p.classification)throw Error('Wrong exact fitted role predecessor');return freeze({...plain(prior),sourceVersion:p.sourceVersion,placementContractSha256:p.placementContractSha256,...(p.fingerprint?{fingerprint:p.fingerprint}:{}),priorRoleCredit:false,priorPlacementCredit:false,sourceLineage:'exact-source-local-fitted-bearing'});}
 async function bindBlueprint(p,b,c,rows){if(stockById.get(p.canonicalId)!==p||b?.id!==p.producerId||b.biome!==p.biome||c?.canonicalId!==p.canonicalId||c.sourceVersion!==p.sourceVersion||await sha(b)!==p.sourceVersion||await sha(c)!==p.placementContractSha256||await sha(b.localBearings)!==p.profileSha256)throw Error('Exact fitted blueprint/contract/profile required');await ensureSource(p);if(!same(b.localBearings,p.profile))throw Error('Exact fitted blueprint/contract/profile required');const{localBearings,...old}=b;if(p.stockPosts){if(!Array.isArray(old.placements)||!same(old.placements.slice(-p.stockPosts.length),p.stockPosts))throw Error('Fitted stock posts mismatch');old.placements=old.placements.slice(0,-p.stockPosts.length);}if(p.modulePatch){if(p.canonicalId!=="r3a:blacksmith:mountain:large:2"||p.sourceVersion!=="453ca7011330de612675c02c00d99c3c8b071c00af9739f10fb287a3cb6e1fa4"||!same(p.modulePatch,p.profile.modulePatch))throw Error('Unregistered fitted module patch');old.modules=plain(old.modules);for(const [i,k,prior,next] of [...p.modulePatch].reverse()){const cells=old.modules?.[i]?.cells;if(!cells||!same(cells[k],next))throw Error('Exact fitted module successor row changed');if(prior===null){if(k!==cells.length-1)throw Error('Fitted module append mismatch');cells.pop();}else cells[k]=prior;}}const exactMarketRoof110=p.canonicalId==="r2:market-square:desert:large:04"&&p.sourceVersion==="bee3325cee54c918f6095417e047b801f1fa1d8d8707eb193248b623d1965c01";
const exactMarketRoof132=p.canonicalId==="r2:market-square:snow:medium:04"&&p.sourceVersion==="dcd96a4b6d6084bf14b1c44b903dae5ad44379e8a38599009b3cbc59212b1994";
const exactJewelerRoof22=p.canonicalId==="r2:jeweler:mountain:large:04"&&p.sourceVersion==="7f9900bde3b6892348077802fdc1a1033c5cb30f5dee2128b8f374602d499072";
if(exactMarketRoof110){
  if(!lazy.has(p)||p.previous!=="54dc83c04b65a14bc2cb102ff8d75ca6547a1052ecfcdc8f704585d4b19a715c"||p.placementContractSha256!=="095f369665b68ab9dda7d96457f6135206ca89d51e6fc0d5ca41ccc9970b3568"||p.profileSha256!=="9c0320b2b75f08e8180cc62d8d85c5ba1130f38f140c0ee3e1ffabf7e808b004"||p.sitesSha256!=="f48e585af9ee210f69af36cb51c241e3963b3687fed7b72feba6c20c8fd77011"||!same(p.profile.doorHinge,{"at":[22,2,2],"sill":{"at":[22,1,2],"asset":"pack2:013","role":"floor"},"parts":[[0,0,0.42,0.05,1,0.58],[0.05,0.19,0.45,0.07,0.23,0.55],[0.05,0.71,0.45,0.07,0.75,0.55]],"material":["oak","blackiron","blackiron"]})||p.profile.rigid!==undefined||!same(p.profile.roofLaps,[5319,5398,5704,5799,6090,6207,6244,6245,6299,6305,6310,6324,6587,6671])||old.voxels.length!==6713)throw Error('Wrong exact Desert market roof/hinge source');
  const {at,sill}=p.profile.doorHinge,doors=b.openings.filter(t=>t.type==='entrance');
  if(doors.length!==1||!same(at,[doors[0].x,doors[0].y,doors[0].z])||!same(c.entrances,[{at,facing:'north',road:true}])||!rows.some(r=>same(r,sill))||rows.some(r=>r.at[0]===22&&r.at[2]===2&&[2,3,4].includes(r.at[1])))throw Error('Wrong exact Desert market authored door');
  for(const y of [2,3])if(!old.voxels.some(r=>r.x===21&&r.y===y&&r.z===2&&r.kind==='wall'&&r.material==='pack2:015'))throw Error('Missing exact Desert market hinge support');
 }else if(exactMarketRoof132){
  if(!lazy.has(p)||p.previous!=="20fad9f6301a717cebfa29b46dff2130f410667d138806cab52d2a9e1f9bc717"||p.placementContractSha256!=="6b8434cc3d8e651d6ac7178cd0e84821f8723b0ff68f05aaf7b5bf4bd18d9fb2"||p.profileSha256!=="7a710ae5dce0194782d1ccbe9362270104d948b347e6295312b67ba9e1d55fc3"||p.sitesSha256!=="8b35534a38221459b4969ed60b165f110069f66766bc51fefaebdea90bb3c7e0"||!same(p.profile.doorHinge,{"at":[23,2,2],"sill":{"at":[23,1,2],"asset":"pack2:013","role":"floor"},"parts":[[0,0,0.42,0.05,1,0.58],[0.05,0.19,0.45,0.07,0.23,0.55],[0.05,0.71,0.45,0.07,0.75,0.55]],"material":["oak","blackiron","blackiron"]})||p.profile.rigid!==undefined||!same(p.profile.roofLaps,[5306,5307,5308,5309,5310,5366,5705,5706,5707,5708,5709,5710,5711,5712,5713,5714,5715,5716,5717,5718,5719,5720,5721,5722,5723,5724,5725,5726,5731,5732,5733,5734,5735,5736,5737,5738,5739,5740,5741,5742,5743,5744,5745,5746,5747,5748,5986,5987,5988,5989,5990,5991,5992,5993,5994,5995,5996,5997,5998,5999,6000,6001,6002,6003,6004,6005,6006,6217,6218,6219,6220,6221,6222,6223,6224,6374,6375,6376,6377,6378,6379,6380,6381,6382,6383,6384,6385,6386,6387,6388,6389,6390,6391,6392,6393,6394,6395,6396,6397,6398,6399])||old.voxels.length!==6501)throw Error('Wrong exact Snow market roof/hinge source');
  const {at,sill}=p.profile.doorHinge,doors=b.openings.filter(t=>t.type==='entrance');
  if(doors.length!==1||!same(at,[doors[0].x,doors[0].y,doors[0].z])||!same(c.entrances,[{at,facing:'north',road:true}])||!rows.some(r=>same(r,sill))||rows.some(r=>r.at[0]===23&&r.at[2]===2&&[2,3,4].includes(r.at[1])))throw Error('Wrong exact Snow market authored door');
  for(const y of [2,3])if(!old.voxels.some(r=>r.x===22&&r.y===y&&r.z===2&&r.kind==='wall'&&r.material==='pack2:015'))throw Error('Missing exact Snow market hinge support');
 }else if(exactJewelerRoof22){
  if(!lazy.has(p)||p.previous!=="31820f9e9527cc7c00aa24095dc15d963ae71c9c00ef5130fe4ea526c7c0b0b1"||p.placementContractSha256!=="965c9cc7dd03e1232d244b0ac5d9f27cf677679870eaaee7c00cb2335e369960"||p.profileSha256!=="32118af2d9f7edc8c49d2fe06204b453a2172f2583acda0407d90e58268f5527"||p.sitesSha256!=="3b9ddd8b683c9f7466a0b6b085804cf990c4c9a7e3b8a6d52eeea7951850739c"||!same(p.profile.doorHinge,{"at":[20,2,2],"sill":{"at":[20,1,2],"asset":"pack2:013","role":"floor"},"parts":[[0,0,0.42,0.05,1,0.58],[0.05,0.19,0.45,0.07,0.23,0.55],[0.05,0.71,0.45,0.07,0.75,0.55]],"material":["oak","blackiron","blackiron"]})||!same(p.profile.rigid,{"name":"crossing-glass-ridge","drop":1,"count":72})||!same(p.profile.roofLaps,[4843,4948,5657,5671,5719,5722,5737,6006,6115,6142,6159])||old.voxels.length!==6175)throw Error('Wrong exact Mountain jeweler roof/hinge source');
  const {at,sill}=p.profile.doorHinge,doors=b.openings.filter(t=>t.type==='entrance');
  if(doors.length!==1||!same(at,[doors[0].x,doors[0].y,doors[0].z])||!same(c.entrances,[{at,facing:'north',road:true}])||!rows.some(r=>same(r,sill))||rows.some(r=>r.at[0]===20&&r.at[2]===2&&[2,3,4].includes(r.at[1])))throw Error('Wrong exact Mountain jeweler authored door');
  for(const y of [2,3])if(!old.voxels.some(r=>r.x===19&&r.y===y&&r.z===2&&r.kind==='wall'&&r.material==='pack2:015'))throw Error('Missing exact Mountain jeweler hinge support');
 }else if(p.profile.joins&&exactElderbranch(p)){
  const h=p.profile.doorHinge;
  if(!lazy.has(p)||p.profile.joins.length!==39||!same(h.at,[71,2,2])||
     !same(c.entrances,[{at:h.at,facing:'north',road:true}])||
     !same(h.sill,{at:[71,1,2],asset:'pack2:013',role:'floor'})||
     !rows.some(t=>same(t,h.sill))||rows.some(t=>t.at[0]===71&&t.at[2]===2&&[2,3].includes(t.at[1])))
   throw Error('Wrong Elderbranch opening');
  const all=old.voxels;
  old.voxels=all.slice(0,-45);
  let n=old.voxels.length;
  const by=new Map(old.voxels.map(t=>[key([t.x,t.y,t.z]),t]));
  for(const [[x,y,z],[a,h,c]] of p.profile.joins){
   const v=by.get(key([x,y,z])),other=by.get(key([a,h,c]));
   if(v?.material!=='pack3:026'||v.kind!=='roof'||other?.material!==v.material||other.kind!=='roof'||
      Math.abs(x-a)+Math.abs(z-c)!==1||y-h<1||y-h>4)throw Error('Wrong Elderbranch seam');
   for(let j=y-1;j>=h;j--)if(by.has(key([x,j,z]))||!same(all[n++],{...v,y:j}))throw Error('Changed Elderbranch return');
  }
  if(n!==all.length)throw Error('Extra Elderbranch rows');
 }else if(p.profile.doorHinge){
  const {at,sill}=p.profile.doorHinge,[x,y,z]=at,doors=b.openings.filter(t=>t.type==='entrance')
  if(!coord(at)||y!==2||z!==((p.canonicalId==="r2:market-square:mountain:medium:03"&&p.sourceVersion==="775365eba760be49c26f41377d6d5e2c77acadf38d38cdfd4b83017560aaa049"&&p.profile.roofLaps)?2:0)||doors.length!==1||!same(at,[doors[0].x,doors[0].y,doors[0].z])||
     !same(c.entrances,[{at,facing:'north',road:true}])||!same(sill,courtyard(p)?glazed([x,1,z]):{at:[x,1,z],asset:'pack1:005',role:'floor',...((lazy.get(p)?.pinSha256===goldenleafPin.pinSha256||lazy.get(p)?.pinSha256===mossboundPin.pinSha256)&&{orientation:0})})||
     !rows.some(r=>same(r,sill))||rows.some(r=>r.at[0]===x&&r.at[2]===z&&[2,3].includes(r.at[1])))throw Error('Wrong hinge opening or threshold')
 }
 if(p.profile.noticeEdits){
  if(!notices.includes(p.sourceVersion))throw Error('Wrong registered sign')
  old.voxels=plain(old.voxels)
  for(const [index,previous,current] of p.profile.noticeEdits){
   if(!same(old.voxels[index],current))throw Error('Wrong successor sign')
   old.voxels[index]=previous
  }
 }
 if(exactMarketRoof110){
  const laps=p.profile.roofLaps,cut=6699;old.voxels=plain(old.voxels.slice(0,cut));const hosts=new Map(old.voxels.map(r=>[key([r.x,r.y,r.z]),r]));if(hosts.size!==cut)throw Error('Overlapping exact Desert market course');let cross=0;
  for(const [n,j]of laps.entries()){
   const t=old.voxels[j],r=b.voxels[cut+n],{x,y,z}=t;if(t?.kind!=='roof'||t.material!=='pack3:023'||hosts.has(key([x,y-1,z]))||!same(r,{...t,y:y-1}))throw Error('Wrong exact Desert market roof course');
   const sameRoof=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const v=hosts.get(key([x+dx,y-1,z+dz]));return v?.kind==='roof'&&v.material===t.material&&v.roofProfile===t.roofProfile});
   if(!sameRoof){const side=hosts.get(key([x-1,y-1,z])),site=p.sites.find(s=>same(s.at,[x,y-1,z]));if(![[18,13,29],[18,13,31]].some(a=>same(a,[x,y-1,z]))||t.roofProfile!=='cross-courtyard-trading-bridge'||side?.kind!=='roof'||side.material!=='pack3:023'||side.roofProfile!=='west-shade-galleries'||!same(site?.stock,{at:[x,y-1,z],asset:'pack3:023',role:'roof'})||!same(site?.parts,[[.020625,.25,.545625,.229375,1,.765625]])||!same(site?.material,['oak']))throw Error('Wrong exact Desert market cross-profile seam');cross++;}
  }
  if(cross!==2)throw Error('Wrong exact Desert market cross-profile count');
 }else if(exactMarketRoof132){
  const laps=p.profile.roofLaps,cut=6400;old.voxels=plain(old.voxels.slice(0,cut));const hosts=new Map(old.voxels.map(r=>[key([r.x,r.y,r.z]),r]));if(hosts.size!==cut)throw Error('Overlapping exact Snow market course');
  for(const [n,j]of laps.entries()){
   const t=old.voxels[j],r=b.voxels[cut+n],{x,y,z}=t;if(t?.kind!=='roof'||t.material!=='pack3:025'||hosts.has(key([x,y-1,z]))||!same(r,{...t,y:y-1}))throw Error('Wrong exact Snow market roof course');
   if(![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const v=hosts.get(key([x+dx,y-1,z+dz]));return v?.kind==='roof'&&v.material===t.material&&v.roofProfile===t.roofProfile}))throw Error('Wrong exact Snow market named roof overlap');
  }
 }else if(exactJewelerRoof22){
  const laps=p.profile.roofLaps,cut=6164;old.voxels=plain(old.voxels.slice(0,cut));const hosts=new Map(old.voxels.map(r=>[key([r.x,r.y,r.z]),r]));if(hosts.size!==cut)throw Error('Overlapping exact jeweler course');let cross=0;
  for(const [n,j]of laps.entries()){
   const t=old.voxels[j],r=b.voxels[cut+n],{x,y,z}=t;if(t?.kind!=='roof'||t.material!=='pack3:026'||hosts.has(key([x,y-1,z]))||!same(r,{...t,y:y-1}))throw Error('Wrong exact Mountain jeweler roof course');
   const sameRoof=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const v=hosts.get(key([x+dx,y-1,z+dz]));return v?.kind==='roof'&&v.material===t.material&&v.roofProfile===t.roofProfile});
   if(!sameRoof){const side=hosts.get(key([x,y-1,z+1])),site=p.sites.find(s=>same(s.at,[x,y-1,z]));if(!same([x,y-1,z],[18,14,29])||t.roofProfile!=='crossing-glass-ridge'||side?.kind!=='roof'||side.material!=='pack3:026'||side.roofProfile!=='rear-assay-fork'||!same(site?.stock,{at:[18,14,29],asset:'pack3:026',role:'roof'})||!same(site?.parts,[[.23922222222222222,.28125,.045625,.3163333333333333,1,.265625]])||!same(site?.material,['oak']))throw Error('Wrong exact Mountain jeweler cross-profile seam');cross++;}
  }
  if(cross!==1)throw Error('Wrong exact Mountain jeweler cross-profile count');let shifted=0;for(const t of old.voxels)if(t.roofProfile==='crossing-glass-ridge'){if(t.kind!=='roof'||t.material!=='pack3:026')throw Error('Wrong exact Mountain jeweler ridge');t.y++;shifted++;}if(shifted!==72)throw Error('Wrong exact Mountain jeweler ridge count');
 }else if(p.profile.roofLaps){
  const laps=p.profile.roofLaps,cut=old.voxels.length-laps.length;
  if(!lazy.has(p)||![["r2:market-square:mountain:medium:03","775365eba760be49c26f41377d6d5e2c77acadf38d38cdfd4b83017560aaa049"]].some(([id,v])=>p.canonicalId===id&&p.sourceVersion===v)||!laps.length||cut<1||new Set(laps).size!==laps.length)throw Error('Unregistered market course');
  old.voxels=plain(old.voxels.slice(0,cut));
  const hosts=new Map(old.voxels.map(r=>[key([r.x,r.y,r.z]),r]));
  if(hosts.size!==cut)throw Error('Overlapping course');
  for(const [n,j]of laps.entries()){
   const t=old.voxels[j],r=b.voxels[cut+n];
   if(t?.kind!=='roof'||!['pack3:023','pack3:025'].includes(t.material)||!Number.isSafeInteger(j))throw Error('Unmatched roof material');
   const {x,y,z}=t;
   if(hosts.has(key([x,y-1,z]))||!same(r,{...t,y:y-1})||![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{
    const v=hosts.get(key([x+dx,y-1,z+dz]));
    return v?.kind==='roof'&&v.material===t.material
   }))throw Error('Changed roof overlap');
  }
  if(!same(p.profile.rigid,{name:null,drop:0,count:0}))throw Error('Shifted market roof');
 }
 if(p.profile.hingePair){
  const doors=b.openings.filter(t=>t.type==='entrance'),pair=hinges(p)
  if(pair.length!==2||doors.length!==2||c.entrances.length!==2)throw Error('Wrong paired openings')
  for(const [i,{at,sill}] of pair.entries()){
   const [x,y,z]=at,t=doors[i]
   if(y!==2||!same(at,[t.x,t.y,t.z])||!same(c.entrances[i],{at,facing:p.profile.west?'west':'north',road:true})||
     !same(sill,(courtyard(p)||exactDesertBakery(p))?glazed([x,1,z]):{at:[x,1,z],asset:'pack2:013',role:'floor'})||!rows.some(r=>same(r,sill))||
     rows.some(r=>r.at[0]===x&&r.at[2]===z&&[2,3].includes(r.at[1])))throw Error('Wrong paired threshold')
  }
 }
 if(p.profile.bearings&&p.profile.sash===undefined){
  if(p.canonicalId!=='r1:harbor-office:temperate:small:001'||p.sourceVersion!=="265a0407bda3869528089594e0d3d8f9df0231206778c5b0dde8d8a710aaa07d"||p.profile.bearings.length!==5)throw Error('Wrong harbor roof supports')
  old.placements=plain(old.placements)
  for(const [j,from,to] of p.profile.bearings){
   const r=old.placements[j]
   if(r?.role!=='support'||r.asset!=='live:wood'||!same(r.at,to)||!rows.some(t=>t.role==='roof'&&same(t.at,[to[0],to[1]+1,to[2]])))throw Error('Unseated timber')
   r.at=from
  }
 }
 if(p.profile.bearings&&p.profile.sash!==undefined){
  if(!p.profile.bearings.length||![["r1:lighthouse:temperate:small:001","6c4f573da6bf86d8b76bd08704cc50c7b0252f6ee51fbb2122b76f4b264100f1"],["r1:lighthouse:temperate:medium:001","f854ad73879d8458e29aa03745cdccb2833fcb66ef1917a3b1640e9c98fa6458"],["r1:lighthouse:desert:large:001","47883d8589c561a21a194d15737ad072780e43471d838bc066c22ce14a9c22d3"],["r1:lighthouse:snow:large:001","614e2eb4e9fe757ad838cf3b2fef891a5d22b08c4916000d09253aa5857e3a1e"],["r1:lighthouse:enchanted-forest:large:001","719fe6695091952301df9f5377f1fab5ed038d8ea7e8f602f9451a2f4519655b"],["r1:harbor-office:snow:large:001","de77d70a90839c90f7b963f94e01de610a0e3ffc2065f88f8242d02417cad902"]].some(([id,v])=>p.canonicalId===id&&p.sourceVersion===v))throw Error('Wrong keeper roof joint')
  old.placements=plain(old.placements)
  for(const [j,from,to] of p.profile.sash){
   const r=old.placements[j]
   if(r?.role!=='window'||r.asset!=='pack4:030'||r.orientation!=='west'||!same(r.at,to)||!same(to,[from[0]-1,from[1],from[2]])||!p.profile.bearings.some(t=>same(t[1],to)))throw Error('Bad sash')
   r.at=from
  }
  for(const [j,from,to] of p.profile.bearings){
   const r=old.placements[j]
   if(!(r?.role==='partition'&&from[1]>=4||r?.role==='wall'&&p.profile.sash.some(t=>same(t[2],from)))||to[1]<=from[1]||r.asset!=='live:wood'||!same(r.at,to)||!rows.some(t=>t.role==='roof'&&same(t.at,[to[0],to[1]+1,to[2]])))throw Error('Unseated timber')
   r.at=from
  }
 }
 if(p.profile.pairedFloor){
  old.modules=plain(old.modules)
  if(p.profile.palletBank){
   const m=old.modules[10];
   if(p.canonicalId!=='r3:lumberyard:snow:large:2'||p.sourceVersion!=='be78b9ab296d46b108bb44d22d3002e6d18c525548410f77675654f570593c80'||
      !same(p.profile.palletBank,{module:10,delta:[0,0,20],count:96})||
      m?.role!=='winter-sled-pallets'||m.cells.length!==96||
      !old.features.some(f=>f.name==='source-east-warehouse'&&f.assetRef==='pack4:057'&&same(f.position,[34,2,32])))
    throw Error('Wrong winter pallet source');
   for(const c of m.cells){
    const [x,y,z,t]=c;
    if(c.length!==4||x<32||x>39||y<2||y>4||z<28||z>31||t!=='pack4:057')throw Error('Changed winter pallet bank');
    c[2]-=20;
   }
  }
  if(p.profile.restack){
   if(p.canonicalId!=="r3:mill:enchanted-forest:medium:4"||p.sourceVersion!=="9dfcc42b60e6624d73b81f2d58fa5c1260408095d5142b2a403ad897bdc71c04"||p.previous!=="6213cbf2b21315b24d40228aa5e4cfd4eaa5016b0d82d73807bb30f03bfa56da"||p.placementContractSha256!=="35ed12e10e049fbb5eeeffd5bb0ca6669c0cea9e24fe808a0748298a56d1405c"||p.profileSha256!=="2c1ec65d2d55f3128846e039b92c6b0b647fc5dc2127b063a81ef7ce4447bccc"||!same(p.profile.restack,[[10,112,[11,5,11,"pack4:057"]],[10,113,[11,5,12,"pack4:057"]],[10,130,[12,5,11,"pack4:057"]],[10,131,[12,5,12,"pack4:057"]],[10,148,[13,5,11,"pack4:057"]],[10,149,[13,5,12,"pack4:057"]],[10,166,[14,5,11,"pack4:057"]],[10,167,[14,5,12,"pack4:057"]],[10,184,[15,5,11,"pack4:057"]],[10,185,[15,5,12,"pack4:057"]],[10,202,[16,5,11,"pack4:057"]],[10,203,[16,5,12,"pack4:057"]],[10,220,[17,5,11,"pack4:057"]],[10,221,[17,5,12,"pack4:057"]]]))throw Error('Wrong grain store')
   for(const [j,k,c] of p.profile.restack){
    const m=old.modules[j]
    if(m.role!=='moonseed grain caskets'||c[0]<11||c[0]>17||![11,12].includes(c[2])||c[1]!==5||c[3]!=='pack4:057'||!same(m.cells[k],[c[0],6,c[2]-2,c[3]])||!m.cells.some(t=>same(t,[c[0],5,c[2]-2,c[3]])))throw Error('Invalid casket')
    m.cells[k]=c
   }
  }
  if(p.profile.divider){
   if(p.canonicalId!=='r3:mill:enchanted-forest:small:3'||p.profile.divider.length!==13)throw Error('Wrong divider')
   if(p.profile.aisle?.length!==3)throw Error('Missing west aisle')
   for(const [j,k,c] of p.profile.aisle){
    const m=old.modules[j]
    if(m.role!=='luminous kernels'||c[0]!==7||c[2]!==24||![2,3,4].includes(c[1])||c[3]!=='pack4:057'||!same(m.cells[k],[7,5,c[1]+19,c[3]])||!m.cells.some(t=>same(t,[7,4,c[1]+19,c[3]])))throw Error('Wrong stored crate')
    m.cells[k]=c
   }
   for(const [j,k] of p.profile.divider){
    const m=old.modules[j],c=m.cells[k]
    if(m.role!=='interior-west glowroot divider'||c[3]!=='pack2:015'||!same(c.pop(),{orientation:'east'}))throw Error('Wrong original divider beam')
   }
  }
  if(p.profile.crates){
   if(p.profile.crates.length!==8)throw Error('Wrong pallet stack')
   for(const [j,k,c] of p.profile.crates){
    const m=old.modules[j]
    if(!['hoist timber pallets','sled export crates'].includes(m.role)||c[1]!==5||c[3]!=='pack4:057'||!same(m.cells[k],[c[0],6,c[2]-2,c[3]])||!m.cells.some(x=>same(x,[c[0],5,c[2]-2,c[3]])))throw Error('Wrong crate bank')
    m.cells[k]=c
   }
  }
  if(p.profile.platform){
   const spec={'r3:lumberyard:mountain:medium:3':[25,'shoring stone'],'r3:mill:desert:medium:3':[23,'flour export barrel platform']}[p.canonicalId]
   if(!spec||p.profile.platform.length!==spec[0])throw Error('Wrong platform')
   if(p.profile.brick.length!==spec[0])throw Error('Wrong brick count')
   for(const [j,k] of p.profile.brick){
    const m=old.modules[j],c=m.cells[k]
    if(m.role!=='floor'||c.length!==4||c[3]!=='pack1:002'||c[1]!==1||!rows.some(r=>same(r.at,[c[0],2,c[2]])&&same(r.supportAt,c.slice(0,3))))throw Error('Missing stone brick under platform')
    c[3]='pack1:007'
   }
   const available=new Set(old.modules.flatMap(m=>m.cells.filter(c=>c[3]==='pack1:007').map(c=>key(c.slice(0,3)))))
   for(const [j,k] of p.profile.platform){
    const m=old.modules[j],cell=m?.cells[k]
    if(m?.role!==spec[1]||cell?.length!==5||cell[3]!=='pack1:007'||cell[1]!==2||![1,3].every(y=>available.has(key([cell[0],y,cell[2]])))||!same(cell.pop(),{orientation:'north',variant:'paired-stone-slab'}))throw Error('Wrong platform stack')
   }
  }
  for(const [j,k] of p.profile.sideBeams??[]){
   const m=old.modules[j],c=m?.cells[k]
   if(m?.role!=='wall'||c?.length!==5||c[3]!=='pack2:015'||![0,44].includes(c[0])||!same(c.pop(),{orientation:'east'}))throw Error('Wrong side beam')
  }
  for(const [j,k,prior,next] of p.profile.crateAisle??[]){
   const cells=old.modules[j]?.cells
   if(!same(cells?.[k],next)||prior[3]!=='pack4:057'||!same(prior.slice(1),next.slice(1)))throw Error('Wrong exact crate successor')
   cells[k]=prior
  }
  const foundation=new Set(old.modules.filter(m=>m.role==='foundation').flatMap(m=>m.cells.filter(c=>c[1]===0&&c[3]==='builtin:stone').map(c=>key([c[0],c[2]]))))
  for(const [j,k] of p.profile.pairedFloor){
   const m=old.modules[j],c=m?.cells[k]
   if(m?.role!=='floor'||c?.length!==5||c[3]!=='pack1:007'||c[1]!==1||!foundation.has(key([c[0],c[2]]))||!same(c.pop(),{orientation:'north',variant:'paired-stone-slab'}))throw Error('Wrong exact paired slab predecessor')
  }
 }
 if(p.profile.lowerStairs){
  old.placements=plain(old.placements)
  if(old.upperNavigation?.stairTreads!==p.profile.lowerStairs.length)throw Error('Wrong stair run')
  for(const index of p.profile.lowerStairs){
   const step=old.placements[index]
   if(step?.role!=='stair'||step.asset!=='pack2:017'||step.orientation!=='west'||step.joineryRotation!==3||step.variant!==undefined)throw Error('Wrong stock lower tread')
   step.variant='lower'
  }
 }
 const exactHarborRoof4=p.canonicalId==="r1:harbor-office:snow:medium:004"&&p.sourceVersion==="16690f29bdc5b313ed4ef1e11b26389c412c93f84dcd024fe1a7c3d53c2a9dfb";
 if(exactHarborRoof4){
    if(!lazy.has(p)||p.previous!=="072bb2f44f77f0bd042fe93ac846fd7b8353d927fd76f6599d0b86731cf4942c"||p.placementContractSha256!=="3c21fa712330b578ab4d64d4e340f2956e78c39cc9ed5df409e2e96d3a763c09"||p.profileSha256!=="dd2dba64a65b8d6d3283a577e21b99894621a54d1619cd6853f0089a698926f3"||p.sitesSha256!=="d8b416a038e91e3d951a9f25a58597fe3c285515db751752f3b87629e75ab4bf"||!same(p.profile.underlaps,[2748,2820,2988,3066,3286,3467,3631,3709,3730,3782])||!same(p.profile.rigid,{"name":"harbor-office-snow-independent-roof-lobe","drop":1,"count":245})||!same(p.profile.seats,[{"pane":4051,"wood":1447,"from":[14,2,35],"wall":[12,2,40],"seat":[32,8,30]},{"pane":4052,"wood":1531,"from":[17,2,35],"wall":[15,2,40],"seat":[32,8,31]}])||!same(p.profile.turns,[{"j":4049,"orientation":"west"},{"j":4050,"orientation":"east"}])||old.placements.length!==4067)throw Error('Wrong exact Snow harbor roof source');
    const laps=p.profile.underlaps,cut=4057;
    old.placements=plain(old.placements.slice(0,cut));
    const hosts=new Map(old.placements.map(r=>[key(r.at),r]));let cross=0;
    for(const [n,j]of laps.entries()){
      const t=old.placements[j],r=b.placements[cut+n],[x,y,z]=t.at,at=[x,y-1,z];
      if(t?.role!=='roof'||t.asset!=='pack3:025'||!same(r,{...t,at})||hosts.has(key(at)))throw Error('Wrong exact Snow harbor roof course');
      const sameRoof=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const v=hosts.get(key([x+dx,y-1,z+dz]));return v?.role==='roof'&&v.asset===t.asset&&v.roofProfile===t.roofProfile});
      if(!sameRoof){
        const side=hosts.get(key([x,y-1,z-1])),site=p.sites.find(s=>same(s.at,at));
        if(![[34,9,32],[38,9,32]].some(a=>same(a,at))||t.roofProfile!=='harbor-office-snow-independent-roof-lobe'||side?.role!=='roof'||side.asset!=='pack3:025'||side.roofProfile!=='harbor-office-snow-independent-roof-return'||t.orientation!=='north'||side.orientation!=='north'||r.orientation!=='north'||!same(site?.stock,{at,asset:'pack3:025',role:'roof',orientation:'north'})||!same(site?.parts,[[.39,.21875,.58,.61,1,.78]])||!same(site?.material,['stone']))throw Error('Wrong exact Snow harbor cross-profile bearing');
        cross++;
      }
    }
    if(cross!==2)throw Error('Wrong exact Snow harbor cross-profile count');
    const rows=new Map(old.placements.map(v=>[key(v.at),v]));
    for(const {j,orientation}of p.profile.turns){const v=old.placements[j];if(v?.role!=='window'||v.asset!=='pack4:030'||v.orientation!==orientation)throw Error('Wrong exact side sash');v.orientation='north';}
    for(const {pane,wood,from,wall,seat}of p.profile.seats){const w=old.placements[pane],t=old.placements[wood],[x,y,z]=seat,[u,h,v]=wall;if(w?.role!=='window'||w.asset!=='pack4:030'||w.orientation!=='north'||t?.role!=='wall'||t.asset!=='live:wood'||!same(w.at,wall)||!same(t.at,seat)||rows.has(key(from)))throw Error('Wrong exact sash or timber');if(rows.get(key([x,y+1,z]))?.role!=='roof'||rows.get(key([x,y-1,z]))?.role!=='wall')throw Error('Missing exact eave');for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])if(rows.get(key([u+dx,h+dy,v]))?.asset!=='live:wood')throw Error('Missing exact wall jamb');w.at=from;t.at=wall;}
    let changed=0;for(const t of old.placements)if(t.roofProfile===p.profile.rigid.name){if(t.role!=='roof'||t.asset!=='pack3:025')throw Error('Wrong exact lobe');t.at[1]++;changed++;}if(changed!==245)throw Error('Wrong exact lobe count');
 }
 const exactHarborRoof9=p.canonicalId==="r1:harbor-office:temperate:medium:001"&&p.sourceVersion==="db0cb419a587469bc624c404448d8068bf9fc98c62984926b6078f9652556e41";
 if(exactHarborRoof9){
    if(!lazy.has(p)||p.previous!=="a08d9694a8c33cfba96e40cdace1da8b210600846c5983e187a7989306d7d243"||p.placementContractSha256!=="a82c4fe366ff0b8608967a30a2776cc0b429300315121a05b637d35ce431868f"||p.profileSha256!=="a7516836957f395927b81d5d5f7e5cdbe1b6a04da30e99c91b1047266d63f210"||p.sitesSha256!=="4d50583043fac369caf492f7140ddd2a55b40deb5233ad69194cd5177e920d4e"||!same(p.profile.underlaps,[2139,2140,2141,2142,2143,2144,2145,2146,2147,2148,2169,2170,2171,2172,2173,2174,2175,2176,2177,2178,2199,2200,2201,2202,2203,2204,2205,2206,2207,2208,2229,2230,2231,2232,2233,2234,2235,2236,2237,2238,2279,2280,2281,2282,2283,2284,2285,2286,2287,2288,2309,2310,2311,2312,2313,2314,2315,2316,2317,2318,2339,2340,2341,2342,2343,2344,2345,2346,2347,2348,2369,2370,2371,2372,2373,2374,2375,2376,2377,2378,2413,2417,2421,2425,2429,2435,2439,2443,2447,2451,2457,2461,2465,2469,2473,2479,2483,2487,2491,2495,2501,2505,2509,2517,2523,2527,2531,2535,2539,2545,2549,2553,2557,2561,2567,2571,2575,2579,2583,2589,2593,2597,2601,2605,2611,2615,2619,2623,2627,2629,2630,2631,2632,2633,2634,2635,2636,2637,2638,2639,2640,2641,2642,2685,2686,2687,2688,2689,2690,2691,2693,2694,2695,2696,2697,2698,2758,2828,2852,2853,2854,2855,2856,2861,2865,2870,2872,2874,2879,2881,2883,2888,2892,2897,2899,2901,2906,2908,2910,2915,2917,2919,2924,2926,2928,2933,2937,2942,2943,2944,2945,2946])||p.profile.rigid!==undefined||p.profile.seats!==undefined||p.profile.turns!==undefined||old.placements.length!==3239)throw Error('Wrong exact Temperate harbor roof source');
    const laps=p.profile.underlaps,cut=3047;
    old.placements=old.placements.slice(0,cut);
    const hosts=new Map(old.placements.map(r=>[key(r.at),r]));let glaze=0;
    for(const [n,j]of laps.entries()){
      const t=old.placements[j],r=b.placements[cut+n],[x,y,z]=t.at,at=[x,y-1,z];
      if(t?.role!=='roof'||!['pack3:023','live:wood','live:stone','pack4:030'].includes(t.asset)||!same(r,{...t,at})||hosts.has(key(at)))throw Error('Wrong exact Temperate harbor roof course');
      if(![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const v=hosts.get(key([x+dx,y-1,z+dz]));return v?.role==='roof'&&v.asset===t.asset&&v.roofProfile===t.roofProfile}))throw Error('Wrong exact named roof joint');
      if(t.asset==='pack4:030'){
        const site=p.sites.find(s=>same(s.at,at));
        if(![[11,10,25],[21,10,25]].some(a=>same(a,at))||t.roofProfile!=='brinehaven-lattice-central-arch'||t.orientation!=='none'||r.orientation!=='none'||!same(site?.stock,{at,asset:'pack4:030',role:'roof',orientation:'none'})||!same(site?.parts,[[0,0,0,.045,1,1],[.955,0,0,1,1,1],[.045,0,.42,.955,.045,.58],[.045,.955,.42,.955,1,.58]])||!same(site?.material,['oak','oak','oak','oak']))throw Error('Wrong exact Temperate harbor glazing');
        for(const dz of [-1,1]){const v=hosts.get(key([x,y-1,z+dz]));if(v?.asset!=='pack4:030'||v.role!=='roof'||v.roofProfile!==t.roofProfile||v.orientation!=='none')throw Error('Wrong exact arch side');}glaze++;
      }
    }
    if(glaze!==2)throw Error('Wrong exact Temperate harbor glazing count');
 }
 const exactHarborRoof2=p.canonicalId==="r1:harbor-office:snow:large:002"&&p.sourceVersion==="783e6705d4a2aeb06a5b9519b8ed7517087858dec351914c9d5c896a47825c1f";
 if(exactHarborRoof2){
    if(!lazy.has(p)||p.previous!=="e1eb4d8863c3d2e5dd4636862c84b22895897ee38f25cc9bad118bbeee8483f5"||p.placementContractSha256!=="1258515826514f480451d676feced0059d4cc91756811aa4c7acbc5417e126cb"||p.profileSha256!=="06006a0cd2acc61c3c764c5f8e54d04ea262c5701e8bddad498ff124ede83881"||p.sitesSha256!=="543d45442109a682fb5bef08bd23057289f35e7dcfaec8b650ab2ccc129236c8"||!same(p.profile.underlaps,[3340,3341,3342,3343,3344,3345,3346,3347,3348,3349,3350,3351,3376,3377,3378,3379,3380,3381,3382,3383,3384,3385,3386,3387,3412,3413,3414,3415,3416,3417,3418,3419,3420,3421,3422,3423,3448,3449,3450,3451,3452,3453,3454,3455,3456,3457,3458,3459,3484,3485,3486,3487,3488,3489,3490,3491,3492,3493,3494,3495,3520,3521,3522,3523,3524,3525,3526,3527,3528,3529,3530,3531,3556,3557,3558,3559,3560,3561,3562,3563,3564,3565,3566,3567,3592,3593,3594,3595,3596,3597,3598,3599,3600,3601,3602,3603,3628,3629,3630,3631,3632,3633,3634,3635,3636,3637,3638,3639,3664,3665,3666,3667,3668,3669,3670,3671,3672,3673,3674,3675,3700,3701,3702,3703,3705,3706,3707,3708,3709,3710,3711,3736,3737,3738,3739,3740,3741,3742,3743,3744,3745,3746,3747,3788,3792,3796,3800,3804,3808,3814,3818,3822,3826,3830,3834,3840,3844,3848,3852,3856,3860,3866,3870,3874,3878,3882,3886,3892,3896,3900,3904,3908,3912,3918,3922,3926,3930,3938,3944,3948,3952,3956,3960,3964,3970,3974,3978,3982,3986,3990,3996,4000,4004,4008,4012,4016,4022,4026,4030,4034,4038,4042,4048,4052,4056,4060,4064,4068,4074,4078,4082,4086,4090,4094,4109,4110,4111,4112,4113,4114,4115,4116,4117,4118,4119,4120,4121,4161,4162,4163,4164,4165,4166,4167,4168,4169,4170,4171,4172,4173,4228,4232,4239,4243,4250,4254,4261,4265,4272,4276,4283,4287,4404,4410,4416,4422,4428,4434,4440,4464,4465,4466,4467,4468,4469,4474,4479,4484,4486,4487,4489,4494,4496,4497,4499,4504,4507,4509,4514,4516,4517,4519,4524,4526,4527,4529,4534,4536,4537,4539,4544,4546,4547,4549,4554,4556,4557,4559,4564,4566,4567,4569,4574,4576,4577,4579,4584,4586,4587,4589,4594,4596,4597,4599,4604,4606,4607,4609,4614,4616,4617,4619,4624,4626,4627,4629,4634,4636,4637,4639,4644,4646,4649,4654,4656,4657,4659,4664,4666,4667,4669,4674,4679,4685,4686,4687,4688,4689])||!same(p.profile.sashSeat,{"pane":3301,"wood":2959,"from":[35,2,34],"wall":[36,2,34],"seat":[33,10,41],"under":4684})||p.profile.rigid!==undefined||p.profile.seats!==undefined||p.profile.turns!==undefined||old.placements.length!==5183)throw Error('Wrong exact Snow harbor sash source');
    const laps=p.profile.underlaps,cut=4835;
    old.placements=plain(old.placements.slice(0,cut));
    const hosts=new Map(old.placements.map(r=>[key(r.at),r]));
    for(const [n,j]of laps.entries()){
      const t=old.placements[j],r=b.placements[cut+n],[x,y,z]=t.at,at=[x,y-1,z];
      if(t?.role!=='roof'||!['pack3:023','pack3:025','live:wood','live:stone'].includes(t.asset)||!same(r,{...t,at})||hosts.has(key(at)))throw Error('Wrong exact Snow harbor roof course');
      if(![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const v=hosts.get(key([x+dx,y-1,z+dz]));return v?.role==='roof'&&v.asset===t.asset&&v.roofProfile===t.roofProfile}))throw Error('Wrong exact named roof joint');
    }
    const {pane,wood,from,wall,seat,under}=p.profile.sashSeat,w=old.placements[pane],timber=old.placements[wood],t=old.placements[under],site=p.sites.find(x=>same(x.at,wall));
    if(w?.role!=='window'||w.asset!=='pack4:030'||w.orientation!=='east'||timber?.role!=='wall'||timber.asset!=='live:wood'||!same(w.at,wall)||!same(timber.at,seat)||hosts.has(key(from))||t?.role!=='roof'||t.asset!=='live:wood'||t.roofProfile!=='snowguard-long-back-chamber'||!same(t.at,[33,11,41])||hosts.get('34,10,41')?.roofProfile!==t.roofProfile||hosts.get('34,10,41')?.asset!=='live:wood')throw Error('Wrong exact east sash/timber bearing');
    for(const at of [[36,1,34],[36,3,34],[36,2,33],[36,2,35]])if(hosts.get(key(at))?.asset!=='live:wood'||hosts.get(key(at))?.role!=='wall')throw Error('Missing exact east wall jamb');
    if(!same(site?.stock,{at:wall,asset:'pack4:030',role:'window',orientation:'east'})||!same(site?.parts,[[0.42,0,0,0.58,1,0.045],[0.42,0,0.955,0.58,1,1],[0.42,0,0.045,0.58,0.045,0.955],[0.42,0.955,0.045,0.58,1,0.955]])||!same(site?.material,['oak','oak','oak','oak']))throw Error('Wrong exact east sash physical casing');
    w.at=from;timber.at=wall;
 }
 if(p.profile.underlaps&&!exactHarborRoof2&&!exactHarborRoof9&&!exactHarborRoof4&&!(p.canonicalId==="r1:lighthouse:enchanted-forest:small:003"&&p.sourceVersion==="0023b9d44c00f91d62c975f406d50ae1394a1c3a5c3d871fbf815dfb76168379")){
  const laps=p.profile.underlaps,cut=old.placements.length-laps.length;
  if(!lazy.has(p)||![["r1:lighthouse:enchanted-forest:small:001","66dc3ccacbed3b1d904d337c1e11f80690b4bdfaaa3bf50b489e63299d385242"],["r1:lighthouse:temperate:large:001","a3a6eb80b13afe77bb1b6cc3b03cf9d8cc9766c18254ff640790818b117a1369"],["r1:lighthouse:mountain:large:002","eb1ec5c14346c63612681a72e67778658d4abfa9cfeeb97d038f63ebb3d9c9ea"],["r1:harbor-office:temperate:small:002","6a42706f1b179da9a646d7d5e60f5929bfb73c21276fe1272e3b6fd323124bc7"]].some(([id,v])=>id===p.canonicalId&&v===p.sourceVersion)||!laps.length||cut<1||new Set(laps).size!==laps.length||p.profile.sashSeat!==undefined)throw Error('Invalid exact roof course');
  old.placements=old.placements.slice(0,cut);
  const hosts=new Map(old.placements.map(r=>[key(r.at),r]));
  for(const [n,j]of laps.entries()){
   const t=old.placements[j],r=b.placements[cut+n];
   if(t?.role!=='roof'||!['pack3:023','pack3:025','live:wood','live:stone'].includes(t.asset)||!Number.isSafeInteger(j))throw Error('Unmatched roof material');
   const [x,y,z]=t.at,at=[x,y-1,z];
   if(hosts.has(key(at))||!same(r,{...t,at})||![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const v=hosts.get(key([x+dx,y-1,z+dz]));return v?.role==='roof'&&v.asset===t.asset&&v.roofProfile===t.roofProfile}))throw Error('Changed roof overlap');
  }
 }
 if(p.profile.underlaps&&(p.canonicalId==="r1:lighthouse:enchanted-forest:small:003"&&p.sourceVersion==="0023b9d44c00f91d62c975f406d50ae1394a1c3a5c3d871fbf815dfb76168379")){
  const laps=p.profile.underlaps,cut=old.placements.length-laps.length;
  if(!lazy.has(p)||!same(p.profile.rigid,{name:null,drop:0,count:0})||!same(p.profile.seats,[])||!same(p.profile.turns,[])||laps.length!==36||cut!==5548||new Set(laps).size!==laps.length)throw Error('Invalid exact Wispcrest roof course');
  old.placements=old.placements.slice(0,cut);
  const hosts=new Map(old.placements.map(r=>[key(r.at),r]));
  let glaze=0;
  for(const [n,j]of laps.entries()){
   const t=old.placements[j],r=b.placements[cut+n];
   if(t?.role!=='roof'||!(['pack3:023','live:wood','live:stone'].includes(t.asset)||(t.asset==='pack4:030'&&t.roofProfile==='wispcrest-great-south-open-court-link'))||!Number.isSafeInteger(j))throw Error('Unmatched exact roof material');
   if(t.asset==='pack4:030')glaze++;
   const [x,y,z]=t.at,at=[x,y-1,z];
   if(hosts.has(key(at))||!same(r,{...t,at})||![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{const u=hosts.get(key([x+dx,y-1,z+dz]));return u?.role==='roof'&&u.asset===t.asset&&u.roofProfile===t.roofProfile}))throw Error('Changed roof overlap');
  }
  if(glaze!==16)throw Error('Wrong exact roof glazing count');
 }
 if(p.canonicalId===snow.canonicalId&&p.sourceVersion===snow.sourceVersion){
  if(!same(old.voxels.slice(-5),p.profile.extra)||old.unresolvedDependencies.at(-1).ref!=='pack2:015')throw Error('Wrong lamp arm')
  old.voxels=old.voxels.slice(0,-5);old.unresolvedDependencies=old.unresolvedDependencies.slice(0,-1)
 }
 if(lazy.get(p)?.pinSha256===dunescript.pinSha256){
  old.voxels=plain(old.voxels);
  for(const [x,z] of [[26,10],[24,29]]){
   const v=old.voxels.find(t=>t.x===x&&t.y===2&&t.z===z);
   if(v?.role!=='bookshelf'||v.material!=='pack5:084'||v.kind!=='fixture')throw Error('Wrong Dunescript bookshelf');
   v.material='pack5:083';
  }
 }
 if(p.sourceVersion===hall.sourceVersion&&p.canonicalId===hall.canonicalId){
  const {fixture,room,i,removed}=p.profile.rearArchive;
  if(!same(old.cells.at(-1),fixture)||!same(old.spaces.at(-1),room)||
     !same(fixture.at,removed.at)||old.navigation.some(t=>same(t.at,fixture.at)))throw Error('Wrong archive seat');
  old.cells=old.cells.slice(0,-1);
  old.spaces=old.spaces.slice(0,-1);
  old.navigation=old.navigation.toSpliced(i,0,removed);
 }
 if(p.canonicalId==="r4:arcane-academy:desert:medium:01"&&p.sourceVersion==="479fe2263b2cad0a1ce69ae93bdc488e53b94dd552bb8cf83d11de786998848b"){ if(p.previous!=="b10c805a113b6400a7c7a552782d5249b7f68cb0901ac82078f729d2e47aacbc"||p.placementContractSha256!=="a755e7a014fa2d9b5aff173fa94a25ccc7089ed8d1bff95ddaa8ae670945aae9"||p.profileSha256!=="161b331da6cc3ef0757bd797486d8c0549720419fda093e8bd552be008a60f08"||p.sitesSha256!=="ea4398dbcbeac9299b7ff05d6b246562c8b3fed774a8989dfde5b6dfeafc9b2d"||!same(p.profile.rotations,[[99,"north","west"],[201,"north","west"],[303,"north","west"],[1272,"north","east"],[1869,"north","east"],[2466,"north","east"],[3063,"north","east"],[3660,"north","east"],[4281,"north","east"],[4683,"north","east"],[5430,"north","east"],[5628,"north","east"],[6063,"north","east"],[6639,"north","east"],[7218,"north","east"],[7797,"north","east"],[8376,"north","east"],[8955,"north","east"],[9534,"north","east"],[10113,"north","east"]])||!Array.isArray(old.cells))throw Error('Wrong exact academy window predecessor');old.cells=plain(old.cells);for(const [i,prior,next] of p.profile.rotations){const row=old.cells[i];if(!row||row.role!=='window'||row.asset!=='pack4:030'||row.facing!==next)throw Error('Exact academy successor window differs');old.cells[i]={...row,facing:prior};} }
 if(p.canonicalId==="r4:arcane-academy:mountain:small:02"&&p.sourceVersion==="58e59b20dfd7ce7e2cb06eca5956bee8429924fa67a14f635190e366f39e21f4"){ if(p.previous!=="04aedabbcf5e360c3b3aa2fc5c57e27280a0f04a95a2570424883aef4962113d"||p.placementContractSha256!=="f99581490ca2122056cf5efb30f09441be6e67e74fea724a290d0e52b6137def"||p.profileSha256!=="3d92edbb56ad1c1e8ce9c272cef5f17f7ce129bf7e68f3088899defc417dfd83"||p.sitesSha256!=="1de1759988ce9962fe794a571e8b9d7b7321d237e4bcbb0f4dd1ecc67863ecf6"||!same(p.profile.rotations,[[165,"north","west"],[321,"north","west"],[960,"north","east"],[1368,"north","east"],[1803,"north","east"],[2400,"north","east"],[2997,"north","east"],[3594,"north","east"],[4191,"north","east"],[5217,"north","west"],[6240,"north","east"],[6489,"north","east"],[7155,"north","east"],[7818,"north","west"],[8460,"north","west"],[9336,"north","west"],[9933,"north","west"],[10659,"north","west"],[10944,"north","west"],[11250,"north","west"],[11535,"north","west"],[11841,"north","west"],[12126,"north","west"],[12432,"north","west"]])||!Array.isArray(old.cells))throw Error('Wrong exact academy window predecessor');old.cells=plain(old.cells);for(const [i,prior,next] of p.profile.rotations){const row=old.cells[i];if(!row||row.role!=='window'||row.asset!=='pack4:030'||row.facing!==next)throw Error('Exact academy successor window differs');old.cells[i]={...row,facing:prior};} }
 if(p.canonicalId==="r4:arcane-academy:temperate:medium:01"&&p.sourceVersion==="c9e3cd35b04ed21af1553dd5c376752af4eefaec5c169c1987da7884972290b9"){ if(p.previous!=="c541fc635b0c2f128e325e3b88d87e7c7d210cedb13bf37a02443601cd7e685d"||p.placementContractSha256!=="79f2f50a0f42be542dc27b67db7c8bfffa485cb896b03734020276eeb599f14f"||p.profileSha256!=="6166ac4c3cd483f6a6aed23a006a1318162285c3e19eea7e06bf38105b69fd35"||p.sitesSha256!=="f358004634c9b4e01928f3780a22ba4551d1a5bb5394c79001fbd7905257748a"||!same(p.profile.rotations,[[189,"north","west"],[327,"north","west"],[735,"north","west"],[1098,"north","west"],[1899,"north","east"],[2532,"north","east"],[3165,"north","east"],[3798,"north","east"],[4293,"north","west"],[5151,"north","west"],[5811,"north","west"],[6987,"north","east"],[7869,"north","east"],[8163,"north","east"],[8841,"north","west"],[9702,"north","west"],[10134,"north","west"],[10458,"north","east"],[10764,"north","east"],[11085,"north","east"],[11391,"north","east"],[11712,"north","east"],[12018,"north","east"],[12339,"north","east"],[12645,"north","east"],[12966,"north","east"],[13272,"north","east"],[13593,"north","east"],[14283,"north","east"]])||!Array.isArray(old.cells))throw Error('Wrong exact academy window predecessor');old.cells=plain(old.cells);for(const [i,prior,next] of p.profile.rotations){const row=old.cells[i];if(!row||row.role!=='window'||row.asset!=='pack4:030'||row.facing!==next)throw Error('Exact academy successor window differs');old.cells[i]={...row,facing:prior};} }
 if(p.canonicalId==="r4:arcane-academy:snow:medium:01"&&p.sourceVersion==="191e7d1d78f4bd9695e18a0ffc3d5dcec5b85ab7961af35b2684e9495ed3458d"){ if(p.previous!=="02de1db3a9daccf9049f74a52cf542cc0dcb57ce46baa95a92332cd2925df7be"||p.placementContractSha256!=="7eafa1cbdac832ca1bdf9d33486a18ad809e4d5bbef23eb8d35df493c1caeeeb"||p.profileSha256!=="69f62917cac5fbd6e3fbce9d467e9e8eda51aa195026de8720c3708d2dff395b"||p.sitesSha256!=="571e04b939986fa71a8672d14a6530ff820af40e5f159946e26a2e595908bd94"||!same(p.profile.rotations,[[210,"north","east"],[339,"north","east"],[711,"north","west"],[1110,"north","west"],[1668,"north","west"],[2310,"north","west"],[2952,"north","west"],[3594,"north","west"],[4236,"north","west"],[5334,"north","west"],[6744,"north","east"],[6987,"north","east"],[7230,"north","east"],[7485,"north","west"],[8187,"north","east"],[8865,"north","west"],[9144,"north","west"],[9546,"north","west"],[9831,"north","west"],[10404,"north","east"],[10647,"north","west"],[10965,"north","west"],[11319,"north","west"],[11844,"north","east"],[12495,"north","east"],[13146,"north","east"],[13740,"north","west"],[14145,"north","east"]])||!Array.isArray(old.cells))throw Error('Wrong exact academy window predecessor');old.cells=plain(old.cells);for(const [i,prior,next] of p.profile.rotations){const row=old.cells[i];if(!row||row.role!=='window'||row.asset!=='pack4:030'||row.facing!==next)throw Error('Exact academy successor window differs');old.cells[i]={...row,facing:prior};} }
 if(p.canonicalId==="r4:arcane-academy:enchanted-forest:small:02"&&p.sourceVersion==="695c1b94caac5abb506f7e916e261d28a44797ad1f342d9f5755b671b911dedd"){ if(p.previous!=="df68d6daf73e943841e6e39fc66e20655d8c4b6eadacc4287783f663185f49fa"||p.placementContractSha256!=="990eb6d7b01a0553530a4612584888df31882d4fd82f0636a4b8788bff839679"||p.profileSha256!=="42ab3c1aee778accc08d29243ed7df8866b42c1e10d8aaccaa30101110509c24"||p.sitesSha256!=="c034c155ba88e74dd4cc3c9dcb1835f607225a26921c5a8ed17ff46768ab6e0e"||!same(p.profile.rotations,[[129,"north","west"],[303,"north","west"],[1092,"north","east"],[1689,"north","east"],[2286,"north","east"],[2883,"north","east"],[3480,"north","east"],[4077,"north","east"],[4500,"north","east"],[5604,"north","east"],[6243,"north","east"],[6486,"north","east"],[6867,"north","east"],[7302,"north","west"],[7743,"north","west"],[8088,"north","east"],[8505,"north","east"],[9123,"north","west"],[9702,"north","west"],[10635,"north","west"],[10971,"north","west"],[11307,"north","west"]])||!Array.isArray(old.cells))throw Error('Wrong exact academy window predecessor');old.cells=plain(old.cells);for(const [i,prior,next] of p.profile.rotations){const row=old.cells[i];if(!row||row.role!=='window'||row.asset!=='pack4:030'||row.facing!==next)throw Error('Exact academy successor window differs');old.cells[i]={...row,facing:prior};} }
 if(p.canonicalId==="r4:arcane-academy:mountain:medium:02"&&p.sourceVersion==="fb78a7fbf36fee9a4d962934d2fdea53996673a88fc5eebbd14238de1086bf19"){ if(p.previous!=="d9d045a33953dbc56d27c79357559e0dbffea79ff9f1ee1842ca1659313243c2"||p.placementContractSha256!=="4b372f4465e2a70accde1c4100483ce9680b30e6f482ad5101b79ca52e08de91"||p.profileSha256!=="16eee4da9b80dd27ab4b1e584c9f143f4e23d84b1dfd0dd1db446f5fa2f9fd59"||p.sitesSha256!=="538007004958e8bcc0b0711af1d0c1e3e0353e305ce141b1e40fb9dd9c2ac1be"||!same(p.profile.rotations,[[165,"north","west"],[321,"north","west"],[477,"north","west"],[888,"north","west"],[1638,"north","west"],[2424,"north","west"],[3210,"north","west"],[3996,"north","west"],[4782,"north","west"],[5568,"north","west"],[6354,"north","west"],[7719,"north","west"],[8007,"north","east"],[8346,"north","east"],[8850,"north","east"],[9189,"north","east"],[10113,"north","west"],[10650,"north","east"],[10923,"north","west"],[11532,"north","east"],[12042,"north","east"],[12387,"north","east"],[12891,"north","east"],[13230,"north","east"],[13734,"north","east"],[14073,"north","east"],[14457,"north","west"],[15627,"north","west"],[16062,"north","west"],[16476,"north","west"],[16905,"north","west"],[17319,"north","west"],[17877,"north","east"],[18708,"north","east"],[19539,"north","east"],[20370,"north","east"],[21201,"north","east"],[22032,"north","east"]])||!Array.isArray(old.cells))throw Error('Wrong exact academy window predecessor');old.cells=plain(old.cells);for(const [i,prior,next] of p.profile.rotations){const row=old.cells[i];if(!row||row.role!=='window'||row.asset!=='pack4:030'||row.facing!==next)throw Error('Exact academy successor window differs');old.cells[i]={...row,facing:prior};} }
 if(exactHollowglow(p)){const added=p.profile.added;old.voxels=plain(old.voxels);if(added.length!==3||!same(old.voxels.slice(-3),added))throw Error('Wrong exact Hollowglow lantern support');old.voxels.splice(-3);}
 if(exactDesertBakery(p)){if(!same(old.nativeMaterialOverrides,p.profile.buried))throw Error('Wrong exact bakery foundation backing');delete old.nativeMaterialOverrides;old.voxels=plain(old.voxels);const added=p.profile.added??[];if(added.length!==3||!same(old.voxels.slice(-added.length),added))throw Error('Wrong exact bakery lantern rail');old.voxels.splice(-added.length);}
 if(scoutMountainSnowBookshopProfiles.some(f=>f.sourceVersion===p.sourceVersion&&f.canonicalId===p.canonicalId)){
    old.voxels=plain(old.voxels);
    if(p.profile.banner){
      const [j,from,to]=p.profile.banner,v=old.voxels[j];
      if(v.material!=='pack4:061'||v.role!=='shop-banner'||v.x!==20||v.y!==to||v.z!==3||from!==2||to!==6)throw Error('Wrong original banner');
      v.y=from;
    }
    if(p.profile.turn){
      const [j,yaw]=p.profile.turn,t=old.voxels[j];
      if(t.material!=='pack5:086'||t.orientation!==yaw)throw Error('Wrong order counter');
      delete t.orientation;
    }
    for(const [j,yaw,variant] of p.profile.fixtureRows??[]){
      const row=old.voxels[j];
      if(row.orientation!==yaw||row.physicalVariant!==variant||!['pack5:084','pack5:086','pack5:087'].includes(row.material))throw Error('Wrong exact bookshop furnishing');
      delete row.orientation;
      delete row.physicalVariant;
    }
    for(const [j,o] of p.profile.oriented){
      const x=old.voxels[j];if(x.material!=='pack4:030'||x.orientation!==o)throw Error('Wrong glazing host');
      delete x.orientation;
    }
  }
 if((lazy.get(p)?.pinSha256===goldenleafPin.pinSha256||lazy.get(p)?.pinSha256===mossboundPin.pinSha256)){if(!same(old.nativeMaterialOverrides,p.profile.buried))throw Error('Wrong exact Goldenleaf buried backing');delete old.nativeMaterialOverrides;old.voxels=plain(old.voxels);for(const [i,yaw,variant] of p.profile.fixtureRows){const row=old.voxels[i];if(row.orientation!==yaw||row.physicalVariant!==variant||!['pack5:086','pack5:087'].includes(row.material))throw Error('Wrong Goldenleaf stock furnishing');delete row.orientation;delete row.physicalVariant;}for(const [i,o]of p.profile.oriented){const row=old.voxels[i];if(row.material!=='pack4:030'||row.orientation!==o)throw Error('Wrong Goldenleaf glazing host');delete row.orientation;}}
 if(p.canonicalId==="r4:arcane-academy:desert:large:01"&&p.sourceVersion==="b064b72e95c54368b75ccd2cb2ca51da05f403298ad55b38695aa86494427a88"){ if(p.previous!=="0912e5bad3b34703516892164858c98641856df481732ce2a7f891ce8274d377"||p.placementContractSha256!=="50c5e8c028cf5159abae193410cd6878338f9f9737f41c2ff2c2edba9d02b6b0"||p.profileSha256!=="293c524062d064d786734b858a54f0c5a47bd2d7e3e8d0ca520445e043216a0b"||p.sitesSha256!=="7f1bfc1c54040747086735c77c899cc67c5b77074dcf395705b8cc4a73de2b6f"||!same(p.profile.rotations,[[195,"north","east"],[342,"north","east"],[2028,"north","west"],[2814,"north","west"],[3600,"north","west"],[4386,"north","west"],[5172,"north","west"],[5958,"north","west"],[6831,"north","east"],[8190,"north","east"],[8883,"north","east"],[10020,"north","east"],[10308,"north","east"],[10596,"north","east"],[10896,"north","west"],[11733,"north","east"],[12573,"north","east"],[13146,"north","east"],[13653,"north","east"],[14649,"north","west"],[15024,"north","west"],[15402,"north","west"],[15777,"north","west"],[16389,"north","east"],[17121,"north","east"],[17853,"north","east"],[18585,"north","east"],[19317,"north","east"],[20340,"north","west"],[21075,"north","east"]])||!Array.isArray(old.cells))throw Error('Wrong exact academy window predecessor');old.cells=plain(old.cells);for(const [i,prior,next] of p.profile.rotations){const row=old.cells[i];if(!row||row.role!=='window'||row.asset!=='pack4:030'||row.facing!==next)throw Error('Exact academy successor window differs');old.cells[i]={...row,facing:prior};} }
 if(p.canonicalId==="r4:arcane-academy:enchanted-forest:medium:02"&&p.sourceVersion==="b7ee99442e08bdb2612ad19c16f850f9a433d9c732ec8990b17b07838f93ca37"){ if(p.previous!=="eaa33fda3d4b0ec450fbb9fff6e409ac5f2510275913284bf4a8b7ae662e85ef"||p.placementContractSha256!=="e801f188a6311154fee1e9e8b2cab74bbd540bc12315c3cd3fab87c531c3db39"||p.profileSha256!=="5b63b666e7179394117e3140d648227cb7d8195154d336c843865966c3e74e2e"||p.sitesSha256!=="1778aaccf929dbbade51574e0069d035303ea106b8422cd98738f48a00184644"||!same(p.profile.rotations,[[312,"north","east"],[495,"north","east"],[1587,"north","east"],[2400,"north","west"],[3240,"north","west"],[4080,"north","west"],[4920,"north","west"],[5760,"north","west"],[6600,"north","west"],[7440,"north","west"],[8280,"north","west"],[9723,"north","east"],[10050,"north","west"],[10962,"north","west"],[11874,"north","west"],[13389,"north","west"],[14052,"north","west"],[14964,"north","west"],[15876,"north","west"],[16788,"north","west"],[19182,"north","west"],[20022,"north","west"],[20319,"north","east"],[20733,"north","east"],[21144,"north","east"],[21558,"north","east"],[21972,"north","east"],[22824,"north","east"],[23262,"north","east"],[23691,"north","west"],[24129,"north","west"],[24552,"north","west"],[25686,"north","west"],[26526,"north","west"],[27498,"north","east"]])||!Array.isArray(old.cells))throw Error('Wrong exact academy window predecessor');old.cells=plain(old.cells);for(const [i,prior,next] of p.profile.rotations){const row=old.cells[i];if(!row||row.role!=='window'||row.asset!=='pack4:030'||row.facing!==next)throw Error('Exact academy successor window differs');old.cells[i]={...row,facing:prior};} }
 if(p.canonicalId==="r4:arcane-academy:desert:large:02"&&p.sourceVersion==="3290a159aa455ac715aa10a8781870c640556791ea8ee13c0aaa787bb278f002"){ if(p.previous!=="15fcac9cfd2ecaf59e122aa4f08a91096789fde80069a2cd9e55344f2eebe192"||p.placementContractSha256!=="34f784ee9784e329e11ecf71080e4cf63fc2ee715c388b28191ad0932a635440"||p.profileSha256!=="a0e38ed8edf01bb35bccf8240ce5ddbe85c501d55e6fcca9ec3b564782d32b49"||p.sitesSha256!=="8ff64a14dece1aec31e8f73a89388212b968d18d730560d6a76a9bfc8927fbb9"||!same(p.profile.rotations,[[312,"north","east"],[495,"north","east"],[1335,"north","west"],[1860,"north","west"],[2385,"north","west"],[3744,"north","east"],[4701,"north","east"],[5658,"north","east"],[6615,"north","east"],[7572,"north","east"],[8529,"north","east"],[9486,"north","east"],[10443,"north","east"],[12102,"north","east"],[13095,"north","east"],[13770,"north","west"],[14157,"north","west"],[14745,"north","east"],[15093,"north","west"],[15465,"north","west"],[16455,"north","east"],[17448,"north","east"],[19077,"north","east"],[19728,"north","east"],[20667,"north","east"],[21606,"north","east"],[22545,"north","east"],[23034,"north","west"],[23511,"north","west"],[23994,"north","west"],[24471,"north","west"],[25407,"north","east"],[26346,"north","east"],[27285,"north","east"],[28224,"north","east"],[29163,"north","east"],[30102,"north","east"],[31041,"north","east"],[32334,"north","east"]])||!Array.isArray(old.cells))throw Error('Wrong exact academy window predecessor');old.cells=plain(old.cells);for(const [i,prior,next] of p.profile.rotations){const row=old.cells[i];if(!row||row.role!=='window'||row.asset!=='pack4:030'||row.facing!==next)throw Error('Exact academy successor window differs');old.cells[i]={...row,facing:prior};} }
 if(p.canonicalId==="r1:bathhouse:snow:medium:004"&&p.sourceVersion==="34d1674075b3afc3b6232f3729f0d2ab6ca24cc3e007bc77bf729c31a5d70b22"){if(p.previous!=="f6cd1fc1d32a5ce7f49e55f9762f77525d259825b3a312f07fb31a3358690174"||p.placementContractSha256!=="33b8cc3c1a0e267ef8e50837dd0636b6e33b89b849ba654bb28ff347cb887ffd"||p.profileSha256!=="e7f19bd0f6494a3f1f39ec445c4a154d2d428bc87cf68f6c05fd426c5ff8a6cf"||p.sitesSha256!=="a16914a524f0e8010abc14fcb4ac50dd71b894ddc1ed4aaa91d9580d20743a8b"||!same(p.profile.oriented,[[18015,"east"],[18018,"east"],[18019,"east"],[18020,"east"],[18021,"east"],[18023,"east"],[18026,"east"],[18027,"east"]])||!Array.isArray(old.placements))throw Error('Wrong exact Snow bath predecessor');old.placements=plain(old.placements);for(const [j,o] of p.profile.oriented){const row=old.placements[j];if(!row||row.asset!=='pack4:030'||row.role!=='window'||row.orientation!==o)throw Error('Wrong exact Snow bath fitted window');row.orientation='north';}}
 if(lazy.get(p)?.pinSha256===hearthscript19Pin.pinSha256){if(p.canonicalId!==hearthscript19Pin.canonicalId||p.sourceVersion!==hearthscript19Pin.sourceVersion||p.profileSha256!==hearthscript19Pin.profileSha256||p.sitesSha256!==hearthscript19Pin.sitesSha256||!same(old.nativeMaterialOverrides,p.profile.buried)||!Array.isArray(old.voxels)||p.profile.added.length!==1587||!same(old.voxels.slice(-1587),p.profile.added))throw Error('Wrong exact Hearthscript source shell or buried backing');delete old.nativeMaterialOverrides;old.voxels=old.voxels.slice(0,-1587);}
 if(p.canonicalId==="r1:bathhouse:desert:large:004"&&p.sourceVersion==="800d50c4014c97f3e6cd0ea741d387d8ce2a89507884fcfe780f049963b6e9c0"){if(p.previous!=="41879c6c6e48491125ae73b34e9af9f1cabdb2fbc5f7801e699edf9369820360"||p.placementContractSha256!=="62ce4784a80c6294e8eeb6ead149071ecd3024b86293b5586d156af90ee3b8bb"||p.profileSha256!=="6d30ea2a1351d26a884f37f85a41557353789c5eb2f3ee04963d14905476298d"||p.sitesSha256!=="f5d84506d09da68e856caabd5497932588902febfd0a1a7489329732efcda289"||!same(p.profile.oriented,[[13757,"east"],[13758,"east"],[13763,"east"],[13764,"east"],[13765,"east"]])||!Array.isArray(old.placements))throw Error('Wrong exact authored bath predecessor');old.placements=plain(old.placements);for(const [j,o] of p.profile.oriented){const row=old.placements[j];if(!row||row.asset!=='pack4:030'||row.role!=='window'||row.orientation!==o)throw Error('Wrong exact authored bath fitted window');row.orientation='north';}}
 if(p.canonicalId==="r1:bathhouse:temperate:medium:004"&&p.sourceVersion==="c6e73fdd22bc0ebaac72a35ec36b525b7ca91766bf2ecb192ec7bdea68d77af2"){if(p.previous!=="ce5040d1468e7a7578455925136044de64d85b2015a78571ce8ba09a09fc4ad6"||p.placementContractSha256!=="24155cba97e255b971efc26e9d023137a0d9d1e03cd226b6c2667bb777b35d71"||p.profileSha256!=="ad420e90a843c088b1272657fd1b4837eee19c4e651519edca8371325dc185b8"||p.sitesSha256!=="6cb294a711c1b987d2e638cef49792d975009bbde9dd53400bd60a1b1e682b8f"||!same(p.profile.oriented,[[9494,"east"],[9495,"east"],[9499,"east"],[9500,"east"],[9501,"east"],[9502,"east"],[9503,"east"],[9504,"east"],[9505,"east"]])||!Array.isArray(old.placements))throw Error('Wrong exact authored bath predecessor');old.placements=plain(old.placements);for(const [j,o] of p.profile.oriented){const row=old.placements[j];if(!row||row.asset!=='pack4:030'||row.role!=='window'||row.orientation!==o)throw Error('Wrong exact authored bath fitted window');row.orientation='north';}}
 if(await originalDigest(p,old)!==p.previous||rows.length!==p.sourceRows||await sha(rows)!==p.stockRowsSha256||await sha(p.sites)!==p.sitesSha256)throw Error('Fitted predecessor/stock rows changed');if(p.roofHosts&&!same(p.roofHosts,rows.filter(r=>r.asset.startsWith('pack3:')).map(r=>({at:r.at,asset:r.asset,yaw:orient(r.orientation)}))))throw Error('Wrong exact practical forge roof hosts');const by=new Map(rows.map(v=>[key(v.at),v]));if(by.size!==rows.length)throw Error('Duplicate fitted stock row');for(const x of p.sites){if(x.stock.asset==='local:oak'){if(!practicalForgeProfiles.some(q=>q.canonicalId===p.canonicalId&&q.sourceVersion===p.sourceVersion)||by.has(key(x.at)))throw Error('Unregistered or occupied fitted empty support');}else if(!same(by.get(key(x.at)),x.stock))throw Error('Fitted original stock cell changed');for(const n of x.neighbors)if(!same(by.get(key(n.at))??null,n.row))throw Error('Fitted exact neighboring stock cell changed');}return true;}
 function manualMatches(x,raw,s){return raw?.asset===x.stock.asset&&key(raw.at)===key(global(s,x.at))&&orient(raw.orientation)===orient(x.stock.orientation)&&(raw.variant??null)===(x.stock.variant??(['pack1:007','pack1:010'].includes(x.stock.asset)?'lower':null));}
 const makeParts=(p,x)=>freeze(x.parts.map((box,i)=>({box:[...box],material:x.material[i],tint:[...palette[x.material[i]]],source:p.sourceVersion})));
 function fittedManualRow(row,raw,world,sources,readSourceRow,readRow){const candidates=(sources??[]).filter(candidate);if(!candidates.length)return row;if(candidates.length!==1||!source(candidates[0]))throw Error('Exact authenticated fitted directory required');const s=candidates[0],p=requireLoaded(candidate(s)),x=profilesByCell.get(p).get(key(local(s,row.at)));if(!x)return row;if(!/^pack[14]:/.test(x.stock.asset)||!manualMatches(x,raw,s)||!manualMatches(x,row,s)||typeof readSourceRow!=='function'||readSourceRow(row.at)!==raw||readRow(row.at)!==raw||world.get(...row.at)!==0)throw Error('Fitted Manual14 source row mismatch');const parts=makeParts(p,x),boxes=parts.map(v=>v.box);return Object.freeze({...row,fittedParts:parts,fittedStockShape:row.shape,fittedShapeKey:JSON.stringify([p.sourceVersion,x.stock.asset,x.parts,x.material]),shape:Object.freeze({...row.shape,visibleBoxes:Object.freeze([...row.shape.visibleBoxes,...boxes]),collisionBoxes:Object.freeze([...row.shape.collisionBoxes,...boxes]),selectionBoxes:((((((((((lazy.get(p)?.pinSha256===goldenleafPin.pinSha256||lazy.get(p)?.pinSha256===mossboundPin.pinSha256)&&["pack4:030","pack4:032"].includes(x.stock.asset))?row.shape.selectionBoxes:(((lazy.get(p)?.pinSha256===dunescript.pinSha256&&x.stock.asset==="pack4:030")||(exactDesertBakery(p)&&["pack4:030","pack4:032"].includes(x.stock.asset)))||(scoutMountainSnowBookshopProfiles.some(t=>t.canonicalId===p.canonicalId&&t.sourceVersion===p.sourceVersion)&&["pack4:030","pack4:032"].includes(x.stock.asset))))||(p.canonicalId==="r4:castle-palace:snow:medium:02"&&p.sourceVersion==="e5aab571c73d4dc389d648c4c63a3388bd29e4d7a6ddac63ccf050387babcffb"&&x.stock.asset==='pack4:030')||(p.canonicalId==="r1:bathhouse:snow:medium:004"&&p.sourceVersion==="34d1674075b3afc3b6232f3729f0d2ab6ca24cc3e007bc77bf729c31a5d70b22"&&['pack4:030','pack4:032'].includes(x.stock.asset))))||(lazy.get(p)?.pinSha256===hearthscript19Pin.pinSha256&&['pack4:030','pack4:032'].includes(x.stock.asset))))||(p.canonicalId==="r1:bathhouse:desert:large:004"&&p.sourceVersion==="800d50c4014c97f3e6cd0ea741d387d8ce2a89507884fcfe780f049963b6e9c0"&&x.stock.asset==='pack4:030')||(p.canonicalId==="r1:bathhouse:temperate:medium:004"&&p.sourceVersion==="c6e73fdd22bc0ebaac72a35ec36b525b7ca91766bf2ecb192ec7bdea68d77af2"&&x.stock.asset==='pack4:030')))||(p.canonicalId==="r4:castle-palace:temperate:small:02"&&p.sourceVersion==="13647185cddbf1fa0c3ac629f76851fc684b65fbd44d9fe08ad7e52c6275fbd5"&&x.stock.asset==='pack4:030'))?row.shape.selectionBoxes:Object.freeze([...row.shape.selectionBoxes,...boxes])})});}
 function markView(view){const active=(view?.sources??[]).filter(candidate);if(active.length){if(active.length!==1||!source(active[0])||typeof view.readSourceRow!=='function'||typeof view.readRow!=='function')throw Error('Invalid fitted verified directory');requireLoaded(candidate(active[0]));verifiedViews.add(view);}return view;}
 // Only call from verified receiver with stock checker supplied by actual world adapter, never from a ready report.
 // checkStock(world,view,source,localExactRow) -> stable actual token; throws on any asset/orientation/variant mismatch.
 function mountWorld(world,view,checkStock){const a=(view?.sources??[]).filter(candidate);if(!a.length)return false;if(a.length!==1||!verifiedViews.has(view)||!source(a[0])||typeof checkStock!=='function')throw Error('Fitted actual verified owner required');const s=a[0],p=requireLoaded(candidate(s)),prior=worlds.get(world);if(prior&&!same(prior.source,s))throw Error('Changed fitted source owner');const pending=new Map(),pendingStates=[];for(const x of p.sites){const at=global(s,x.at),token=checkStock(world,view,s,x.stock);if(token===null||token===undefined||token===false)throw Error('Fitted existing stock ownership absent');for(const n of x.neighbors)if(n.row){const v=checkStock(world,view,s,n.row);if(v===null||v===undefined||v===false)throw Error('Fitted structural neighbor absent');}const row={world,view,source:s,profile:p,site:x,at,token,checkStock,parts:makeParts(p,x)};pending.set(key(at),row);if(x.stock.asset.startsWith('pack2:')){if(typeof token!=='object'||states.has(token)&&states.get(token).world!==world)throw Error('Foreign fitted Pack2 state');pendingStates.push([token,row]);}}const owner={source:freeze(plain(s)),profile:p,rows:pending,protected:protectedCells.get(p)};if(p.canonicalId==='r3:lumberyard:desert:large:4'&&p.sourceVersion==='608ae53e00c1d71587e7441e7e2ea9919d911070cfcb9bb0894d78187aa55520'){const cells=[...pending.values()].filter(r=>r.site.seat==='brick').map(r=>Object.freeze([...r.at]));if(cells.length!==3814||cells.some(a=>a[1]>=UPPER_MIN_Y||a.some(v=>v!==(v|0)||Math.fround(v)!==v)))throw Error('Wrong exact Desert brick owner extent');owner.desert=Object.freeze({view,source:owner.source,cells:Object.freeze(cells),origin:Object.freeze([...s.origin])});}if(courtyard(p)){
  const b=bases.get(world);
  if(!b||b.view!==view)throw Error('Foreign stone projection');
  const rows=new Map();
  for(const c of p.profile.scout4Choices){
   if(!c.asset.startsWith('pack5:'))continue;
   checkStock(world,view,s,c);
   rows.set(key(global(s,c.at)),c);
  }
  if(rows.size!==846)throw Error('Wrong Sundried partition');
  b.layer=world.pack5Layer;
  b.selectRow=(layer,r)=>{
   if(bases.get(world)!==b||!b.live||(world.pack5Layer!==b.layer&&world.pack5Layer!==layer)||worlds.get(world)?.source.sourceVersion!==p.sourceVersion||!coord(r?.anchor))return false;
   const c=rows.get(key(r.anchor)),live=layer.cell(r.anchor),original=b.layer.cell(r.anchor);
   const exact=x=>!!x&&same(x.anchor,r.anchor)&&x.symbolicId===r.symbolicId&&x.variant===r.variant&&x.rotation===r.rotation;
   return !!c&&exact(live)&&exact(original)&&c.asset===r.symbolicId&&c.variant===r.variant&&c.orientation===r.rotation;
  };
  b.select=r=>b.selectRow(b.layer,r);
  b.live=true;
  for(const at of courtyardCells(p)){
   const base=[at[0],0,at[2]];
   checkStock(world,view,s,{at:base,asset:'pack1:005',role:'foundation'});
   checkStock(world,view,s,glazed(at));
   if(!stoneAt(world,global(s,base))||!world.pack5Layer.structuralFloorBackingAt(global(s,at)))
     throw Error('Unbacked glazed tile');
  }
 }
 for(const h of hinges(p)){
  const sill=checkStock(world,view,s,h.sill)
  owner.hinges??=new Map()
  for(const dy of [0,1]){
   const stock={asset:'pack2:020',orientation:p.profile.west?3:0,at:[h.at[0],h.at[1]+dy,h.at[2]]}
   const at=global(s,stock.at),token=checkStock(world,view,s,stock)
   if(!standard(token,stock.orientation)||owner.protected.has(key(stock.at))||states.has(token))throw Error('Wrong hinge leaf')
   owner.hinges.set(key(at),{stock,at,world,view,s,checkStock,sill,h,parts:makeParts(p,h),token})
  }
 }
 for(const r of owner.hinges?.values()??[])moving.set(r.token,r)
 worlds.set(world,owner);for(const [token,row]of pendingStates)states.set(token,row);return true;}
 function recheck(row){const owner=worlds.get(row.world);if(!owner||owner.rows.get(key(row.at))!==row||row.checkStock(row.world,row.view,row.source,row.site.stock)!==row.token)throw Error('Stale fitted owner state');for(const n of row.site.neighbors)if(n.row){const v=row.checkStock(row.world,row.view,row.source,n.row);if(v===null||v===undefined||v===false)throw Error('Fitted exact neighboring physical cell removed');}return row.parts;}
 const moving=new WeakMap()
 const standard=(t,yaw)=>t?.id===67&&t.variant==='standard'&&t.rotation===yaw&&typeof t.open==='boolean'
 function hingeAt(world,x,y,z){return worlds.get(world)?.hinges?.has(key([x,y,z]))??false}
 function hingeChange(world,prior,next){
  const r=moving.get(prior)
  if(!r)return true
  if(r.world!==world||!standard(next,r.stock.orientation)||moving.has(next))return false
  hingeParts(prior,r.at)
  r.token=next
  moving.set(next,r)
  return true
 }
 function hingeParts(state,cell){
  const r=moving.get(state)
  if(!r)return null
  const {world,view,s,checkStock}=r,rows=worlds.get(world)?.hinges
  if(rows?.get(key(cell))!==r||r.token!==state||checkStock(world,view,s,r.h.sill)!==r.sill)throw Error('Stale fitted hinge')
  for(const leaf of rows.values())if(checkStock(world,view,s,leaf.stock)!==leaf.token)throw Error('Unpaired fitted hinge')
  return r.parts
 }
 function pack2Parts(state,cell){const row=states.get(state);if(!row)return hingeParts(state,cell);if(key(cell)!==key(row.at))throw Error('Foreign fitted Pack2 cell');return recheck(row);}
 function roofRows(world,filter=()=>true){return [...(worlds.get(world)?.rows.values()??[])].filter(r=>r.site.stock.asset.startsWith('pack3:')&&filter(r.at)).map(r=>({at:r.at,parts:recheck(r)}));}
 function desertOwner(world){return worlds.get(world)?.desert??null;}
 function worldCells(world,prefix){return [...(worlds.get(world)?.rows.values()??[])].filter(r=>r.site.stock.asset.startsWith(prefix)).map(r=>r.at);}
 function biomeParts(world,cell){const row=worlds.get(world)?.rows.get(key(cell));return row?.site.stock.asset.startsWith("biome130:")?recheck(row):null;}
 function emptyParts(world,cell){const row=worlds.get(world)?.rows.get(key(cell));return row?.site.stock.asset==='local:oak'?recheck(row):null;}
 function seat(world,cell,asset){const row=worlds.get(world)?.rows.get(key(cell));if(!row?.site.seat)return null;if(row.site.stock.asset!==asset||cell[1]>=UPPER_MIN_Y)throw Error('Foreign or unsupported upper fitted seat');recheck(row);return row.site.seat;}
 function hollowglowPageFitting(world,record,row){if(!source(row.source)||!same(record.anchor,row.at)||!same(local(row.source,record.anchor),row.site.stock.at))throw Error('Wrong exact Hollowglow authenticated source');const live=world.pack5Layer?.cell(record.anchor),parts=recheck(row);return exactHollowglowPageOwner(row.profile,row.source,row.site.stock,row.at,record,live,parts.length)}
 function snowExtras(world,record){
  const row=worlds.get(world)?.rows.get(key(record.anchor))
  if(!row)return 0
  if(exactHollowglow(row.profile))return hollowglowPageFitting(world,record,row).bytes;
  // Exact source-bound fitted Pack5 restore owners append these same authenticated mesh parts.
  if(exactTidalrootPack5RestoreOwner(world,record.anchor,record.symbolicId,record.rotation,record.variant))return worldParts(world,record.anchor,record.symbolicId).length*36*36
  const exactFixtureBytes=exactFittedFixtureRendererBytes(world,worlds.get(world),record,source,recheck);if(exactFixtureBytes){const priorPage=pageFitting(world,record);if(priorPage){if(priorPage.bytes!==exactFixtureBytes)throw Error('Exact fitted page byte reservation mismatch');return 0;}return exactFixtureBytes;}

  const exactShop=[["r2:pet-shop:temperate:small:05","4bd45bc0ccf46bd2a9f6f9fe98edaa1deebd70eecae88e2a86dba81c78c8fb8b"],["r2:potion-shop:temperate:small:01","2ad1201ead0bf8dc065459703a909eeaf70393249d0709b250b4bfe7bad10ecc"]].some(([id,v])=>row.source.canonicalId===id&&row.source.sourceVersion===v)
  if(!exactShop&&!exactElderbranch(row.profile)&&(row.source.sourceVersion!==snow.sourceVersion||row.source.canonicalId!==snow.canonicalId))return 0
  if(!same(record.anchor,row.at)||row.site.stock.orientation!==record.rotation||row.site.stock.variant!==record.variant)throw Error('Wrong fitted page owner')
  return worldParts(world,record.anchor,record.symbolicId).length*36*36
 }
 function pageFitting(world,record){
  const row=worlds.get(world)?.rows.get(key(record.anchor));if(!row)return null;
  const p=row.profile;
  if(exactHollowglow(p))return hollowglowPageFitting(world,record,row);
  const exactDunescript=p.canonicalId==='r2:bookshop:desert:medium:01'&&p.sourceVersion==='fd91ba2c02d0d18116c24c205774091ff9aa9e0a6cea92c43a24f8e3d9cae56a'&&p.profileSha256==='9f55e94f857a9356c6959dddeeffa90a4ca080c8b8c6e7e078032e1ce64e84cf'&&p.sitesSha256==='4effe1feca7a8a5513d11bcc90115c13b548430aaa6cee35c3f6b4503a41f7de';
  const exactMoonthread=p.canonicalId==='r2:tailor:enchanted-forest:medium:01'&&p.sourceVersion==='ae77f28d6dbb6c00356fa38112f2565b5f7c97323353706bf7e406431ee4010d'&&p.placementContractSha256==='455921d10f8c52bf8023e5c80ff4b9ee274e8128ec6cb498436ab027df977d7c'&&p.profileSha256==='5ff37c5ddbecaf8338652db446792c6de95cb49813667c7bcaa649558cb26a13'&&p.sitesSha256==='bfb065190a2adb7ca332c50dd7608285861323bdd978457c39ac91c9d0925917'&&Boolean(moonthreadPack5RestoreBinding(world));
  const exactHearthscript=lazy.get(p)?.pinSha256===hearthscript19Pin.pinSha256&&p.canonicalId===hearthscript19Pin.canonicalId&&p.sourceVersion===hearthscript19Pin.sourceVersion&&p.profileSha256===hearthscript19Pin.profileSha256&&p.sitesSha256===hearthscript19Pin.sitesSha256;
  if(exactHearthscript){if(!source(row.source)||!same(record.anchor,row.at))throw Error("Foreign exact Hearthscript fitted owner");const parts=recheck(row);return hearthscript19PageBilling(row.source,row.site.stock,record,parts.length);}
  if(!exactDunescript&&!exactMoonthread&&!exactDesertBakery(p)&&lazy.get(p)?.pinSha256!==goldenleafPin.pinSha256&&lazy.get(p)?.pinSha256!==mossboundPin.pinSha256)return null;
  const x=row.site.stock;
  if(x.asset!==record.symbolicId||x.variant!==record.variant||orient(x.orientation)!==record.rotation)throw Error('Foreign fitted packet');
  return {bytes:recheck(row).length*36*36,key:p.sourceVersion+'/'+key(x.at)};
 }
 function worldParts(world,cell,asset){const row=worlds.get(world)?.rows.get(key(cell));if(!row)return null;if(row.site.stock.asset!==asset)throw Error('Foreign fitted stock asset');return recheck(row);}
 function exactTidalrootPack5RestoreOwner(world,anchor,id,rotation,variant){const owner=worlds.get(world),row=owner?.rows.get(key(anchor)),p=owner?.profile;if(!row||!p||!source(owner.source)||p.canonicalId!=='r1:harbor-office:enchanted-forest:medium:003'||p.sourceVersion!=='674e258b7aee9ccc647c90802c4f54ece754379bcbb573860b6beacfad8e3788'||p.placementContractSha256!=='180248387d18a46a4364ad1b637880cda6aa6dbd5d4f682c04faa6f6730b4cec'||p.profileSha256!=='3b56ba4a0dd003d38fb8acaa2e7d6bfb803e0e94d2a8725f095866a708f74b83'||id!=='pack5:086'||variant!=='ledger-service'||rotation!==0)return false;const st=row.site.stock,loc=local(owner.source,anchor);if(!['28,1,5','29,1,24'].includes(key(loc))||!same(st.at,loc)||st.asset!==id||st.variant!==variant||orient(st.orientation)!==rotation||st.role!=='furnishing'||!same(row.at,anchor))return false;const live=world.pack5Layer?.cell(anchor);if(!live||live.symbolicId!==id||live.variant!==variant||live.rotation!==rotation||!same(live.anchor,anchor))return false;recheck(row);return true;}
 function moonthreadPack5RestoreBinding(world){
  const owner=worlds.get(world),p=owner?.profile,layer=world.pack5Layer;
  if(!owner||!p||!layer||!source(owner.source)||p.canonicalId!=='r2:tailor:enchanted-forest:medium:01'||p.sourceVersion!=='ae77f28d6dbb6c00356fa38112f2565b5f7c97323353706bf7e406431ee4010d'||p.placementContractSha256!=='455921d10f8c52bf8023e5c80ff4b9ee274e8128ec6cb498436ab027df977d7c'||p.profileSha256!=='5ff37c5ddbecaf8338652db446792c6de95cb49813667c7bcaa649558cb26a13'||p.sitesSha256!=='bfb065190a2adb7ca332c50dd7608285861323bdd978457c39ac91c9d0925917'||layer.seed!==world.seed||layer.count()!==9)return null;
  const coords=['3,2,4','5,2,4','17,2,4','19,2,4','13,2,5','3,2,7','5,2,7','17,2,7','19,2,7'],found=new Set();
  for(const live of layer.list()){
   const loc=local(owner.source,live.anchor),k=key(loc),row=owner.rows.get(key(live.anchor)),st=row?.site.stock,counter=k==='13,2,5',id=counter?'pack5:086':'pack5:087',variant=counter?'ledger-service':'stepped-market-tray';
   if(!coords.includes(k)||found.has(k)||!row||!same(row.at,live.anchor)||!same(st.at,loc)||st.role!=='fixture'||st.asset!==id||st.variant!==variant||orient(st.orientation)!==0||live.symbolicId!==id||live.variant!==variant||live.rotation!==0)return null;
   recheck(row);found.add(k);
  }
  return found.size===9?layer:null;
 }
 function exactAuthenticatedPack5RestoreOwner(world,anchor,id,rotation,variant){
  if(exactTidalrootPack5RestoreOwner(world,anchor,id,rotation,variant))return true;
  if(exactFittedFixtureRestoreOwner(world,worlds.get(world),anchor,id,rotation,variant,source,recheck))return true;
  const moonthread=moonthreadPack5RestoreBinding(world),moon=moonthread?.cell(anchor);if(moon&&same(moon.anchor,anchor)&&moon.symbolicId===id&&moon.rotation===rotation&&moon.variant===variant)return true;
  const layer=world.pack5Layer,select=sundriedPartition(world,layer),live=layer?.cell(anchor);
  return !!select&&!!live&&same(live.anchor,anchor)&&live.symbolicId===id&&live.rotation===rotation&&live.variant===variant&&select(live)===true;
 }
 function reserved(world,x,y,z){const owner=worlds.get(world);return Boolean(owner&&owner.protected.has(key(local(owner.source,[x,y,z]))));}
 function protect(s,a){const p=candidate(s);return Boolean(p&&source(s)&&protectedCells.get(requireLoaded(p)).has(key(local(s,a))));}
 // Existing authored mesh is never replaced; material tint is recorded per exact fitted part.
 function appendPacked(stock,parts,cell,materialTag=21){if(!parts?.length)return stock;const out=new Float32Array(stock.length+parts.length*36*9);out.set(stock);let k=stock.length;for(const {box:b,tint}of parts)for(const [axis,face]of [[0,[0,4,6,2]],[0,[1,3,7,5]],[1,[0,1,5,4]],[1,[2,6,7,3]],[2,[0,2,3,1]],[2,[4,5,7,6]]]){const shade=axis===1?(face[0]===0?.69:1.07):axis===0?.86:.94;for(const i of [0,1,2,0,2,3]){const a=[0,1,2].map(j=>b[j+3*((face[i]>>j)&1)]);out.set([...a.map((n,j)=>cell[j]+n),...tint.map(v=>v*shade),a[0],a[2],materialTag],k);k+=9;}}return out;}
 return freeze({sundriedPartition,courtyardKiln,stageCourtyard,stoneAt,courtyardFloor,profiles:list.slice(0,profiles.length),sourceProfiles:list,candidate,plan,source,sourceDraft,ensureSource,maxPack5LocalY,bindRole,bindBlueprint,fittedManualRow,markView,mountWorld,hingeAt,hingeChange,pack2Parts,emptyParts,biomeParts,pageFitting,worldParts,snowExtras,seat,desertOwner,worldCells,roofRows,exactTidalrootPack5RestoreOwner,exactAuthenticatedPack5RestoreOwner,requireExactFittedFixtureSnapshot:(world,snapshot)=>requireExactFittedFixtureSnapshot(world,worlds.get(world),snapshot,source,recheck),moonthreadPack5RestoreBinding,reserved,protect,appendPacked});
}
const dunescript=Object.freeze({...{"canonicalId":"r2:bookshop:desert:medium:01","producerId":"r2:bookshop:desert:medium:01","previous":"5d6a25d672ea4136a1ecdc2fd4577e322172807128c54726126f7110cf8d8ea7","sourceVersion":"fd91ba2c02d0d18116c24c205774091ff9aa9e0a6cea92c43a24f8e3d9cae56a","oldContract":"5ced0cc21392e40199afffc433c2e20def08c118cef66a25ab0c7de0318f9201","placementContractSha256":"a627bdc153b1072479752a97ff8e023d7ed490fa4267ae074ba6d607afe8cf64","biome":"desert","classification":"village","profileSha256":"9f55e94f857a9356c6959dddeeffa90a4ca080c8b8c6e7e078032e1ce64e84cf","sourceRows":10751,"stockRowsSha256":"ef6b1c01710dcf5804cbb460aa5fbf214429a29d687060d92173c1a57077fa50","manualRows":2269,"sitesSha256":"4effe1feca7a8a5513d11bcc90115c13b548430aaa6cee35c3f6b4503a41f7de","pinOrder":["canonicalId","producerId","previous","sourceVersion","oldContract","placementContractSha256","biome","classification","profile","profileSha256","sourceRows","stockRowsSha256","manualRows","sites","sitesSha256"],"pinSha256":"6192768da7cddf79021bdcfe9f2c53bc1606fb5c37c929bd29b73ffbbf5bf426","maxPack5LocalY":2},load:()=>import('./dunescript-detail.mjs')});
export const fittedBearingRuntime=createFittedBearingRuntime([...yardLocalProfiles,...greenhouseLocalProfiles,...tradeLocalProfiles,...practicalForgeProfiles,watchtower418Profile,watchtower165Profile,...scout2FishingHarborProfiles,...scout1PalaceBathProfiles,...scout4Profiles,...scout3Profiles,...scout3Q1687Profiles,...scout2Q1691StockProfiles,...scoutMountainSnowBookshopProfiles,...snowTemplePins,...hollowglowPins],[...sourcePins,...scout4SourcePins,snow,dunescript,hall,...academyPrivatePins,goldenleafPin,mossboundPin,hearthscript19Pin,...desertBakeryPins]);


