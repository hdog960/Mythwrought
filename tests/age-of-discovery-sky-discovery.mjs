// Inject exact original generator and Adventure modules. Physical support owner controlled.
export function tests(m,assert){
 const {createSkylands,observeVeilreachIsland,skyDiscoveryCatalog,startQuest,routeAdventureReceipt,VEILREACH_GENERATOR}=m;
 const seed=179,sky=createSkylands(seed),island=sky.region(0,0)[0],x=island.x,z=island.z,y=sky.topAt(x,z)+1;
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const frame={scope,generator:VEILREACH_GENERATOR,sourceVersion:"veilreach-natural-v1",sourceRevision:"r1",seed,mode:"survival",active:true,resident:true,grounded:true,position:[x+.5,y,z+.5]};
 const host={read:()=>frame,verifySource:()=>true,verifyNaturalSupport:()=>true};
 const p=observeVeilreachIsland(host);assert(p.ok,"actual generated island");assert(p.observation.semanticId==="veilreach:179:0/0:0","stable island id");assert(p.observation.family==="Verdant Crowns","actual family");
 const run=f=>observeVeilreachIsland({...host,read:()=>f});
 assert(!run({...frame,grounded:false}).ok,"flight denied");assert(!run({...frame,generator:"legacy"}).ok,"legacy denied");assert(!run({...frame,position:[x,y+2,z]}).ok,"not surface");assert(!run({...frame,resident:false}).ok,"unloaded");assert(!observeVeilreachIsland({...host,verifyNaturalSupport:()=>false}).ok,"edited support denied");
 let n=0;assert(!observeVeilreachIsland({...host,read:()=>++n===1?frame:{...frame,sourceRevision:"r2"}}).ok,"stale");
 const d=skyDiscoveryCatalog()[0],quest=startQuest(d,scope,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const route=r=>routeAdventureReceipt(scope,r,[{definition:d,run:quest}],{verifyReceipt:()=>true,readSemanticClaim:()=>({known:false,revision:0}),verifyClaimState:()=>true,verifyRun:()=>true});
 assert(!route(p.observation).ok,"not receipt");assert(route({...p.observation,id:"gi2:1",revision:1,committed:true,reviewOnly:false}).plan.updates[0].nextQuest.counts[d.stages[0][0].id]===1,"controlled route");
}
