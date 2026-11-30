// Inject original Dungeon graph and Adventure modules from exact owner refs.
export function tests(m,assert){
 const {candidateForRegion,buildGraph,graphStateBinding,observeDungeonRoom,dungeonExplorationCatalog,startQuest,routeAdventureReceipt}=m;
 const g=buildGraph(candidateForRegion(-4,-3,2)),binding=graphStateBinding(g,{profile:"adventure-fixture",sourceVersion:"fd-v5"}),room=g.rooms[0];
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const dungeon={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(k=>[k,[]])),discovered:[room.id]};
 const frame={scope,mode:"survival",active:true,resident:true,roomId:room.id,layoutDigest:g.digest,sourceRevision:"r1",dungeon};
 const host={read:()=>frame,verifyBinding:()=>true,verifyPresence:()=>true};
 const args={graph:g,binding,host,roomId:room.id};
 const p=observeDungeonRoom(args);assert(p.ok,"real graph room");assert(p.observation.semanticId.includes(g.digest),"layout-specific identity");assert(!Object.hasOwn(p.observation,"committed"),"not a receipt");
 assert(!observeDungeonRoom({...args,roomId:"fake"}).ok,"invented room");
 assert(!observeDungeonRoom({...args,host:{...host,read:()=>({...frame,resident:false})}}).ok,"unloaded");
 assert(!observeDungeonRoom({...args,host:{...host,read:()=>({...frame,dungeon:{...dungeon,discovered:[]}})}}).ok,"not discovered");
 assert(!observeDungeonRoom({...args,host:{...host,verifyPresence:()=>false}}).ok,"owner denied");
 let i=0;assert(!observeDungeonRoom({...args,host:{...host,read:()=>++i===1?frame:{...frame,sourceRevision:"r2"}}}).ok,"changed revision");
 const d=dungeonExplorationCatalog()[0],run=startQuest(d,scope,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const route=(receipt)=>routeAdventureReceipt(scope,receipt,[{definition:d,run}],{verifyReceipt:()=>true,readSemanticClaim:()=>({known:false,revision:0}),verifyClaimState:()=>true,verifyRun:()=>true});
 assert(!route(p.observation).ok,"no direct observation credit");
 const routeResult=route({...p.observation,id:"gi2:1",revision:1,committed:true,reviewOnly:false});assert(routeResult.ok&&routeResult.plan.updates[0].nextQuest.counts[d.stages[0][0].id]===1,"controlled committed route");
}
