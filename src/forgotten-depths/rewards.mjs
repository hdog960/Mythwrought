// FD12 dungeon-owned physical reward sources and deterministic claim identity. LR #525 exclusively owns tables, RNG and inventory transactions. No award or storage authority.
import {validateDungeonState} from './state.mjs';
import {bossArchetype} from './bosses.mjs';
import {compileEncounters} from './encounters.mjs';
function claimHash(s){
 // Deterministic compact candidate key for LR token grammar; full identity must also match.
 let a=14695981039346656037n,b=7809847782465536322n;
 for(const c of s){const v=BigInt(c.charCodeAt(0));a=BigInt.asUintN(64,(a^v)*1099511628211n);b=BigInt.asUintN(64,(b^v)*14029467366897019727n);}
 return a.toString(16).padStart(16,"0")+b.toString(16).padStart(16,"0");
}
export function compileRewardSites(graph,base,furnished,binding){
 if(graph.dungeonId!==base.dungeonId||graph.digest!==base.layoutDigest||binding?.identity?.dungeonId!==graph.dungeonId||binding.identity.layoutDigest!==graph.digest)throw Error("reward identity");
 const view=furnished.view(),encounters=compileEncounters(graph,base,furnished,binding).rows,mini=new Map(encounters.filter(e=>e.kind==="miniboss").map(e=>[e.roomId,e])),rows=[],byId=new Map(),keys=new Set(),adj=new Map(graph.rooms.map(q=>[q.id,[]]));
 for(const e of graph.edges){adj.get(e.a).push([e.b,e]);adj.get(e.b).push([e.a,e]);}
 const identity=Object.freeze({...binding.identity});
 for(const q of base.rooms){
  if(!["boss","miniboss","secret","treasury"].includes(q.role))continue;
  const id=`reward:${q.id}`,defeat=["boss","miniboss"].includes(q.role)?`encounter:${q.id}`:null;
  if(!binding.catalog.claimedRewards.has(id)||defeat&&!binding.catalog.defeatedBosses.has(defeat))throw Error("reward catalog");
  const member=mini.get(q.id)?.members[0];if(q.role==="miniboss"&&!member)throw Error("missing miniboss");
  const sourceRef=q.role==="boss"?`fd:boss:${bossArchetype(graph.dungeonId).id}`:q.role==="miniboss"?`fd:miniboss:${member.speciesId.slice(11)}`:`fd:${q.role}:${furnished.theme.id}`;
  const fullKey=JSON.stringify([identity.seed,identity.profile,identity.sourceVersion,identity.dungeonId,identity.layoutVersion,identity.layoutDigest,id]),claimId="fd-claim:"+claimHash(fullKey);
  if(keys.has(claimId))throw Error("claim collision");keys.add(claimId);
  // Floor-supported interactable site, no extra block or chest ID; avoid arena center and keep access clear.
  const cell=[q.x+2,q.y+1,q.z+2],support=[cell[0],cell[1]-1,cell[2]],head=[cell[0],cell[1]+1,cell[2]];
  if(view.cell(...cell)!==2||view.cell(...head)!==2||view.cell(...support)!==1)throw Error("reward site blocked");
  const tier=q.role==="boss"?"legendary":q.role==="miniboss"?"epic":q.role==="secret"?"rare":"uncommon";
  const row=Object.freeze({id,claimId,fullKey,sourceRef,roomId:q.id,kind:q.role,defeat,tier,cell:Object.freeze(cell),head:Object.freeze(head),support:Object.freeze(support),seed:"fd-seed:"+claimHash(fullKey+":loot-v1")});
  rows.push(row);byId.set(id,row);
 }
 function proposal(state,event,read,revision){
  const none=reason=>Object.freeze({reason,request:null});
  if(typeof read!=="function"||typeof revision!=="function")throw Error("missing reward source");
  const current=validateDungeonState(state,identity,binding.catalog),site=byId.get(event?.rewardId);
  if(!site)return none("unknown-reward");
  if(current.claimedRewards.includes(site.id))return none("already-claimed");
  if(!event||event.dungeonId!==identity.dungeonId||event.layoutDigest!==identity.layoutDigest||event.profile!==identity.profile||event.sourceVersion!==identity.sourceVersion||typeof event.revision!=="string"||!event.revision||revision()!==event.revision)return none("stale-source");
  if(!current.discovered.includes(site.roomId)||site.defeat&&!current.defeatedBosses.includes(site.defeat))return none("progression-locked");
  const opened=new Set(current.openDoors),reach=new Set([graph.entrance]);
  for(const here of reach)for(const [next,e] of adj.get(here))if(!["stair","hidden"].includes(e.kind)||opened.has(e.id))reach.add(next);
  if(!reach.has(site.roomId))return none("unreachable");
  // Observe an adjacent interaction, not a remote click through walls.
  const p=event.player,c=site.cell;
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||Math.abs(p[1]-c[1])>.25||Math.hypot(p[0]-c[0]-.5,p[2]-c[2]-.5)>1.25)return none("out-of-reach");
  if(read(...site.cell)!==0||read(...site.head)!==0||![3,8].includes(read(...site.support)))return none("blocked-site");
  // Match the original voxel AABB's vertical contact tolerance, not a larger reach allowance.
  const playerCell=[Math.floor(p[0]),Math.floor(p[1]+1e-5),Math.floor(p[2])];if(read(...playerCell)!==0||read(playerCell[0],playerCell[1]+1,playerCell[2])!==0)return none("blocked-approach");
  if(revision()!==event.revision)return none("stale-source");
  return Object.freeze({reason:"owner-review",request:Object.freeze({authority:"dungeon-proposal",identity,claimId:site.claimId,fullKey:site.fullKey,sourceRef:site.sourceRef,seed:site.seed,rewardId:site.id,sourceRevision:event.revision})});
 }
 function reachable(current,site){
  const opened=new Set(current.openDoors),reach=new Set([graph.entrance]);
  for(const here of reach)for(const [next,e] of adj.get(here))if(!["stair","hidden"].includes(e.kind)||opened.has(e.id))reach.add(next);
  return current.discovered.includes(site.roomId)&&reach.has(site.roomId)&&(!site.defeat||current.defeatedBosses.includes(site.defeat));
 }
 function validReceipt(site,receipt,verifyReceipt){return !!receipt&&receipt.claimId===site.claimId&&receipt.fullKey===site.fullKey&&receipt.sourceRef===site.sourceRef&&receipt.status==="committed"&&typeof receipt.receiptId==="string"&&receipt.receiptId.length>0&&receipt.receiptId.length<=160&&typeof verifyReceipt==="function"&&verifyReceipt(receipt,identity)===true;}
 // Reflect only a durable receipt already committed by the shared owner. No inventory write or award.
 function reflectCommitted(state,rewardId,receipt,verifyReceipt){
  const current=validateDungeonState(state,identity,binding.catalog),site=byId.get(rewardId),none=reason=>Object.freeze({state:current,reason,changed:false});
  if(!site)return none("unknown-reward");
  if(current.claimedRewards.includes(site.id))return none("already-claimed");
  if(!reachable(current,site))return none("progression-locked");
  if(!validReceipt(site,receipt,verifyReceipt))return none("unverified-receipt");
  return Object.freeze({state:validateDungeonState({...current,claimedRewards:[...current.claimedRewards,site.id]},identity,binding.catalog),reason:"reflected",changed:true});
 }
 // Historical claims require the existing owner's durable receipt lookup.
 function restore(raw,lookup,verifyReceipt){
  const s=validateDungeonState(raw,identity,binding.catalog);
  if(typeof lookup!=="function"||typeof verifyReceipt!=="function")throw Error("missing reward recovery authority");
  for(const id of s.claimedRewards){const site=byId.get(id);if(!site||!reachable(s,site)||!validReceipt(site,lookup(site.claimId),verifyReceipt))throw Error("unverified restored reward");}
  return s;
 }
 return Object.freeze({rows:Object.freeze(rows),proposal,reflectCommitted,restore});
}
