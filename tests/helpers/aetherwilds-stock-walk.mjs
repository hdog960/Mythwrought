import assert from 'node:assert/strict';

export function aimStockVoxel(page, [x, y, z], height = .5) {
  return page.evaluate(({ x, y, z, height }) => {
    const game = window.__mythwroughtTest;
    const pose = game.m5ObservedPose();
    const dx = x + .5 - pose.x, dz = z + .5 - pose.z;
    game.setOrientation(Math.atan2(dx, dz), Math.atan2(y + height - pose.feet - 1.55, Math.hypot(dx, dz)));
  }, { x, y, z, height });
}

export function overlandStops(path,crossed,keepDiagonals=false){
  const required=new Set(crossed.map(({p})=>p.join(',')));
  const stops=[];
  let anchor=0;
  for(let index=1;index<path.length;index++){
    const cell=path[index],prior=path[index-1],next=path[index+1];
    const straight=next&&prior[1]===cell[1]&&cell[1]===next[1]&&
      [0,2].every(axis=>cell[axis]-prior[axis]===next[axis]-cell[axis]);
    const diagonal=cell[0]!==prior[0]&&cell[2]!==prior[2];
    if(straight&&(!keepDiagonals||!diagonal)&&index-anchor<12&&!required.has(cell.join(','))&&!required.has(next.join(',')))continue;
    anchor=index;
    stops.push([cell[0]+.5,cell[1],cell[2]+.5]);
  }
  return stops;
}

export async function walkStockStop(page,target,pitch=0){
  await page.evaluate(({target:[x,,z],pitch})=>{
    document.activeElement?.blur();
    const game=window.__mythwroughtTest, pose=game.m5ObservedPose();
    game.setOrientation(Math.atan2(x-pose.x,z-pose.z),pitch);
  },{target,pitch});
  await page.keyboard.down('w');
  try{
    const result=await page.evaluate(({target:[x,feet,z],pitch})=>new Promise(resolve=>{
      const game=window.__mythwroughtTest, first=game.m5ObservedPose();
      const until=performance.now()+Math.max(24000,Math.hypot(x-first.x,z-first.z)*5500);
      let walking=true;
      function forward(next){
        if(next===walking)return;
        walking=next;
        document.dispatchEvent(new KeyboardEvent(next?'keydown':'keyup',{key:'w',code:'KeyW',bubbles:true}));
      }
      function observe(){
        const pose=game.m5ObservedPose(), dx=x-pose.x, dz=z-pose.z;
        const range=Math.hypot(dx,dz);
        const reached=pose.onGround&&!pose.creative&&Math.abs(pose.feet-feet)<.045&&range<.14;
        if(reached||performance.now()>=until){
          forward(false);
          resolve({reached,pose});
          return;
        }
        if(range>.085)game.setOrientation(Math.atan2(dx,dz),pitch);
        forward(range>.085);
        requestAnimationFrame(observe);
      }
      requestAnimationFrame(observe);
    }),{target,pitch});
    assert.ok(result.reached,JSON.stringify({target,actual:result.pose}));
    return result.pose;
  }finally{await page.keyboard.up('w');}
}

/** Keep the real forward input held between verified stops on one bounded route. */
export function walkStockStopBatch(page, targets, pitch = 0, maxMs = null, heightAware=false, player=null) {
  assert.ok(targets.length > 0 && targets.length <= 64);
  assert.ok(maxMs === null || Number.isFinite(maxMs) && maxMs > 0);
  return page.evaluate(({ targets, pitch, maxMs, heightAware, player }) => new Promise(resolve => {
    document.activeElement?.blur();
    const game = window.__mythwroughtTest, completed = [];
    const deadline = maxMs === null ? Infinity : performance.now() + maxMs;
    let walking = false, until;
    function forward(next) {
      if (next === walking) return;
      walking = next;
      document.dispatchEvent(new KeyboardEvent(next ? 'keydown' : 'keyup', { key: 'w', code: 'KeyW', bubbles: true }));
    }
    function observe() {
      const point = targets[completed.length];
      const [x, feet, z] = point;
      const pose = game.m5ObservedPose(), dx = x - pose.x, dz = z - pose.z;
      const range = Math.hypot(dx, dz), now = performance.now();
      const incident = player?.read().incident;
      if (incident) {
        forward(false);
        resolve({ completed, blocked: { point, pose, incident } });
        return;
      }
      until ??= now + Math.max(24000, range * 5500);
      if (now >= deadline) {
        forward(false);
        resolve({ completed, blocked: { point, pose, deadline: 'movement' } });
        return;
      }
      if (pose.onGround && !pose.creative && Math.abs(pose.feet - feet) < (heightAware?.025:.045) && range < .14) {
        completed.push({ point, reached: pose });
        until = undefined;
        if (completed.length === targets.length) {
          forward(false);
          resolve({ completed });
          return;
        }
        const [nextX, , nextZ] = targets[completed.length];
        game.setOrientation(Math.atan2(nextX - pose.x, nextZ - pose.z), pitch);
      } else if (now >= until) {
        forward(false);
        resolve({ completed, blocked: { point, pose } });
        return;
      } else {
        const steer=range>(heightAware&&Math.abs(pose.feet-feet)>.025?.008:.085);
        if (steer) game.setOrientation(Math.atan2(dx, dz), pitch);
        forward(steer);
      }
      requestAnimationFrame(observe);
    }
    requestAnimationFrame(observe);
  }), { targets, pitch, maxMs, heightAware, player });
}
