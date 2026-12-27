// FD10 dungeon-only encounter content and read-only owner admission proposals. No creature manager, AI, health, clock, spawn, or save writes.
import {validateDungeonState} from './state.mjs';
import {isGeneratedDungeonGenerator} from '../environment-ground.mjs';
export const FD_SPECIES=Object.freeze([["Forgotten Knight","guardroom gallery miniboss","forgotten-prison fallen-sanctuary",0.42,1.95,"ground","shield-line","guarded-lunge","flank after windup"],["Crypt Stalker","crypt secret","eternal-catacombs",0.36,1.25,"ground","ambush","low-pounce","retreat along clear lane"],["Hollow Sentinel","guardroom key miniboss","fallen-sanctuary",0.48,2.4,"ground","gate-guard","heavy-sweep","leave sweep radius"],["Cursed Scholar","archive puzzle","forbidden-archives",0.34,1.8,"ground","ranged-support","rune-bolt","break line of sight"],["Soulbound Guardian","sanctuary miniboss","fallen-sanctuary shattered-conclave",0.54,2.5,"ground","anchor-guard","ward-pulse","leave marked ring"],["Dungeon Mimic","treasury secret","sunken-treasury",0.52,1.15,"ground","treasure-ambush","snap-lunge","observe chest cues"],["Bone Construct","crypt workshop miniboss","eternal-catacombs",0.64,2.75,"ground","bruiser","bone-slam","avoid impact cue"],["Abyssal Warden","optional-wing miniboss","forgotten-prison drowned-kingdom",0.52,2.4,"ground","warden","chain-sweep","retreat behind cover"],["Ancient Executioner","optional-wing miniboss","forgotten-prison",0.55,2.55,"ground","executioner","overhead-cleave","sidestep windup"],["Spectral Archer","gallery guardroom","eternal-catacombs shattered-conclave",0.34,1.8,"ground","marksman","aimed-volley","use constructed cover"],["Grave Crawler","crypt junction","eternal-catacombs",0.48,0.85,"ground","swarm","skitter-bite","keep distance from group"],["Rune Wraith","archive sanctuary puzzle","forbidden-archives shattered-conclave",0.4,1.8,"hover","skirmisher","arcane-orbit","leave marked orbit"],["Ironbound Construct","workshop miniboss","abandoned-foundry",0.68,2.8,"ground","heavy-guard","piston-strike","avoid straight strike lane"],["Drowned Revenant","gallery crypt","drowned-kingdom",0.4,1.9,"ground","pursuer","dragging-swipe","back away during cue"],["Vault Keeper","treasury miniboss key","sunken-treasury",0.62,2.6,"ground","vault-guard","vault-stomp","leave shock ring"],["Chainbound Horror","optional-wing miniboss","forgotten-prison",0.66,2.4,"ground","area-denial","chain-ring","leave tether radius"],["Lantern Shade","gallery archive secret","forbidden-archives drowned-kingdom",0.32,1.4,"hover","lure","lantern-flare","retreat from warning light"],["Crystal Corruptor","workshop sanctuary","abandoned-foundry shattered-conclave",0.49,1.7,"ground","caster","crystal-fan","take cover between bursts"],["Hollow Beast","gallery junction miniboss","fallen-sanctuary",0.65,1.65,"ground","charger","straight-charge","sidestep charge cue"],["Tomb Weaver","crypt secret junction","eternal-catacombs",0.58,0.95,"ground","area-control","silk-field","leave marked field"]].map(([name,roles,themes,radius,height,medium,tactic,ability,counterplay])=>Object.freeze({id:'fd-species:'+name.toLowerCase().replaceAll(' ','-'),name,roles:Object.freeze(roles.split(' ')),themes:Object.freeze(themes.split(' ')),radius,height,medium,tactic,ability,counterplay})));
function encounterHash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}

export function footprint(center,c){
 const [x,y,z]=center,air=[],support=[],eps=1e-6;
 for(let a=Math.floor(x-c.radius+eps);a<=Math.floor(x+c.radius-eps);a++)for(let b=Math.floor(z-c.radius+eps);b<=Math.floor(z+c.radius-eps);b++){
  support.push(Object.freeze([a,y-1,b]));for(let k=y;k<=Math.floor(y+c.height-eps);k++)air.push(Object.freeze([a,k,b]));
 }
 return Object.freeze({center:Object.freeze(center),air:Object.freeze(air),support:Object.freeze(support),body:Object.freeze([x-c.radius,y,z-c.radius,x+c.radius,y+c.height,z+c.radius])});
}

export function compileLiveDungeonEncounters({ graph, geometry, furnishing, binding, ambushes = [], mimicBridges = [], mimicChests = [] }) {
  const encounters = compileEncounters(graph, geometry, furnishing, binding);
  const generatedAmbushes = isGeneratedDungeonGenerator(binding.identity.profile) ? ambushes : [];
  const rows = [...generatedAmbushes, ...mimicBridges, ...mimicChests].map(spec => {
    const id = 'encounter:' + spec.id;
    return Object.freeze({ id, roomId: spec.roomId, kind: 'ordinary', deceptionId: spec.id,
      members: Object.freeze([Object.freeze({ id: id + ':member:0', speciesId: spec.speciesId,
        sockets: Object.freeze([spec.socket]) })]) });
  });
  return Object.freeze({ ...encounters, rows: Object.freeze([...encounters.rows, ...rows]) });
}

export function compileEncounters(graph,base,furnished,binding){
 if(graph.dungeonId!==base.dungeonId||graph.digest!==base.layoutDigest||binding?.identity?.dungeonId!==graph.dungeonId||binding.identity.layoutDigest!==graph.digest)throw Error("encounter identity");
 const view=furnished.view(),rows=[],byRoom=new Map(),roomMap=new Map(base.rooms.map(q=>[q.id,q])),species=new Map(FD_SPECIES.map(c=>[c.id,c])),adj=new Map(graph.rooms.map(q=>[q.id,[]]));
 for(const e of graph.edges){adj.get(e.a).push([e.b,e]);adj.get(e.b).push([e.a,e]);}
 for(const q of base.rooms){
  const pool=FD_SPECIES.filter(c=>c.roles.includes(q.role)),themed=pool.filter(c=>c.themes.includes(furnished.theme.id)),hash=encounterHash(`${base.dungeonId}/${q.id}/encounter-v1`);
  if(!pool.length||q.role!=="miniboss"&&hash%5===0)continue;
  const choices=themed.length&&hash%3!==0?themed:pool,used=[],members=[];
  for(let i=0;i<(q.role==="miniboss"?1:1+(hash>>>9)%3);i++){
   const c=choices[(hash+i*7)%choices.length],offsets=[[-6,0],[6,0],[0,-6],[0,6],[-3,-3],[3,-3],[-3,3],[3,3]],sockets=[];
   for(let j=0;j<8;j++){
    const [dx,dz]=offsets[(j+(hash>>>16)+i*3)%8],center=[q.x+dx+.5,q.y+1+(c.medium==="hover"?1:0),q.z+dz+.5];
    if(used.some(p=>Math.hypot(p[0]-center[0],p[2]-center[2])<3))continue;
    const s=footprint(center,c);if(s.air.some(p=>view.cell(...p)!==2)||s.support.some(p=>view.cell(...p)!==(c.medium==="hover"?2:1)))continue;
    sockets.push(s);if(sockets.length===2)break;
   }
   if(sockets.length){used.push(...sockets.map(s=>s.center));members.push(Object.freeze({id:`encounter:${q.id}:member:${i}`,speciesId:c.id,sockets:Object.freeze(sockets)}));}
  }
  if(members.length){const e=Object.freeze({id:`encounter:${q.id}`,roomId:q.id,kind:q.role==="miniboss"?"miniboss":"ordinary",theme:furnished.theme.id,members:Object.freeze(members)});rows.push(e);byRoom.set(q.id,e);}
 }
 const none=reason=>Object.freeze({reason,requests:Object.freeze([])});
 function propose(state,o,readCell,revision){
  if(typeof readCell!=="function"||typeof revision!=="function")throw Error("missing source");
  if(!o||o.dungeonId!==graph.dungeonId||o.layoutDigest!==graph.digest||o.profile!==binding.identity.profile||o.sourceVersion!==binding.identity.sourceVersion||typeof o.revision!=="string"||!o.revision||revision()!==o.revision)return none("stale-source");
  if(!Number.isInteger(o.live)||!Number.isInteger(o.awake)||o.live<0||o.live>32||o.awake<0||o.awake>8||o.awake>o.live||!Array.isArray(o.existingIds)||o.existingIds.length!==o.live||new Set(o.existingIds).size!==o.live||o.existingIds.some(id=>typeof id!=="string")||!Array.isArray(o.occupied)||o.occupied.length!==o.live||o.occupied.some(a=>!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite)||a.slice(0,3).some((v,i)=>v>=a[i+3]))||!Array.isArray(o.player)||o.player.length!==3||!o.player.every(Number.isFinite))return none("invalid-owner-observation");
  const current=validateDungeonState(state,binding.identity,binding.catalog),room=roomMap.get(o.roomId),e=byRoom.get(o.roomId);
  if(!room||!e||!current.discovered.includes(room.id)||o.player[0]<room.inner.x0||o.player[0]>=room.inner.x1+1||o.player[1]<room.inner.y0||o.player[1]>=room.inner.y1+1||o.player[2]<room.inner.z0||o.player[2]>=room.inner.z1+1)return none("outside-discovered-encounter");
  if(current.defeatedBosses.includes(e.id))return none("defeated");
  const limit=Math.min(32-o.live,8-o.awake,3);if(!limit)return none("owner-budget-full");
  const opened=new Set(current.openDoors),reach=new Set([graph.entrance]);
  for(const id of reach)for(const [next,edge] of adj.get(id))if(!["stair","hidden"].includes(edge.kind)||opened.has(edge.id))reach.add(next);
  if(!reach.has(room.id))return none("unreachable-room");
  const requests=[],occupied=[...o.occupied],ids=new Set(o.existingIds);
  for(const member of e.members){
   if(requests.length>=limit)break;
   const id=`${graph.dungeonId}/${graph.digest}/${member.id}`,c=species.get(member.speciesId);if(ids.has(id))continue;
   for(const s of member.sockets){
    if(Math.hypot(s.center[0]-o.player[0],s.center[1]-o.player[1],s.center[2]-o.player[2])<4||occupied.some(b=>s.body.slice(0,3).every((v,i)=>v<b[i+3]&&s.body[i+3]>b[i]))||s.air.some(p=>readCell(...p)!==0)||s.support.some(p=>c.medium==="hover"?readCell(...p)!==0:![3,8].includes(readCell(...p))))continue;
    occupied.push(s.body);requests.push(Object.freeze({id,encounterId:e.id,roomId:room.id,speciesId:c.id,center:s.center,body:s.body,medium:c.medium,tactic:c.tactic,ability:c.ability,sourceRevision:o.revision}));break;
   }
  }
  return revision()!==o.revision?none("stale-source"):Object.freeze({reason:requests.length?"owner-review":"no-clear-admission",requests:Object.freeze(requests)});
 }
 return Object.freeze({rows:Object.freeze(rows),propose});
}
