import { performance } from 'node:perf_hooks';

export const LOT_DEADLINE_MS = 90_000;
export const PRESTIGE_SEARCH_MS = 300_000;

export function createPrestigeLotBudget(now = () => performance.now(), end = now() + PRESTIGE_SEARCH_MS) {
  const lots = new Map(), timedOut = new Set();
  return {
    overallExpired: () => now() >= end,
    remainingMs: () => Math.max(0,end-now()),
    timedOut,
    expired(key, phase = 'check') {
      // A ranked but queued lot must not age while another lot is inspected.
      const clockKey = phase + ':' + key;
      if (!lots.has(clockKey)) lots.set(clockKey, now() + LOT_DEADLINE_MS);
      if (now() < lots.get(clockKey)) return false;
      timedOut.add(key);
      return true;
    },
  };
}

/** Time/queue policy only. A ranked score remains a hint; the caller must run
 * every normal stock owner/terrain/road/receiver check before acceptance. */
export function createFrontageTrancheBudget(lotBudget,now=()=>performance.now()) {
 const remaining=()=>lotBudget.remainingMs?.()??Infinity;
 // The sparse sort is an optional priority hint. Leave unvisited poses for
 // exact ranking; never interpret an incomplete hint as a rejected lot.
 const sparseEnd=now()+Math.min(8000,remaining()/4);
 const receiverReserve=Math.min(30000,remaining()/2);
 let trancheStart=now();
 return {
  sparseExpired:()=>now()>=sparseEnd||lotBudget.overallExpired(),
  ready:pending=>pending>0&&(pending>=4||now()-trancheStart>=8000||remaining()<=receiverReserve),
  resume:()=>{trancheStart=now();},
 };
}

/** Normalize the historical top-level scout center without losing the chosen parcel.
 * The request bytes remain authenticated, and conflicting centers are refused. */
export function normalizePrestigeRequestBounds(request) {
 const bounds=request?.bounds;
 if(!bounds||typeof bounds!=='object'||Array.isArray(bounds))throw Error('missing Prestige bounds');
 const top=request.searchCenter,nested=bounds.searchCenter;
 const valid=value=>Array.isArray(value)&&value.length===2&&value.every(Number.isSafeInteger);
 if(top!==undefined&&!valid(top)||nested!==undefined&&!valid(nested))throw Error('invalid Prestige scout center');
 if(top!==undefined&&nested!==undefined&&(top[0]!==nested[0]||top[1]!==nested[1]))throw Error('conflicting Prestige scout centers');
 return top===undefined?bounds:{...bounds,searchCenter:[...top]};
}