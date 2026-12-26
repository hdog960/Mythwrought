// Run an installed native workday from the freshly recovered ordinary village in the same profile.
// One simulation step per stock physics tick, without modifying any gameplay clock, workday or save.
export async function warmup(page,{scope,placement,paving,plot,row}){
  await page.context().setOffline(true);
  return page.evaluate(async ({scope,placement,paving,plot,row})=>{
    const must=(ok,msg)=>{if(!ok)throw Error('guard warmup: '+msg)};
    const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(v=>v.toString(16).padStart(2,'0')).join('');
    const begun=performance.now();
    must(navigator.serviceWorker.controller?.state==='activated'&&!navigator.onLine,'offline installed shell');
    const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const {openCombinedVillagePlayLease}=await import('/src/civilization/placement-owner.mjs');
    const {readOrdinarySettlementIndex,verifyOrdinarySettlementLocation}=await import('/src/civilization/ordinary-settlement-index.mjs');
    const {openOrdinaryDesertProduction}=await import('/src/civilization/ordinary-desert-production.mjs');
    const {openVillagePlacementStage,consecutiveVillageRoadStages}=await import('/src/civilization/placement-stage.mjs');
    const {readVillagePlacementSave}=await import('/src/civilization/placement-save-repair.mjs');
    const {openExpandedManual14World}=await import('/src/civilization/manual14-expanded-world.mjs');
    const {openM2World,planM2WorldChoice}=await import('/src/manual-biomes/m2-runtime-bridge.mjs');
    const {mountSettlementConstruction}=await import('/src/civilization/settlement-materializer.mjs');
    const {openOrdinarySettlement}=await import('/src/civilization/ordinary-desert-village.mjs');
    const {createLiveMobSession}=await import('/src/mobs/live-game.mjs');
    const {FIXED_STEP}=await import('/src/mobs/engine.mjs');
    const {chunkWindow,collides}=await import('/src/voxel.mjs');
    const {saveFingerprint}=await import('/src/persistence.mjs');
    const {seed,generator,site}=scope;
    const storage=mountainV8Storage(localStorage);
    const lease=await openCombinedVillagePlayLease({storage:localStorage,seed,exclusive:true});
    const isCurrent=lease.isCurrent;
    let session;
    try{
      const {catalog}=await openOrdinaryDesertProduction();
      const location=readOrdinarySettlementIndex(storage,seed,generator)?.sites.find(item=>item.scope.site===site);
      must(location&&location.placementSha256===await sha(placement)&&location.pavedStageSha256===await sha(paving),'pair digest');
      must(await verifyOrdinarySettlementLocation(indexedDB,location,isCurrent,async()=>catalog),'location ledger');
      must(consecutiveVillageRoadStages(placement,paving,scope),'nonconsecutive pair');
      const {stage}=openVillagePlacementStage(paving,scope);
      must(eq(stage.plots,[plot])&&eq(stage.road.map(r=>r.at),row.roads),'scope');
      const fenced=Boolean(stage.staged.constructionFence);
      const banks=()=>readVillagePlacementSave(storage,seed,{includePack3:true,includeConstructionFence:fenced});
      const retained=()=>{const actual=banks();return Object.keys(stage.staged).every(k=>eq(actual[k],stage.staged[k]))};
      must(retained(),'recovered banks');
      const expanded=fenced?await openExpandedManual14World(storage,{seed,generator,constructionFence:stage.staged.constructionFence[0],hasWriteAuthority:isCurrent}):null;
      const port=expanded?.storage??storage;
      const {world,source}=openM2World(port,planM2WorldChoice(String(seed)));
      must(source==='primary'&&world.seed===seed&&world.base.generationProfile.generator===generator,'primary world');
      mountSettlementConstruction(world,port,{allowCompactPack1:true,includePack3:true,expandedManual14Store:expanded?.store});
      const ports={storage,indexedDB,getWorld:()=>world,readCitizen:id=>session?.citizenStatus(id),isCurrent};
      const owner=await openOrdinarySettlement(ports,scope,{catalog,roads:location.roads});
      const guard=owner?.barracksGuard;
      must(guard&&eq(guard.routine.course,row.guardRoute),'installed guard course');
      const {citizen}=guard,{id}=citizen;
      const key='mythwrought-civ-'+id+'-workday-v1:'+seed;
      must(id===site+':barracks:guard'&&storage.getItem(key)===null,'fresh guard');
      must(row.roads.every(c=>world.get(...c)===71),'road');
      const mid=row.guardRoute[Math.floor(row.guardRoute.length/2)];
      const [px,py,pz]=row.guardRoute.length>26?[mid[0]+1,mid[1],mid[2]]:row.observer;
      must(!collides(world,px,py,pz)&&collides(world,px,py-.002,pz),'observer footing');
      const chunks=new Set(chunkWindow(px,pz).map(c=>c.cx+','+c.cz));
      session=createLiveMobSession({world,seed,storage:localStorage,protectedCitizens:[citizen],physicalSections:true,
        playerAt:()=>[px,py,pz],playerGrounded:()=>true,allowWrites:isCurrent,
        resident:(cx,cz,section)=>section===0&&chunks.has(cx+','+cz),
        biomeAt:()=>null,skyAt:()=>null,caveAt:p=>({underground:p[1]<-3.5})});
      const trace=[],stepLimit=Math.round(100/FIXED_STEP);
      let checkpoint=null,actorId;
      for(let tick=1;tick<=stepLimit;tick++){
        session.advance(FIXED_STEP);
        const state=session.citizenStatus(id),actor=state?.actor;
        must(actor&&isCurrent()&&citizen.isCurrent()&&!state.restored,'actor missing or stale at '+tick);
        actorId??=actor.id;
        must(actorId===actor.id,'actor changed');
        const duty=guard.isOnDuty();
        trace.push([tick,state.intent,actor.state,actor.grounded,...actor.position,duty]);
        const remaining=Math.hypot(...actor.position.map((q,i)=>q-row.guardRoute.at(-1)[i]));
        // Save the real walking cursor. The normal game completes the final steps and reports on duty.
        if(!duty && state.intent==='report-to-post' && actor.grounded && remaining<1.85){
          checkpoint=tick;
          break;
        }
      }
      must(checkpoint && trace.length===checkpoint,'failed to reach the duty room');
      must(trace.some(t=>t[1]==='report-to-post'&&t[3])&&trace.at(-1)[3],'route');
      must(session.saveCitizen()===true,'stock saveCitizen');
      const saved=storage.getItem(key),{payload,checksum}=JSON.parse(saved);
      const record=JSON.parse(payload);
      must(saveFingerprint(payload)===checksum&&record.id===id&&record.placement===location.placementSha256,'workday checksum');
      must(retained()&&isCurrent(),'placement banks changed');
      return {method:'Installed offline native fixed steps, then createLiveMobSession.saveCitizen',scope,plot,pair:row.pair,
        placementSha256:location.placementSha256,pavingSha256:location.pavedStageSha256,gameplaySaveUnchanged:true,
        ordinaryLocationVerified:true,guardId:id,actorId,source,chunkCount:chunks.size,course:guard.routine.course,checkpoint,
        fixedStep:FIXED_STEP,steps:trace.length,elapsedMs:Math.round(performance.now()-begun),
        columns:['tick','intent','state','grounded','x','feet','z','duty'],trace,workday:saved,workdaySha256:await sha(saved)};
    }finally{session?.dispose();lease.close()}
  },{scope,placement,paving,plot,row});
}
