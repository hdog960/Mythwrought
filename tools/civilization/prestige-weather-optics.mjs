// Offline planning for the south-facing Enchanted Forest armorer.
// Recompute every nomination against the mounted world, including old seats.
// No owner claims, source writes, browser starts or role/visual approval.
import assert from 'node:assert/strict';
import {BLOCK,collides,raycast} from '../../src/voxel.mjs';
import {ENVIRONMENT_GROUND as G} from '../../src/environment-ground.mjs';
import {sourceOwnerKeys,predictStockView,prepareStockViewPredictor,stockCamera} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {prepareSourceSight,balancedShellSight,recheckMaterialShellFraming,assertFreshMaterialComposition} from './material-balanced-shell-plan.mjs';
import {projectSourceEnvelopeBounds,fullSourceEnvelope,fullSourceComposition} from './source-composition-screen.mjs';
import {validateShopWarmExteriorSeats} from './shop-warm-exterior-plan.mjs';

const key=at=>at.join(),dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),sub=(a,b)=>a.map((n,i)=>n-b[i]);
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const dryGround=new Set([BLOCK.GRASS,BLOCK.DIRT,BLOCK.STONE,G.woodlandLoam,G.woodlandPeat,G.woodlandMoss]);
const vector=a=>Array.isArray(a)&&a.length===3&&[a[0],a[1],a[2]].every(Number.isFinite);
const grid=a=>vector(a)&&Number.isSafeInteger(a[0])&&Number.isSafeInteger(a[1]*2)&&Number.isSafeInteger(a[2]);
const grounded=(world,[x,y,z])=>!collides(world,x+.5,y+.01,z+.5)&&collides(world,x+.5,y-.04,z+.5);
const bearing=(seat,center)=>Math.atan2(seat[2]+.5-center[2],seat[0]+.5-center[0]);
const frontSeat=(seat,center,hi)=>seat[2]>=hi[2]+3&&angle(bearing(seat,center),Math.PI/2)<=Math.PI/3;
function bounds(rows){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const {at} of rows)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],at[i]);hi[i]=Math.max(hi[i],at[i]+1);}
 return {lo,hi,center:lo.map((n,i)=>(n+hi[i])/2)};
}

// Use the actual approach direction instead of guessing a new placement.
// Test offsets outward from the road, alternating left and right of the door.
// The lateral and depth bounds limit this fallback to 45 additional columns.
export function* southApproachColumns(groundSeats,hi){
 const route=groundSeats.find(s=>vector(s)&&Math.floor(s[2])>=hi[2]);
 if(!route)return;
 const x=Math.floor(route[0]),z=Math.floor(route[2]);
 for(const gap of [4,7,10,13,16])for(const lateral of [0,-3,3,-6,6,-9,9,-12,12])
  yield [x+lateral,z+gap];
}

function roofHits(world,roof,view,aspect,side){
 const {camera}=stockCamera(view.seat,view.target,aspect),roofSet=new Set(roof.map(key)),found=new Map();
 for(let i=0;i<roof.length;i+=5){
  const at=roof[i],point=[at[0]+.5,at[1]+.2,at[2]+.5],d=sub(point,camera.eye),depth=dot(d,camera.forward);
  if(depth<=0||Math.abs(dot(d,camera.right)/(depth*camera.tan*aspect))>.86||Math.abs(dot(d,camera.up)/(depth*camera.tan))>.86)continue;
  if(side==='top'?camera.eye[1]<=at[1]+.3:camera.eye[1]>=at[1])continue;
  const r=raycast(world,camera.eye,d,Math.hypot(...d)+.5,{includeNaturalPack2Water:true});
  if(!r?.adjacent||!roofSet.has(key(r.hit)))continue;
  const normal=r.adjacent[1]-r.hit[1];
  if(side==='top'?normal>0:normal<0)found.set(key(r.hit),{hit:r.hit,adjacent:r.adjacent,point,distance:r.distance});
 }
 return [...found.values()];
}

export function planWeatherFullViews(world,rows,roof,{old,scopeAllows,groundSeats=[],onDiagnostics}){
 assert(typeof scopeAllows==='function','Current owner projection required');
 assert.equal(old.plot.turns,0);
 assert.equal(old.plot.canonicalId,'r3a:armorer:enchanted-forest:medium:1');
 assert(old.aspect>0&&Number.isFinite(old.aspect)&&Array.isArray(old.views));
 const owners=sourceOwnerKeys(rows),cells=new Set(rows.map(r=>key(r.at))),{lo,hi,center}=bounds(rows);
 assert(roof.length&&roof.every(at=>cells.has(key(at))),'Roof outside exact source');
 const aspect=old.aspect,found=[],tested=new Set(),counts={};
 const note=reason=>{counts[reason]=(counts[reason]??0)+1;};
 const predict=prepareStockViewPredictor(rows),screen=prepareSourceSight(rows);
 function candidate(seat,target){
  if(!grid(seat)||!seat.every(Number.isSafeInteger)||!vector(target))return;
  const id=key(seat)+'/'+key(target);
  if(tested.has(id))return;
  tested.add(id);
  if(!scopeAllows(seat)||!grounded(world,seat))return note('occupied-or-unsupported');
  const base=world.get(seat[0],seat[1]-1,seat[2]);
  if(!dryGround.has(base))return note('not-dry-ground');
  const {camera}=stockCamera(seat,target,aspect),d=sub(target,camera.eye);
  const first=raycast(world,camera.eye,d,Math.hypot(...d),{includeNaturalPack2Water:true});
  if(!first||!cells.has(key(first.hit)))return note('first-ray-not-source');
  const env=projectSourceEnvelopeBounds(rows,camera);
  if(!fullSourceEnvelope(env)||!fullSourceComposition(env))return note('cropped');
  const sight=screen(world,{seat,target},aspect);
  if(!balancedShellSight(sight)||!fullSourceComposition(sight))return note('obstructed');
  const p=predict(world,{seat,target,aspect});
  if(p.ineligible.length||!p.visible.length)return note('owner-residency');
  const view={label:'weather-broad@'+key(seat)+':'+key(target),seat,target,countable:p.visible,
   visible:p.visible,ineligible:p.ineligible,sight,compositionEnvelope:env,theta:bearing(seat,center),groundAsset:base};
  view.roofTopHits=roofHits(world,roof,view,aspect,'top');
  found.push(view);
  note('broad-pass');
 }
 function column(x,z,offsets){
  if(!scopeAllows([x,lo[1],z]))return note('owner-column');
  for(let y=hi[1]+16;y>=lo[1]-6;y--){
   const seat=[x,y,z];
   // A canopy may itself collide. Never use it as ground, or let it hide
   // a legal, unobstructed camera on the actual forest floor underneath.
   if(!dryGround.has(world.get(x,y-1,z))||!grounded(world,seat))continue;
   for(const dy of offsets)candidate(seat,[center[0],center[1]+dy,center[2]]);
   break;
  }
 }
 for(const v of old.views)candidate(v.seat,v.target);
 const seen=new Set();
 for(let i=0;i<16;i++)for(const gap of [5,9,14,20]){
  const theta=i*Math.PI/8,rad=Math.hypot(hi[0]-lo[0],hi[2]-lo[2])/2+gap;
  const x=Math.floor(center[0]+Math.cos(theta)*rad),z=Math.floor(center[2]+Math.sin(theta)*rad);
  if(seen.has(x+','+z))continue;
  seen.add(x+','+z);column(x,z,[0,1,-1]);
 }
 // The strongest front may have no legal second angle. Try the next
 // full front before rejecting a site, without reducing the angle.
 function pair(){
  const fronts=found.filter(v=>frontSeat(v.seat,center,hi)).sort((a,b)=>b.sight.hits-a.sight.hits);
  for(const front of fronts){
   const side=found.filter(v=>angle(v.theta,front.theta)>=Math.PI/3)
    .sort((a,b)=>b.roofTopHits.length-a.roofTopHits.length||b.sight.hits-a.sight.hits)[0];
   if(side)return [front,side];
  }
 }
 let views=pair();
 if(!views)for(const [x,z] of southApproachColumns(groundSeats,hi)){
  note('route-column');
  column(x,z,[0,1,-1,2,-2]);
  views=pair();
  if(views)break;
 }
 onDiagnostics?.({...counts});
 assert(views,'No legal whole front and independent side: '+JSON.stringify(counts));
 const full=()=>owners.every(k=>views.some(v=>v.countable.includes(k)));
 for(const v of found){
  if(full()||views.length>=4)break;
  if(v.countable.some(k=>!views.some(q=>q.countable.includes(k))))views.push(v);
 }
 assert(full(),'Incomplete stock owner union');
 const broadTop=views.find(v=>v.roofTopHits.length>=8);
 let roofOptic=null;
 if(!broadTop){
  const checked=new Set();
  // Inspect every distinct authorized route seat, not every fourth step.
  for(const point of groundSeats){
   if(!vector(point))continue;
   const [x,fy,z]=point,seat=[Math.floor(x),Math.round(fy*2)/2,Math.floor(z)];
   if(!grid(seat)||checked.has(key(seat))||!scopeAllows(seat)||!grounded(world,seat))continue;
   checked.add(key(seat));
   for(const [dx,dy,dz] of [[0,11,0],[-4,10,4],[4,10,-4]]){
    const target=[center[0]+dx,lo[1]+dy,center[2]+dz];
    const hits=roofHits(world,roof,{seat,target},aspect,'underside');
    if(hits.length<8||hits.length<=(roofOptic?.roofHits.length??0))continue;
    const p=predict(world,{seat,target,aspect});
    if(p.ineligible.length||!p.visible.length)continue;
    roofOptic={label:'weather-roof-underside@'+key(seat)+':'+key(target),seat,target,side:'underside',
     countable:p.visible,visible:p.visible,ineligible:p.ineligible,roofHits:hits,legalGround:true,roofOnly:true};
   }
  }
  assert(roofOptic,'No grounded exact roof underside optic, hold before role');
 }
 const plan={...old,owners,uncovered:[],views,coverageMode:'strict',compositionPolicy:'whole-shell-margin-v1',
  complementaryShellFraming:views.map(v=>({label:v.label,sight:v.sight})),weatherRoofOptic:roofOptic,
  weatherRoofBroad:broadTop?{label:broadTop.label,roofHits:broadTop.roofTopHits}:null,
  weatherRoofMethod:broadTop?'actual-grounded-broad-roof-top':'separate-grounded-interior-roof-underside'};
 // A camera change needs fresh owner binding even if it reuses an old seat.
 delete plan.reservationSha256;
 delete plan.authorizationSha256;
 recheckWeatherRoofOptics(world,rows,roof,plan,scopeAllows);
 return plan;
}

export function recheckWeatherRoofOptics(world,rows,roof,plan,scopeAllows=()=>true){
 const {hi,center}=bounds(rows);
 assert(plan.views.length>=2&&plan.views.length<=4&&plan.coverageMode==='strict');
 assert.deepEqual(plan.owners,sourceOwnerKeys(rows));
 assert.deepEqual(plan.uncovered,[]);
 assert(roof.length&&roof.every(at=>at.every(Number.isSafeInteger)));
 for(const v of plan.views){
  assert(grid(v.seat)&&v.seat.every(Number.isSafeInteger)&&scopeAllows(v.seat)&&!v.kind);
  assert.deepEqual(v.ineligible,[]);
  const base=world.get(v.seat[0],v.seat[1]-1,v.seat[2]);
  assert(dryGround.has(base)&&base===v.groundAsset,'Broad view lost dry ground');
 }
 const [front,side]=plan.views;
 assert(frontSeat(front.seat,center,hi)&&angle(bearing(front.seat,center),bearing(side.seat,center))>=Math.PI/3);
 validateShopWarmExteriorSeats(world,{plan,rows});
 assertFreshMaterialComposition(plan);
 recheckMaterialShellFraming(world,rows,plan);
 if(plan.weatherRoofBroad){
  assert(!plan.weatherRoofOptic);
  const v=plan.views.find(v=>v.label===plan.weatherRoofBroad.label);
  assert(v);
  const hits=roofHits(world,roof,v,plan.aspect,'top');
  assert(hits.length>=8);
  assert.deepEqual(hits,plan.weatherRoofBroad.roofHits);
 }else{
  const v=plan.weatherRoofOptic;
  assert(v?.roofOnly&&v.side==='underside'&&grid(v.seat)&&scopeAllows(v.seat)&&grounded(world,v.seat));
  const p=predictStockView(world,rows,{seat:v.seat,target:v.target,aspect:plan.aspect});
  assert(p.visible.length);
  assert.deepEqual([p.visible,p.ineligible],[v.countable,[]]);
  assert.deepEqual([v.visible,v.ineligible],[p.visible,[]]);
  assert.deepEqual(roofHits(world,roof,v,plan.aspect,'underside'),v.roofHits);
  assert(v.roofHits.length>=8);
 }
 return true;
}
