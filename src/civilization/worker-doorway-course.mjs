import { resolvePack2BuilderAsset } from '../builder-assets/pack2.mjs';

const facings = ['north', 'east', 'south', 'west'];
const key = p => p.join(',');
const pointOK = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);

/** Refine just the three authored steps straddling a verified open door. No
 *  source or position authority: only existing mounted leaves and safe AABB
 *  interpolation yield a route; the original endpoints are never replaced. */
export function fitAuthoredWorkerDoorway(world, {local,doorway,turns,at,playerAt,check,certifiedEndpoint=false}) {
  if (!Array.isArray(local) || local.length < 5 || !local.every(pointOK) ||
      !pointOK(doorway?.at) || doorway.plannedClosure !== 'pack2:020' ||
      ![0,1,2,3].includes(turns)) return null;
  const facing = facings.indexOf(doorway.facing);
  if (facing < 0) return null;
  const { state, blockId } = resolvePack2BuilderAsset(doorway.plannedClosure,(facing+turns)%4,{open:true});
  const foot = at(doorway.at), head = at([doorway.at[0],doorway.at[1]+1,doorway.at[2]]);
  if (![foot,head].every(p => {
    const row = world.getPack2State?.(...p);
    return world.get(...p) === blockId && row?.id === state.id &&
      row.rotation === state.rotation && row.variant === state.variant && row.open === true;
  })) return null;
  const axis = facing%2===1 ? 0 : 2, lateral = axis===0 ? 2 : 0;
  const doorIndex = local.findIndex(p => key(p.map(Math.floor))===key(doorway.at));
  const endpoint=certifiedEndpoint===true&&(doorIndex===0||doorIndex===local.length-1);
  if (!endpoint&&(doorIndex < 2 || doorIndex > local.length-3)) return null;
  const direction=doorIndex===0?1:-1;
  const indices=endpoint?[doorIndex,doorIndex+direction,doorIndex+2*direction]:[doorIndex-1,doorIndex,doorIndex+1];
  const [a,b,c] = indices.map(i=>local[i][axis]);
  if (a+c !== 2*b || Math.abs(a-c)!==2 ||
      !indices.every(i=>Math.floor(local[i][lateral])===doorway.at[lateral]&&local[i][1]===doorway.at[1])) return null;
  const safe = route => route.every((to,i) => check(to) && (!i ||
    Array.from({length:15},(_,j)=>(j+1)/16).every(t=>check(to.map((v,k)=>route[i-1][k]+(v-route[i-1][k])*t)))));
  const authored = local.map(playerAt);
  if (safe(authored)) return Object.freeze(authored.map(Object.freeze));
  // Only search within the same lateral cell. Prefer the middle of a clearance
  // band, not an epsilon-width path along the open leaf.
  const tested = [];
  for (let n=10;n<=30;n++){
    const value=n/40, route=local.map((p,i)=>playerAt(indices.includes(i)?p.map((v,k)=>k===lateral?doorway.at[lateral]+value:v):p));
    tested.push({value,route,ok:safe(route)});
  }
  const options=tested.slice(1,-1).filter((r,i)=>r.ok&&tested[i].ok&&tested[i+2].ok)
    .sort((a,b)=>Math.abs(a.value-.5)-Math.abs(b.value-.5)||a.value-b.value);
  return options.length?Object.freeze(options[0].route.map(Object.freeze)):null;
}

/** Multiple genuine authored doors on one course. Fit each disjoint crossing
 * locally, then require the complete combined course and all interpolants.
 * No source door, endpoints (other than certified actual portal), or body
 * tolerances change. Overlapping incompatible fits are refused. */
export function fitAuthoredWorkerDoorways(world,{local,doorways,turns,at,playerAt,check,certifiedEndpoints=false}){
 if(!Array.isArray(local)||local.length<5||!local.every(pointOK)||!Array.isArray(doorways)||typeof check!=='function'||typeof playerAt!=='function'||typeof at!=='function')return null;
 const out=local.map(playerAt),adjusted=new Map();
 if(!out.every(pointOK))return null;
 for(const doorway of doorways){
  if(!pointOK(doorway?.at)||doorway.plannedClosure!=='pack2:020')return null;
  const i=local.findIndex(p=>key(p.map(Math.floor))===key(doorway.at));if(i<0)return null;
  const endpoint=certifiedEndpoints&&(i===0||i===local.length-1),lo=endpoint&&i===0?0:endpoint&&i===local.length-1?local.length-5:i-2,hi=endpoint&&i===0?5:endpoint&&i===local.length-1?local.length:i+3;
  if(lo<0||hi>local.length)return null;
  const fitted=fitAuthoredWorkerDoorway(world,{local:local.slice(lo,hi),doorway,turns,at,playerAt,check,certifiedEndpoint:endpoint});if(!fitted)return null;
  for(let j=0;j<fitted.length;j++){
    const idx=lo+j,original=playerAt(local[idx]);if(key(fitted[j])===key(original))continue;
    if(adjusted.has(idx)&&key(adjusted.get(idx))!==key(fitted[j]))return null;
    adjusted.set(idx,fitted[j]);out[idx]=fitted[j];
  }
 }
 const safe=out.every((p,i)=>check(p)&&(!i||Array.from({length:15},(_,j)=>(j+1)/16).every(t=>check(p.map((v,k)=>out[i-1][k]+(v-out[i-1][k])*t)))));
 return safe?Object.freeze(out.map(Object.freeze)):null;
}
