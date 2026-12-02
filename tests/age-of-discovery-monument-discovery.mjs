// Inject pinned original owner source modules; installation witness controlled.
export function tests(m,assert){
 const {candidateForRegion,buildGraph,graphStateBinding,buildDungeonGeometry,structureFor,observeDungeonMonument,monumentCatalog,startQuest,routeAdventureReceipt}=m;
 const c=candidateForRegion(-4,-3,2),g=buildGraph(c),base=buildDungeonGeometry(c,g),binding=graphStateBinding(g,{profile:"adventure-fixture",sourceVersion:"fd-v5"});
 const room=base.rooms.find(r=>r.role!=="boss"&&structureFor(r,base.dungeonId));
 const structure=structureFor(room,base.dungeonId),scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const dungeon={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(k=>[k,[]])),discovered:[room.id]};
 const frame={scope,sourceRevision:"r1",mode:"survival",active:true,resident:true,roomId:room.id,layoutDigest:g.digest,dungeon,position:[room.x,room.y+1,room.z]};
 let count=0;const host={read:()=>frame,verifyBinding:()=>true,verifyInstalledMonument:(f,r,s,cells)=>{count=cells.length;return s.id===structure.id}};
 const args={candidate:c,graph:g,binding,roomId:room.id,host};const p=observeDungeonMonument(args);
 assert(p.ok&&p.observation.structureRef===structure.id&&count>0,"actual original generated monument");
 assert(!Object.hasOwn(p.observation,"committed"),"observation only");
 assert(!observeDungeonMonument({...args,roomId:"missing"}).ok,"fake room");
 assert(!observeDungeonMonument({...args,host:{...host,verifyInstalledMonument:()=>false}}).ok,"installation denied");
 assert(!observeDungeonMonument({...args,host:{...host,read:()=>({...frame,position:[0,0,0]})}}).ok,"remote");
 assert(!observeDungeonMonument({...args,host:{...host,read:()=>({...frame,dungeon:{...dungeon,discovered:[]}})}}).ok,"undiscovered");
 let i=0;assert(!observeDungeonMonument({...args,host:{...host,read:()=>++i===1?frame:{...frame,sourceRevision:"r2"}}}).ok,"changed");
 const d=monumentCatalog()[0],run=startQuest(d,scope,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const route=r=>routeAdventureReceipt(scope,r,[{definition:d,run}],{verifyReceipt:()=>true,readSemanticClaim:()=>({known:false,revision:0}),verifyClaimState:()=>true,verifyRun:()=>true});
 assert(!route(p.observation).ok,"no observation credit");assert(route({...p.observation,id:"gi2:1",revision:1,committed:true,reviewOnly:false}).plan.updates[0].nextQuest.counts[d.stages[0][0].id]===1,"controlled route");
 return {structure:structure.id,cells:count};
}
