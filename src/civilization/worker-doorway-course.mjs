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
