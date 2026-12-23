import assert from 'node:assert/strict';

function aimWallrunner({id,point,trackRetreat=false,stockCamera=false}){
  const game=window.__mythwroughtTest;
  function aim(x,y,z){
    if(!stockCamera){game.aimAtStagedPoint(x,y,z);return;}
    const pose=game.m5ObservedPose();
    const dx=x-pose.x,dz=z-pose.z;
    game.setOrientation(Math.atan2(dx,dz),Math.atan2(y-pose.feet-1.55,Math.hypot(dx,dz)));
  }
  function aimAtActor(actor){
    const [x,y,z]=actor.position;
    aim(x,y+actor.species.body.height*.58,z);
  }
  if(point){
    aim(point[0],game.m5ObservedPose().feet+1.55,point[2]);
    return;
  }
  if(!trackRetreat){aimAtActor(game.frontierWildlife(id)[0]);return;}
  window.wallrunnerRetreatFrames=[];
  window.trackWallrunnerRetreat=true;
  function track(){
    if(!window.trackWallrunnerRetreat)return;
    const actor=game.frontierWildlife(id)[0];
    if(actor){
      aimAtActor(actor);
      if(actor.motionMode==='climb')window.wallrunnerRetreatFrames.push(actor.position);
    }
    requestAnimationFrame(track);
  }
  requestAnimationFrame(track);
}

export async function witnessRetreat({page,wait,report,id,stockCamera=false}){
  await wait(()=>window.__mythwroughtTest.mobStatus()?.health===96,null,20000);
  await page.evaluate(aimWallrunner,{id,trackRetreat:true,stockCamera});
  try{
    await wait(()=>Number(document.querySelector('#scene').dataset.mobDrawCalls)>0);
    await page.locator('#dig').tap();
    await wait(id=>window.__mythwroughtTest.frontierWildlife(id)[0]?.health===20,id,12000);
    const atLip=await wait(id=>{
      const actor=window.__mythwroughtTest.frontierWildlife(id)[0];
      return actor?.grounded&&Math.hypot(actor.position[0]-576.5,actor.position[1]-155,actor.position[2]-522.5)<.19?actor:null;
    },id,16000).then(handle=>handle.jsonValue());
    const frames=await page.evaluate(()=>window.wallrunnerRetreatFrames);
    assert.ok(frames.length>=3&&frames.at(-1)[1]-frames[0][1]>1.5);
    const currentHealth=await page.evaluate(()=>window.__mythwroughtTest.mobStatus().health);
    assert.equal(currentHealth,96);
    report.retreat={actorId:atLip.id,playerHealthBefore:100,playerHealthAfter:currentHealth,health:atLip.health,
      feet:atLip.position,grounded:atLip.grounded,climbFrames:frames.length,firstClimb:frames[0],lastClimb:frames.at(-1)};
    console.log('Original guard dealt four damage and climbed to the native lip');
  }finally{
    await page.evaluate(()=>{window.trackWallrunnerRetreat=false;});
  }
}

export async function collectPadScale({page,wait,report,records,waitReceipt,id,stockCamera=false}){
  const generation='frontier-survival-v1',itemId='artifice:material:frontier-wallrunner-pad-scale';
  const collect=page.getByRole('button',{name:'Collect Wallrunner Pad Scale',exact:true});
  assert.equal(await collect.isVisible(),false);
  const course=[[577.5,152,521.5],[577.5,151,522.5],[577.5,153,524.5]],landings=[];
  report.padScaleApproach={course,landings};
  for(const [index,point] of course.entries()){
    await page.evaluate(aimWallrunner,{point,stockCamera});
    await page.keyboard.down('w');
    try{
      await page.waitForFunction(({axis,target})=>{
        const pose=window.__mythwroughtTest.m5ObservedPose();
        return pose[axis]>=target-.12;
      },{axis:index===0?'x':'z',target:point[index===0?0:2]},{timeout:6000,polling:'raf'});
    }finally{await page.keyboard.up('w');}
    await wait(([x,y,z])=>{
      const pose=window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround&&Math.abs(pose.feet-y)<.04&&Math.hypot(pose.x-x,pose.z-z)<.25;
    },point,3500);
    landings.push(await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose()));
  }
  for(const health of [16,12,8,4,0]){
    await page.evaluate(aimWallrunner,{id,stockCamera});
    await page.locator('#dig').tap();
    await wait(({id,health})=>window.__mythwroughtTest.frontierWildlife(id)[0]?.health===health,{id,health},10000);
    if(health)assert.equal(await collect.isVisible(),false);
  }
  const downed=await page.evaluate(id=>window.__mythwroughtTest.frontierWildlife(id)[0],id);
  assert.equal(downed.state,'downed');
  assert.equal(downed.id,report.retreat.actorId);
  report.downed={id:downed.id,origin:downed.origin,position:downed.position};
  await collect.tap({timeout:12000});
  const receipt=await waitReceipt(generation,'wallrunner-pad-scale:'+downed.id);
  const raw=await records(generation),saved=JSON.parse(raw);
  assert.equal(saved.receipts.length,1);
  assert.equal(JSON.parse(saved.state).inventory.stock[itemId],1);
  assert.deepEqual(JSON.parse(receipt.outcome),{kind:'harvest-collected',creature:downed.id,itemId,quantity:1});
  assert.equal(receipt.request.source,'harvest:encounter:wallrunner-pad-scale');
  const proof=JSON.parse(receipt.request.evidence);
  assert.equal(proof.actorId,downed.id);
  assert.equal(proof.healthBefore,4);
  assert.deepEqual(proof.origin,downed.origin);
  assert.deepEqual(proof.point,downed.position);
  await collect.waitFor({state:'hidden'});
  assert.equal(await records(generation),raw);
  report.padScale={receipt,landings,quantity:1,duplicateRefused:true};
  console.log('Collected one original Pad Scale after the grounded route and verified encounter');
  return {generation,raw};
}
